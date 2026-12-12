import axios from 'axios';
import { validateAudioLink } from '@/lib/providers/audio-link';
import { directAudioUrl } from '@/lib/download-url';
import { formatSeconds, originalFormat } from '../catalog-audio';
import type { MusicItem, MusicProvider } from '@/types/music';

const api = 'https://api.audius.co/v1/tracks';
type Track = {
  id: string; title: string; duration: number; user?: { name?: string };
  artwork?: Record<string, string>; album_backlink?: { playlist_name?: string };
  stream?: { url?: string }; download?: { url?: string };
  orig_filename?: string; is_downloadable: boolean; is_download_gated: boolean;
  is_stream_gated: boolean; access?: { download?: boolean; stream?: boolean };
};

function canDownload(track?: Track) {
  return track?.is_downloadable && track.is_download_gated === false && track.is_stream_gated === false &&
    track.access?.download === true && track.access.stream === true;
}

export class AudiusProvider implements MusicProvider {
  name = 'audius';

  async search(query: string, limit = 20, offset = 0): Promise<MusicItem[]> {
    const { data } = await axios.get<{ data: Track[] }>(api + '/search', {
      params: { query, limit: 100, has_downloads: 'true', app_name: 'CoCo' },
      timeout: 15000,
    });
    return data.data.flatMap(track => {
      const format = originalFormat(track.orig_filename);
      if (!canDownload(track) || !format || !track.title || !track.user?.name || !/^[a-zA-Z0-9]+$/.test(track.id)) return [];
      return [{ id: track.id, title: track.title, artist: track.user.name, provider: this.name,
        album: track.album_backlink?.playlist_name, cover: track.artwork?.['480x480'] || track.artwork?.['150x150'],
        duration: formatSeconds(track.duration), extra: { selectedFormat: format } }];
    }).slice(offset, offset + limit);
  }

  async getPlayInfo(id: string, extra?: unknown) {
    if (!/^[a-zA-Z0-9]+$/.test(id)) throw new Error('Audius 曲目 ID 无效');
    const { data } = await axios.get<{ data: Track }>(api + '/' + id, { params: { app_name: 'CoCo' }, timeout: 15000 });
    const type = originalFormat(data.data?.orig_filename);
    if (data.data?.id !== id || !canDownload(data.data) || !type) throw new Error('作者未开放此音频文件的免费下载');
    const playback = (extra as { usage?: string } | undefined)?.usage === 'playback';
    const mode = playback ? 'stream' : 'download';
    const media = data.data[mode]?.url;
    const url = media?.startsWith('https://') && directAudioUrl(media);
    const fallback = `${api}/${id}/${mode}?app_name=CoCo`;
    const format = playback ? 'mp3' : type;
    if (url) {
      try {
        const result = await validateAudioLink(url, { timeout: 5000 });
        return { url: result.url, type: format };
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        if (status && status < 500) throw error;
      }
    }
    const result = await validateAudioLink(fallback, { timeout: 8000 });
    return { url: result.url, type: format };
  }
}
