"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import {
  MUSIC_PLATFORMS,
  getMusicChannel,
  getMusicPlatform,
  type MusicChannel,
} from "@/lib/music-channels";
import { cn } from "@/lib/utils";
import { Sheet } from "./ui/Sheet";
import { StatusBadge, type ChannelStatus } from "./ui/StatusBadge";

export type ChannelAvailability = {
  status: ChannelStatus;
  note?: string;
};

export type ChannelSelectHandle = {
  open: () => void;
  focus: () => void;
};

export interface ChannelSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  getAvailability?: (channelId: string) => ChannelAvailability;
  size?: "default" | "compact";
}

function useIsMobileViewport() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 640px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isMobile;
}

export const ChannelSelect = forwardRef<ChannelSelectHandle, ChannelSelectProps>(
  function ChannelSelect(
    {
      value,
      onChange,
      disabled = false,
      getAvailability,
      size = "default",
    },
    ref
  ) {
  const activePlatform = getMusicPlatform(value);
  const activeChannel = getMusicChannel(value);

  const [open, setOpen] = useState(false);
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>(
    activePlatform?.id || MUSIC_PLATFORMS[0]?.id || "netease"
  );
  const [placement, setPlacement] = useState({
    above: false,
    alignRight: false,
    maxHeight: 420,
  });

  const isMobile = useIsMobileViewport();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const platformListRef = useRef<HTMLDivElement>(null);
  const channelListRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const currentPlatform =
    MUSIC_PLATFORMS.find((item) => item.id === selectedPlatformId) ||
    activePlatform ||
    MUSIC_PLATFORMS[0];

  const closeAndReturnFocus = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!open || isMobile) return;

    const handlePointerDown = (event: Event) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeAndReturnFocus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isMobile, closeAndReturnFocus]);

  const openPopover = useCallback(() => {
    if (disabled) return;
    const targetPlatformId =
      activePlatform?.id || MUSIC_PLATFORMS[0]?.id || "netease";
    setSelectedPlatformId(targetPlatformId);

    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom - 20;
      const above = rect.top - 20;
      const useAbove = below < 300 && above > below;
      const alignRight = window.innerWidth - rect.left < 520 && rect.right > 520;
      setPlacement({
        above: useAbove,
        alignRight,
        maxHeight: Math.max(220, Math.min(440, useAbove ? above : below)),
      });
    }
    setOpen(true);
  }, [disabled, activePlatform?.id]);

  useImperativeHandle(
    ref,
    () => ({
      open: () => {
        triggerRef.current?.focus();
        openPopover();
      },
      focus: () => {
        triggerRef.current?.focus();
      },
    }),
    [openPopover]
  );

  const openMenu = () => {
    if (disabled) return;
    if (!open) {
      openPopover();
    } else {
      setOpen(false);
    }
  };

  const handleSelectChannel = (channel: MusicChannel) => {
    const availability = getAvailability?.(channel.id);
    if (availability?.status === "offline") return;
    onChange(channel.id);
    closeAndReturnFocus();
  };

  const moveListFocus = (
    event: React.KeyboardEvent,
    container: HTMLElement | null,
    selector: string
  ) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = Array.from(
      container?.querySelectorAll<HTMLButtonElement>(selector) || []
    ).filter((btn) => !btn.disabled);
    if (!buttons.length) return;
    const currentIndex = buttons.indexOf(
      document.activeElement as HTMLButtonElement
    );
    const step = event.key === "ArrowDown" ? 1 : -1;
    const nextButton =
      buttons[(currentIndex + step + buttons.length) % buttons.length];
    nextButton?.focus();
    const nextPlatformId = nextButton?.dataset.platformId;
    if (nextPlatformId) {
      setSelectedPlatformId(nextPlatformId);
    }
  };

  const triggerText =
    activePlatform && activeChannel
      ? `${activePlatform.name} · ${activeChannel.name}`
      : activePlatform?.name || "选择渠道";

  const renderChannelCards = (channels: MusicChannel[], unavailableReason?: string) => (
    <div className="space-y-2">
      {channels.map((channel) => {
        const availability = getAvailability?.(channel.id);
        const isOffline = availability?.status === "offline";
        const isSelected = value === channel.id;

        return (
          <button
            key={channel.id}
            type="button"
            role="menuitemradio"
            aria-checked={isSelected}
            aria-disabled={isOffline || undefined}
            disabled={isOffline}
            data-channel-item
            onClick={() => handleSelectChannel(channel)}
            className={cn(
              "block w-full rounded-xl border px-3.5 py-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              isOffline
                ? "cursor-not-allowed border-border-hairline bg-surface-subtle/60 opacity-65"
                : isSelected
                  ? "cursor-pointer border-primary/40 bg-primary-soft/55 shadow-sm"
                  : "cursor-pointer border-border-hairline bg-surface-card hover:border-border hover:bg-surface-card-hover"
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-semibold text-text-primary">
                  {channel.name}
                </span>
                {availability ? (
                  <StatusBadge
                    status={availability.status}
                    title={availability.note}
                  />
                ) : null}
              </span>
              {isSelected ? (
                <Check
                  className="h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              ) : null}
            </span>

            {channel.badges.length > 0 ? (
              <span className="mt-1.5 flex flex-wrap gap-1.5">
                {channel.badges.map((badge) => (
                  <span
                    key={badge}
                    className="rounded-xs bg-primary-soft px-1.5 py-0.5 text-[11px] font-medium text-primary"
                  >
                    {badge}
                  </span>
                ))}
              </span>
            ) : null}

            <span className="mt-1.5 block text-xs leading-5 text-text-secondary">
              {channel.description}
            </span>

            {isOffline ? (
              <span className="mt-1.5 block text-xs font-medium leading-5 text-danger">
                {availability.note || "该渠道当前已下线，暂不可用。"}
              </span>
            ) : availability?.note ? (
              <span className="mt-1 block text-xs leading-5 text-warning">
                {availability.note}
              </span>
            ) : null}
          </button>
        );
      })}

      {unavailableReason ? (
        <p className="rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-4 text-xs leading-5 text-text-secondary">
          {unavailableReason}
        </p>
      ) : null}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative shrink-0",
        size === "compact" ? "min-w-[148px] sm:max-w-[220px]" : "min-w-[172px] sm:max-w-[240px]"
      )}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        title={triggerText}
        aria-label={`选择音乐平台与搜索渠道，当前为${triggerText}`}
        aria-haspopup={isMobile ? "dialog" : "menu"}
        aria-expanded={open}
        aria-controls={open && !isMobile ? popoverId : undefined}
        onClick={openMenu}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !isMobile) {
            event.preventDefault();
            if (!open) openMenu();
            requestAnimationFrame(() => {
              const activeBtn =
                platformListRef.current?.querySelector<HTMLButtonElement>(
                  `[data-platform-id="${activePlatform?.id || MUSIC_PLATFORMS[0]?.id}"]`
                ) ||
                platformListRef.current?.querySelector<HTMLButtonElement>(
                  "[data-platform-id]"
                );
              activeBtn?.focus();
            });
          }
        }}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-surface-subtle text-left text-sm font-medium text-text-primary transition-colors outline-none hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-wait disabled:opacity-60",
          size === "compact" ? "h-9 px-3" : "h-12 px-3.5",
          open ? "border-primary/50" : "border-border-hairline"
        )}
      >
        <span className="truncate">{triggerText}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-text-muted transition-transform duration-150",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {/* Desktop click-driven two-column popover */}
      {open && !isMobile ? (
        <div
          id={popoverId}
          role="dialog"
          aria-label="选择音乐平台与搜索渠道"
          style={{ maxHeight: placement.maxHeight }}
          className={cn(
            "absolute z-50 flex w-[min(540px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border-dock bg-surface-panel shadow-panel backdrop-blur-2xl",
            placement.above ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]",
            placement.alignRight ? "right-0" : "left-0"
          )}
        >
          {/* Left column: platforms */}
          <div
            ref={platformListRef}
            role="menu"
            aria-label="音乐平台"
            onKeyDown={(event) => {
              moveListFocus(event, platformListRef.current, "[data-platform-id]");
              if (event.key === "ArrowRight") {
                event.preventDefault();
                channelListRef.current
                  ?.querySelector<HTMLButtonElement>(
                    "[data-channel-item]:not([disabled])"
                  )
                  ?.focus();
              }
            }}
            className="w-36 shrink-0 space-y-1 overflow-y-auto border-r border-border-hairline bg-surface-subtle/60 p-2"
          >
            {MUSIC_PLATFORMS.map((platform) => {
              const isCurrent = platform.id === currentPlatform?.id;
              return (
                <button
                  key={platform.id}
                  type="button"
                  role="menuitem"
                  data-platform-id={platform.id}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => setSelectedPlatformId(platform.id)}
                  className={cn(
                    "flex min-h-10 w-full cursor-pointer items-center justify-between gap-1 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                    isCurrent
                      ? "bg-primary-soft text-primary"
                      : "text-text-primary hover:bg-surface-hover"
                  )}
                >
                  <span className="truncate">{platform.name}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* Right column: channels */}
          <div
            ref={channelListRef}
            role="menu"
            aria-label={`${currentPlatform?.name || ""}搜索渠道`}
            onKeyDown={(event) => {
              moveListFocus(event, channelListRef.current, "[data-channel-item]");
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                platformListRef.current
                  ?.querySelector<HTMLButtonElement>(
                    `[data-platform-id="${currentPlatform?.id}"]`
                  )
                  ?.focus();
              }
            }}
            className="min-w-0 flex-1 overflow-y-auto p-2.5"
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-text-muted">
                {currentPlatform?.name} · 选择渠道
              </span>
              <span className="text-[11px] text-text-muted">
                {currentPlatform?.channels.length || 0} 个渠道
              </span>
            </div>
            {currentPlatform
              ? renderChannelCards(
                  currentPlatform.channels,
                  currentPlatform.unavailableReason
                )
              : null}
          </div>
        </div>
      ) : null}

      {/* Mobile bottom sheet */}
      {isMobile ? (
        <Sheet
          open={open}
          onClose={closeAndReturnFocus}
          title="选择音乐平台与渠道"
          description="切换不同平台与音源渠道以获得最佳搜索结果"
          closeLabel="关闭渠道选择"
        >
          <div className="space-y-4">
            <div
              role="tablist"
              aria-label="音乐平台"
              className="provider-menu-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
            >
              {MUSIC_PLATFORMS.map((platform) => {
                const isCurrent = platform.id === currentPlatform?.id;
                return (
                  <button
                    key={platform.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    onClick={() => setSelectedPlatformId(platform.id)}
                    className={cn(
                      "shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                      isCurrent
                        ? "border-primary bg-primary text-on-primary"
                        : "border-border-subtle bg-surface-subtle text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                    )}
                  >
                    {platform.name}
                  </button>
                );
              })}
            </div>

            {currentPlatform
              ? renderChannelCards(
                  currentPlatform.channels,
                  currentPlatform.unavailableReason
                )
              : null}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
});
