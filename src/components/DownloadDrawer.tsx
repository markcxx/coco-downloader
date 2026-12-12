"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { isActiveDownload } from "@/lib/download-history";
import { cn } from "@/lib/utils";
import type { DownloadTask } from "@/types/download";

interface DownloadDrawerProps {
  isOpen: boolean;
  onOpen?: () => void;
  onClose: () => void;
  tasks: DownloadTask[];
  onBrowserHandoff: (taskId: string) => void;
  onRemoveTask: (taskId: string) => void;
  onClearCompleted: () => void;
  onRetryTask?: (taskId: string) => void;
}

function formatBytes(bytes?: number): string {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return "";
  }
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getTaskGroupRank(task: DownloadTask): number {
  if (isActiveDownload(task)) return 0;
  if (task.status === "error") return 1;
  return 2;
}

function getStatusText(task: DownloadTask): { text: string; isError?: boolean } {
  const pct = Math.max(0, Math.min(100, Math.round(task.progress || 0)));
  if (
    task.delivery === "source-page" &&
    (task.status === "browser-ready" || task.status === "handed-off")
  ) {
    return { text: "需在源站保存" };
  }
  switch (task.status) {
    case "pending":
      return { text: "等待中" };
    case "downloading":
      return { text: `${pct}%` };
    case "completed": {
      const size = formatBytes(task.totalBytes || task.receivedBytes);
      return { text: size ? `已完成 · ${size}` : "已完成" };
    }
    case "error":
      return { text: "失败", isError: true };
    case "browser-ready":
      return { text: "待浏览器保存" };
    case "handed-off":
      return { text: "已交给浏览器" };
  }
}

function DownloadTaskRow({
  task,
  onBrowserHandoff,
  onRemoveTask,
  onRetryTask,
}: {
  task: DownloadTask;
  onBrowserHandoff: (taskId: string) => void;
  onRemoveTask: (taskId: string) => void;
  onRetryTask?: (taskId: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const pct = Math.max(0, Math.min(100, Math.round(task.progress || 0)));
  const status = getStatusText(task);
  const isBrowserState =
    task.status === "browser-ready" || task.status === "handed-off";
  const isSourcePage = task.delivery === "source-page";
  const canOpenLink =
    Boolean(task.sourceUrl) &&
    (isBrowserState || task.status === "completed");

  const detailText =
    task.status === "error"
      ? task.error
      : isSourcePage && isBrowserState
        ? task.notice || "请在源站选择网盘入口保存，网页无法跟踪后续进度。"
        : undefined;

  const handleCopyLink = async () => {
    if (!task.sourceUrl) return;
    try {
      await navigator.clipboard.writeText(task.sourceUrl);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="listitem"
      className="group -mx-2 flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface-subtle"
    >
      {/* 40px cover with 4px radius */}
      <div className="relative mt-0.5 h-10 w-10 shrink-0 overflow-hidden rounded-[4px] bg-surface-subtle">
        {task.musicItem.cover ? (
          <Image
            src={task.musicItem.cover}
            alt={task.musicItem.title}
            fill
            sizes="40px"
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-text-muted">
            <Disc3 className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Text + status + hover/touch actions */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3
            title={task.musicItem.title}
            className="min-w-0 flex-1 truncate text-[14px] font-medium leading-5 text-text-primary"
          >
            {task.musicItem.title}
          </h3>
          <span
            className={cn(
              "shrink-0 text-[12px] leading-4 tabular-nums",
              status.isError ? "text-danger" : "text-text-muted"
            )}
          >
            {status.text}
          </span>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            title={task.musicItem.artist || "未知歌手"}
            className="min-w-0 flex-1 truncate text-[13px] leading-[18px] text-text-muted"
          >
            {task.musicItem.artist || "未知歌手"}
          </p>

          <div className="coco-row-actions flex shrink-0 items-center gap-1 transition-opacity duration-150">
            {task.status === "error" && onRetryTask ? (
              <button
                type="button"
                onClick={() => onRetryTask(task.id)}
                aria-label={`重试下载 ${task.musicItem.title}`}
                title="重试"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}

            {canOpenLink && task.sourceUrl ? (
              <a
                href={task.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onBrowserHandoff(task.id)}
                aria-label={`打开下载链接：${task.musicItem.title}`}
                title={isSourcePage ? "前往源站保存" : "打开下载链接"}
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}

            {task.sourceUrl ? (
              <button
                type="button"
                onClick={() => {
                  void handleCopyLink();
                }}
                aria-label={`复制 ${task.musicItem.title} 的下载链接`}
                title={copied ? "已复制链接" : "复制链接"}
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => onRemoveTask(task.id)}
              aria-label={`移除 ${task.musicItem.title} 的下载记录`}
              title="移除"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* One muted line of detail for failed or source-page items only */}
        {detailText ? (
          <p
            title={detailText}
            className="mt-1 truncate text-[12px] leading-4 text-text-muted"
          >
            {detailText}
          </p>
        ) : null}

        {/* 2px accent progress line while downloading */}
        {task.status === "downloading" ? (
          <div
            role="progressbar"
            aria-label={`${task.musicItem.title} 下载进度`}
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-surface-hover"
          >
            <div
              className="h-full bg-primary transition-[width] duration-200"
              style={{ width: `${Math.max(2, pct)}%` }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function DownloadDrawer({
  isOpen,
  onClose,
  tasks,
  onBrowserHandoff,
  onRemoveTask,
  onClearCompleted,
  onRetryTask,
}: DownloadDrawerProps) {
  const sortedTasks = [...tasks].sort((a, b) => {
    const rankDiff = getTaskGroupRank(a) - getTaskGroupRank(b);
    if (rankDiff !== 0) return rankDiff;
    return b.startTime - a.startTime;
  });

  const hasCompleted = tasks.some(
    (task) => task.status === "completed" || task.status === "handed-off"
  );

  const headerAction = hasCompleted ? (
    <button
      type="button"
      onClick={onClearCompleted}
      className="cursor-pointer rounded-md px-1 py-0.5 text-[13px] font-medium text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      清除已完成
    </button>
  ) : undefined;

  return (
    <Panel
      open={isOpen}
      onClose={onClose}
      title="下载"
      headerAction={headerAction}
      closeLabel="关闭下载"
    >
      {sortedTasks.length === 0 ? (
        <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 text-center text-text-muted">
          <Download className="h-5 w-5 opacity-60" aria-hidden="true" />
          <p className="text-[13px]">还没有下载记录</p>
        </div>
      ) : (
        <div className="space-y-1" role="list" aria-label="下载列表">
          {sortedTasks.map((task) => (
            <DownloadTaskRow
              key={task.id}
              task={task}
              onBrowserHandoff={onBrowserHandoff}
              onRemoveTask={onRemoveTask}
              onRetryTask={onRetryTask}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}
