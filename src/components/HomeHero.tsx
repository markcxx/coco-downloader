import type { ReactNode } from "react";
import { Music } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HomeHeroProps {
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  search: ReactNode;
  chips?: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function HomeHero({
  title = "CoCo Downloader",
  subtitle = "选择渠道搜索歌曲，支持试听、单曲与批量下载。渠道可用性以实际返回为准。",
  icon,
  search,
  chips,
  footer,
  className,
}: HomeHeroProps) {
  return (
    <header
      className={cn(
        "mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-1 py-8 text-center sm:py-12",
        className
      )}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary shadow-sm">
        {icon ?? <Music className="h-8 w-8" aria-hidden="true" />}
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mx-auto max-w-xl text-sm leading-6 text-text-secondary">
            {subtitle}
          </p>
        ) : null}
      </div>

      <div className="w-full">{search}</div>

      {chips ? <div className="w-full">{chips}</div> : null}

      {footer ? (
        <div className="w-full space-y-2 text-sm text-text-secondary">
          {footer}
        </div>
      ) : null}
    </header>
  );
}
