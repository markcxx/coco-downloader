"use client";

import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type FocusEventHandler,
  type KeyboardEvent,
  type KeyboardEventHandler,
  type Ref,
} from "react";
import { History, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function useSearchHistoryFocus() {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focused) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (inputRef.current?.contains(target) || chipsRef.current?.contains(target)) {
        return;
      }
      setFocused(false);
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [focused]);

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && (inputRef.current?.contains(next) || chipsRef.current?.contains(next))) {
      return;
    }
    setFocused(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    setFocused(false);
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.blur();
    }
  };

  return {
    focused,
    setFocused,
    inputRef,
    chipsRef,
    handleBlur,
    handleKeyDown,
  };
}

export interface SearchHistoryChipsProps {
  history: string[];
  onSelect: (term: string) => void;
  onRemove: (term: string) => void;
  busy?: boolean;
  maxItems?: number;
  containerRef?: Ref<HTMLDivElement>;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
  className?: string;
}

export function SearchHistoryChips({
  history,
  onSelect,
  onRemove,
  busy = false,
  maxItems = 6,
  containerRef,
  onBlur,
  onKeyDown,
  className,
}: SearchHistoryChipsProps) {
  if (history.length === 0) return null;

  return (
    <div
      ref={containerRef}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      role="group"
      aria-label="搜索历史"
      className={cn("flex flex-wrap items-center gap-2 text-xs", className)}
    >
      <span className="inline-flex items-center gap-1 font-medium text-text-muted">
        <History className="h-3.5 w-3.5" aria-hidden="true" />
        搜索历史
      </span>
      {history.slice(0, maxItems).map((term) => (
        <div
          key={term}
          className="inline-flex max-w-full items-center rounded-full border border-border-subtle bg-surface-subtle text-text-primary transition-colors hover:border-border hover:bg-surface-hover"
        >
          <button
            type="button"
            disabled={busy}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(term)}
            className="max-w-[200px] cursor-pointer truncate py-1.5 pl-3 pr-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
          >
            {term}
          </button>
          <button
            type="button"
            aria-label={`删除搜索历史：${term}`}
            title="删除搜索历史"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onRemove(term)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
