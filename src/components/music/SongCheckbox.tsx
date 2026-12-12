"use client";

import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export function SongCheckbox({
  checked,
  mixed = false,
  onChange,
  label,
}: {
  checked: boolean;
  mixed?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-label={label}
      aria-checked={mixed ? "mixed" : checked}
      onClick={(event) => {
        event.stopPropagation();
        onChange();
      }}
      className={cn(
        "flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-xs border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
        checked || mixed
          ? "border-primary bg-primary text-on-primary"
          : "border-border-strong bg-surface text-transparent hover:border-primary"
      )}
    >
      {mixed ? (
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      ) : checked ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : null}
    </button>
  );
}
