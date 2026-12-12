"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Disc3,
  Download,
  ListMusic,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MusicItem } from "@/types/music";

export interface PlayerBarProps {
  currentMusic: MusicItem | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onNext?: () => void;
  onPrev?: () => void;
  playMode: "order" | "shuffle" | "single";
  onTogglePlayMode: () => void;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  isResolving?: boolean;
  onOpenPlayer?: () => void;
  activeDownloadCount?: number;
}

function formatTime(time?: number) {
  const value = typeof time === "number" && Number.isFinite(time) ? time : 0;
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

export function PlayerBar({
  currentMusic,
  isPlaying,
  onPlayPause,
  onNext,
  onPrev,
  playMode,
  onTogglePlayMode,
  currentTime,
  duration,
  onSeek,
  volume,
  onVolumeChange,
  isResolving = false,
  onOpenPlayer,
  activeDownloadCount = 0,
}: PlayerBarProps) {
  const lastVolumeRef = useRef(volume > 0 ? volume : 0.8);
  const progressRef = useRef<HTMLDivElement>(null);
  const [dragTime, setDragTime] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (volume > 0) {
      lastVolumeRef.current = volume;
    }
  }, [volume]);

  const safeDuration = duration > 0 ? duration : 0;
  const displayTime =
    dragTime !== null
      ? dragTime
      : safeDuration > 0
        ? Math.min(currentTime, safeDuration)
        : 0;
  const progressPercent =
    safeDuration > 0 ? Math.min(100, (displayTime / safeDuration) * 100) : 0;
  const volumePercent = Math.round(Math.max(0, Math.min(1, volume)) * 100);

  const modeLabel =
    playMode === "shuffle"
      ? "随机播放"
      : playMode === "single"
        ? "单曲循环"
        : "顺序播放";
  const ModeIcon =
    playMode === "shuffle"
      ? Shuffle
      : playMode === "single"
        ? Repeat1
        : Repeat;
  const VolumeIcon =
    volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  const handleToggleMute = () => {
    if (volume > 0) {
      lastVolumeRef.current = volume;
      onVolumeChange(0);
    } else {
      onVolumeChange(lastVolumeRef.current > 0 ? lastVolumeRef.current : 0.8);
    }
  };

  const getSeekTimeFromClientX = (clientX: number) => {
    const track = progressRef.current;
    if (!track || safeDuration <= 0) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * safeDuration;
  };

  const handleProgressPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (safeDuration <= 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const nextTime = getSeekTimeFromClientX(event.clientX);
    setDragTime(nextTime);
    onSeek(nextTime);
  };

  const handleProgressPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragTime === null || safeDuration <= 0) return;
    const nextTime = getSeekTimeFromClientX(event.clientX);
    setDragTime(nextTime);
    onSeek(nextTime);
  };

  const handleProgressPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (dragTime === null) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragTime(null);
  };

  const handleProgressKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (safeDuration <= 0) return;
    let nextTime: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      nextTime = Math.max(0, displayTime - 5);
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      nextTime = Math.min(safeDuration, displayTime + 5);
    } else if (event.key === "Home") {
      nextTime = 0;
    } else if (event.key === "End") {
      nextTime = safeDuration;
    }
    if (nextTime !== null) {
      event.preventDefault();
      onSeek(nextTime);
    }
  };

  const motionDuration = prefersReducedMotion ? 0 : 0.18;

  return (
    <AnimatePresence>
      {currentMusic ? (
        <motion.div
          key="player-bar"
          role="region"
          aria-label="音乐播放控制栏"
          initial={prefersReducedMotion ? { opacity: 1 } : { y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { y: 16, opacity: 0 }}
          transition={{ duration: motionDuration, ease: "easeOut" }}
          className="fixed inset-x-0 bottom-0 z-50 bg-surface text-text-primary shadow-bar-subtle pb-[env(safe-area-inset-bottom)]"
        >
          {/* Full-width 2px seekable progress line along top edge */}
          <div
            ref={progressRef}
            role="slider"
            tabIndex={safeDuration > 0 ? 0 : -1}
            aria-label="播放进度"
            aria-valuemin={0}
            aria-valuemax={Math.round(safeDuration)}
            aria-valuenow={Math.round(displayTime)}
            aria-valuetext={`${formatTime(displayTime)} / ${formatTime(safeDuration)}`}
            aria-disabled={safeDuration <= 0}
            onPointerDown={handleProgressPointerDown}
            onPointerMove={handleProgressPointerMove}
            onPointerUp={handleProgressPointerEnd}
            onPointerCancel={handleProgressPointerEnd}
            onKeyDown={handleProgressKeyDown}
            className={cn(
              "group/progress absolute inset-x-0 -top-[5px] z-20 flex h-3 touch-none items-center focus-visible:outline-none",
              safeDuration > 0 ? "cursor-pointer" : "cursor-default"
            )}
          >
            <div
              className={cn(
                "w-full bg-surface-hover transition-[height] duration-150",
                dragTime !== null
                  ? "h-[4px]"
                  : "h-[2px] group-hover/progress:h-[4px] group-focus-visible/progress:h-[4px]"
              )}
            >
              <div
                className="h-full bg-primary"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Mobile (< 640px) */}
          <div className="flex h-[64px] items-center justify-between gap-3 px-4 sm:hidden">
            <button
              type="button"
              onClick={onOpenPlayer}
              disabled={!onOpenPlayer}
              aria-label={`展开全屏播放器：${currentMusic.title}`}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default"
            >
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[6px] bg-surface-subtle">
                {currentMusic.cover ? (
                  <Image
                    src={currentMusic.cover}
                    alt={currentMusic.title}
                    fill
                    sizes="44px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-text-muted">
                    <Disc3 className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span
                  title={currentMusic.title}
                  className="block truncate text-[14px] font-medium leading-5 text-text-primary"
                >
                  {currentMusic.title}
                </span>
                <span className="block truncate text-[13px] leading-[18px] text-text-muted">
                  {isResolving
                    ? "正在解析音源..."
                    : currentMusic.artist || "未知歌手"}
                </span>
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onPlayPause}
                disabled={isResolving}
                aria-label={
                  isResolving ? "正在解析音源" : isPlaying ? "暂停" : "播放"
                }
                title={isPlaying ? "暂停" : "播放"}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-wait disabled:opacity-60"
              >
                {isResolving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                disabled={!onNext}
                aria-label="下一首"
                title="下一首"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-text-primary transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-30"
              >
                <SkipForward className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Desktop (>= 640px) */}
          <div className="hidden h-[72px] items-center gap-6 px-6 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            {/* Left zone: 44px cover + title/artist */}
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={onOpenPlayer}
                disabled={!onOpenPlayer}
                aria-label={`展开全屏播放器：${currentMusic.title}`}
                title="展开全屏播放器"
                className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-[6px] bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default"
              >
                {currentMusic.cover ? (
                  <Image
                    src={currentMusic.cover}
                    alt={currentMusic.title}
                    fill
                    sizes="44px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-text-muted">
                    <Disc3 className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}
              </button>

              <div className="min-w-0 flex-1">
                <h3
                  title={currentMusic.title}
                  className="truncate text-[14px] font-medium leading-5 text-text-primary"
                >
                  {currentMusic.title}
                </h3>
                <p
                  title={currentMusic.artist || "未知歌手"}
                  className="truncate text-[13px] leading-[18px] text-text-muted"
                >
                  {isResolving
                    ? "正在解析音源..."
                    : currentMusic.artist || "未知歌手"}
                </p>
              </div>
            </div>

            {/* Center zone: elapsed + play-mode / prev / 36px play-pause / next + total */}
            <div className="flex items-center gap-4">
              <span className="w-10 text-right text-[12px] text-text-muted tabular-nums">
                {formatTime(displayTime)}
              </span>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onTogglePlayMode}
                  aria-label={`播放模式：${modeLabel}`}
                  title={modeLabel}
                  className={cn(
                    "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                    playMode !== "order"
                      ? "text-text-primary"
                      : "text-text-muted hover:text-text-primary"
                  )}
                >
                  <ModeIcon className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!onPrev}
                  aria-label="上一首"
                  title="上一首"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-text-primary transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <SkipBack className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onPlayPause}
                  disabled={isResolving}
                  aria-label={
                    isResolving ? "正在解析音源" : isPlaying ? "暂停" : "播放"
                  }
                  title={isPlaying ? "暂停" : "播放"}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-wait disabled:opacity-60"
                >
                  {isResolving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  disabled={!onNext}
                  aria-label="下一首"
                  title="下一首"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-text-primary transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <SkipForward className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>

              <span className="w-10 text-[12px] text-text-muted tabular-nums">
                {formatTime(safeDuration)}
              </span>
            </div>

            {/* Right zone: always-visible 80px volume + playlist + downloads + expand */}
            <div className="flex items-center justify-end gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={volume === 0 ? "取消静音" : "静音"}
                  title={volume === 0 ? "取消静音" : `音量 ${volumePercent}%`}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <VolumeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(event) => onVolumeChange(Number(event.target.value))}
                  aria-label="音量"
                  aria-valuetext={`${volumePercent}%`}
                  className="coco-seek coco-seek-muted w-20"
                  style={
                    {
                      "--range-progress": `${volumePercent}%`,
                    } as CSSProperties
                  }
                />
              </div>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("toggle-playlist"))}
                aria-label="打开我的歌单"
                title="我的歌单"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <ListMusic className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("toggle-downloads"))}
                aria-label={
                  activeDownloadCount > 0
                    ? `打开下载（${activeDownloadCount} 个进行中）`
                    : "打开下载"
                }
                title="下载"
                className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Download className="h-[18px] w-[18px]" aria-hidden="true" />
                {activeDownloadCount > 0 ? (
                  <span className="text-[11px] font-medium leading-none text-primary tabular-nums">
                    {activeDownloadCount > 99 ? "99+" : activeDownloadCount}
                  </span>
                ) : null}
              </button>

              {onOpenPlayer ? (
                <button
                  type="button"
                  onClick={onOpenPlayer}
                  aria-label="展开全屏播放器"
                  title="展开全屏播放器"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <Maximize2 className="h-[17px] w-[17px]" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
