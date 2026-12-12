"use client";
import React, { useState } from "react";
import { Download, Heart, ListChecks, Loader2, Music, Play, X } from "lucide-react";
import { Modal } from "antd";
import { SearchField } from "@/components/SearchField";
import { ChannelSelect } from "@/components/ChannelSelect";
import { SongList, SongRowActions, SongListToolbar, SongActionButton } from "@/components/music/SongList";
import { SongBatchBar } from "@/components/music/SongBatchBar";
import { PlaylistDrawer } from "@/components/PlaylistDrawer";
import { DownloadDrawer } from "@/components/DownloadDrawer";
import { BrowserDownloadNotice } from "@/components/BrowserDownloadNotice";
import { QualitySelectModal } from "@/components/QualitySelectModal";
import { getMusicChannel, getMusicPlatform, isChannelSelectable, supportsBatchDownload } from "@/lib/music-channels";
import { PlayerBar } from '@/components/PlayerBar';
import { FullscreenPlayerDrawer } from '@/components/FullscreenPlayerDrawer';
import { useWebPlayer } from '@/hooks/useWebPlayer';
import { useChannelSearch } from "@/hooks/useChannelSearch";
import { useDownloadManager } from "@/hooks/useDownloadManager";
import { usePlaylist } from "@/hooks/usePlaylist";

export default function Home() {
  const { activeMusic, playing, resolvingMusicId, currentTime, duration, volume, playMode, lyricLines, lyricLoading, playerDrawerOpen, setPlayerDrawerOpen, handlePlay, handleSeek, setVolume, togglePlayMode, canPrev, canNext, handlePrev, handleNext } = useWebPlayer();
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { query, setQuery, provider, changeChannel: select, results, visibleResults, resultFilter, setResultFilter,
    history: searchHistory, removeHistory, loading, loadingMore, searched, hasMore: hasMoreResults,
    error, performSearch: search, loadMore: handleLoadMore } = useChannelSearch();
  const { items: playlist, has, add: addToPlaylist, remove: removeFromPlaylist, open: isPlaylistOpen, setOpen: setIsPlaylistOpen } = usePlaylist();
  const { tasks: downloadTasks, drawerOpen: isDrawerOpen, setDrawerOpen: setIsDrawerOpen, requestDownload: requestDownloadOne,
    requestBatch, qualityPrompt, batchConfirm, batchBusy: downloadingCount, markHandedOff, removeTask, clearHistory } = useDownloadManager();
  const handleBatchDownload = () => requestBatch(results.filter(item => selectedIds.has(item.id)));
  const changeChannel = (id: string) => {
    if (!isChannelSelectable(id)) return;
    select(id);
    setSelectedIds(new Set());
  };
  const performSearch = (q: string) => {
    if (!q.trim() || loading) return;
    setSelectedIds(new Set());
    return search(q);
  };
  const activeChannel = getMusicChannel(provider);
  const activePlatform = getMusicPlatform(provider);
  const batchSupported = supportsBatchDownload(provider);
  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    await performSearch(query);
  };
  const toggleSelection = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const toggleAll = () => setSelectedIds(previous => {
    const next = new Set(previous), all = visibleResults.every(item => next.has(item.id));
    for (const item of visibleResults) { if (all) next.delete(item.id); else next.add(item.id); }
    return next;
  });

  return <main className="min-h-screen bg-[#fcf9f8] px-4 py-10 pb-28 text-[#1b1b1c] dark:bg-[#111315] dark:text-[#f3f0ef]">
    <div className="mx-auto max-w-[1160px]">
      <header className="mx-auto mb-8 flex max-w-3xl flex-col items-center gap-5">
        <Music size={48} className="text-[#005faa] dark:text-[#a3c9ff]" />
        <h1 className="text-3xl font-bold">COCO音乐下载站</h1>
        <p className="text-center text-sm text-slate-500">选择渠道搜索歌曲，支持单曲和批量下载。渠道可用性以实际返回为准。</p>
        <SearchField onFocus={() => setSearchFocused(true)} value={query} onChange={setQuery} onSubmit={handleSearch} placeholder="输入歌曲名、歌手或专辑" label="搜索歌曲" busy={loading} prefix={<ChannelSelect value={provider} onChange={changeChannel} disabled={loading || loadingMore} />} />
        {searchFocused && searchHistory.length > 0 && <div className="flex w-full flex-wrap items-center gap-2 text-xs" role="group" aria-label="搜索历史">
          <span className="mr-1 font-medium text-[#404752] dark:text-[#c6c6c7]">搜索历史:</span>
          {searchHistory.slice(0, 5).map(term => <div key={term} className="flex items-center rounded-full bg-[#f0eded] dark:bg-[#242526]">
            <button type="button" disabled={loading} onClick={() => void performSearch(term)} className="cursor-pointer py-1.5 pl-3 pr-1 disabled:opacity-50">{term}</button>
            <button type="button" aria-label={`删除搜索历史：${term}`} onClick={() => removeHistory(term)} className="cursor-pointer p-1.5 hover:text-[#ba1a1a]"><X size={12} /></button>
          </div>)}
        </div>}
        {!searched && !searchFocused && <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#404752] dark:text-[#c6c6c7]">
          <span>热门推荐:</span>
          {["周杰伦", "林俊杰", "陈奕迅", "孙燕姿"].map(term => <button type="button" key={term} disabled={loading} onClick={() => void performSearch(term)} className="cursor-pointer rounded-full bg-[#f0eded] px-3 py-1.5 dark:bg-[#242526]">{term}</button>)}
        </div>}
        {activeChannel && <p className="text-sm text-slate-500">{activePlatform?.name} / {activeChannel.name} · {activeChannel.description}</p>}
        {activeChannel?.download === 'browser' && <BrowserDownloadNotice />}
      </header>
      {error && <p role="alert">{error.message} <button onClick={error.retry}>重试</button></p>}
      {loading ? <div className="flex justify-center gap-3 py-16"><Loader2 className="animate-spin" />正在搜索歌曲…</div> : results.length > 0 ? <>
        <h2 className="mb-5 text-2xl font-semibold">搜索结果 · {results.length} 首</h2>
        <SongListToolbar query={resultFilter} onQueryChange={setResultFilter}>
          <SongActionButton primary disabled={!visibleResults.some(item => getMusicChannel(item.provider)?.preview !== false)} onClick={() => { const first = visibleResults.find(item => getMusicChannel(item.provider)?.preview !== false); if (first) void handlePlay(first, visibleResults); }}><Play size={16} />播放列表</SongActionButton>
          <SongActionButton primary disabled={!selectedIds.size || downloadingCount > 0 || !batchSupported} onClick={() => void handleBatchDownload()}><Download size={16} />下载所选 {selectedIds.size || ""}</SongActionButton>
          <SongActionButton onClick={toggleAll}><ListChecks size={16} />选择当前列表</SongActionButton>
        </SongListToolbar>
        <SongList activeMusic={activeMusic} playing={playing} resolvingId={resolvingMusicId} onPlay={item => void handlePlay(item, visibleResults)} items={visibleResults} selectedIds={selectedIds} onToggle={toggleSelection} onToggleAll={toggleAll} renderActions={item => <SongRowActions onPlay={() => void handlePlay(item, visibleResults)} playing={activeMusic?.id === item.id && activeMusic?.provider === item.provider && playing} resolving={resolvingMusicId === item.id} previewDisabled={getMusicChannel(item.provider)?.preview === false} item={item} selected={selectedIds.has(item.id)} onToggleSelection={() => toggleSelection(item.id)} onDownload={() => void requestDownloadOne(item)} downloadLabel={getMusicChannel(item.provider)?.download === 'source-page' ? '前往源站下载' : '下载'}>
          <button type="button" onClick={() => addToPlaylist(item)} aria-label={has(item) ? '已加入歌单' : '添加到歌单'} title="添加到歌单"><Heart size={22} className={has(item) ? 'fill-current text-rose-500' : ''} /></button>
        </SongRowActions>} />
        {hasMoreResults && <div className="mt-6 text-center"><button className="cursor-pointer rounded-full border px-6 py-2" disabled={loadingMore} onClick={() => void handleLoadMore()}>{loadingMore ? '加载中…' : '加载更多'}</button></div>}
      </> : searched && !error ? <p className="py-16 text-center text-slate-500">未找到相关歌曲，请更换关键词或渠道。</p> : null}
    </div>
    <DownloadDrawer isOpen={isDrawerOpen} onOpen={()=>setIsDrawerOpen(true)} onClose={()=>setIsDrawerOpen(false)} tasks={downloadTasks} onBrowserHandoff={markHandedOff} onRemoveTask={removeTask} onClearCompleted={clearHistory} />
    <PlaylistDrawer isOpen={isPlaylistOpen} onClose={() => setIsPlaylistOpen(false)} items={playlist} onPlay={item => void handlePlay(item, playlist)} onRemove={removeFromPlaylist} />
    <QualitySelectModal isOpen={qualityPrompt.open} title="选择下载音质" description="实际音质以渠道返回文件为准。" options={qualityPrompt.options} value={qualityPrompt.value} onChange={qualityPrompt.setValue} onClose={qualityPrompt.cancel} onConfirm={qualityPrompt.confirm} />
    <Modal open={batchConfirm.open} title="确认批量下载" onCancel={batchConfirm.cancel} onOk={batchConfirm.confirm}>即将下载 {batchConfirm.count} 首歌曲，是否继续？</Modal>
    <SongBatchBar count={selectedIds.size} busy={downloadingCount} supported={batchSupported} onDownload={()=>void handleBatchDownload()} onClear={()=>setSelectedIds(new Set())} />
      {/* Player Bar */}

        {activeMusic && (
          <PlayerBar 
            currentMusic={activeMusic}
            isPlaying={playing}
            isResolving={resolvingMusicId === activeMusic.id}
            onPlayPause={() => { void handlePlay(activeMusic); }}
            onNext={canNext ? handleNext : undefined}
            onPrev={canPrev ? handlePrev : undefined}
            playMode={playMode}
            onTogglePlayMode={togglePlayMode}
            currentTime={currentTime}
            duration={duration}
            onSeek={handleSeek}
            volume={volume}
            onVolumeChange={setVolume}
            onOpenPlayer={() => setPlayerDrawerOpen(true)}
          />
        )}


      <FullscreenPlayerDrawer
        key={activeMusic ? `${activeMusic.provider}:${activeMusic.id}` : "empty"}
        isOpen={playerDrawerOpen}
        music={activeMusic}
        isPlaying={playing}
        lyrics={lyricLines}
        lyricLoading={lyricLoading}
        currentTime={currentTime}
        duration={duration}
        onClose={() => setPlayerDrawerOpen(false)}
        onPlayPause={() => { if (activeMusic) void handlePlay(activeMusic); }}
        onPrev={canPrev ? handlePrev : undefined}
        onNext={canNext ? handleNext : undefined}
        onSeek={handleSeek}
      />
  </main>;
}
