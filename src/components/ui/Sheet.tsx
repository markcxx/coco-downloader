"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";
import { getFocusableElements, handleFocusTrapKeyDown } from "./focus-utils";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  side?: "right" | "left";
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  closeLabel?: string;
  children: React.ReactNode;
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  side = "right",
  headerAction,
  footer,
  className,
  bodyClassName,
  closeLabel = "关闭面板",
  children,
}: SheetProps) {
  const mounted = React.useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot
  );
  const panelRef = React.useRef<HTMLDivElement>(null);
  const onCloseRef = React.useRef(onClose);
  const titleId = React.useId();
  const descriptionId = React.useId();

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

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-stretch sm:p-3">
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
            aria-describedby={description ? descriptionId : undefined}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.985 }}
            transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.9 }}
            className={cn(
              "relative z-10 flex w-full flex-col overflow-hidden bg-surface-panel text-text-primary shadow-panel backdrop-blur-2xl outline-none",
              "max-h-[88dvh] rounded-t-[20px] border-t border-border-dock",
              "sm:h-full sm:max-h-none sm:max-w-[424px] sm:rounded-2xl sm:border sm:border-border-dock",
              side === "right" ? "sm:ml-auto" : "sm:mr-auto",
              className
            )}
          >
            {/* Mobile grab indicator */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-border-strong/70" />
            </div>

            <div className="flex items-start justify-between gap-3 border-b border-border-hairline px-5 py-4">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="truncate text-lg font-semibold leading-6 text-text-primary sm:text-xl"
                >
                  {title}
                </h2>
                {description ? (
                  <p
                    id={descriptionId}
                    className="mt-1 text-xs leading-5 text-text-secondary sm:text-sm"
                  >
                    {description}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {headerAction}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={closeLabel}
                  onClick={onClose}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-4", bodyClassName)}>
              {children}
            </div>

            {footer ? (
              <div className="border-t border-border-hairline px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
