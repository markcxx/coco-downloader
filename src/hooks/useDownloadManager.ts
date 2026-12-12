"use client";
import { useEffect, useRef, useState } from "react";
import { getMusicChannel, supportsBatchDownload } from "@/lib/music-channels";
import { buildDownloadFilename, buildQualityValue, collectQualityOptions, applyQualityChoice, getQualityItems, getProviderExtra, shouldPromptQuality } from "@/lib/quality";
import { message } from "antd";
import { BrowserDirectDownloadError, fetchAudioBlob } from "@/lib/browser-download";
import type { MusicItem } from "@/types/music";
import { useDownloadTasks } from "@/hooks/useDownloadTasks";
import { isActiveDownload, isDownloadHistory } from "@/lib/download-history";
import type { DownloadTask } from "@/types/download";

import { createDownloadQueue, needsBatchConfirmation, prepareRetry } from "./download-queue";

type QualityModalState = { mode: "single" | "batch"; items: MusicItem[] };

export function useDownloadManager() {
  const sequence = useRef(0);
  const retries = useRef(new Set<string>());
  const [enqueue] = useState(createDownloadQueue);
  const [pendingBatch, setPendingBatch] = useState<MusicItem[]>([]);
  const [downloadTasks, setDownloadTasks] = useDownloadTasks();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [downloadingCount, setDownloadingCount] = useState(0);
  const [qualityModal, setQualityModal] = useState<QualityModalState | null>(null);
  const [selectedQualityValue, setSelectedQualityValue] = useState("");
  const executeDownload = async (task: DownloadTask, browserWindow?: Window | null, handoffImmediately = false) => {
    const update = (changes: Partial<DownloadTask>) =>
      setDownloadTasks(previous => previous.map(entry => entry.id === task.id ? { ...entry, ...changes } : entry));
    try {
      const downloadItem = task.musicItem;
      update({ status: 'downloading', notice: undefined });

      const params = new URLSearchParams({
        id: downloadItem.id,
        provider: downloadItem.provider || 'netease',
      });
      if (downloadItem.extra !== undefined) params.set('extra', JSON.stringify(downloadItem.extra));
      const response = await fetch(`/api/download?${params}`, { cache: 'no-store', signal: AbortSignal.timeout(35000) });
      const delivery = await response.json();
      if (!response.ok || typeof delivery.url !== 'string') throw new Error(delivery.error || '下载链接获取失败');
      const extension = String(delivery.type || '').toLowerCase();
      const fileName = ['mp3', 'flac', 'm4a', 'aac', 'wav', 'ogg', 'opus'].includes(extension)
        ? task.fileName.replace(/\.[^.]+$/, `.${extension}`)
        : task.fileName;
      const sourcePage = delivery.delivery === 'source-page';
      if (sourcePage || getMusicChannel(downloadItem.provider)?.download === 'browser') {
        if (handoffImmediately) {
          if (browserWindow && !browserWindow.closed) {
            browserWindow.location.replace(delivery.url);
          } else {
            // If popups are blocked or the reserved tab was closed, hand off
            // in this tab so downloading never requires another button click.
            window.location.assign(delivery.url);
          }
        }
        update({
          fileName, sourceUrl: delivery.url, delivery: sourcePage ? 'source-page' : 'audio',
          status: handoffImmediately ? 'handed-off' : 'browser-ready',
          notice: sourcePage ? '请在源站选择网盘入口保存，网页无法跟踪后续进度。' : '已交给浏览器处理，网页无法跟踪后续进度。',
        });
        return;
      }
      update({ fileName, sourceUrl: delivery.url });
      let blob: Blob;
      try {
        blob = await fetchAudioBlob(delivery.url, (progress, receivedBytes, totalBytes) => {
          update({ progress, receivedBytes, totalBytes });
        });
      } catch (error) {
        if (!(error instanceof BrowserDirectDownloadError)) throw error;
        update({
          status: 'browser-ready', progress: 0, receivedBytes: undefined, totalBytes: undefined, notice: error.message,
        });
        return;
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);

      update({ fileName, status: 'completed', progress: 100, notice: undefined, error: undefined });
    } catch (err: unknown) {
      if (browserWindow && !browserWindow.closed) browserWindow.close();
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : '下载失败';
      void message.error({ key: `download-${task.id}`, content: `${task.musicItem.title}：${errorMessage}`, duration: 6 });
      update({ status: 'error', error: errorMessage });
    }
  };

  const createTask = (item: MusicItem): DownloadTask => {
    const taskId = `${item.id}-${Date.now()}-${++sequence.current}`;
    return {
      id: taskId,
      musicItem: item,
      status: 'pending',
      progress: 0,
      fileName: buildDownloadFilename(item),
      startTime: Date.now()
    };
  };

  const startSingleDownload = async (item: MusicItem, retry?: DownloadTask) => {
    const newTask = retry || createTask(item);
    const downloadMode = getMusicChannel(item.provider)?.download;
    const browserDownload = downloadMode === 'browser' || downloadMode === 'source-page';
    // Reserve the tab during the click gesture, before URL resolution awaits
    // the server; opening it afterward can trigger popup blocking.
    const browserWindow = browserDownload ? window.open('about:blank', '_blank') : undefined;
    if (browserWindow) {
      browserWindow.opener = null;
      browserWindow.document.title = '正在准备下载';
      browserWindow.document.body.textContent = '正在获取下载链接，请稍候…';
    }

    setDownloadTasks(prev => retry ? prev.map(t => t.id === retry.id ? newTask : t) : [newTask, ...prev]);
    if (!browserDownload) setIsDrawerOpen(true);

    await enqueue(() => executeDownload(newTask, browserWindow, browserDownload));
  };

  const openQualityModal = (items: MusicItem[], mode: "single" | "batch") => {
    const qualityItems = getQualityItems(items);
    if (qualityItems.length === 0) return false;
    const options = collectQualityOptions(qualityItems);
    if (options.length === 0) return false;
    setSelectedQualityValue(buildQualityValue(getProviderExtra(qualityItems[0])) || options[0].value);
    setQualityModal({
      mode,
      items,
    });
    return true;
  };

  const startBatchDownload = async (items: MusicItem[], confirmed = false) => {
    if (!confirmed && needsBatchConfirmation(items.length)) {
      setPendingBatch(items);
      return;
    }
    const newTasks = items.map(createTask);
    setDownloadTasks(prev => [...newTasks, ...prev]);
    setIsDrawerOpen(true);
    setDownloadingCount(count => count + items.length);
    await Promise.all(newTasks.map(task => enqueue(async () => {
      try { await executeDownload(task); } finally { setDownloadingCount(count => count - 1); }
    })));
  };
  const requestDownloadOne = async (item: MusicItem) => {
    if (shouldPromptQuality(item, getMusicChannel(item.provider)?.download) && openQualityModal([item], "single")) return;
    await startSingleDownload(item);
  };

  const requestBatch = async (items: MusicItem[]) => {
    if (items.length === 0) return;
    if (items.some(item => !supportsBatchDownload(item.provider))) {
      void message.info('所选渠道需逐首交给浏览器下载，不支持网页自动批量下载；可使用客户端');
      return;
    }
    if (openQualityModal(items, "batch")) return;
    await startBatchDownload(items);
  };

  const confirmQualityDownload = async () => {
    if (!qualityModal) return;
    const items = qualityModal.items.map((item) => applyQualityChoice(item, selectedQualityValue));
    const mode = qualityModal.mode;
    setQualityModal(null);
    if (mode === "single") {
      await startSingleDownload(items[0]);
      return;
    }
    await startBatchDownload(items);
  };
  const activeCount = downloadTasks.filter(isActiveDownload).length;
  useEffect(() => {
    const toggle = () => setIsDrawerOpen(open => !open);
    window.addEventListener('toggle-downloads', toggle);
    return () => window.removeEventListener('toggle-downloads', toggle);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('download-count', { detail: activeCount }));
  }, [activeCount]);

  return {
    tasks: downloadTasks, drawerOpen: isDrawerOpen, setDrawerOpen: setIsDrawerOpen,
    activeCount,
    requestDownload: requestDownloadOne, requestBatch,
    retryTask: async (id: string) => {
      const task = downloadTasks.find(t => t.id === id);
      const retry = task && prepareRetry(task, Date.now());
      if (!retry || retries.current.has(id)) return;
      retries.current.add(id);
      try {
        await startSingleDownload(retry.musicItem, retry);
      } finally {
        retries.current.delete(id);
      }
    },
    removeTask: (id: string) => setDownloadTasks(prev => prev.filter(t => t.id !== id)),
    clearHistory: () => setDownloadTasks(prev => prev.filter(t => !isDownloadHistory(t))),
    markHandedOff: (id: string) => setDownloadTasks(prev => prev.map(t => t.id === id && t.status === 'browser-ready' ? { ...t, status: 'handed-off' } : t)),
    batchBusy: downloadingCount,
    qualityPrompt: { open: Boolean(qualityModal), mode: qualityModal?.mode ?? 'single',
      options: collectQualityOptions(qualityModal?.items || []), value: selectedQualityValue,
      setValue: setSelectedQualityValue, confirm: confirmQualityDownload, cancel: () => setQualityModal(null) },
    batchConfirm: { open: pendingBatch.length > 0, count: pendingBatch.length, cancel: () => setPendingBatch([]),
      confirm: () => { setPendingBatch([]); return startBatchDownload(pendingBatch, true); } },
  };
}
