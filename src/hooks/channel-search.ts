import type { MusicItem } from '@/types/music';

export const SEARCH_PAGE_SIZE = 20;

export async function fetchSearchPage(query: string, provider: string, offset: number, continuation?: string) {
  const params = new URLSearchParams({
    q: query.trim(), provider, limit: String(SEARCH_PAGE_SIZE), offset: String(offset),
  });
  if (continuation) params.set('continue', continuation);
  const response = await fetch(`/api/search?${params}`, { signal: AbortSignal.timeout(35000) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '渠道请求失败，请重试或切换渠道');
  if (!Array.isArray(data.items)) throw new Error('渠道未返回有效的搜索结果');
  return data as { items: MusicItem[]; nextOffset?: number | null; continuation?: string };
}

export function mergePage(previous: MusicItem[], items: MusicItem[]) {
  const seen = new Set(previous.map(item => item.id));
  const merged = [...previous];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }
  return merged;
}
