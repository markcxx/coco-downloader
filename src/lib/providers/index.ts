import { DEFAULT_CHANNEL_ID } from '../music-channels';
import { BodianProvider } from './impl/bodian';
import { QQProvider } from './impl/qq';
import { KugouProvider } from './impl/kugou';
import { NeteaseOfficialProvider } from './impl/netease';
import { At38Provider } from './impl/at38';
import { GequhaiProvider } from './impl/gequhai';
import type { MusicItem, MusicProvider } from '@/types/music';
import { QQMp3Provider } from './impl/qqmp3';
import { LivepooProvider } from './impl/livepoo';
import { JianbinProvider } from './impl/jianbin';
import { GDStudioProvider } from './impl/gdstudio';
import { GequkeProvider } from './impl/gequke';

import { AudiusProvider } from './impl/audius';
import { CommonsProvider } from './impl/commons';

type SearchProvider = MusicProvider & {
  searchPage?(query: string, limit: number, offset: number, continuation?: string): Promise<{
    items: MusicItem[]; nextOffset: number | null; continuation?: string;
  }>;
};

const providers: Record<string, SearchProvider> = {
  audius: new AudiusProvider(),
  commons: new CommonsProvider(),
  netease: new NeteaseOfficialProvider(),
  qq: new QQProvider(),
  kugou: new KugouProvider(),
  bodian: new BodianProvider(),
  'gdstudio-netease': new GDStudioProvider(),
  'at38-netease': new At38Provider('at38-netease', 'wy'),
  'at38-qq': new At38Provider('at38-qq', 'qq'),
  gequhai: new GequhaiProvider(),
  gequke: new GequkeProvider(),
  qqmp3: new QQMp3Provider(),
  livepoo: new LivepooProvider(),
  'jianbin-netease': new JianbinProvider('jianbin-netease', 'netease'),
  'jianbin-qq': new JianbinProvider('jianbin-qq', 'qq'),
  'jianbin-kugou': new JianbinProvider('jianbin-kugou', 'kugou'),
  'jianbin-kuwo': new JianbinProvider('jianbin-kuwo', 'kuwo'),
};

export function getProvider(name: string = DEFAULT_CHANNEL_ID): SearchProvider {
  const provider = Object.hasOwn(providers, name) ? providers[name] : undefined;
  if (!provider) throw new Error('该渠道已下架或不存在，请重新选择音乐平台与渠道');
  return provider;
}

export function getAllProviders(): MusicProvider[] {
  return Object.values(providers);
}
