"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DownloadDrawer } from "@/components/DownloadDrawer";
import { FullscreenPlayerDrawer } from "@/components/FullscreenPlayerDrawer";
import { HomeSearchSection } from "@/components/HomeSearchSection";
import { PlayerBar } from "@/components/PlayerBar";
import { PlaylistDrawer } from "@/components/PlaylistDrawer";
import { QualitySelectModal } from "@/components/QualitySelectModal";
import { SearchResultsSection } from "@/components/SearchResultsSection";
import { SongBatchBar } from "@/components/music/SongBatchBar";
import { ConfirmDialog } from "@/components/ui";
import { useChannelSearch } from "@/hooks/useChannelSearch";
import { useDownloadManager } from "@/hooks/useDownloadManager";
import { usePlaylist } from "@/hooks/usePlaylist";
import { useWebPlayer } from "@/hooks/useWebPlayer";
import { isChannelSelectable, supportsBatchDownload } from "@/lib/music-channels";
import { cn } from "@/lib/utils";

function PanelQuerySync({
  onOpenDownloads,
  onOpenPlaylist,
}: {
  onOpenDownloads: () => void;
  onOpenPlaylist: () => void;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const panel = searchParams.get("panel");
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (!panel) {
      handledRef.current = null;
      return;
    }
    if (handledRef.current === panel) return;
    if (panel === "downloads") {
      handledRef.current = panel;
      onOpenDownloads();
      router.replace("/", { scroll: false });
    } else if (panel === "playlist") {
      handledRef.current = panel;
      onOpenPlaylist();
      router.replace("/", { scroll: false });
    }
  }, [panel, onOpenDownloads, onOpenPlaylist, router]);

  return null;
}

export default function Home() {
  const {
    activeMusic, playing, resolvingMusicId, currentTime, duration, volume, playMode,
    lyricLines, lyricLoading, playerDrawerOpen, setPlayerDrawerOpen, handlePlay,
    handleSeek, setVolume, togglePlayMode, canPrev, canNext, handlePrev, handleNext,
  } = useWebPlayer();
  const {
    query, setQuery, provider, changeChannel: selectChannel, results, visibleResults,
    resultFilter, setResultFilter, history: searchHistory, removeHistory, loading,
    loadingMore, searched, hasMore, error, performSearch: search, loadMore,
  } = useChannelSearch();
  const {
    items: playlist, has: inPlaylist, add: addToPlaylist, remove: removeFromPlaylist,
    open: isPlaylistOpen, setOpen: setIsPlaylistOpen,
  } = usePlaylist();
  const {
    tasks: downloadTasks, drawerOpen: isDrawerOpen, setDrawerOpen: setIsDrawerOpen,
    activeCount: activeDownloadCount,
    requestDownload, requestBatch, retryTask, qualityPrompt, batchConfirm,
    batchBusy, markHandedOff, removeTask, clearHistory,
  } = useDownloadManager();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const batchSupported = supportsBatchDownload(provider);

  const changeChannel = (id: string) => {
    if (!isChannelSelectable(id)) return;
    selectChannel(id);
    setSelectedIds(new Set());
  };

  const performSearch = (term: string) => {
    if (!term.trim() || loading) return;
    setSelectedIds(new Set());
    return search(term);
  };

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    await performSearch(query);
  };

  const handleBatchDownload = () =>
    requestBatch(results.filter((item) => selectedIds.has(item.id)));

  const handleOpenDownloadDrawer = useCallback(
    () => setIsDrawerOpen(true),
    [setIsDrawerOpen]
  );
  const handleCloseDownloadDrawer = useCallback(
    () => setIsDrawerOpen(false),
    [setIsDrawerOpen]
  );
  const handleOpenPlaylist = useCallback(
    () => setIsPlaylistOpen(true),
    [setIsPlaylistOpen]
  );
  const handleClosePlaylist = useCallback(
    () => setIsPlaylistOpen(false),
    [setIsPlaylistOpen]
  );
  const handleOpenPlayerDrawer = useCallback(
    () => setPlayerDrawerOpen(true),
    [setPlayerDrawerOpen]
  );
  const handleClosePlayerDrawer = useCallback(
    () => setPlayerDrawerOpen(false),
    [setPlayerDrawerOpen]
  );
  const handleClearSelection = useCallback(() => setSelectedIds(new Set()), []);

  const toggleSelection = useCallback((id: string) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = () => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      const allSelected = visibleResults.every((item) => next.has(item.id));
      for (const item of visibleResults) {
        if (allSelected) next.delete(item.id);
        else next.add(item.id);
      }
      return next;
    });
  };

  return (
    <main
      className={cn(
        "min-h-[calc(100vh-72px)] bg-background px-4 text-foreground",
        activeMusic && selectedIds.size > 0
          ? "pb-52"
          : activeMusic
            ? "pb-36"
            : selectedIds.size > 0
              ? "pb-32"
              : "pb-20"
      )}
    >
      <Suspense fallback={null}>
        <PanelQuerySync
          onOpenDownloads={handleOpenDownloadDrawer}
          onOpenPlaylist={handleOpenPlaylist}
        />
      </Suspense>
      {!searched ? (
        <div className="mx-auto max-w-[1160px] pt-4 sm:pt-8">
          <HomeSearchSection
            query={query}
            onQueryChange={setQuery}
            onSubmit={handleSearch}
            onSelectTerm={(term) => void performSearch(term)}
            provider={provider}
            onChangeChannel={changeChannel}
            history={searchHistory}
            onRemoveHistory={removeHistory}
            busy={loading}
            channelDisabled={loading || loadingMore}
          />
        </div>
      ) : (
        <SearchResultsSection
          query={query}
          onQueryChange={setQuery}
          onSubmit={handleSearch}
          onSelectTerm={(term) => void performSearch(term)}
          provider={provider}
          onChangeChannel={changeChannel}
          history={searchHistory}
          onRemoveHistory={removeHistory}
          results={results}
          visibleResults={visibleResults}
          resultFilter={resultFilter}
          onResultFilterChange={setResultFilter}
          loading={loading}
          loadingMore={loadingMore}
          hasMore={hasMore}
          error={error}
          onLoadMore={() => void loadMore()}
          selectedIds={selectedIds}
          onToggleSelection={toggleSelection}
          onToggleAll={toggleAll}
          batchBusy={batchBusy}
          onBatchDownload={() => void handleBatchDownload()}
          onDownloadOne={(item) => void requestDownload(item)}
          activeMusic={activeMusic}
          playing={playing}
          resolvingMusicId={resolvingMusicId}
          onPlay={(item, queue) => void handlePlay(item, queue)}
          inPlaylist={inPlaylist}
          onAddToPlaylist={addToPlaylist}
          onRemoveFromPlaylist={removeFromPlaylist}
        />
      )}

      <DownloadDrawer
        isOpen={isDrawerOpen}
        onOpen={handleOpenDownloadDrawer}
        onClose={handleCloseDownloadDrawer}
        tasks={downloadTasks}
        onBrowserHandoff={markHandedOff}
        onRemoveTask={removeTask}
        onClearCompleted={clearHistory}
        onRetryTask={(taskId) => {
          void retryTask(taskId);
        }}
      />
      <PlaylistDrawer
        isOpen={isPlaylistOpen}
        onClose={handleClosePlaylist}
        items={playlist}
        onPlay={(item) => void handlePlay(item, playlist)}
        onRemove={removeFromPlaylist}
        activeMusic={activeMusic}
        playing={playing}
      />
      <QualitySelectModal
        isOpen={qualityPrompt.open}
        title={qualityPrompt.mode === "batch" ? "选择批量下载音质" : "选择下载音质"}
        description="实际音质以渠道返回文件为准。"
        options={qualityPrompt.options}
        value={qualityPrompt.value}
        onChange={qualityPrompt.setValue}
        onClose={qualityPrompt.cancel}
        onConfirm={() => void qualityPrompt.confirm()}
      />
      <ConfirmDialog
        open={batchConfirm.open}
        title="确认批量下载"
        description={`即将下载 ${batchConfirm.count} 首歌曲，是否继续？`}
        confirmText="开始下载"
        cancelText="取消"
        onCancel={batchConfirm.cancel}
        onConfirm={() => {
          void batchConfirm.confirm();
        }}
      />
      <SongBatchBar
        count={selectedIds.size}
        busy={batchBusy}
        supported={batchSupported}
        hasPlayerDock={Boolean(activeMusic)}
        onDownload={() => void handleBatchDownload()}
        onClear={handleClearSelection}
      />
      <PlayerBar
        currentMusic={activeMusic}
        isPlaying={playing}
        isResolving={Boolean(activeMusic && resolvingMusicId === activeMusic.id)}
        onPlayPause={() => {
          if (activeMusic) void handlePlay(activeMusic);
        }}
        onNext={canNext ? handleNext : undefined}
        onPrev={canPrev ? handlePrev : undefined}
        playMode={playMode}
        onTogglePlayMode={togglePlayMode}
        currentTime={currentTime}
        duration={duration}
        onSeek={handleSeek}
        volume={volume}
        onVolumeChange={setVolume}
        onOpenPlayer={handleOpenPlayerDrawer}
        inPlaylist={activeMusic ? inPlaylist(activeMusic) : false}
        onTogglePlaylist={
          activeMusic
            ? () => {
                if (inPlaylist(activeMusic)) removeFromPlaylist(activeMusic);
                else addToPlaylist(activeMusic);
              }
            : undefined
        }
        onDownload={
          activeMusic
            ? () => {
                void requestDownload(activeMusic);
              }
            : undefined
        }
        activeDownloadCount={activeDownloadCount}
      />
      <FullscreenPlayerDrawer
        key={activeMusic ? `${activeMusic.provider}:${activeMusic.id}` : "empty"}
        isOpen={playerDrawerOpen}
        music={activeMusic}
        isPlaying={playing}
        isResolving={Boolean(activeMusic && resolvingMusicId === activeMusic.id)}
        lyrics={lyricLines}
        lyricLoading={lyricLoading}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        onVolumeChange={setVolume}
        onClose={handleClosePlayerDrawer}
        onPlayPause={() => {
          if (activeMusic) void handlePlay(activeMusic);
        }}
        onPrev={canPrev ? handlePrev : undefined}
        onNext={canNext ? handleNext : undefined}
        playMode={playMode}
        onTogglePlayMode={togglePlayMode}
        onSeek={handleSeek}
        inPlaylist={activeMusic ? inPlaylist(activeMusic) : false}
        onTogglePlaylist={
          activeMusic
            ? () => {
                if (inPlaylist(activeMusic)) removeFromPlaylist(activeMusic);
                else addToPlaylist(activeMusic);
              }
            : undefined
        }
        onDownload={
          activeMusic
            ? () => {
                void requestDownload(activeMusic);
              }
            : undefined
        }
      />
    </main>
  );
}
