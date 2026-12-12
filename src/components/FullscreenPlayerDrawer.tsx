"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type TouchEvent,
} from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  Disc3,
  Loader2,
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
}: FullscreenPlayerDrawerProps) {
  const [mobilePanel, setMobilePanel] = useState<"cover" | "lyrics">("cover");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const lastVolumeRef = useRef(volume > 0 ? volume : 0.8);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (volume > 0) {
      lastVolumeRef.current = volume;
    }
  }, [volume]);

  const trackKey = music ? `${music.provider}:${music.id}` : null;

  const activeIndex = useMemo(() => {
    if (lyricLoading || lyrics.length === 0) return -1;
    let index = 0;
    for (let i = 0; i < lyrics.length; i += 1) {
      if (lyrics[i].time <= currentTime + 0.2) {
        index = i;
      } else {
        break;
      }
    }
    return index;
  }, [currentTime, lyricLoading, lyrics]);

  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const lyricScrollRef = useRef<HTMLDivElement | null>(null);
  const prevTrackKeyRef = useRef<string | null>(trackKey);

  useEffect(() => {
    touchStartRef.current = null;
    const scroller = lyricScrollRef.current;
    if (scroller) {
      scroller.scrollTop = 0;
    }
  }, [trackKey]);

  useEffect(() => {
    if (!isOpen) return;
    const scroller = lyricScrollRef.current;
    if (!scroller) return;

    const trackChanged = prevTrackKeyRef.current !== trackKey;
    prevTrackKeyRef.current = trackKey;

    if (activeIndex < 0 || lyrics.length === 0) {
      scroller.scrollTop = 0;
      return;
    }

    const activeLine = activeLineRef.current;
    if (!activeLine) return;

    const reducedMotion =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;
    const targetTop = Math.max(
      0,
      activeLine.offsetTop +
        activeLine.offsetHeight / 2 -
        scroller.clientHeight / 2
    );
    const shouldAnimate = !trackChanged && !reducedMotion;

    if (shouldAnimate && typeof scroller.scrollTo === "function") {
      scroller.scrollTo({
        top: targetTop,
        behavior: "smooth",
      });
    } else {
      scroller.scrollTop = targetTop;
    }
  }, [activeIndex, isOpen, lyrics.length, mobilePanel, trackKey]);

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

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("input")) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy)) return;
    if (dx < 0 && mobilePanel === "cover") {
      setMobilePanel("lyrics");
    } else if (dx > 0 && mobilePanel === "lyrics") {
      setMobilePanel("cover");
    }
  };

  const motionDuration = prefersReducedMotion ? 0 : 0.22;

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`全屏播放器：${music.title}`}
          tabIndex={-1}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: motionDuration, ease: "easeOut" }}
          className="fixed inset-0 z-[120] flex flex-col overflow-hidden bg-background text-text-primary outline-none"
        >
          {/* Top chrome: single top-left collapse button (+ mobile plain text lyrics toggle) */}
          <header
            className="flex shrink-0 items-center justify-between px-6 md:px-10"
            style={{
              paddingTop: "max(1.25rem, env(safe-area-inset-top))",
              paddingBottom: "0.75rem",
            }}
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="收起全屏播放器"
              title="收起播放器"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ChevronDown className="h-6 w-6" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() =>
                setMobilePanel((prev) => (prev === "cover" ? "lyrics" : "cover"))
              }
              className="cursor-pointer rounded-md px-2 py-1 text-[14px] font-medium text-text-muted transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring md:hidden"
            >
              {mobilePanel === "cover" ? "歌词" : "封面"}
            </button>
          </header>

          {/* Main stage */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="mx-auto flex min-h-0 w-full max-w-[1080px] flex-1 flex-col px-6 pb-[max(2rem,env(safe-area-inset-bottom))] md:grid md:grid-cols-[360px_minmax(0,1fr)] md:items-center md:gap-16 md:px-12 md:pb-12 lg:gap-24"
          >
            {/* Left column: Cover + title/artist + controls */}
            <section
              className={cn(
                "mx-auto flex w-full max-w-[360px] flex-col items-center justify-center md:flex",
                mobilePanel === "cover" ? "flex flex-1 md:flex-none" : "hidden"
              )}
            >
              {/* Artwork */}
              <div className="relative aspect-square w-[min(320px,78vw)] overflow-hidden rounded-[12px] bg-surface-subtle shadow-cover md:w-[360px]">
                {music.cover ? (
                  <Image
                    src={music.cover}
                    alt={music.title}
                    fill
                    sizes="(max-width: 768px) 78vw, 360px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-text-muted/50">
                    <Disc3 className="h-20 w-20" aria-hidden="true" />
                  </div>
                )}
              </div>

              {/* Title and artist */}
              <div className="mt-7 w-full text-center">
                <h2
                  title={music.title}
                  className="truncate text-[20px] font-medium leading-7 text-text-primary"
                >
                  {music.title}
                </h2>
                <p
                  title={music.artist || "未知歌手"}
                  className="mt-1 truncate text-[14px] leading-5 text-text-muted"
                >
                  {isResolving
                    ? "正在解析音源..."
                    : music.artist || "未知歌手"}
                </p>
              </div>

              {/* Controls centered under cover */}
              <div className="mt-6 w-full space-y-5">
                {/* Seek bar + times underneath */}
                <div>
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
                    className="coco-seek w-full"
                    style={
                      {
                        "--range-progress": `${progressPercent}%`,
                      } as CSSProperties
                    }
                  />
                  <div className="mt-1 flex items-center justify-between text-[12px] text-text-muted tabular-nums">
                    <span>{formatTime(clampedTime)}</span>
                    <span>{formatTime(safeDuration)}</span>
                  </div>
                </div>

                {/* Transport buttons */}
                <div className="flex items-center justify-center gap-6">
                  {onTogglePlayMode ? (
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
                      <ModeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={onPrev}
                    disabled={!onPrev}
                    aria-label="上一首"
                    title="上一首"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-text-primary transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-30"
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
                    className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-wait disabled:opacity-60"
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
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-text-primary transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <SkipForward className="h-5 w-5" aria-hidden="true" />
                  </button>

                  {onTogglePlayMode ? (
                    <span className="inline-block h-8 w-8" aria-hidden="true" />
                  ) : null}
                </div>

                {/* Volume */}
                {onVolumeChange ? (
                  <div className="mx-auto flex w-44 items-center gap-2.5">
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
                      onChange={(event) =>
                        onVolumeChange(Number(event.target.value))
                      }
                      aria-label="音量"
                      aria-valuetext={`${volumePercent}%`}
                      className="coco-seek coco-seek-muted flex-1"
                      style={
                        {
                          "--range-progress": `${volumePercent}%`,
                        } as CSSProperties
                      }
                    />
                  </div>
                ) : null}
              </div>
            </section>

            {/* Right column: Centered plain-text lyrics */}
            <section
              className={cn(
                "min-h-0 flex-1 flex-col md:flex md:h-[min(76vh,680px)]",
                mobilePanel === "lyrics" ? "flex h-full" : "hidden"
              )}
            >
              <div
                ref={lyricScrollRef}
                className="provider-menu-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
              >
                {lyricLoading ? (
                  <div className="flex h-full items-center justify-center text-center">
                    <p className="text-[14px] text-text-muted">正在加载歌词…</p>
                  </div>
                ) : lyrics.length > 0 ? (
                  <div
                    key={trackKey ?? "empty"}
                    className="flex flex-col items-center gap-5 py-[24vh]"
                  >
                    {lyrics.map((line, index) => {
                      const active = index === activeIndex;
                      return (
                        <button
                          key={`${line.time}-${index}`}
                          ref={active ? activeLineRef : undefined}
                          type="button"
                          onClick={() => onSeek(line.time)}
                          aria-label={`跳转到 ${formatTime(line.time)}：${line.text}`}
                          aria-current={active ? "true" : undefined}
                          className={cn(
                            "block max-w-full cursor-pointer rounded-md text-center text-[22px] font-medium leading-[1.5] transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:text-[25px]",
                            active
                              ? "text-text-primary opacity-100"
                              : "text-text-primary/35 hover:text-text-primary/65"
                          )}
                        >
                          {line.text}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center text-center">
                    <p className="text-[14px] text-text-muted">暂无歌词</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
