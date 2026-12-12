"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Disc3,
  ExternalLink,
  Loader2,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { BrowserDownloadNotice } from "@/components/BrowserDownloadNotice";
import { cn } from "@/lib/utils";
import type { DownloadTask } from "@/types/download";

export interface DownloadTaskCardProps {
  task: DownloadTask;
  onBrowserHandoff: (taskId: string) => void;
  onRemoveTask: (taskId: string) => void;
  onRetryTask?: (taskId: string) => void;
}

export function formatBytes(bytes?: number): string {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatTaskSize(receivedBytes?: number, totalBytes?: number): string {
  const hasReceived =
    typeof receivedBytes === "number" && Number.isFinite(receivedBytes) && receivedBytes > 0;
  const hasTotal =
    typeof totalBytes === "number" && Number.isFinite(totalBytes) && totalBytes > 0;

  if (hasReceived && hasTotal) {
    if (receivedBytes >= totalBytes) return formatBytes(totalBytes);
    const sameUnitMb = totalBytes >= 1024 * 1024 && receivedBytes >= 1024 * 1024;
    if (sameUnitMb) {
      return `${(receivedBytes / (1024 * 1024)).toFixed(1)} / ${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    return `${formatBytes(receivedBytes)} / ${formatBytes(totalBytes)}`;
  }
  if (hasTotal) return formatBytes(totalBytes);
  if (hasReceived) return formatBytes(receivedBytes);
  return "";
}

function getFormatExtension(fileName: string): string | null {
  const match = fileName.match(/\.([a-z0-9]{2,5})$/i);
  return match ? match[1].toUpperCase() : null;
}

function getStatusMeta(task: DownloadTask) {
  const pct = Math.max(0, Math.min(100, Math.round(task.progress || 0)));
  if (task.delivery === "source-page" && (task.status === "browser-ready" || task.status === "handed-off")) {
    return {
      label: "需在源站保存",
      pillClass: "bg-warning-soft text-warning",
      icon: <ExternalLink className="h-3 w-3" aria-hidden="true" />,
    };
  }
  switch (task.status) {
    case "pending":
      return {
        label: "等待中",
        pillClass: "bg-surface-subtle text-text-secondary",
        icon: <Clock className="h-3 w-3" aria-hidden="true" />,
      };
    case "downloading":
      return {
        label: task.totalBytes || pct > 0 ? `下载中 ${pct}%` : "下载中",
        pillClass: "bg-primary-soft/85 text-primary",
        icon: <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />,
      };
    case "completed":
      return {
        label: "已完成",
        pillClass: "bg-success-soft text-success",
        icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
      };
    case "error":
      return {
        label: "失败",
        pillClass: "bg-danger-soft text-danger",
        icon: <AlertCircle className="h-3 w-3" aria-hidden="true" />,
      };
    case "browser-ready":
      return {
        label: "待浏览器处理",
        pillClass: "bg-warning-soft text-warning",
        icon: <ExternalLink className="h-3 w-3" aria-hidden="true" />,
      };
    case "handed-off":
      return {
        label: "已交给浏览器",
        pillClass: "bg-primary-soft/75 text-primary",
        icon: <ExternalLink className="h-3 w-3" aria-hidden="true" />,
      };
  }
}

export function DownloadTaskCard({
  task,
  onBrowserHandoff,
  onRemoveTask,
  onRetryTask,
}: DownloadTaskCardProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const formatExt = getFormatExtension(task.fileName);
  const sizeText = formatTaskSize(task.receivedBytes, task.totalBytes);
  const statusMeta = getStatusMeta(task);
  const pct = Math.max(0, Math.min(100, Math.round(task.progress || 0)));
  const isBrowserState =
    task.status === "browser-ready" || task.status === "handed-off";
  const isSourcePage = task.delivery === "source-page";

  const handleCopyLink = async () => {
    if (!task.sourceUrl) return;
    try {
      await navigator.clipboard.writeText(task.sourceUrl);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="group rounded-2xl border border-border-hairline bg-surface-card p-3.5 shadow-sm transition-colors hover:border-border hover:bg-surface-card-hover/60">
      {/* Top row: artwork + title/artist + status pill */}
      <div className="flex items-start gap-3">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border-hairline bg-surface-subtle">
          {task.musicItem.cover ? (
            <Image
              src={task.musicItem.cover}
              alt={task.musicItem.title}
              fill
              sizes="44px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-primary-soft/70 text-primary">
              <Disc3 className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3
                title={task.musicItem.title}
                className="truncate text-sm font-semibold leading-5 text-text-primary"
              >
                {task.musicItem.title}
              </h3>
              <p
                title={task.musicItem.artist || "未知歌手"}
                className="truncate text-xs leading-4 text-text-secondary"
              >
                {task.musicItem.artist || "未知歌手"}
              </p>
            </div>

            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium leading-4 tabular-nums",
                statusMeta.pillClass
              )}
            >
              {statusMeta.icon}
              <span>{statusMeta.label}</span>
            </span>
          </div>

          {/* File name, format badge & size */}
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] leading-4 text-text-muted">
            {formatExt ? (
              <span className="shrink-0 rounded-md border border-border-hairline bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-text-secondary">
                {formatExt}
              </span>
            ) : null}
            <span title={task.fileName} className="min-w-0 flex-1 truncate">
              {task.fileName}
            </span>
            {sizeText ? (
              <span className="shrink-0 font-medium text-text-secondary tabular-nums">
                {sizeText}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Thin progress bar for active transfers */}
      {task.status === "downloading" || task.status === "pending" ? (
        <div
          role="progressbar"
          aria-label={`${task.musicItem.title} 下载进度`}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface-hover"
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-200",
              task.status === "pending" ? "bg-primary/40" : "bg-primary"
            )}
            style={{ width: `${task.status === "pending" ? 12 : Math.max(4, pct)}%` }}
          />
        </div>
      ) : null}

      {/* Error message */}
      {task.status === "error" && task.error ? (
        <p className="mt-2.5 rounded-xl bg-danger-soft/75 px-3 py-2 text-xs leading-5 text-danger break-words">
          {task.error}
        </p>
      ) : null}

      {/* Browser handoff / source-page notice */}
      {isBrowserState ? (
        <div className="mt-2.5 space-y-1.5 rounded-xl bg-surface-subtle/80 px-3 py-2">
          <p className="text-xs leading-5 text-text-secondary">
            {task.notice ||
              (isSourcePage
                ? "请在源站选择网盘入口保存，网页无法跟踪后续进度。"
                : "若打开播放页面，可使用浏览器菜单另存为。")}
          </p>
          {!isSourcePage ? <BrowserDownloadNotice /> : null}
        </div>
      ) : task.notice ? (
        <p className="mt-2 text-xs leading-5 text-text-secondary">{task.notice}</p>
      ) : null}

      {/* Per-card action bar */}
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border-hairline pt-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          {isBrowserState && task.sourceUrl ? (
            <a
              href={task.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onBrowserHandoff(task.id)}
              aria-label={`打开下载链接：${task.musicItem.title}`}
              title={isSourcePage ? "前往源站保存" : "打开下载链接"}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isSourcePage
                  ? "前往源站保存"
                  : task.status === "handed-off"
                    ? "重新打开链接"
                    : "打开下载链接"}
              </span>
            </a>
          ) : null}

          {task.status === "error" && onRetryTask ? (
            <button
              type="button"
              onClick={() => onRetryTask(task.id)}
              aria-label={`重试下载 ${task.musicItem.title}`}
              title="重试"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium text-text-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>重试</span>
            </button>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {task.sourceUrl ? (
            <button
              type="button"
              onClick={() => {
                void handleCopyLink();
              }}
              aria-label={`复制 ${task.musicItem.title} 的下载链接`}
              title={copied ? "已复制链接" : "复制链接"}
              className={cn(
                "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                copied
                  ? "bg-success-soft text-success"
                  : "text-text-secondary hover:bg-surface-hover hover:text-primary"
              )}
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onRemoveTask(task.id)}
            aria-label={`移除 ${task.musicItem.title} 的下载记录`}
            title="移除"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
