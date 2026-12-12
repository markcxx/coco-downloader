import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-md bg-surface-hover motion-safe:animate-pulse",
        className
      )}
      {...props}
    />
  );
}

export function SongListSkeleton({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="正在加载歌曲列表"
      className={cn("w-full space-y-2", className)}
    >
      <span className="sr-only">正在加载歌曲列表…</span>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 rounded-lg border border-border-subtle bg-surface px-3.5 py-3 sm:grid sm:grid-cols-[28px_minmax(0,2.3fr)_140px_minmax(0,1fr)_56px] sm:gap-4"
        >
          <Skeleton className="h-5 w-5 shrink-0 rounded-xs" />
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Skeleton className="h-10 w-10 shrink-0 rounded-sm" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-3/5 max-w-[220px]" />
              <Skeleton className="h-3 w-2/5 max-w-[140px]" />
            </div>
          </div>
          <div className="hidden justify-end gap-2 sm:flex">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
          <Skeleton className="hidden h-3 w-2/3 sm:block" />
          <Skeleton className="h-3 w-10 shrink-0" />
        </div>
      ))}
    </div>
  );
}
