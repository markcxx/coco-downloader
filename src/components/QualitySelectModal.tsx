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
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            onClick={(event) => event.stopPropagation()}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-lg outline-none"
          >
            <div className="relative overflow-hidden p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary-soft/45 to-transparent"
              />

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭音质选择"
                title="关闭"
                className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="relative">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Music2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2
                  id={titleId}
                  className="text-xl font-bold text-text-primary"
                >
                  {title}
                </h2>
                <p
                  id={descriptionId}
                  className="mt-1.5 text-sm leading-6 text-text-secondary"
                >
                  {description}
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label="可选音质列表"
                className="relative mt-5 grid gap-2.5"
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
                        "flex cursor-pointer items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                        active
                          ? "border-primary/45 bg-primary-soft/55 text-primary shadow-sm"
                          : "border-border bg-surface text-text-primary hover:border-border-strong hover:bg-surface-subtle"
                      )}
                    >
                      <div>
                        <div className="text-sm font-semibold">
                          {option.label}
                        </div>
                        <div className="mt-0.5 text-xs uppercase tracking-wider text-text-muted">
                          {option.quality} / {option.format}
                        </div>
                      </div>
                      <div
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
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

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-text-muted">
                  实际格式和音质以渠道返回的文件为准；可用音质取决于所选渠道及歌曲。
                </p>
                <button
                  type="button"
                  onClick={onConfirm}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  开始下载
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
