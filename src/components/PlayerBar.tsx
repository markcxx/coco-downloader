"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Loader2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { MusicItem } from "@/types/music";

interface PlayerBarProps {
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
}: PlayerBarProps) {
  if (!currentMusic) return null;

  const safeDuration = duration > 0 ? duration : 0;
  const clampedTime = safeDuration > 0 ? Math.min(currentTime, safeDuration) : 0;
  const progressPercent =
    safeDuration > 0 ? Math.min(100, (clampedTime / safeDuration) * 100) : 0;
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

  return (
    <motion.div
      role="region"
      aria-label="音乐播放控制栏"
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 80, opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border-subtle bg-surface-glass shadow-bar backdrop-blur-2xl"
    >
      {/* Mobile / narrow top seekable progress bar */}
      <div className="relative -mt-1.5 flex items-center md:hidden">
        <input
          type="range"
          min={0}
          max={safeDuration || 100}
          step={0.5}
          value={clampedTime}
          disabled={safeDuration <= 0}
          onChange={(event) => onSeek(Number(event.target.value))}
          aria-label="播放进度"
          aria-valuetext={`${formatTime(clampedTime)} / ${formatTime(safeDuration)}`}
          className="coco-range coco-range-top"
          style={
            {
              "--range-progress": `${progressPercent}%`,
            } as CSSProperties
          }
        />
      </div>

      <div className="mx-auto flex h-[74px] w-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-20 sm:gap-4 sm:px-6">
        {/* Track cover + info (only cover button opens fullscreen) */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 md:w-1/3 md:flex-none">
          <button
            type="button"
            onClick={onOpenPlayer}
            disabled={!onOpenPlayer}
            aria-label={`展开播放器：${currentMusic.title}`}
            title="展开播放器"
            className="group relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border-subtle bg-surface-subtle shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default sm:h-12 sm:w-12"
          >
            {currentMusic.cover ? (
              <Image
                src={currentMusic.cover}
                alt={currentMusic.title}
                fill
                sizes="48px"
                className="object-cover transition-transform duration-200 group-hover:scale-105"
                unoptimized
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-primary-soft text-sm font-bold text-primary">
                {currentMusic.title[0]}
              </div>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-medium leading-5 text-text-primary">
              {currentMusic.title}
            </h3>
            <p className="truncate text-xs leading-4 text-text-secondary">
              {isResolving ? "正在解析音源..." : currentMusic.artist || "未知歌手"}
            </p>
          </div>
        </div>

        {/* Compact mobile controls (<= md) */}
        <div className="flex shrink-0 items-center gap-1 md:hidden">
          <button
            type="button"
            onClick={onTogglePlayMode}
            aria-label={`播放模式：${modeLabel}`}
            title={modeLabel}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <ModeIcon className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={!onPrev}
            aria-label="上一首"
            title="上一首"
            className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35 min-[420px]:inline-flex"
          >
            <SkipBack className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onPlayPause}
            disabled={isResolving}
            aria-label={isResolving ? "正在解析音源" : isPlaying ? "暂停" : "播放"}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-primary text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring active:scale-95 disabled:cursor-wait"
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
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
          >
            <SkipForward className="h-5 w-5" aria-hidden="true" />
          </button>

          {onOpenPlayer ? (
            <button
              type="button"
              onClick={onOpenPlayer}
              aria-label="展开播放器"
              title="展开播放器"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Desktop center controls + seekable progress slider */}
        <div className="hidden flex-1 flex-col items-center justify-center gap-1 md:flex md:max-w-xl">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onTogglePlayMode}
              aria-label={`播放模式：${modeLabel}`}
              title={modeLabel}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ModeIcon className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              disabled={!onPrev}
              aria-label="上一首"
              title="上一首"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
            >
              <SkipBack className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onPlayPause}
              disabled={isResolving}
              aria-label={isResolving ? "正在解析音源" : isPlaying ? "暂停" : "播放"}
              title={isPlaying ? "暂停" : "播放"}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-primary text-on-primary shadow-sm transition-all hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring active:scale-95 disabled:cursor-wait"
            >
              {isResolving ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!onNext}
              aria-label="下一首"
              title="下一首"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
            >
              <SkipForward className="h-5 w-5" aria-hidden="true" />
            </button>

            {onOpenPlayer ? (
              <button
                type="button"
                onClick={onOpenPlayer}
                aria-label="展开播放器"
                title="展开播放器"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex w-full items-center gap-2.5 text-xs font-medium text-text-muted">
            <span className="w-10 text-right tabular-nums">
              {formatTime(clampedTime)}
            </span>
            <input
              type="range"
              min={0}
              max={safeDuration || 100}
              step={0.5}
              value={clampedTime}
              disabled={safeDuration <= 0}
              onChange={(event) => onSeek(Number(event.target.value))}
              aria-label="播放进度"
              aria-valuetext={`${formatTime(clampedTime)} / ${formatTime(safeDuration)}`}
              className="coco-range flex-1"
              style={
                {
                  "--range-progress": `${progressPercent}%`,
                } as CSSProperties
              }
            />
            <span className="w-10 tabular-nums">{formatTime(safeDuration)}</span>
          </div>
        </div>

        {/* Desktop right volume controls */}
        <div className="hidden min-w-[140px] items-center justify-end gap-2 md:flex md:w-1/3">
          <div className="flex w-32 items-center gap-2">
            <button
              type="button"
              onClick={() => onVolumeChange(volume === 0 ? 1 : 0)}
              aria-label={volume === 0 ? "取消静音" : "静音"}
              title={volume === 0 ? "取消静音" : "静音"}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {volume === 0 ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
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
              className="coco-range flex-1"
              style={
                {
                  "--range-progress": `${volumePercent}%`,
                } as CSSProperties
              }
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
