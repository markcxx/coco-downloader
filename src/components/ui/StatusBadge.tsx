import { cn } from "@/lib/utils";

export type ChannelStatus = "available" | "unstable" | "offline";

export interface StatusBadgeProps {
  status: ChannelStatus;
  title?: string;
  className?: string;
}

const STATUS_META: Record<
  ChannelStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  available: {
    label: "可用",
    badgeClass: "bg-success-soft text-success",
    dotClass: "bg-success",
  },
  unstable: {
    label: "不稳定",
    badgeClass: "bg-warning-soft text-warning",
    dotClass: "bg-warning",
  },
  offline: {
    label: "已下线",
    badgeClass: "bg-danger-soft text-danger",
    dotClass: "bg-danger",
  },
};

export function StatusBadge({ status, title, className }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <span
      title={title}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium leading-4",
        meta.badgeClass,
        className
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  );
}
