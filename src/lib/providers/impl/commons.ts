import axios from 'axios';
import * as cheerio from 'cheerio';
import { formatSeconds, originalFormat } from '../catalog-audio';
import type { MusicItem, MusicProvider } from '@/types/music';

const api = 'https://commons.wikimedia.org/w/api.php';
type FilePage = {
  pageid: number; index?: number; title: string;
  videoinfo?: Array<{ url: string; duration?: number; mime: string; width: number; height: number;
    descriptionurl?: string; extmetadata?: Record<string, { value?: string }> }>;
};

type SearchResponse = {
  error?: { info: string };
  query?: { pages: FilePage[] };
  continue?: { gsroffset?: number; sroffset?: number; continue?: string };
};

function plain(html?: string) {
  return html ? cheerio.load(html, {}, false).text().trim() : '';
}

async function searchFiles(params: Record<string, string | number>) {
  const { data } = await axios.get<SearchResponse>(api, {
    params: { action: 'query', format: 'json', formatversion: 2, prop: 'videoinfo', viprop: 'url|size|mime|extmetadata',
      viextmetadatafilter: 'Artist|ObjectName|LicenseShortName|LicenseUrl|Collection', ...params },
    headers: { 'User-Agent': 'CoCo-Downloader/0.2 (https://github.com/markcxx/coco-downloader)' }, timeout: 15000,
  });
  if (data.error) throw new Error(data.error.info);
  return data;
}

function originalFile(value: string) {
  const url = new URL(value);
  const type = originalFormat(url.pathname);
  if (!type || url.origin !== 'https://upload.wikimedia.org' || url.username || url.password ||
      !/^\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\/[^/]+$/.test(url.pathname)) return;
  return { url: url.href, type };
}

function audio(page?: FilePage) {
  const info = page?.videoinfo?.[0];
  if (!info || info.width || info.height || !/^(audio\/|application\/ogg$)/.test(info.mime)) return;
  const original = originalFile(info.url);
  if (original) return { info, ...original };
}

export class CommonsProvider implements MusicProvider {
  name = 'commons';

  async search(query: string, limit = 20, offset = 0): Promise<MusicItem[]> {
    return (await this.searchPage(query, limit, offset)).items;
  }

  async searchPage(query: string, limit = 20, offset = 0, continuation?: string) {
    const data = await searchFiles({ generator: 'search', gsrsearch: query + ' filetype:audio', gsrnamespace: 6,
      gsrlimit: limit, gsroffset: offset, ...(continuation ? { continue: continuation } : {}) });
    const items = (data.query?.pages || []).sort((a, b) => (a.index || 0) - (b.index || 0)).flatMap(page => {
      const file = audio(page);
      if (!file) return [];
      const meta = file.info.extmetadata || {};
      return [{ id: file.url, title: plain(meta.ObjectName?.value) || page.title.replace(/^File:/, ''),
        artist: plain(meta.Artist?.value) || '未知作者', album: plain(meta.Collection?.value) || undefined,
        duration: formatSeconds(file.info.duration), provider: this.name, extra: { selectedFormat: file.type,
          sourcePage: file.info.descriptionurl, license: plain(meta.LicenseShortName?.value), licenseUrl: meta.LicenseUrl?.value } }];
    });
    const next = data.continue?.gsroffset ?? data.continue?.sroffset;
    const nextOffset = typeof next === 'number' && Number.isSafeInteger(next) && next > offset ? next : null;
    return { items, nextOffset, continuation: data.continue?.continue };
  }

  async getPlayInfo(id: string) {
    const file = originalFile(id);
    if (!file) throw new Error('共享资源文件地址无效');
    return file;
  }
}
