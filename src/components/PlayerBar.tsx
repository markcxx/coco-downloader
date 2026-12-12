"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Disc3,
  Download,
  ListCheck,
  ListMusic,
  ListPlus,
  Loader2,
  Maximize2,
  MicVocal,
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
import { getMusicChannel, getMusicPlatform } from "@/lib/music-channels";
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
  inPlaylist?: boolean;
  onTogglePlaylist?: () => void;
  onDownload?: () => void;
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
  inPlaylist = false,
  onTogglePlaylist,
  onDownload,
  activeDownloadCount = 0,
}: PlayerBarProps) {
  const lastVolumeRef = useRef(volume > 0 ? volume : 0.8);

  useEffect(() => {
    if (volume > 0) {
      lastVolumeRef.current = volume;
    }
  }, [volume]);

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

  const channel = currentMusic ? getMusicChannel(currentMusic.provider) : undefined;
  const platform = currentMusic ? getMusicPlatform(currentMusic.provider) : undefined;
  const channelLabel = channel
    ? platform
      ? `${platform.name} · ${channel.name}`
      : channel.name
    : undefined;

  return (
    <AnimatePresence>
      {currentMusic ? (
        <motion.div
          key="player-dock"
          role="region"
          aria-label="音乐播放控制坞"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 32, mass: 0.9 }}
          className="pointer-events-none fixed inset-x-3 z-50 flex justify-center"
          style={{
            bottom: "max(12px, env(safe-area-inset-bottom))",
          }}
        >
          <div className="pointer-events-auto relative w-full max-w-[1180px] overflow-hidden rounded-2xl border border-border-dock bg-surface-dock shadow-dock backdrop-blur-2xl">
            {/* Cover-tinted ambient wash behind dock content */}
            {currentMusic.cover ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <div
                  className="h-full w-full scale-150 bg-cover bg-center opacity-[0.15] blur-3xl saturate-150 transition-all duration-500 dark:opacity-[0.24]"
                  style={{
                    backgroundImage: `url(${JSON.stringify(currentMusic.cover)})`,
                  }}
                />
              </div>
            ) : null}

            {/* Mobile (< 640px): thin top-edge progress indicator */}
            <div
              aria-hidden="true"
              className="relative z-10 h-[2.5px] w-full bg-border-hairline sm:hidden"
            >
              <div
                className="h-full rounded-r-full bg-primary transition-[width] duration-150"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Mobile (< 640px): floating mini-player card */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-3 py-2.5 sm:hidden">
              <button
                type="button"
                onClick={onOpenPlayer}
                disabled={!onOpenPlayer}
                aria-label={`展开全屏播放器：${currentMusic.title}`}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default"
              >
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border-hairline bg-surface-subtle shadow-sm">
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
                    <span className="flex h-full w-full items-center justify-center bg-primary-soft text-primary">
                      <Disc3 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    title={currentMusic.title}
                    className={cn(
                      "block truncate text-sm font-semibold leading-5 text-text-primary",
                      isResolving && "coco-shimmer-text"
                    )}
                  >
                    {currentMusic.title}
                  </span>
                  <span className="block truncate text-xs leading-4 text-text-secondary">
                    {isResolving
                      ? "正在解析音源..."
                      : currentMusic.artist || "未知歌手"}
                  </span>
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={onTogglePlayMode}
                  aria-label={`播放模式：${modeLabel}`}
                  title={modeLabel}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <ModeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onPlayPause}
                  disabled={isResolving}
                  aria-label={
                    isResolving ? "正在解析音源" : isPlaying ? "暂停" : "播放"
                  }
                  title={isPlaying ? "暂停" : "播放"}
                  className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-primary text-on-primary shadow-md transition-transform hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring active:scale-95 disabled:cursor-wait"
                >
                  {isResolving ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-2 border-on-primary/25 border-t-on-primary animate-spin"
                      />
                      <Loader2
                        className="h-[18px] w-[18px] animate-spin"
                        aria-hidden="true"
                      />
                    </>
                  ) : isPlaying ? (
                    <Pause className="h-[18px] w-[18px] fill-current" aria-hidden="true" />
                  ) : (
                    <Play
                      className="ml-0.5 h-[18px] w-[18px] fill-current"
                      aria-hidden="true"
                    />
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
              </div>
            </div>

            {/* Desktop (>= 640px): three-zone floating player dock */}
            <div className="relative z-10 hidden items-center gap-3 px-4 py-3 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(260px,1.35fr)_minmax(0,1fr)] lg:gap-6 lg:px-5">
              {/* Left zone: cover + metadata + quick track actions */}
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenPlayer}
                  disabled={!onOpenPlayer}
                  aria-label={`展开全屏播放器：${currentMusic.title}`}
                  title="展开全屏播放器"
                  className="group relative h-[52px] w-[52px] shrink-0 cursor-pointer overflow-hidden rounded-xl border border-border-hairline bg-surface-subtle shadow-sm transition-transform duration-200 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-default"
                >
                  {currentMusic.cover ? (
                    <Image
                      src={currentMusic.cover}
                      alt={currentMusic.title}
                      fill
                      sizes="52px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-primary-soft text-primary">
                      <Disc3 className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                  {onOpenPlayer ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center bg-surface-overlay text-player-on-backdrop opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                    >
                      <Maximize2 className="h-[18px] w-[18px]" />
                    </span>
                  ) : null}
                </button>

                <div className="min-w-0 flex-1">
                  <h3
                    title={currentMusic.title}
                    className={cn(
                      "truncate text-sm font-semibold leading-5 text-text-primary",
                      isResolving && "coco-shimmer-text"
                    )}
                  >
                    {currentMusic.title}
                  </h3>
                  <p
                    title={currentMusic.artist || "未知歌手"}
                    className="truncate text-xs leading-4 text-text-secondary"
                  >
                    {isResolving
                      ? "正在解析音源..."
                      : currentMusic.artist || "未知歌手"}
                  </p>
                  {channelLabel ? (
                    <p
                      title={channelLabel}
                      className="mt-0.5 truncate text-[11px] leading-3.5 text-text-muted"
                    >
                      {channelLabel}
                    </p>
                  ) : null}
                </div>

                <div className="hidden shrink-0 items-center gap-0.5 md:flex">
                  {onTogglePlaylist ? (
                    <button
                      type="button"
                      onClick={onTogglePlaylist}
                      aria-label={
                        inPlaylist
                          ? `从歌单移除 ${currentMusic.title}`
                          : `将 ${currentMusic.title} 加入歌单`
                      }
                      aria-pressed={inPlaylist}
                      title={inPlaylist ? "已加入歌单（点击移除）" : "加入歌单"}
                      className={cn(
                        "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                        inPlaylist
                          ? "bg-primary-soft/75 text-primary hover:bg-primary-soft"
                          : "text-text-secondary hover:bg-surface-hover hover:text-primary"
                      )}
                    >
                      {inPlaylist ? (
                        <ListCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                      ) : (
                        <ListPlus className="h-[18px] w-[18px]" aria-hidden="true" />
                      )}
                    </button>
                  ) : null}

                  {onDownload ? (
                    <button
                      type="button"
                      onClick={onDownload}
                      aria-label={`下载 ${currentMusic.title}`}
                      title="下载当前歌曲"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <Download className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Center zone: transport row + full-width seek bar */}
              <div className="flex min-w-0 flex-col items-center gap-1.5">
                <div className="flex items-center justify-center gap-2 lg:gap-3">
                  <button
                    type="button"
                    onClick={onTogglePlayMode}
                    aria-label={`播放模式：${modeLabel}`}
                    title={modeLabel}
                    className={cn(
                      "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                      playMode !== "order"
                        ? "bg-primary-soft/65 text-primary hover:bg-primary-soft"
                        : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                    )}
                  >
                    <ModeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onPrev}
                    disabled={!onPrev}
                    aria-label="上一首"
                    title="上一首"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-primary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <SkipBack className="h-5 w-5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onPlayPause}
                    disabled={isResolving}
                    aria-label={
                      isResolving ? "正在解析音源" : isPlaying ? "暂停" : "播放"
                    }
                    title={isPlaying ? "暂停" : "播放"}
                    className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-on-primary shadow-md transition-all duration-150 hover:scale-[1.04] hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:scale-95 disabled:cursor-wait"
                  >
                    {isResolving ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1 rounded-full border-2 border-primary/25 border-t-primary animate-spin"
                        />
                        <Loader2
                          className="h-5 w-5 animate-spin"
                          aria-hidden="true"
                        />
                      </>
                    ) : isPlaying ? (
                      <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                    ) : (
                      <Play
                        className="ml-0.5 h-5 w-5 fill-current"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onNext}
                    disabled={!onNext}
                    aria-label="下一首"
                    title="下一首"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-primary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <SkipForward className="h-5 w-5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenPlayer}
                    disabled={!onOpenPlayer}
                    aria-label="歌词与全屏播放"
                    title="歌词与全屏播放"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <MicVocal className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex w-full items-center gap-2 text-[11px] font-medium text-text-muted">
                  <span className="w-9 shrink-0 text-right tabular-nums">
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
                    className="coco-seek flex-1"
                    style={
                      {
                        "--range-progress": `${progressPercent}%`,
                      } as CSSProperties
                    }
                  />
                  <span className="w-9 shrink-0 tabular-nums">
                    {formatTime(safeDuration)}
                  </span>
                </div>
              </div>

              {/* Right zone: expandable volume + playlist + downloads + expand */}
              <div className="flex items-center justify-end gap-1 lg:gap-1.5">
                <div className="group/vol flex items-center rounded-full transition-colors hover:bg-surface-hover/75 focus-within:bg-surface-hover/75">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={volume === 0 ? "取消静音" : "静音"}
                    title={volume === 0 ? "取消静音" : `音量 ${volumePercent}%`}
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <VolumeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                  <div className="w-0 overflow-hidden opacity-0 transition-all duration-200 group-hover/vol:w-20 group-hover/vol:pr-2.5 group-hover/vol:opacity-100 group-focus-within/vol:w-20 group-focus-within/vol:pr-2.5 group-focus-within/vol:opacity-100">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={volume}
                      onChange={(event) => onVolumeChange(Number(event.target.value))}
                      aria-label="音量"
                      aria-valuetext={`${volumePercent}%`}
                      className="coco-seek w-full"
                      style={
                        {
                          "--range-progress": `${volumePercent}%`,
                        } as CSSProperties
                      }
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("toggle-playlist"))}
                  aria-label="打开我的歌单"
                  title="我的歌单"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <ListMusic className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("toggle-downloads"))}
                  aria-label={
                    activeDownloadCount > 0
                      ? `打开下载中心（${activeDownloadCount} 个进行中）`
                      : "打开下载中心"
                  }
                  title="下载中心"
                  className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <Download className="h-[18px] w-[18px]" aria-hidden="true" />
                  {activeDownloadCount > 0 ? (
                    <span className="pointer-events-none absolute -right-0.5 -top-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 py-0.5 text-[10px] font-semibold leading-none text-on-primary shadow-sm tabular-nums">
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
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Maximize2 className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
