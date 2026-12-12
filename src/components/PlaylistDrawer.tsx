"use client";

import Image from "next/image";
import {
  Disc3,
  ListMusic,
  Pause,
  Play,
  Sparkles,
  Trash2,
} from "lucide-react";
import { getMusicChannel } from "@/lib/music-channels";
import { cn } from "@/lib/utils";
import type { MusicItem } from "@/types/music";
import { Panel } from "./ui/Panel";

export interface PlaylistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: MusicItem[];
  onPlay: (item: MusicItem) => void;
  onRemove: (item: MusicItem) => void;
  activeMusic?: MusicItem | null;
  playing?: boolean;
}

function parseDurationSeconds(value?: string): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
  }
  const parts = trimmed.split(":").map((part) => Number(part));
  if (parts.some((part) => !Number.isFinite(part) || part < 0)) return null;
  if (parts.length === 2) {
    const total = parts[0] * 60 + parts[1];
    return total > 0 ? total : null;
  }
  if (parts.length === 3) {
    const total = parts[0] * 3600 + parts[1] * 60 + parts[2];
    return total > 0 ? total : null;
  }
  return null;
}

function formatTotalDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function PlaylistDrawer({
  isOpen,
  onClose,
  items,
  onPlay,
  onRemove,
  activeMusic = null,
  playing = false,
}: PlaylistDrawerProps) {
  const totalSeconds = items.reduce((sum, item) => {
    const secs = parseDurationSeconds(item.duration);
    return sum + (secs ?? 0);
  }, 0);

  const firstPlayable = items.find(
    (item) => getMusicChannel(item.provider)?.preview !== false
  );

  const subtitle =
    items.length === 0
      ? "还没有收藏歌曲"
      : totalSeconds > 0
        ? `共 ${items.length} 首 · 总时长 ${formatTotalDuration(totalSeconds)}`
        : `共 ${items.length} 首歌曲`;

  const headerAction =
    items.length > 0 ? (
      <button
        type="button"
        disabled={!firstPlayable}
        onClick={() => {
          if (firstPlayable) onPlay(firstPlayable);
        }}
        aria-label="播放歌单全部歌曲"
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-45"
      >
        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
        播放全部
      </button>
    ) : undefined;

  return (
    <Panel
      open={isOpen}
      onClose={onClose}
      title="我的歌单"
      subtitle={subtitle}
      icon={<ListMusic className="h-5 w-5" />}
      headerAction={headerAction}
      closeLabel="关闭歌单"
    >
      {items.length === 0 ? (
        <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-4 py-10 text-center">
          <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-border-hairline bg-surface-subtle text-primary/80 shadow-sm">
            <ListMusic className="h-7 w-7" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-border-hairline bg-surface-card text-primary shadow-sm"
            >
              <Sparkles className="h-3 w-3" />
            </span>
          </div>
          <h3 className="text-sm font-semibold text-text-primary">
            歌单还是空的
          </h3>
          <p className="mt-1.5 max-w-[260px] text-xs leading-5 text-text-secondary">
            在搜索结果或底部播放坞中点击加入歌单按钮，即可把喜欢的歌曲收藏到这里。
          </p>
        </div>
      ) : (
        <div className="space-y-2" role="list" aria-label="歌单歌曲列表">
          {items.map((item) => {
            const isActive =
              activeMusic?.id === item.id &&
              activeMusic?.provider === item.provider;
            const previewDisabled =
              getMusicChannel(item.provider)?.preview === false;

            return (
              <div
                key={JSON.stringify([item.provider, item.id])}
                role="listitem"
                className={cn(
                  "group flex items-center gap-3 rounded-2xl border p-2.5 transition-colors",
                  isActive
                    ? "border-primary/35 bg-primary-soft/45 shadow-sm"
                    : "border-border-hairline bg-surface-card hover:border-border hover:bg-surface-card-hover/70"
                )}
              >
                {/* Cover thumbnail */}
                <button
                  type="button"
                  disabled={previewDisabled}
                  onClick={() => onPlay(item)}
                  aria-label={
                    previewDisabled
                      ? `${item.title} 暂不支持试听`
                      : isActive && playing
                        ? `暂停 ${item.title}`
                        : `播放 ${item.title}`
                  }
                  className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-border-hairline bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default"
                >
                  {item.cover ? (
                    <Image
                      src={item.cover}
                      alt={item.title}
                      fill
                      sizes="44px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-primary-soft/70 text-primary">
                      <Disc3 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}

                  {!previewDisabled ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-0 flex items-center justify-center bg-surface-overlay text-player-on-backdrop transition-opacity",
                        isActive
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                      )}
                    >
                      {isActive && playing ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="ml-0.5 h-4 w-4 fill-current" />
                      )}
                    </span>
                  ) : null}
                </button>

                {/* Title, artist & active equalizer */}
                <button
                  type="button"
                  disabled={previewDisabled}
                  onClick={() => onPlay(item)}
                  className="min-w-0 flex-1 cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default"
                >
                  <span className="flex items-center gap-2">
                    {isActive ? (
                      <span
                        className="coco-eq shrink-0"
                        data-playing={playing ? "true" : "false"}
                        aria-label={playing ? "正在播放" : "已暂停"}
                      >
                        <span className="coco-eq-bar" />
                        <span className="coco-eq-bar" />
                        <span className="coco-eq-bar" />
                      </span>
                    ) : null}
                    <span
                      title={item.title}
                      className={cn(
                        "truncate text-sm font-semibold leading-5",
                        isActive ? "text-primary" : "text-text-primary"
                      )}
                    >
                      {item.title}
                    </span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-2 text-xs leading-4 text-text-secondary">
                    <span
                      title={item.artist || "未知歌手"}
                      className="min-w-0 flex-1 truncate"
                    >
                      {item.artist || "未知歌手"}
                    </span>
                    {item.duration ? (
                      <span className="shrink-0 text-[11px] text-text-muted tabular-nums">
                        {item.duration}
                      </span>
                    ) : null}
                  </span>
                </button>

                {/* Hover / touch-visible play + remove actions */}
                <div
                  className={cn(
                    "flex shrink-0 items-center gap-0.5 transition-opacity",
                    isActive
                      ? "opacity-100"
                      : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                  )}
                >
                  {!previewDisabled ? (
                    <button
                      type="button"
                      onClick={() => onPlay(item)}
                      aria-label={
                        isActive && playing
                          ? `暂停 ${item.title}`
                          : `播放 ${item.title}`
                      }
                      title={isActive && playing ? "暂停" : "播放"}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-primary-soft/75 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      {isActive && playing ? (
                        <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                      )}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onRemove(item);
                    }}
                    aria-label={`从歌单移除 ${item.title}`}
                    title="从歌单移除"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
