"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SelectMenu } from "../SelectMenu";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function SongBatchBar({
  count,
  busy = 0,
  supported = true,
  hasPlayerDock = true,
  onDownload,
  onClear,
  quality,
  qualityOptions,
  onQualityChange,
}: {
  count: number;
  busy?: number;
  supported?: boolean;
  hasPlayerDock?: boolean;
  onDownload: () => void;
  onClear: () => void;
  quality?: string;
  qualityOptions?: Array<{ value: string; label: string }>;
  onQualityChange?: (value: string) => void;
}) {
  const mounted = useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot
  );

  const onClearRef = useRef(onClear);

  useEffect(() => {
    onClearRef.current = onClear;
  }, [onClear]);

  const hasSelection = count > 0;

  useEffect(() => {
    if (!hasSelection) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (
        document.querySelector(
          '[aria-modal="true"], [role="dialog"], [role="alertdialog"], dialog[open], .ant-select-dropdown:not(.ant-select-dropdown-hidden)'
        )
      ) {
        return;
      }
      event.preventDefault();
      onClearRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasSelection]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {count > 0 ? (
        <motion.div
          role="region"
          aria-label="批量操作栏"
          initial={{ y: 36, opacity: 0, scale: 0.97 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 36, opacity: 0, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.9 }}
          className={cn(
            "pointer-events-none fixed inset-x-3 z-40 flex justify-center",
            hasPlayerDock
              ? "bottom-[calc(env(safe-area-inset-bottom)+76px)] sm:bottom-[calc(env(safe-area-inset-bottom)+88px)]"
              : "bottom-[max(16px,env(safe-area-inset-bottom))]"
          )}
        >
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-border-dock bg-surface-dock px-3.5 py-2 text-text-primary shadow-dock backdrop-blur-2xl sm:gap-4 sm:rounded-full sm:px-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary sm:text-sm">
              <span>已选择</span>
              <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary tabular-nums">
                {count}
              </span>
              <span>首</span>
            </span>

            {qualityOptions && onQualityChange ? (
              <SelectMenu
                label="批量下载默认音质"
                value={quality ?? "default"}
                options={qualityOptions}
                onChange={onQualityChange}
                disabled={busy > 0}
              />
            ) : null}

            <button
              type="button"
              onClick={onDownload}
              disabled={busy > 0 || !supported}
              aria-label={
                supported
                  ? `批量下载所选 ${count} 首歌曲`
                  : "当前渠道仅支持逐首下载"
              }
              title={
                supported
                  ? "批量下载所选歌曲"
                  : "当前渠道需逐首下载，可使用客户端进行批量下载"
              }
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-55 sm:h-9 sm:px-4 sm:text-sm"
            >
              {busy > 0 ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span className="tabular-nums">剩余 {busy} 首…</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{supported ? "批量下载" : "仅支持逐首下载"}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClear}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title="取消选择"
              aria-label="取消选择"
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
