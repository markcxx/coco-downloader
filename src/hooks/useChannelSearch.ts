"use client";

import { useEffect, useRef, useState } from 'react';
import { DEFAULT_CHANNEL_ID, isChannelSelectable } from '@/lib/music-channels';
import { readSearchHistory, readSearchProvider, savePreference, saveSearchProvider } from '@/lib/search-preferences';
import type { MusicItem } from '@/types/music';
import { fetchSearchPage, mergePage, SEARCH_PAGE_SIZE } from './channel-search';

type SearchError = { message: string; retry: () => void };

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.name === 'TimeoutError') return '渠道请求超时，请重试或切换渠道';
  return error instanceof Error ? error.message : fallback;
}

export function useChannelSearch() {
  const [query, setQuery] = useState('');
  const [provider, setProvider] = useState(DEFAULT_CHANNEL_ID);
  const [history, setHistory] = useState<string[]>([]);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [results, setResults] = useState<MusicItem[]>([]);
  const [resultFilter, setResultFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searched, setSearched] = useState(false);
  const [nextPage, setNextPage] = useState<{ offset: number; continuation?: string } | null>(null);
  const [error, setError] = useState<SearchError | null>(null);
  const requestId = useRef(0);
  const submittedQuery = useRef('');
  const pageInFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setHistory(readSearchHistory());
      setProvider(readSearchProvider());
      setPreferencesReady(true);
    });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (preferencesReady) savePreference('coco-search-history', history);
  }, [history, preferencesReady]);
  useEffect(() => {
    if (preferencesReady) saveSearchProvider(provider);
  }, [provider, preferencesReady]);

  function resetResults() {
    requestId.current++;
    setNextPage(null);
    pageInFlight.current = false;
    setError(null);
    setLoadingMore(false);
    setResults([]);
    setResultFilter('');
  }

  function changeChannel(id: string) {
    if (!isChannelSelectable(id)) return;
    resetResults();
    setLoading(false);
    setSearched(false);
    setProvider(id);
  }

  async function readPage(term: string, id: number, previous: MusicItem[], offset: number, continuation?: string) {
    const page = await fetchSearchPage(term, provider, offset, continuation);
    if (id !== requestId.current) return;
    const merged = mergePage(previous, page.items);
    let next = page.nextOffset;
    if (next === undefined) {
      const fullPage = page.items.length === SEARCH_PAGE_SIZE && merged.length > previous.length;
      next = fullPage ? offset + page.items.length : null;
    }
    setResults(merged);
    setNextPage(next !== null && next > offset ? { offset: next, continuation: page.continuation } : null);
  }

  async function performSearch(value: string) {
    const term = value.trim();
    if (!term) return;
    resetResults();
    const id = requestId.current;
    submittedQuery.current = term;
    setQuery(term);
    setHistory(previous => [term, ...previous.filter(entry => entry !== term)].slice(0, 100));
    setSearched(true);
    setLoading(true);
    try {
      await readPage(term, id, [], 0);
    } catch (cause) {
      if (id === requestId.current) setError({
        message: errorMessage(cause, '搜索失败，请重试或切换渠道'),
        retry: () => void performSearch(term),
      });
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  async function loadMore() {
    if (loading || pageInFlight.current || !nextPage) return;
    const id = requestId.current;
    pageInFlight.current = true;
    setError(null);
    setLoadingMore(true);
    try {
      await readPage(submittedQuery.current, id, results, nextPage.offset, nextPage.continuation);
    } catch (cause) {
      if (id === requestId.current) setError({ message: errorMessage(cause, '加载失败'), retry: loadMore });
    } finally {
      if (id === requestId.current) {
        pageInFlight.current = false;
        setLoadingMore(false);
      }
    }
  }

  const filter = resultFilter.trim().toLowerCase();
  const visibleResults = results.filter(item => `${item.title} ${item.artist} ${item.album || ''}`.toLowerCase().includes(filter));
  const removeHistory = (term: string) => setHistory(previous => previous.filter(entry => entry !== term));
  return {
    query, setQuery, provider, changeChannel, results, visibleResults, resultFilter, setResultFilter,
    loading, loadingMore, searched, hasMore: nextPage !== null, error, performSearch, loadMore, history, removeHistory, preferencesReady,
  };
}
