"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Loader2, Trash2 } from "lucide-react";
import { SelectMenu } from "../SelectMenu";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function SongBatchBar({
  count,
  busy = 0,
  supported = true,
  onDownload,
  onClear,
  quality,
  qualityOptions,
  onQualityChange,
}: {
  count: number;
  busy?: number;
  supported?: boolean;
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
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed bottom-24 left-0 right-0 z-40 flex justify-center px-3"
        >
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-border bg-surface-elevated/95 px-4 py-2.5 text-text-primary shadow-lg backdrop-blur-xl sm:gap-5 sm:rounded-full sm:px-5">
            <span className="text-sm font-medium">
              已选择 <span className="font-bold text-primary">{count}</span> 首歌曲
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
              className="flex cursor-pointer items-center gap-2 rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-55"
            >
              {busy > 0 ? (
                <>
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  <span>剩余 {busy} 首…</span>
                </>
              ) : (
                <>
                  <Download size={16} aria-hidden="true" />
                  <span>{supported ? "批量下载" : "仅支持逐首下载"}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClear}
              className="cursor-pointer rounded-full p-2 text-text-secondary transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title="取消选择"
              aria-label="取消选择"
            >
              <Trash2 size={17} aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
