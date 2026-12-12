"use client";

import { AlertCircle, ArrowLeftRight, RotateCcw, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/Button";
import { EmptyState } from "./ui/EmptyState";
import { SongListSkeleton } from "./ui/Skeleton";

export type SearchStatusState = "loading" | "empty" | "error" | "idle";

export interface SearchStatusProps {
  state: SearchStatusState;
  message?: string;
  onRetry?: () => void;
  onSwitchChannel?: () => void;
  skeletonCount?: number;
  className?: string;
}

export function SearchStatus({
  state,
  message,
  onRetry,
  onSwitchChannel,
  skeletonCount = 8,
  className,
}: SearchStatusProps) {
  if (state === "idle") return null;

  if (state === "loading") {
    return <SongListSkeleton count={skeletonCount} className={className} />;
  }

  if (state === "empty") {
    return (
      <EmptyState
        icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
        title="未找到相关歌曲"
        description={
          message || "请尝试更换关键词，或切换到其他音乐渠道重新搜索。"
        }
        action={
          onSwitchChannel ? (
            <Button
              variant="secondary"
              size="md"
              pill
              onClick={onSwitchChannel}
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              切换渠道
            </Button>
          ) : undefined
        }
        className={cn(
          "rounded-xl border border-border-subtle bg-surface",
          className
        )}
      />
    );
  }

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start justify-between gap-4 rounded-xl border border-danger/30 bg-danger-soft/50 p-5 sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-text-primary">搜索失败</h3>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            {message || "渠道请求未能完成，请重试或切换其他搜索渠道。"}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {onRetry ? (
          <Button variant="primary" size="sm" pill onClick={onRetry}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            重试
          </Button>
        ) : null}
        {onSwitchChannel ? (
          <Button variant="secondary" size="sm" pill onClick={onSwitchChannel}>
            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
            切换渠道
          </Button>
        ) : null}
      </div>
    </div>
  );
}
