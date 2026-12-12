"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Music,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import type { DownloadTask } from "@/types/download";
import { isActiveDownload, isDownloadHistory } from "@/lib/download-history";
import { cn } from "@/lib/utils";
import { BrowserDownloadNotice } from "@/components/BrowserDownloadNotice";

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

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

function getDrawerFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      !element.hasAttribute("disabled") &&
      element.getAttribute("aria-hidden") !== "true"
  );
}

function DownloadDrawerLifecycle({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const getPanel = () =>
      document.querySelector<HTMLElement>('[data-download-drawer="true"]');

    const frame = requestAnimationFrame(() => {
      const panel = getPanel();
      const focusable = getDrawerFocusableElements(panel);
      (focusable[0] ?? panel)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;
      const panel = getPanel();
      if (!panel) return;
      const focusable = getDrawerFocusableElements(panel);
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [isOpen]);

  return null;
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
  const [activeTab, setActiveTab] = useState<"downloading" | "completed">(
    "downloading"
  );

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.status === "downloading" && b.status !== "downloading") return -1;
    if (a.status !== "downloading" && b.status === "downloading") return 1;
    return b.startTime - a.startTime;
  });

  const downloadingCount = tasks.filter((t) => t.status === "downloading").length;
  const activeCount = tasks.filter(isActiveDownload).length;
  const completedCount = tasks.filter(isDownloadHistory).length;

  const filteredTasks =
    activeTab === "downloading"
      ? sortedTasks.filter(isActiveDownload)
      : sortedTasks.filter(isDownloadHistory);

  return (
    <>
      <DownloadDrawerLifecycle isOpen={isOpen} onClose={onClose} />

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onClose}
              className="fixed inset-0 z-[90] bg-surface-overlay backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              data-download-drawer="true"
              role="dialog"
              aria-modal="true"
              aria-label="下载管理"
              tabIndex={-1}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className={cn(
                "fixed z-[100] flex w-full flex-col gap-4 bg-surface-elevated p-5 text-text-primary shadow-lg outline-none",
                "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-2xl border-t border-border",
                "sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:max-w-[400px] sm:rounded-none sm:border-l sm:border-t-0"
              )}
            >
              <div
                className="-mt-1 flex justify-center sm:hidden"
                aria-hidden="true"
              >
                <span className="h-1 w-10 rounded-full bg-border-strong" />
              </div>

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold leading-7 text-text-primary sm:text-2xl">
                    下载管理
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-text-secondary sm:text-sm">
                    {downloadingCount > 0
                      ? `${downloadingCount} 个任务进行中`
                      : "管理您的音乐下载队列与历史记录"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  aria-label="关闭下载管理"
                  title="关闭"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div
                role="tablist"
                aria-label="下载列表分类"
                className="flex rounded-lg bg-surface-subtle p-1"
              >
                <button
                  type="button"
                  onClick={() => setActiveTab("downloading")}
                  aria-pressed={activeTab === "downloading"}
                  className={cn(
                    "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                    activeTab === "downloading"
                      ? "bg-primary text-on-primary shadow-sm"
                      : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                  )}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  进行中 ({activeCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("completed")}
                  aria-pressed={activeTab === "completed"}
                  className={cn(
                    "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                    activeTab === "completed"
                      ? "bg-primary text-on-primary shadow-sm"
                      : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                  )}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  历史记录 ({completedCount})
                </button>
              </div>

              {tasks.some(isDownloadHistory) && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onClearCompleted}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary-soft/50 hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    清空历史记录
                  </button>
                </div>
              )}

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                {filteredTasks.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-surface-subtle text-text-muted">
                      {activeTab === "downloading" ? (
                        <Download className="h-7 w-7" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-text-primary">
                      {activeTab === "downloading"
                        ? "还没有下载任务"
                        : "还没有下载记录"}
                    </h3>
                    <p className="mt-1.5 max-w-xs text-sm leading-6 text-text-secondary">
                      {activeTab === "downloading"
                        ? "在搜索结果中点击下载按钮即可开始下载歌曲。"
                        : "已完成或失败的下载任务会保留在这里。"}
                    </p>
                  </div>
                ) : (
                  filteredTasks.map((task) => (
                    <div
                      key={task.id}
                      className="group rounded-lg border border-border-subtle bg-surface p-4 shadow-sm transition-colors hover:border-border"
                    >
                      <div className="mb-2 flex items-start justify-between">
                        <div className="flex min-w-0 flex-1 items-center gap-3 pr-2">
                          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary-soft text-primary">
                            {task.musicItem.cover ? (
                              <Image
                                src={task.musicItem.cover}
                                alt={task.musicItem.title}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            ) : (
                              <Music className="h-5 w-5" aria-hidden="true" />
                            )}
                            <div className="absolute inset-0 flex items-center justify-center bg-surface-overlay text-player-on-backdrop">
                              {task.status === "completed" && (
                                <CheckCircle2
                                  className="h-5 w-5 text-success"
                                  aria-hidden="true"
                                />
                              )}
                              {(task.status === "browser-ready" ||
                                task.status === "handed-off") && (
                                <ExternalLink
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              )}
                              {task.status === "error" && (
                                <AlertCircle
                                  className="h-5 w-5 text-danger"
                                  aria-hidden="true"
                                />
                              )}
                              {task.status === "downloading" && (
                                <Loader2
                                  className="h-5 w-5 animate-spin"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-medium leading-5 text-text-primary">
                              {task.musicItem.title}
                            </h3>
                            <p className="mt-0.5 flex items-center justify-between gap-2 text-xs leading-4 text-text-secondary">
                              <span className="truncate">{task.fileName}</span>
                              <span className="shrink-0 font-medium text-primary tabular-nums">
                                {task.status === "downloading"
                                  ? task.totalBytes
                                    ? `${Math.round(task.progress)}%`
                                    : task.receivedBytes
                                      ? `${(task.receivedBytes / 1048576).toFixed(1)} MB`
                                      : "连接中"
                                  : task.status === "pending"
                                    ? "等待中"
                                    : ""}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${task.progress}%` }}
                          transition={{ duration: 0.2 }}
                          className={cn(
                            "h-full rounded-full",
                            task.status === "error"
                              ? "bg-danger"
                              : task.status === "completed"
                                ? "bg-success"
                                : task.status === "pending"
                                  ? "bg-primary/45"
                                  : "bg-primary"
                          )}
                        />
                      </div>

                      {task.notice && (
                        <p className="mt-2 text-xs leading-5 text-text-secondary">
                          {task.notice}
                        </p>
                      )}

                      {(task.status === "browser-ready" ||
                        task.status === "handed-off") &&
                        task.sourceUrl && (
                          <div className="mt-2.5">
                            <a
                              href={task.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => onBrowserHandoff(task.id)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                            >
                              <ExternalLink
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              {task.delivery === "source-page"
                                ? "前往源站下载"
                                : task.status === "handed-off"
                                  ? "再次打开音频链接"
                                  : "交给浏览器下载"}
                            </a>
                            <p className="mt-1.5 text-xs leading-5 text-text-secondary">
                              {task.delivery === "source-page"
                                ? "请在源站选择网盘下载入口，按提示保存；网页无法验证后续保存结果。"
                                : "若打开播放页面，可使用浏览器菜单另存为；是否能保存取决于源站与浏览器。"}
                            </p>
                            {task.delivery !== "source-page" && (
                              <BrowserDownloadNotice className="mt-2" />
                            )}
                          </div>
                        )}

                      {task.error && (
                        <p className="mt-2 break-words text-xs leading-5 text-danger">
                          {task.error}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                            task.status === "completed" &&
                              "bg-success-soft text-success",
                            (task.status === "browser-ready" ||
                              task.status === "handed-off" ||
                              task.status === "downloading") &&
                              "bg-primary-soft text-primary",
                            task.status === "error" &&
                              "bg-danger-soft text-danger",
                            task.status === "pending" &&
                              "bg-surface-subtle text-text-secondary"
                          )}
                        >
                          {task.status === "completed" && "已完成"}
                          {task.status === "browser-ready" && "需要浏览器处理"}
                          {task.status === "handed-off" && "已交给浏览器处理"}
                          {task.status === "error" && "失败"}
                          {task.status === "downloading" && "下载中"}
                          {task.status === "pending" && "排队中"}
                        </span>

                        <div className="flex items-center gap-1">
                          {task.status === "error" && onRetryTask && (
                            <button
                              type="button"
                              onClick={() => onRetryTask(task.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-text-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                            >
                              <RotateCcw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              重试
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemoveTask(task.id)}
                            aria-label={`删除 ${task.musicItem.title} 的下载记录`}
                            title="删除记录"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-danger opacity-100 transition-colors hover:bg-danger-soft focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
