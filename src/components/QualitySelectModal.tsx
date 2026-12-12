"use client";

import { useEffect, useId, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, Music2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getFocusableElements, handleFocusTrapKeyDown } from "./ui/focus-utils";

type QualityOption = {
  value: string;
  label: string;
  quality: string;
  format: string;
};

interface QualitySelectModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  options: QualityOption[];
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function QualitySelectModal({
  isOpen,
  title,
  description,
  options,
  value,
  onChange,
  onClose,
  onConfirm,
}: QualitySelectModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => {
      const focusable = getFocusableElements(panelRef.current);
      (focusable[0] ?? panelRef.current)?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      handleFocusTrapKeyDown(event, panelRef.current);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-surface-overlay backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            tabIndex={-1}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 34, mass: 0.85 }}
            onClick={(event) => event.stopPropagation()}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-border-dock bg-surface-panel shadow-panel backdrop-blur-2xl outline-none"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border-hairline px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft/80 text-primary"
                >
                  <Music2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2
                    id={titleId}
                    className="truncate text-base font-semibold leading-6 text-text-primary"
                  >
                    {title}
                  </h2>
                  <p
                    id={descriptionId}
                    className="mt-0.5 truncate text-xs leading-4 text-text-muted"
                  >
                    {description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭音质选择"
                title="关闭"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 py-4">
              <div
                role="radiogroup"
                aria-label="可选音质列表"
                className="grid gap-2"
              >
                {options.map((option) => {
                  const active = option.value === value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChange(option.value)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                        active
                          ? "border-primary/45 bg-primary-soft/50 text-primary shadow-sm"
                          : "border-border-hairline bg-surface-card text-text-primary hover:border-border hover:bg-surface-card-hover"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold leading-5">
                          {option.label}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] uppercase tracking-wide text-text-muted">
                          {option.quality} · {option.format}
                        </div>
                      </div>
                      <div
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          active
                            ? "border-primary bg-primary text-on-primary"
                            : "border-border-strong text-transparent"
                        )}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border-hairline px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] leading-4 text-text-muted">
                实际格式和音质以渠道返回文件为准。
              </p>
              <button
                type="button"
                onClick={onConfirm}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-sm font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                开始下载
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
