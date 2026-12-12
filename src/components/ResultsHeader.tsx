import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ResultsHeaderProps {
  search: ReactNode;
  resultCount: number;
  title?: string;
  subtitle?: ReactNode;
  toolbar?: ReactNode;
  className?: string;
}

export function ResultsHeader({
  search,
  resultCount,
  title = "搜索结果",
  subtitle,
  toolbar,
  className,
}: ResultsHeaderProps) {
  return (
    <section
      aria-label="搜索栏与结果工具栏"
      className={cn(
        "sticky top-[72px] z-30 -mx-4 border-b border-border-subtle bg-surface-glass px-4 py-3 backdrop-blur-md transition-colors",
        className
      )}
    >
      <div className="mx-auto flex max-w-[1160px] flex-col gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1">{search}</div>

          <div className="flex min-w-0 shrink-0 items-center justify-between gap-3 md:justify-end">
            <div className="flex shrink-0 items-baseline gap-2">
              <h2 className="text-base font-semibold text-text-primary sm:text-lg">
                {title}
              </h2>
              <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary tabular-nums">
                {resultCount} 首
              </span>
            </div>
            {subtitle ? (
              <div className="min-w-0 truncate text-xs text-text-secondary">
                {subtitle}
              </div>
            ) : null}
          </div>
        </div>

        {toolbar ? <div className="min-w-0">{toolbar}</div> : null}
      </div>
    </section>
  );
}
