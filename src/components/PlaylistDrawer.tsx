"use client";

import Image from "next/image";
import { Disc3, Pause, Play, Trash2 } from "lucide-react";
import { getMusicChannel } from "@/lib/music-channels";
import { cn } from "@/lib/utils";
import type { MusicItem } from "@/types/music";
import { Panel } from "./ui/Panel";

export interface PlaylistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: MusicItem[];
  onPlayQueue: (songs: MusicItem[]) => void;
  onPlay: (item: MusicItem) => void;
  onRemove: (item: MusicItem) => void;
  activeMusic?: MusicItem | null;
  playing?: boolean;
}

export function PlaylistDrawer({
  isOpen,
  onClose,
  items,
  onPlay,
  onPlayQueue,
  onRemove,
  activeMusic = null,
  playing = false,
}: PlaylistDrawerProps) {
  const firstPlayable = items.find(
    (item) => getMusicChannel(item.provider)?.preview !== false
  );

  const headerAction =
    items.length > 0 ? (
      <button
        type="button"
        disabled={!firstPlayable}
        onClick={() => onPlayQueue(items)}
        aria-label="播放歌单全部歌曲"
        className="cursor-pointer rounded-md px-1 py-0.5 text-[13px] font-medium text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-40"
      >
        播放全部
      </button>
    ) : undefined;

  return (
    <Panel
      open={isOpen}
      onClose={onClose}
      title="我的歌单"
      meta={items.length > 0 ? `${items.length} 首` : undefined}
      headerAction={headerAction}
      closeLabel="关闭歌单"
    >
      {items.length === 0 ? (
        <div className="flex h-full min-h-[240px] items-center justify-center text-center">
          <p className="text-[13px] text-text-muted">歌单还是空的</p>
        </div>
      ) : (
        <div className="space-y-1" role="list" aria-label="歌单歌曲列表">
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
                className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface-subtle"
              >
                {/* 40px cover with 4px radius */}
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
                  className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-[4px] bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default"
                >
                  {item.cover ? (
                    <Image
                      src={item.cover}
                      alt={item.title}
                      fill
                      sizes="40px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-text-muted">
                      <Disc3 className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}
                </button>

                {/* Title, artist & active equalizer */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <button
                      type="button"
                      disabled={previewDisabled}
                      onClick={() => onPlay(item)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default"
                    >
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
                          "truncate text-[14px] font-medium leading-5",
                          isActive ? "text-primary" : "text-text-primary"
                        )}
                      >
                        {item.title}
                      </span>
                    </button>

                    {item.duration ? (
                      <span className="shrink-0 text-[12px] leading-4 text-text-muted tabular-nums">
                        {item.duration}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p
                      title={item.artist || "未知歌手"}
                      className="min-w-0 flex-1 truncate text-[13px] leading-[18px] text-text-muted"
                    >
                      {item.artist || "未知歌手"}
                    </p>

                    <div className="coco-row-actions flex shrink-0 items-center gap-1 transition-opacity duration-150">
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
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        >
                          {isActive && playing ? (
                            <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          ) : (
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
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
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
