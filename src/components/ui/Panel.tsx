"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getFocusableElements, handleFocusTrapKeyDown } from "./focus-utils";

export interface PanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  meta?: React.ReactNode;
  headerAction?: React.ReactNode;
  closeLabel?: string;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export function Panel({
  open,
  onClose,
  title,
  meta,
  headerAction,
  closeLabel = "关闭面板",
  className,
  bodyClassName,
  children,
}: PanelProps) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const onCloseRef = React.useRef(onClose);
  const titleId = React.useId();
  const prefersReducedMotion = useReducedMotion();

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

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
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [open]);

  const duration = prefersReducedMotion ? 0 : 0.2;

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[100] flex items-end justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 bg-surface-overlay"
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
            transition={{ duration, ease: "easeOut" }}
            className={cn(
              "relative z-10 flex w-full flex-col overflow-hidden bg-surface text-text-primary shadow-side-panel outline-none",
              "max-h-[85dvh] rounded-t-2xl",
              "sm:h-full sm:max-h-none sm:w-[400px] sm:max-w-[100vw] sm:rounded-none",
              className
            )}
          >
            <header className="flex shrink-0 items-center justify-between gap-4 px-6 pt-6 pb-4">
              <div className="flex min-w-0 items-baseline gap-2.5">
                <h2
                  id={titleId}
                  className="truncate text-[18px] font-medium leading-6 text-text-primary"
                >
                  {title}
                </h2>
                {meta ? (
                  <span className="shrink-0 text-[13px] leading-5 text-text-muted tabular-nums">
                    {meta}
                  </span>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-4">
                {headerAction}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={closeLabel}
                  title="关闭"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <X className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div
              className={cn(
                "min-h-0 flex-1 overflow-y-auto px-6 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
                bodyClassName
              )}
            >
              {children}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
