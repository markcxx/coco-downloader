"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MusicItem } from "@/types/music";
import { handleFocusTrapKeyDown } from "./ui/focus-utils";

type LyricLine = {
  time: number;
  text: string;
};

interface FullscreenPlayerDrawerProps {
  isOpen: boolean;
  music: MusicItem | null;
  isPlaying: boolean;
  lyrics: LyricLine[];
  lyricLoading?: boolean;
  currentTime: number;
  duration: number;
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
  lyrics,
  lyricLoading = false,
  currentTime,
  duration,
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

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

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

  const activeLineRef = useRef<HTMLDivElement | null>(null);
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
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`全屏播放器：${music.title}`}
          tabIndex={-1}
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[120] overflow-hidden bg-player-backdrop text-player-on-backdrop outline-none"
        >
          {music.cover ? (
            <Image
              src={music.cover}
              alt=""
              fill
              sizes="100vw"
              className="scale-125 object-cover opacity-70 blur-3xl"
              unoptimized
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-br from-player-backdrop/80 via-player-backdrop/55 to-player-backdrop/85" />

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="fixed z-[160] flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-player-backdrop/45 text-player-on-backdrop shadow-md backdrop-blur-xl transition-colors hover:bg-player-on-backdrop/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            style={{
              top: "max(1rem, env(safe-area-inset-top))",
              right: "max(1rem, env(safe-area-inset-right))",
            }}
            aria-label="关闭播放器"
            title="关闭播放器"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="relative z-10 grid h-full w-full px-6 pb-8 pt-16 md:grid-cols-[minmax(320px,0.88fr)_minmax(420px,1.12fr)] md:gap-10 md:px-16 md:py-14 lg:pl-32 lg:pr-24 xl:pl-40 xl:pr-28">
            <section
              className={cn(
                "min-h-0 flex-col items-center justify-center md:flex",
                mobilePanel === "cover" ? "flex" : "hidden"
              )}
              onClick={() => setMobilePanel("lyrics")}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[8%] top-1/2 hidden h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-player-on-backdrop/10 blur-3xl md:block"
              />
              <div className="relative aspect-square w-full max-w-[min(340px,72vw)] overflow-hidden rounded-lg bg-player-on-backdrop/10 shadow-lg md:max-w-[360px]">
                {music.cover ? (
                  <Image
                    src={music.cover}
                    alt={music.title}
                    fill
                    sizes="(max-width: 768px) 70vw, 360px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-primary text-7xl font-bold text-on-primary">
                    {music.title[0]}
                  </div>
                )}
              </div>

              <div className="mt-6 w-full max-w-[520px] text-center">
                <h2 className="truncate text-2xl font-semibold leading-tight sm:text-3xl md:text-4xl">
                  {music.title}
                </h2>
                <p className="mt-2 truncate text-base text-player-on-backdrop/75 md:text-lg">
                  {music.artist}
                </p>
                {music.album ? (
                  <p className="mt-1 truncate text-sm text-player-on-backdrop/50">
                    {music.album}
                  </p>
                ) : null}
              </div>

              <div
                className="mt-7 w-full max-w-[520px]"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-center justify-center gap-4 sm:gap-5">
                  {onTogglePlayMode ? (
                    <button
                      type="button"
                      onClick={onTogglePlayMode}
                      aria-label={`播放模式：${modeLabel}`}
                      title={modeLabel}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-player-on-backdrop/12 text-player-on-backdrop/85 backdrop-blur-xl transition-colors hover:bg-player-on-backdrop/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <ModeIcon className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={onPrev}
                    disabled={!onPrev}
                    aria-label="上一首"
                    title="上一首"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-player-on-backdrop/12 text-player-on-backdrop/85 backdrop-blur-xl transition-colors hover:bg-player-on-backdrop/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <SkipBack className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onPlayPause}
                    aria-label={isPlaying ? "暂停" : "播放"}
                    title={isPlaying ? "暂停" : "播放"}
                    className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-player-on-backdrop text-player-backdrop shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring active:scale-95"
                  >
                    {isPlaying ? (
                      <Pause className="h-6 w-6 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onNext}
                    disabled={!onNext}
                    aria-label="下一首"
                    title="下一首"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-player-on-backdrop/12 text-player-on-backdrop/85 backdrop-blur-xl transition-colors hover:bg-player-on-backdrop/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <SkipForward className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-5">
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
                    className="coco-range coco-range-inverse"
                    style={
                      {
                        "--range-progress": `${progressPercent}%`,
                      } as CSSProperties
                    }
                  />
                  <div className="mt-1 flex justify-between px-0.5 text-xs font-medium tabular-nums text-player-on-backdrop/60">
                    <span>{formatTime(clampedTime)}</span>
                    <span>{formatTime(safeDuration)}</span>
                  </div>
                </div>
              </div>
            </section>

            <section
              className={cn(
                "min-h-0 overflow-hidden md:block md:pl-8 lg:pl-14",
                mobilePanel === "lyrics" ? "block" : "hidden"
              )}
              onClick={() => setMobilePanel("cover")}
            >
              <div
                ref={lyricScrollRef}
                className="provider-menu-scroll h-full overflow-y-auto overscroll-contain py-[28vh] text-center"
              >
                {lyricLoading ? (
                  <div className="text-xl font-medium text-player-on-backdrop/55">
                    歌词加载中...
                  </div>
                ) : lyrics.length > 0 ? (
                  <div className="mx-auto max-w-3xl space-y-5">
                    {lyrics.map((line, index) => {
                      const active = index === activeIndex;
                      return (
                        <div
                          key={`${line.time}-${index}`}
                          ref={active ? activeLineRef : undefined}
                          className={cn(
                            "text-center text-xl font-semibold leading-9 text-player-on-backdrop/40 transition-all duration-300 md:text-2xl md:leading-10",
                            active &&
                              "text-2xl text-player-on-backdrop motion-safe:scale-105 md:text-4xl md:leading-[3.25rem]"
                          )}
                        >
                          {line.text}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xl font-medium text-player-on-backdrop/55">
                    暂无歌词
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
