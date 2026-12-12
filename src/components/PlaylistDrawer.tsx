"use client";

import Image from "next/image";
import { ListMusic, Music, Play, Trash2 } from "lucide-react";
import type { MusicItem } from "@/types/music";
import { EmptyState } from "./ui/EmptyState";
import { Sheet } from "./ui/Sheet";

interface PlaylistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: MusicItem[];
  onPlay: (item: MusicItem) => void;
  onRemove: (item: MusicItem) => void;
}

export function PlaylistDrawer({
  isOpen,
  onClose,
  items,
  onPlay,
  onRemove,
}: PlaylistDrawerProps) {
  return (
    <Sheet
      open={isOpen}
      onClose={onClose}
      title="我的歌单"
      description={items.length > 0 ? `共 ${items.length} 首歌曲` : "还没有添加歌曲"}
      closeLabel="关闭歌单"
    >
      {items.length === 0 ? (
        <EmptyState
          icon={<ListMusic className="h-7 w-7" aria-hidden="true" />}
          title="歌单是空的"
          description="在搜索结果中点击加入歌单按钮即可把歌曲加入本地歌单。"
          className="h-full"
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={JSON.stringify([item.provider, item.id])}
              className="group flex items-center gap-3 rounded-lg border border-border-subtle bg-surface p-3 shadow-sm transition-colors hover:border-border hover:bg-surface-subtle"
            >
              <button
                type="button"
                onClick={() => onPlay(item)}
                aria-label={`播放 ${item.title}`}
                className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-md bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {item.cover ? (
                  <Image
                    src={item.cover}
                    alt={item.title}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-text-muted">
                    <Music className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-surface-overlay text-player-on-backdrop opacity-0 transition-opacity group-hover:opacity-100">
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onPlay(item)}
                className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span className="block truncate text-sm font-medium leading-5 text-text-primary">
                  {item.title}
                </span>
                <span className="block truncate text-xs leading-5 text-text-secondary">
                  {item.artist || "未知歌手"}
                </span>
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onRemove(item);
                }}
                aria-label={`从歌单移除 ${item.title}`}
                title="从歌单移除"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-danger opacity-100 transition-colors hover:bg-danger-soft focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:opacity-0 sm:group-hover:opacity-100"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}
