export type ChannelAvailability = 'available' | 'unstable' | 'offline';

const checkedAt = '2026-12-13';

export type MusicChannel = {
  id: string;
  name: string;
  description: string;
  badges: string[];
  download: 'direct' | 'browser' | 'source-page';
  preview: boolean;
  lyrics?: 'unavailable';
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
      { id: 'gdstudio-netease', name: 'GD音乐台', description: '搜索网易云曲库，支持在线播放和多音质下载。可用音质以歌曲实际返回为准。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'offline', availabilityNote: '站内搜索返回 401；公开接口的使用说明禁止下载。', checkedAt },
      { id: 'at38-netease', name: '51ape', description: '搜索网易云曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'available', checkedAt },
      { id: 'jianbin-netease', name: '煎饼', description: '搜索网易云曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'unstable', availabilityNote: '源站偶尔限制解析请求（429），请稍后重试。', checkedAt },
    ],
  },
  {
    id: 'qq', name: 'QQ音乐', channels: [
      { id: 'qq', name: 'VKeys', description: '搜索 QQ 音乐曲库，下载优先选择高音质。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'unstable', availabilityNote: '部分歌曲的解析账户受限（VKeys 110001）；搜索偶尔要求登录。', checkedAt },
      { id: 'at38-qq', name: '51ape', description: '搜索 QQ 音乐曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'available', checkedAt },
      { id: 'jianbin-qq', name: '煎饼', description: '搜索 QQ 音乐曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'unstable', availabilityNote: '源站偶尔限制解析请求（429），请稍后重试。', checkedAt },
    ],
  },
  {
    id: 'kugou', name: '酷狗音乐', channels: [
      { id: 'jianbin-kugou', name: '煎饼', description: '搜索酷狗曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'unstable', availabilityNote: '部分解析返回 429 或 HTML 页面，无法取得音频。', checkedAt },
      { id: 'kugou', name: '90svip', description: '搜索酷狗曲库，支持在线播放与下载。', badges: ['可批量下载'], download: 'direct', preview: true, availability: 'offline', availabilityNote: '酷狗搜索和歌词可用，90svip 解析端点返回 502。', checkedAt },
    ],
  },
  {
    id: 'kuwo', name: '酷我音乐', channels: [
      { id: 'bodian', name: '波点 · 天宝', description: '搜索酷我曲库，支持在线播放。下载需逐首交给浏览器处理。', badges: ['浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'available', checkedAt },
      { id: 'qqmp3', name: '米兔（QQMP3）', description: '搜索酷我曲库，支持在线播放。下载需逐首交给浏览器处理。', badges: ['浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'unstable', availabilityNote: '播放与下载可用，部分详情直接返回“歌词获取失败”。', checkedAt },
      { id: 'jianbin-kuwo', name: '煎饼', description: '搜索酷我曲库，支持在线播放。下载需逐首交给浏览器处理。', badges: ['浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'unstable', availabilityNote: '部分解析返回 429；源站可按曲目返回 MP3 或 AAC。', checkedAt },
      { id: 'gequhai', name: '歌曲海', description: '搜索歌曲海曲库，支持在线播放。下载需逐首交给浏览器处理。', badges: ['浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'offline', availabilityNote: '歌曲页可返回歌词，音频接口返回 403；搜索或详情页也会返回 502。', checkedAt },
      { id: 'gequke', name: '歌曲客', description: '搜索歌曲客曲库，使用酷我 MP3 直链播放。下载需逐首交给浏览器处理。', badges: ['MP3直链', '浏览器下载', '网页不支持批量'], download: 'browser', preview: true, availability: 'offline', availabilityNote: '源站及搜索入口返回 502，未取得可解析的歌曲页。', checkedAt },
      { id: 'livepoo', name: '力音 · 网盘下载', description: '通过源站提供的网盘入口保存歌曲，不支持试听或自动批量下载。', badges: ['前往源站', '不支持试听 / 批量'], download: 'source-page', preview: false, availability: 'offline', availabilityNote: '原音乐搜索地址现返回 ModZoo 软件目录，已无歌曲或网盘入口。', checkedAt },
    ],
  },
  {
    id: 'open-audio', name: '开放音乐', channels: [
      { id: 'audius', name: 'Audius', description: '搜索作者开放免费下载的曲目，在线播放或下载作者提供的音频。此接口不提供歌词。', badges: ['浏览器下载'], download: 'browser', preview: true, lyrics: 'unavailable', availability: 'unstable', availabilityNote: '部分音频节点连接中断，可稍后重试。', checkedAt },
      { id: 'commons', name: 'Wikimedia Commons', description: '搜索共享资源中的音频原件，按文件页注明的许可使用。此接口不提供歌词。', badges: ['浏览器下载'], download: 'browser', preview: true, lyrics: 'unavailable', availability: 'unstable', availabilityNote: '共享资源原件服务器会返回 429，请稍后重试。', checkedAt },
    ],
  },
  { id: 'migu', name: '咪咕音乐', channels: [], unavailableReason: '可匿名搜索和试听部分歌曲；官方下载功能需要登录。' },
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
