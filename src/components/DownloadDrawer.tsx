"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Inbox,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DownloadTaskCard, formatBytes } from "@/components/download/DownloadTaskCard";
import { Panel } from "@/components/ui/Panel";
import { isActiveDownload, isDownloadHistory } from "@/lib/download-history";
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

type DownloadTab = "downloading" | "completed" | "failed";

type TaskDateGroup = {
  label: "今天" | "昨天" | "更早";
  items: DownloadTask[];
};

function groupTasksByDate(tasks: DownloadTask[]): TaskDateGroup[] {
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const yesterdayStart = todayStart - 86_400_000;

  const today: DownloadTask[] = [];
  const yesterday: DownloadTask[] = [];
  const earlier: DownloadTask[] = [];

  for (const task of tasks) {
    if (task.startTime >= todayStart) {
      today.push(task);
    } else if (task.startTime >= yesterdayStart) {
      yesterday.push(task);
    } else {
      earlier.push(task);
    }
  }

  const groups: TaskDateGroup[] = [];
  if (today.length > 0) groups.push({ label: "今天", items: today });
  if (yesterday.length > 0) groups.push({ label: "昨天", items: yesterday });
  if (earlier.length > 0) groups.push({ label: "更早", items: earlier });
  return groups;
}

function getAggregateProgress(tasks: DownloadTask[]) {
  const transferTasks = tasks.filter(
    (task) => task.status === "downloading" || task.status === "pending"
  );
  if (transferTasks.length === 0) return null;

  const knownByteTasks = transferTasks.filter(
    (task) => typeof task.totalBytes === "number" && task.totalBytes > 0
  );
  const receivedSum = knownByteTasks.reduce(
    (sum, task) => sum + (task.receivedBytes ?? 0),
    0
  );
  const totalSum = knownByteTasks.reduce(
    (sum, task) => sum + (task.totalBytes ?? 0),
    0
  );

  const percent =
    totalSum > 0 && knownByteTasks.length === transferTasks.length
      ? Math.min(100, Math.round((receivedSum / totalSum) * 100))
      : Math.round(
          transferTasks.reduce(
            (sum, task) => sum + (Number.isFinite(task.progress) ? task.progress : 0),
            0
          ) / transferTasks.length
        );

  const sizeLabel =
    totalSum > 0
      ? `${formatBytes(receivedSum)} / ${formatBytes(totalSum)}`
      : receivedSum > 0
        ? formatBytes(receivedSum)
        : undefined;

  return {
    count: transferTasks.length,
    percent: Math.max(0, Math.min(100, percent)),
    sizeLabel,
  };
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
  const [activeTab, setActiveTab] = useState<DownloadTab>("downloading");

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.status === "downloading" && b.status !== "downloading") return -1;
    if (a.status !== "downloading" && b.status === "downloading") return 1;
    return b.startTime - a.startTime;
  });

  const activeTasks = sortedTasks.filter(isActiveDownload);
  const historyTasks = sortedTasks.filter(isDownloadHistory);
  const failedTasks = sortedTasks.filter((task) => task.status === "error");
  const completedOnlyCount = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const activeCount = activeTasks.length;
  const historyCount = historyTasks.length;
  const failedCount = failedTasks.length;
  const hasHistory = historyCount > 0;

  const filteredTasks =
    activeTab === "downloading"
      ? activeTasks
      : activeTab === "failed"
        ? failedTasks
        : historyTasks;

  const aggregate = getAggregateProgress(tasks);
  const showDateGroups = activeTab !== "downloading";
  const groupedTasks = showDateGroups ? groupTasksByDate(filteredTasks) : [];

  const handleRetryAllFailed = () => {
    if (!onRetryTask) return;
    for (const task of failedTasks) {
      onRetryTask(task.id);
    }
  };

  const footerContent =
    hasHistory || (failedCount > 0 && onRetryTask) ? (
      <div className="flex items-center justify-between gap-2.5">
        {hasHistory ? (
          <button
            type="button"
            onClick={onClearCompleted}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            清除已完成
          </button>
        ) : (
          <span />
        )}

        {failedCount > 0 && onRetryTask ? (
          <button
            type="button"
            onClick={handleRetryAllFailed}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            全部重试 ({failedCount})
          </button>
        ) : null}
      </div>
    ) : undefined;

  return (
    <Panel
      open={isOpen}
      onClose={onClose}
      title="下载中心"
      subtitle={`进行中 ${activeCount} · 已完成 ${completedOnlyCount} · 失败 ${failedCount}`}
      icon={<Download className="h-5 w-5" />}
      closeLabel="关闭下载中心"
      scrollableBody={false}
      footer={footerContent}
    >
      {/* Pinned segmented tabs & aggregate progress */}
      <div className="shrink-0 space-y-3 border-b border-border-hairline px-5 py-3.5">
        <div
          role="tablist"
          aria-label="下载任务分类"
          className="grid grid-cols-3 gap-1 rounded-xl bg-surface-subtle p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "downloading"}
            onClick={() => setActiveTab("downloading")}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              activeTab === "downloading"
                ? "bg-surface-card text-text-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            进行中
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums",
                activeTab === "downloading"
                  ? "bg-primary-soft text-primary"
                  : "bg-surface-hover text-text-muted"
              )}
            >
              {activeCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "completed"}
            onClick={() => setActiveTab("completed")}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              activeTab === "completed"
                ? "bg-surface-card text-text-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            历史记录
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums",
                activeTab === "completed"
                  ? "bg-primary-soft text-primary"
                  : "bg-surface-hover text-text-muted"
              )}
            >
              {historyCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "failed"}
            onClick={() => setActiveTab("failed")}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              activeTab === "failed"
                ? "bg-surface-card text-text-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            失败
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums",
                activeTab === "failed"
                  ? failedCount > 0
                    ? "bg-danger-soft text-danger"
                    : "bg-primary-soft text-primary"
                  : failedCount > 0
                    ? "bg-danger-soft/80 text-danger"
                    : "bg-surface-hover text-text-muted"
              )}
            >
              {failedCount}
            </span>
          </button>
        </div>

        {/* Aggregate progress summary when active downloads exist */}
        {aggregate ? (
          <div className="rounded-xl border border-border-hairline bg-surface-card/90 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-text-primary">
                总进度 · {aggregate.count} 个任务
              </span>
              <div className="flex items-center gap-2 tabular-nums">
                {aggregate.sizeLabel ? (
                  <span className="text-[11px] text-text-muted">
                    {aggregate.sizeLabel}
                  </span>
                ) : null}
                <span className="font-semibold text-primary">
                  {aggregate.percent}%
                </span>
              </div>
            </div>
            <div
              role="progressbar"
              aria-label="总下载进度"
              aria-valuenow={aggregate.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-hover"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${Math.max(3, aggregate.percent)}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Scrollable task list */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {filteredTasks.length === 0 ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center px-4 py-10 text-center">
            <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-border-hairline bg-surface-subtle text-text-muted shadow-sm">
              {activeTab === "downloading" ? (
                <Download className="h-7 w-7 text-primary/80" aria-hidden="true" />
              ) : activeTab === "failed" ? (
                <CheckCircle2 className="h-7 w-7 text-success/80" aria-hidden="true" />
              ) : (
                <Inbox className="h-7 w-7 text-text-muted" aria-hidden="true" />
              )}
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-border-hairline bg-surface-card text-primary shadow-sm"
              >
                {activeTab === "failed" ? (
                  <Sparkles className="h-3 w-3 text-success" />
                ) : activeTab === "downloading" ? (
                  <Sparkles className="h-3 w-3 text-primary" />
                ) : (
                  <AlertCircle className="h-3 w-3 text-text-muted" />
                )}
              </span>
            </div>

            <h3 className="text-sm font-semibold text-text-primary">
              {activeTab === "downloading"
                ? "暂无进行中的下载"
                : activeTab === "failed"
                  ? "没有失败的下载任务"
                  : "还没有下载历史"}
            </h3>
            <p className="mt-1.5 max-w-[260px] text-xs leading-5 text-text-secondary">
              {activeTab === "downloading"
                ? "在搜索结果列表或底部播放坞中点击下载按钮，即可开始下载歌曲。"
                : activeTab === "failed"
                  ? "当前所有下载任务状态良好，若出现异常可在此快速重试。"
                  : "已完成、已交给浏览器或失败的下载记录会按日期归档在这里。"}
            </p>
          </div>
        ) : showDateGroups ? (
          <div className="space-y-5">
            {groupedTasks.map((group) => (
              <section key={group.label} aria-label={`${group.label}的下载记录`}>
                <div className="mb-2.5 flex items-center justify-between px-0.5">
                  <h3 className="text-xs font-semibold tracking-wide text-text-muted">
                    {group.label}
                  </h3>
                  <span className="text-[11px] text-text-muted tabular-nums">
                    {group.items.length} 项
                  </span>
                </div>
                <div className="space-y-2.5">
                  {group.items.map((task) => (
                    <DownloadTaskCard
                      key={task.id}
                      task={task}
                      onBrowserHandoff={onBrowserHandoff}
                      onRemoveTask={onRemoveTask}
                      onRetryTask={onRetryTask}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredTasks.map((task) => (
              <DownloadTaskCard
                key={task.id}
                task={task}
                onBrowserHandoff={onBrowserHandoff}
                onRemoveTask={onRemoveTask}
                onRetryTask={onRetryTask}
              />
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
