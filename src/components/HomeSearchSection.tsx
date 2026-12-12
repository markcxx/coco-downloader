"use client";

import { useEffect, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent } from "react";
import { Flame, History, X } from "lucide-react";
import {
  getChannelAvailability,
  getMusicChannel,
  getMusicPlatform,
} from "@/lib/music-channels";
import { BrowserDownloadNotice } from "./BrowserDownloadNotice";
import { ChannelSelect } from "./ChannelSelect";
import { HomeHero } from "./HomeHero";
import { SearchField } from "./SearchField";
import { StatusBadge } from "./ui/StatusBadge";

const HOT_KEYWORDS = ["周杰伦", "林俊杰", "陈奕迅", "孙燕姿"] as const;

export interface HomeSearchSectionProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSelectTerm: (term: string) => void;
  provider: string;
  onChangeChannel: (id: string) => void;
  history: string[];
  onRemoveHistory: (term: string) => void;
  busy: boolean;
  channelDisabled: boolean;
}

export function HomeSearchSection({
  query,
  onQueryChange,
  onSubmit,
  onSelectTerm,
  provider,
  onChangeChannel,
  history,
  onRemoveHistory,
  busy,
  channelDisabled,
}: HomeSearchSectionProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);

  const activeChannel = getMusicChannel(provider);
  const activePlatform = getMusicPlatform(provider);
  const availability = getChannelAvailability(provider);

  useEffect(() => {
    if (!searchFocused) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (inputRef.current?.contains(target) || chipsRef.current?.contains(target)) {
        return;
      }
      setSearchFocused(false);
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [searchFocused]);

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && (inputRef.current?.contains(next) || chipsRef.current?.contains(next))) {
      return;
    }
    setSearchFocused(false);
  };

  const handleEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    setSearchFocused(false);
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.blur();
    }
  };

  const selectTerm = (term: string) => {
    setSearchFocused(false);
    onSelectTerm(term);
  };

  const chips =
    history.length > 0 ? (
      searchFocused ? (
        <div
          ref={chipsRef}
          onBlur={handleBlur}
          onKeyDown={handleEscape}
          role="group"
          aria-label="搜索历史"
          className="flex flex-wrap items-center justify-center gap-2 text-xs"
        >
          <span className="inline-flex items-center gap-1 font-medium text-text-muted">
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            搜索历史
          </span>
          {history.slice(0, 6).map((term) => (
            <div
              key={term}
              className="inline-flex max-w-full items-center rounded-full border border-border-subtle bg-surface-subtle text-text-primary transition-colors hover:border-border hover:bg-surface-hover"
            >
              <button
                type="button"
                disabled={busy}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectTerm(term)}
                className="max-w-[200px] cursor-pointer truncate py-1.5 pl-3 pr-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
              >
                {term}
              </button>
              <button
                type="button"
                aria-label={`删除搜索历史：${term}`}
                title="删除搜索历史"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onRemoveHistory(term)}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null
    ) : (
      <div
        role="group"
        aria-label="热门推荐"
        className="flex flex-wrap items-center justify-center gap-2 text-xs text-text-secondary"
      >
        <span className="inline-flex items-center gap-1 font-medium text-text-muted">
          <Flame className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          热门推荐
        </span>
        {HOT_KEYWORDS.map((term) => (
          <button
            type="button"
            key={term}
            disabled={busy}
            onClick={() => selectTerm(term)}
            className="cursor-pointer rounded-full border border-border-subtle bg-surface-subtle px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
          >
            {term}
          </button>
        ))}
      </div>
    );

  const footer = (
    <div className="space-y-2.5">
      {activeChannel ? (
        <p className="text-xs leading-5 text-text-secondary">
          <span className="font-medium text-text-primary">
            {activePlatform?.name} · {activeChannel.name}
          </span>
          {" · "}
          {activeChannel.description}
        </p>
      ) : null}

      {availability.status === "unstable" ? (
        <div
          role="status"
          className="mx-auto inline-flex max-w-xl flex-wrap items-center justify-center gap-2 rounded-lg border border-warning/30 bg-warning-soft/50 px-3 py-2 text-xs leading-5 text-text-secondary"
        >
          <StatusBadge status="unstable" title={availability.note} />
          <span>
            {availability.note || "该渠道当前不够稳定，如遇失败可重试或切换其他渠道。"}
          </span>
        </div>
      ) : null}

      {activeChannel?.download === "browser" ? <BrowserDownloadNotice /> : null}
    </div>
  );

  return (
    <HomeHero
      search={
        <SearchField
          size="hero"
          inputRef={inputRef}
          value={query}
          onChange={onQueryChange}
          onSubmit={(event) => {
            setSearchFocused(false);
            onSubmit(event);
          }}
          onFocus={() => setSearchFocused(true)}
          onBlur={handleBlur}
          onKeyDown={handleEscape}
          placeholder="输入歌曲名、歌手或专辑"
          label="搜索歌曲"
          busy={busy}
          prefix={
            <ChannelSelect
              value={provider}
              onChange={onChangeChannel}
              disabled={channelDisabled}
              getAvailability={getChannelAvailability}
            />
          }
        />
      }
      chips={chips}
      footer={footer}
    />
  );
}
