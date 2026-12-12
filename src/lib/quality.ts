import type { MusicItem } from "@/types/music";
import type { MusicChannel } from "./music-channels";

export type QualityOption = {
  value: string;
  label: string;
  quality: string;
  format: string;
};

type ProviderExtra = {
  selectedQuality?: string;
  selectedFormat?: string;
  selectedLevel?: string;
  level?: string;
  selectedParser?: string;
  qualityOptions?: QualityOption[];
};

export function buildQualityValue(extra?: ProviderExtra) {
  if (extra?.selectedParser) {
    return extra.selectedParser;
  }
  if (extra?.selectedLevel) {
    return extra.selectedLevel;
  }
  if (extra?.level) {
    return extra.level;
  }
  if (extra?.selectedQuality && extra?.selectedFormat) {
    return `${extra.selectedQuality}:${extra.selectedFormat}`;
  }
  return extra?.qualityOptions?.[0]?.value || "";
}

export function buildDownloadFilename(item: MusicItem) {
  const cleanTitle = item.title.replace(/\s+/g, " ").trim();
  const extra = getProviderExtra(item);
  const extension = extra?.selectedFormat?.toLowerCase() || "mp3";
  return `${cleanTitle}.${extension}`;
}

export function collectQualityOptions(items: MusicItem[]) {
  const map = new Map<string, QualityOption>();
  for (const item of items) {
    const options = getProviderExtra(item)?.qualityOptions || [];
    for (const option of options) {
      if (!map.has(option.value)) {
        map.set(option.value, option);
      }
    }
  }
  return [...map.values()].sort((a, b) => {
    const aQuality = Number(a.quality);
    const bQuality = Number(b.quality);
    if (!Number.isFinite(aQuality) || !Number.isFinite(bQuality)) return 0;
    return bQuality - aQuality;
  });
}

export function applyQualityChoice(item: MusicItem, value: string) {
  const match = getProviderExtra(item)?.qualityOptions?.find(option => option.value === value);
  if (!match) return item;
  if (item.provider === 'qq' || item.provider === 'kugou') return { ...item, extra: { ...(item.extra as Record<string, unknown>), selectedParser: match.value, selectedFormat: match.format } };
  if (item.provider !== 'netease' && item.provider !== 'gdstudio-netease') return item;
  return { ...item, extra: { ...(item.extra as Record<string, unknown>), selectedLevel: match.value, level: match.value } };
}

export function getQualityItems(items: MusicItem[]) {
  return items.filter((item) => (getProviderExtra(item)?.qualityOptions || []).length > 0);
}

export function shouldPromptQuality(item: MusicItem, downloadMode: MusicChannel["download"] | undefined) {
  return downloadMode !== "browser" && downloadMode !== "source-page" && Boolean(getProviderExtra(item)?.qualityOptions?.length);
}

export function getProviderExtra(item: MusicItem): ProviderExtra | undefined {
  if (!item.extra || typeof item.extra !== "object") return undefined;
  return item.extra as ProviderExtra;
}
