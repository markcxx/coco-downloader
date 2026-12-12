export type ChannelAvailability = 'available' | 'unstable' | 'offline';

const checkedAt = '2026-12-13';

export type MusicChannel = {
  id: string;
  name: string;
  description: string;
  badges: string[];
  download: 'direct' | 'browser' | 'source-page';
  preview: boolean;
  availability: ChannelAvailability;
  availabilityNote?: string;
  checkedAt?: string;
};

export type MusicPlatform = {
  id: string;
  name: string;
  channels: MusicChannel[];
  unavailableReason?: string;
};

export const MUSIC_PLATFORMS: MusicPlatform[] = [
  {
    id: 'netease', name: '网易云音乐', channels: [
      { id: 'netease', name: 'Meting', description: '搜索网易云曲库，支持标准、极高和无损音质。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'available', checkedAt },
      { id: 'gdstudio-netease', name: 'GD音乐台', description: '搜索网易云曲库，支持在线播放和多音质下载。可用音质以歌曲实际返回为准。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'offline', availabilityNote: '搜索接口返回 401，暂时无法访问。', checkedAt },
      { id: 'at38-netease', name: '51ape', description: '搜索网易云曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'available', checkedAt },
      { id: 'jianbin-netease', name: '煎饼', description: '搜索网易云曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'unstable', availabilityNote: '源站偶尔限制解析请求（429），请稍后重试。', checkedAt },
    ],
  },
  {
    id: 'qq', name: 'QQ音乐', channels: [
      { id: 'qq', name: 'VKeys', description: '搜索 QQ 音乐曲库，下载优先选择高音质。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'unstable', availabilityNote: '部分歌曲未返回可用音频地址，搜索偶尔要求登录。', checkedAt },
      { id: 'at38-qq', name: '51ape', description: '搜索 QQ 音乐曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'available', checkedAt },
      { id: 'jianbin-qq', name: '煎饼', description: '搜索 QQ 音乐曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'unstable', availabilityNote: '源站偶尔限制解析请求（429），请稍后重试。', checkedAt },
    ],
  },
  {
    id: 'kugou', name: '酷狗音乐', channels: [
      { id: 'jianbin-kugou', name: '煎饼', description: '搜索酷狗曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'unstable', availabilityNote: '部分歌曲解析超时或被限流，请稍后重试。', checkedAt },
      { id: 'kugou', name: '90svip', description: '搜索酷狗曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'offline', availabilityNote: '可以搜索，但解析服务未能返回可下载的音频。', checkedAt },
    ],
  },
  {
    id: 'kuwo', name: '酷我音乐', channels: [
      { id: 'bodian', name: '波点 · 天宝', description: '搜索酷我曲库，支持在线播放。下载需逐首交给浏览器处理。', badges: ['浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'available', checkedAt },
      { id: 'qqmp3', name: '米兔（QQMP3）', description: '搜索酷我曲库，支持在线播放。下载需逐首交给浏览器处理。', badges: ['浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'unstable', availabilityNote: '可以播放和下载，但部分歌曲缺少歌词。', checkedAt },
      { id: 'jianbin-kuwo', name: '煎饼', description: '搜索酷我曲库，支持在线播放。下载需逐首交给浏览器处理。', badges: ['浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'unstable', availabilityNote: '部分请求被限流或返回无效音频，请稍后重试。', checkedAt },
      { id: 'gequhai', name: '歌曲海', description: '搜索歌曲海曲库，支持在线播放。下载需逐首交给浏览器处理。', badges: ['浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'offline', availabilityNote: '可以搜索，但音频解析请求被源站拒绝（403）。', checkedAt },
      { id: 'gequke', name: '歌曲客', description: '搜索歌曲客曲库，使用酷我 MP3 直链播放。下载需逐首交给浏览器处理。', badges: ['MP3直链', '浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'offline', availabilityNote: '搜索服务返回 502，暂时无法获取歌曲。', checkedAt },
      { id: 'livepoo', name: '力音 · 网盘下载', description: '通过源站提供的网盘入口保存歌曲，不支持试听或自动批量下载。', badges: ['前往源站', '不支持试听 / 批量'], download: 'source-page', preview: false, availability: 'offline', availabilityNote: '原站已改为软件目录，未找到音乐搜索或网盘入口。', checkedAt },
    ],
  },
  { id: 'migu', name: '咪咕音乐', channels: [], unavailableReason: '暂无可用渠道，请选择其他音乐平台。' },
];

export function getMusicChannel(id: string) {
  return MUSIC_PLATFORMS.flatMap(platform => platform.channels).find(channel => channel.id === id);
}

export function getMusicPlatform(channelId: string) {
  return MUSIC_PLATFORMS.find(platform => platform.channels.some(channel => channel.id === channelId));
}

export function supportsBatchDownload(id: string) {
  return getMusicChannel(id)?.download === 'direct';
}

export function getChannelAvailability(id: string): { status: ChannelAvailability; note?: string } {
  const channel = getMusicChannel(id);
  return channel
    ? { status: channel.availability, note: channel.availabilityNote }
    : { status: 'offline', note: '该渠道已下架或不存在。' };
}

export function isChannelSelectable(id: string): boolean {
  return getChannelAvailability(id).status !== 'offline';
}

export function resolveDefaultChannelId(validIds?: readonly string[], preferred = 'gdstudio-netease'): string {
  const channels = MUSIC_PLATFORMS.flatMap(platform => platform.channels)
    .filter(channel => !validIds || validIds.includes(channel.id));
  const preferredChannel = channels.find(channel => channel.id === preferred && channel.availability !== 'offline');
  return preferredChannel?.id
    ?? channels.find(channel => channel.availability === 'available')?.id
    ?? channels.find(channel => channel.availability === 'unstable')?.id
    ?? '';
}

export const DEFAULT_CHANNEL_ID = resolveDefaultChannelId();
