"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getFocusableElements, handleFocusTrapKeyDown } from "./focus-utils";

export interface PanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  closeLabel?: string;
  scrollableBody?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export function Panel({
  open,
  onClose,
  title,
  subtitle,
  icon,
  headerAction,
  footer,
  closeLabel = "关闭面板",
  scrollableBody = true,
  className,
  bodyClassName,
  children,
}: PanelProps) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const onCloseRef = React.useRef(onClose);
  const titleId = React.useId();
  const subtitleId = React.useId();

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

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[100] flex items-end justify-end sm:p-3">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-surface-overlay backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={subtitle ? subtitleId : undefined}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.985 }}
            transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.9 }}
            className={cn(
              "relative z-10 flex w-full flex-col overflow-hidden bg-surface-panel text-text-primary shadow-panel backdrop-blur-2xl outline-none",
              "max-h-[88dvh] rounded-t-[20px] border-t border-border-dock",
              "sm:h-full sm:max-h-none sm:w-[424px] sm:max-w-[calc(100vw-24px)] sm:rounded-2xl sm:border sm:border-border-dock",
              className
            )}
          >
            {/* Mobile bottom-sheet grab handle */}
            <div
              className="flex shrink-0 justify-center pt-2.5 pb-1 sm:hidden"
              aria-hidden="true"
            >
              <span className="h-1 w-10 rounded-full bg-border-strong/70" />
            </div>

            {/* Panel header */}
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border-hairline px-5 py-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {icon ? (
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft/80 text-primary"
                    aria-hidden="true"
                  >
                    {icon}
                  </div>
                ) : null}
                <div className="min-w-0 flex-1">
                  <h2
                    id={titleId}
                    className="truncate text-base font-semibold leading-6 tracking-tight text-text-primary sm:text-[17px]"
                  >
                    {title}
                  </h2>
                  {subtitle ? (
                    <div
                      id={subtitleId}
                      className="mt-0.5 truncate text-xs leading-4 text-text-muted tabular-nums"
                    >
                      {subtitle}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {headerAction}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={closeLabel}
                  title="关闭"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <X className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Body */}
            {scrollableBody ? (
              <div
                className={cn(
                  "min-h-0 flex-1 overflow-y-auto px-5 py-4",
                  bodyClassName
                )}
              >
                {children}
              </div>
            ) : (
              <div
                className={cn(
                  "flex min-h-0 flex-1 flex-col overflow-hidden",
                  bodyClassName
                )}
              >
                {children}
              </div>
            )}

            {/* Sticky footer */}
            {footer ? (
              <footer className="shrink-0 border-t border-border-hairline bg-surface-panel/95 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md">
                {footer}
              </footer>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
