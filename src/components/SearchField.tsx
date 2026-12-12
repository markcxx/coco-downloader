"use client";

import type {
  FocusEventHandler,
  FormEventHandler,
  KeyboardEventHandler,
  ReactNode,
  Ref,
} from "react";
import { ArrowRight, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./search-field.module.css";

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  placeholder: string;
  label: string;
  submitLabel?: string;
  busy?: boolean;
  compact?: boolean;
  size?: "hero" | "compact";
  prefix?: ReactNode;
  icon?: ReactNode;
  className?: string;
  inputRef?: Ref<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
}

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder,
  label,
  submitLabel = "搜索",
  busy = false,
  compact = false,
  size,
  prefix,
  icon,
  className,
  inputRef,
  onFocus,
  onBlur,
  onKeyDown,
}: SearchFieldProps) {
  const isCompact = size ? size === "compact" : compact;

  return (
    <form
      className={cn(
        styles.form,
        isCompact ? styles.compact : styles.hero,
        className
      )}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(event);
      }}
      aria-busy={busy}
      role="search"
      aria-label={label}
    >
      {prefix ? <div className={styles.prefix}>{prefix}</div> : null}
      <div className={styles.field}>
        <span className={styles.icon} aria-hidden="true">
          {icon || <Search size={isCompact ? 16 : 20} />}
        </span>
        <input
          ref={inputRef}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={label}
        />
        <button
          type="submit"
          disabled={busy}
          aria-label={busy ? "正在处理" : submitLabel}
        >
          {busy ? (
            <Loader2 size={17} className="animate-spin" aria-hidden="true" />
          ) : (
            <>
              <span>{submitLabel}</span>
              <ArrowRight size={isCompact ? 14 : 16} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
