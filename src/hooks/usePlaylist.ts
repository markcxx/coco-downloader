"use client";
import { useState, useEffect } from "react";
import { readPlaylist, savePreference, samePlaylistSong } from "@/lib/search-preferences";
import type { MusicItem } from "@/types/music";

export function usePlaylist() {
  const [playlist, setPlaylist] = useState<MusicItem[]>([]);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);
  const [preferencesReady, setPreferencesReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setPlaylist(readPlaylist());
      setPreferencesReady(true);
    });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (preferencesReady) savePreference('coco-playlist', playlist);
  }, [playlist, preferencesReady]);
  useEffect(() => {
    const toggle = () => setIsPlaylistOpen(open => !open);
    window.addEventListener('toggle-playlist', toggle);
    return () => window.removeEventListener('toggle-playlist', toggle);
  }, []);
  const addToPlaylist = (item: MusicItem) => setPlaylist(previous =>
    previous.some(song => samePlaylistSong(song, item)) ? previous : [...previous, item]);
  const removeFromPlaylist = (item: MusicItem) => setPlaylist(previous =>
    previous.filter(song => !samePlaylistSong(song, item)));
  return { items: playlist, has: (item: MusicItem) => playlist.some(song => samePlaylistSong(song, item)),
    add: addToPlaylist, remove: removeFromPlaylist, open: isPlaylistOpen, setOpen: setIsPlaylistOpen };
}
