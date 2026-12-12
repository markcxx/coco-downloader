"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Disc3,
  Download,
  ListCheck,
  ListPlus,
  Loader2,
  Music2,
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
import { handleFocusTrapKeyDown } from "./ui/focus-utils";

type LyricLine = {
  time: number;
  text: string;
};

export interface FullscreenPlayerDrawerProps {
  isOpen: boolean;
  music: MusicItem | null;
  isPlaying: boolean;
  isResolving?: boolean;
  lyrics: LyricLine[];
  lyricLoading?: boolean;
  currentTime: number;
  duration: number;
  volume?: number;
  onVolumeChange?: (volume: number) => void;
  onClose: () => void;
  onPlayPause: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  playMode?: "order" | "shuffle" | "single";
  onTogglePlayMode?: () => void;
  onSeek: (time: number) => void;
  inPlaylist?: boolean;
  onTogglePlaylist?: () => void;
  onDownload?: () => void;
}

function formatTime(time?: number) {
  const value = typeof time === "number" && Number.isFinite(time) ? time : 0;
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

export function FullscreenPlayerDrawer({
  isOpen,
  music,
  isPlaying,
  isResolving = false,
  lyrics,
  lyricLoading = false,
  currentTime,
  duration,
  volume = 1,
  onVolumeChange,
  onClose,
  onPlayPause,
  onPrev,
  onNext,
  playMode = "order",
  onTogglePlayMode,
  onSeek,
  inPlaylist = false,
  onTogglePlaylist,
  onDownload,
}: FullscreenPlayerDrawerProps) {
  const [mobilePanel, setMobilePanel] = useState<"cover" | "lyrics">("cover");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const lastVolumeRef = useRef(volume > 0 ? volume : 0.8);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (volume > 0) {
      lastVolumeRef.current = volume;
    }
  }, [volume]);

  const activeIndex = useMemo(() => {
    if (lyrics.length === 0) return -1;
    let index = 0;
    for (let i = 0; i < lyrics.length; i += 1) {
      if (lyrics[i].time <= currentTime + 0.2) {
        index = i;
      } else {
        break;
      }
    }
    return index;
  }, [currentTime, lyrics]);

  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const lyricScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const scroller = lyricScrollRef.current;
    const activeLine = activeLineRef.current;
    if (!scroller || !activeLine) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const targetTop =
      activeLine.offsetTop -
      scroller.clientHeight / 2 +
      activeLine.clientHeight / 2;
    scroller.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [activeIndex, isOpen, mobilePanel]);

  // Keep focus lifecycle strictly keyed on `isOpen` so playback ticks never steal focus.
  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const frame = requestAnimationFrame(() => {
      (closeButtonRef.current ?? dialogRef.current)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      handleFocusTrapKeyDown(event, dialogRef.current);
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      previousFocus?.focus?.();
    };
  }, [isOpen]);

  if (!music) return null;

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
    if (!onVolumeChange) return;
    if (volume > 0) {
      lastVolumeRef.current = volume;
      onVolumeChange(0);
    } else {
      onVolumeChange(lastVolumeRef.current > 0 ? lastVolumeRef.current : 0.8);
    }
  };

  const channel = getMusicChannel(music.provider);
  const platform = getMusicPlatform(music.provider);
  const channelChip = channel
    ? platform
      ? `${platform.name} · ${channel.name}`
      : channel.name
    : music.provider;

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`全屏播放器：${music.title}`}
          tabIndex={-1}
          initial={{ y: "100%", opacity: 0.92 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0.92 }}
          transition={{ type: "spring", stiffness: 320, damping: 34, mass: 0.95 }}
          className="fixed inset-0 z-[120] flex flex-col overflow-hidden bg-player-backdrop text-player-on-backdrop outline-none"
        >
          {/* Large blurred cover backdrop */}
          {music.cover ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <div
                className="h-full w-full scale-125 bg-cover bg-center opacity-75 blur-3xl saturate-125"
                style={{
                  backgroundImage: `url(${JSON.stringify(music.cover)})`,
                }}
              />
            </div>
          ) : null}
          <div
            aria-hidden="true"
            className="coco-player-scrim pointer-events-none absolute inset-0"
          />

          {/* Top bar */}
          <header
            className="relative z-20 flex shrink-0 items-center justify-between gap-3 px-4 sm:px-8"
            style={{
              paddingTop: "max(1rem, env(safe-area-inset-top))",
              paddingBottom: "0.75rem",
            }}
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="收起全屏播放器"
              title="收起播放器"
              className="coco-player-control inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Mobile view switcher: 封面 / 歌词 */}
            <div
              role="tablist"
              aria-label="播放器视图切换"
              className="coco-player-control inline-flex items-center rounded-full p-1 backdrop-blur-xl md:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobilePanel === "cover"}
                onClick={() => setMobilePanel("cover")}
                className={cn(
                  "cursor-pointer rounded-full px-4 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                  mobilePanel === "cover"
                    ? "bg-player-on-backdrop text-player-backdrop shadow-sm"
                    : "text-player-on-backdrop/75 hover:text-player-on-backdrop"
                )}
              >
                封面
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePanel === "lyrics"}
                onClick={() => setMobilePanel("lyrics")}
                className={cn(
                  "cursor-pointer rounded-full px-4 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                  mobilePanel === "lyrics"
                    ? "bg-player-on-backdrop text-player-backdrop shadow-sm"
                    : "text-player-on-backdrop/75 hover:text-player-on-backdrop"
                )}
              >
                歌词
              </button>
            </div>

            {/* Right quick actions (or balanced spacer) */}
            <div className="flex shrink-0 items-center gap-2">
              {onTogglePlaylist ? (
                <button
                  type="button"
                  onClick={onTogglePlaylist}
                  aria-label={
                    inPlaylist
                      ? `从歌单移除 ${music.title}`
                      : `将 ${music.title} 加入歌单`
                  }
                  aria-pressed={inPlaylist}
                  title={inPlaylist ? "已加入歌单（点击移除）" : "加入歌单"}
                  className={cn(
                    "coco-player-control inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                    inPlaylist && "text-player-accent"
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
                  aria-label={`下载 ${music.title}`}
                  title="下载当前歌曲"
                  className="coco-player-control inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <Download className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              ) : !onTogglePlaylist ? (
                <span className="inline-block h-10 w-10" aria-hidden="true" />
              ) : null}
            </div>
          </header>

          {/* Main immersive stage */}
          <div className="relative z-10 mx-auto grid min-h-0 w-full max-w-[1200px] flex-1 grid-cols-1 px-6 py-2 md:grid-cols-[minmax(320px,0.92fr)_minmax(380px,1.08fr)] md:items-center md:gap-12 md:px-12 lg:gap-16 lg:px-16">
            {/* Left column: Artwork (+ mobile track info) */}
            <section
              className={cn(
                "min-h-0 flex-col items-center justify-center md:flex",
                mobilePanel === "cover" ? "flex h-full" : "hidden"
              )}
            >
              <div className="relative flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-8 rounded-full bg-player-on-backdrop/10 blur-3xl"
                />
                <div
                  className={cn(
                    "relative aspect-square w-[min(320px,76vw)] overflow-hidden rounded-[20px] border border-player-on-backdrop/15 bg-player-on-backdrop/10 shadow-artwork transition-transform duration-500 ease-out md:w-[340px] lg:w-[380px]",
                    isPlaying
                      ? "motion-safe:scale-100"
                      : "motion-safe:scale-[0.94]"
                  )}
                >
                  {music.cover ? (
                    <Image
                      src={music.cover}
                      alt={music.title}
                      fill
                      sizes="(max-width: 768px) 76vw, 380px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-primary/35 text-player-on-backdrop/90">
                      <Disc3 className="h-24 w-24 opacity-80" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>

              {/* Track metadata on mobile (desktop displays metadata above lyrics in right column) */}
              <div className="mt-7 w-full max-w-[360px] text-center md:hidden">
                <h2
                  title={music.title}
                  className="truncate text-xl font-semibold leading-snug tracking-tight text-player-on-backdrop sm:text-2xl"
                >
                  {music.title}
                </h2>
                <p
                  title={music.artist || "未知歌手"}
                  className="mt-1.5 truncate text-sm text-player-on-backdrop/75"
                >
                  {music.artist || "未知歌手"}
                  {music.album ? ` · ${music.album}` : ""}
                </p>
                {channelChip ? (
                  <div className="mt-3 flex justify-center">
                    <span className="coco-player-control inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-player-on-backdrop/85 backdrop-blur-md">
                      <Music2 className="h-3 w-3 opacity-80" aria-hidden="true" />
                      {channelChip}
                    </span>
                  </div>
                ) : null}
              </div>
            </section>

            {/* Right column: Desktop track info + synced clickable lyrics */}
            <section
              className={cn(
                "min-h-0 h-full flex-col overflow-hidden md:flex",
                mobilePanel === "lyrics" ? "flex" : "hidden"
              )}
            >
              {/* Desktop track header */}
              <div className="hidden shrink-0 pb-4 pt-2 text-center md:block">
                <div className="mb-2.5 flex justify-center">
                  <span className="coco-player-control inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-player-on-backdrop/85 backdrop-blur-md">
                    <Music2 className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                    {channelChip}
                  </span>
                </div>
                <h2
                  title={music.title}
                  className="truncate text-2xl font-semibold leading-tight tracking-tight text-player-on-backdrop lg:text-3xl"
                >
                  {music.title}
                </h2>
                <p className="mt-1.5 truncate text-sm text-player-on-backdrop/75 lg:text-base">
                  <span>{music.artist || "未知歌手"}</span>
                  {music.album ? (
                    <span className="text-player-on-backdrop/50">
                      {" · "}
                      {music.album}
                    </span>
                  ) : null}
                </p>
              </div>

              {/* Scrollable centered lyrics with top/bottom gradient mask */}
              <div
                ref={lyricScrollRef}
                className="provider-menu-scroll coco-lyrics-mask min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-[22vh] text-center"
              >
                {lyricLoading ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-player-on-backdrop/60">
                    <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                    <span className="text-sm font-medium">正在加载歌词...</span>
                  </div>
                ) : lyrics.length > 0 ? (
                  <div className="mx-auto flex max-w-xl flex-col items-center gap-3.5">
                    {lyrics.map((line, index) => {
                      const active = index === activeIndex;
                      const distance =
                        activeIndex >= 0 ? Math.abs(index - activeIndex) : 2;
                      return (
                        <button
                          key={`${line.time}-${index}`}
                          ref={active ? activeLineRef : undefined}
                          type="button"
                          onClick={() => onSeek(line.time)}
                          aria-label={`跳转到 ${formatTime(line.time)}：${line.text}`}
                          aria-current={active ? "true" : undefined}
                          className={cn(
                            "block max-w-full cursor-pointer rounded-xl px-3.5 py-1.5 text-center transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                            active
                              ? "text-xl font-bold leading-snug text-player-lyric-active motion-safe:scale-[1.04] md:text-[26px] md:leading-10"
                              : distance === 1
                                ? "text-base font-medium leading-7 text-player-on-backdrop/52 hover:text-player-on-backdrop/85 md:text-lg md:leading-8"
                                : "text-base font-medium leading-7 text-player-on-backdrop/30 hover:text-player-on-backdrop/75 md:text-lg md:leading-8"
                          )}
                        >
                          {line.text}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 py-12 text-player-on-backdrop/55">
                    <Music2 className="h-8 w-8 opacity-60" aria-hidden="true" />
                    <p className="text-base font-medium text-player-on-backdrop/75">
                      暂无歌词
                    </p>
                    <p className="text-xs text-player-on-backdrop/45">
                      当前歌曲未提供同步歌词
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Bottom control cluster mirroring the player dock */}
          <footer
            className="relative z-20 shrink-0 px-6 pt-3 sm:px-10"
            style={{
              paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            }}
          >
            <div className="mx-auto w-full max-w-[760px]">
              {/* Seek bar with tabular times */}
              <div className="flex items-center gap-3 text-xs font-medium text-player-on-backdrop/70">
                <span className="w-10 shrink-0 text-right tabular-nums">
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
                  className="coco-seek coco-seek-inverse flex-1"
                  style={
                    {
                      "--range-progress": `${progressPercent}%`,
                    } as CSSProperties
                  }
                />
                <span className="w-10 shrink-0 tabular-nums">
                  {formatTime(safeDuration)}
                </span>
              </div>

              {/* Transport controls + desktop volume */}
              <div className="mt-4 grid grid-cols-1 items-center md:grid-cols-[1fr_auto_1fr]">
                <div className="hidden md:block" aria-hidden="true" />

                <div className="flex items-center justify-center gap-4 sm:gap-5">
                  {onTogglePlayMode ? (
                    <button
                      type="button"
                      onClick={onTogglePlayMode}
                      aria-label={`播放模式：${modeLabel}`}
                      title={modeLabel}
                      className={cn(
                        "coco-player-control inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                        playMode !== "order" && "text-player-accent"
                      )}
                    >
                      <ModeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={onPrev}
                    disabled={!onPrev}
                    aria-label="上一首"
                    title="上一首"
                    className="coco-player-control inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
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
                    className="relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-player-on-backdrop text-player-backdrop shadow-lg transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring active:scale-95 disabled:cursor-wait"
                  >
                    {isResolving ? (
                      <Loader2
                        className="h-6 w-6 animate-spin"
                        aria-hidden="true"
                      />
                    ) : isPlaying ? (
                      <Pause className="h-6 w-6 fill-current" aria-hidden="true" />
                    ) : (
                      <Play
                        className="ml-0.5 h-6 w-6 fill-current"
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
                    className="coco-player-control inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <SkipForward className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {/* Desktop volume cluster */}
                <div className="hidden items-center justify-end md:flex">
                  {onVolumeChange ? (
                    <div className="flex w-32 items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleMute}
                        aria-label={volume === 0 ? "取消静音" : "静音"}
                        title={volume === 0 ? "取消静音" : `音量 ${volumePercent}%`}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-player-on-backdrop/80 transition-colors hover:bg-player-on-backdrop/15 hover:text-player-on-backdrop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        <VolumeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={volume}
                        onChange={(event) =>
                          onVolumeChange(Number(event.target.value))
                        }
                        aria-label="音量"
                        aria-valuetext={`${volumePercent}%`}
                        className="coco-seek coco-seek-inverse flex-1"
                        style={
                          {
                            "--range-progress": `${volumePercent}%`,
                          } as CSSProperties
                        }
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </footer>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
