"use client";

import { useRef, type FormEvent } from "react";
import {
  Download,
  ListCheck,
  ListChecks,
  ListPlus,
  Loader2,
  Play,
} from "lucide-react";
import {
  getChannelAvailability,
  getMusicChannel,
  getMusicPlatform,
  supportsBatchDownload,
} from "@/lib/music-channels";
import type { MusicItem } from "@/types/music";
import { BrowserDownloadNotice } from "./BrowserDownloadNotice";
import { ChannelSelect, type ChannelSelectHandle } from "./ChannelSelect";
import { ResultsHeader } from "./ResultsHeader";
import { SearchField } from "./SearchField";
import { SearchHistoryChips, useSearchHistoryFocus } from "./SearchHistoryChips";
import { SearchStatus } from "./SearchStatus";
import {
  SongActionButton,
  SongList,
  SongListToolbar,
  SongRowActions,
} from "./music/SongList";
import { Button, StatusBadge } from "./ui";

export interface SearchResultsSectionProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSelectTerm: (term: string) => void;
  provider: string;
  onChangeChannel: (id: string) => void;
  history: string[];
  onRemoveHistory: (term: string) => void;
  results: MusicItem[];
  visibleResults: MusicItem[];
  resultFilter: string;
  onResultFilterChange: (value: string) => void;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: { message: string; retry: () => void } | null;
  onLoadMore: () => void;
  selectedIds: Set<string>;
  onToggleSelection: (id: string) => void;
  onToggleAll: () => void;
  batchBusy: number;
  onBatchDownload: () => void;
  onDownloadOne: (item: MusicItem) => void;
  activeMusic: MusicItem | null;
  playing: boolean;
  resolvingMusicId: string | null;
  onPlayQueue: (songs: MusicItem[]) => void;
  onPlay: (item: MusicItem, queue: MusicItem[]) => void;
  inPlaylist: (item: MusicItem) => boolean;
  onAddToPlaylist: (item: MusicItem) => void;
  onRemoveFromPlaylist: (item: MusicItem) => void;
}

export function SearchResultsSection({
  query,
  onQueryChange,
  onSubmit,
  onSelectTerm,
  provider,
  onChangeChannel,
  history,
  onRemoveHistory,
  results,
  visibleResults,
  resultFilter,
  onResultFilterChange,
  loading,
  loadingMore,
  hasMore,
  error,
  onLoadMore,
  selectedIds,
  onToggleSelection,
  onToggleAll,
  batchBusy,
  onBatchDownload,
  onDownloadOne,
  activeMusic,
  playing,
  resolvingMusicId,
  onPlay,
  onPlayQueue,
  inPlaylist,
  onAddToPlaylist,
  onRemoveFromPlaylist,
}: SearchResultsSectionProps) {
  const channelSelectRef = useRef<ChannelSelectHandle>(null);
  const {
    focused: searchFocused,
    setFocused: setSearchFocused,
    inputRef,
    chipsRef,
    handleBlur,
    handleKeyDown: handleEscape,
  } = useSearchHistoryFocus();

  const selectTerm = (term: string) => {
    setSearchFocused(false);
    onSelectTerm(term);
  };

  const activeChannel = getMusicChannel(provider);
  const activePlatform = getMusicPlatform(provider);
  const availability = getChannelAvailability(provider);
  const batchSupported = supportsBatchDownload(provider);
  const firstPlayable = visibleResults.find(
    (item) => getMusicChannel(item.provider)?.preview !== false
  );
  const allVisibleSelected =
    visibleResults.length > 0 &&
    visibleResults.every((item) => selectedIds.has(item.id));

  const openChannelPicker = () => {
    channelSelectRef.current?.open();
  };

  return (
    <>
      <ResultsHeader
        resultCount={results.length}
        subtitle={
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span className="truncate">
              {activePlatform?.name} · {activeChannel?.name}
              {resultFilter.trim() ? ` · 已筛选 ${visibleResults.length} 首` : ""}
            </span>
            {availability.status === "unstable" ? (
              <StatusBadge status="unstable" title={availability.note} />
            ) : null}
          </span>
        }
        search={
          <div className="relative">
            <SearchField
              size="compact"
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
              busy={loading}
              prefix={
                <ChannelSelect
                  ref={channelSelectRef}
                  size="compact"
                  value={provider}
                  onChange={onChangeChannel}
                  disabled={loading || loadingMore}
                  getAvailability={getChannelAvailability}
                />
              }
            />
            {searchFocused && history.length > 0 ? (
              <SearchHistoryChips
                containerRef={chipsRef}
                history={history}
                busy={loading}
                onSelect={selectTerm}
                onRemove={onRemoveHistory}
                onBlur={handleBlur}
                onKeyDown={handleEscape}
                className="absolute inset-x-0 top-[calc(100%+8px)] z-40 rounded-2xl border border-border-dock bg-surface-panel p-3 shadow-panel backdrop-blur-2xl"
              />
            ) : null}
          </div>
        }
        toolbar={
          results.length > 0 ? (
            <SongListToolbar
              className="m-0"
              query={resultFilter}
              onQueryChange={onResultFilterChange}
            >
              <SongActionButton
                primary
                disabled={!firstPlayable}
                onClick={() => onPlayQueue(visibleResults)}
              >
                <Play size={15} aria-hidden="true" />
                播放全部
              </SongActionButton>
              <SongActionButton
                primary
                disabled={!selectedIds.size || batchBusy > 0 || !batchSupported}
                onClick={onBatchDownload}
              >
                <Download size={15} aria-hidden="true" />
                {selectedIds.size > 0 ? `下载所选 ${selectedIds.size}` : "下载所选"}
              </SongActionButton>
              <SongActionButton
                disabled={visibleResults.length === 0}
                onClick={onToggleAll}
              >
                <ListChecks size={15} aria-hidden="true" />
                {allVisibleSelected ? "取消全选" : "全选"}
              </SongActionButton>
            </SongListToolbar>
          ) : undefined
        }
      />

      <div className="mx-auto max-w-[1160px] pt-4">
        {availability.status === "unstable" && availability.note ? (
          <div
            role="status"
            className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-warning/30 bg-warning-soft/50 px-3 py-2 text-xs leading-5 text-text-secondary"
          >
            <StatusBadge status="unstable" title={availability.note} />
            <span>{availability.note}</span>
          </div>
        ) : null}
        {activeChannel?.download === "browser" ? (
          <BrowserDownloadNotice className="mb-3" />
        ) : null}

        {loading ? (
          <SearchStatus state="loading" />
        ) : results.length > 0 || hasMore ? (
          <>
            {results.length > 0 && <SongList
              items={visibleResults}
              selectedIds={selectedIds}
              onToggle={onToggleSelection}
              onToggleAll={onToggleAll}
              activeMusic={activeMusic}
              playing={playing}
              resolvingId={resolvingMusicId}
              onPlay={(item) => onPlay(item, visibleResults)}
              isPreviewDisabled={(item) =>
                getMusicChannel(item.provider)?.preview === false
              }
              emptyText="没有匹配当前筛选条件的歌曲"
              renderActions={(item) => {
                const added = inPlaylist(item);
                const channel = getMusicChannel(item.provider);
                return (
                  <SongRowActions
                    item={item}
                    onPlay={() => onPlay(item, visibleResults)}
                    playing={
                      activeMusic?.id === item.id &&
                      activeMusic?.provider === item.provider &&
                      playing
                    }
                    resolving={resolvingMusicId === item.id}
                    previewDisabled={channel?.preview === false}
                    selected={selectedIds.has(item.id)}
                    onToggleSelection={() => onToggleSelection(item.id)}
                    onDownload={() => onDownloadOne(item)}
                    downloadLabel={
                      channel?.download === "source-page" ? "前往源站下载" : "下载"
                    }
                  >
                    <button
                      type="button"
                      onClick={() =>
                        added ? onRemoveFromPlaylist(item) : onAddToPlaylist(item)
                      }
                      aria-label={
                        added
                          ? `从歌单移除 ${item.title}`
                          : `将 ${item.title} 添加到歌单`
                      }
                      aria-pressed={added}
                      title={added ? "已加入歌单（点击移除）" : "添加到歌单"}
                    >
                      {added ? (
                        <ListCheck size={20} aria-hidden="true" />
                      ) : (
                        <ListPlus size={20} aria-hidden="true" />
                      )}
                    </button>
                  </SongRowActions>
                );
              }}
            />}

            {error ? (
              <SearchStatus
                state="error"
                message={error.message}
                onRetry={error.retry}
                onSwitchChannel={openChannelPicker}
                className="mt-4"
              />
            ) : hasMore ? (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="secondary"
                  size="md"
                  pill
                  disabled={loadingMore}
                  onClick={onLoadMore}
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      加载中…
                    </>
                  ) : (
                    "加载更多"
                  )}
                </Button>
              </div>
            ) : null}
          </>
        ) : error ? (
          <SearchStatus
            state="error"
            message={error.message}
            onRetry={error.retry}
            onSwitchChannel={openChannelPicker}
          />
        ) : (
          <SearchStatus state="empty" onSwitchChannel={openChannelPicker} />
        )}
      </div>
    </>
  );
}
