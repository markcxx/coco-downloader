import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_CHANNEL_ID, getChannelAvailability, getMusicChannel } from '@/lib/music-channels';
import { getProvider } from '@/lib/providers';
import { providerErrorMessage } from '@/lib/api-error';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const q = searchParams.get('q');
  const providerName = searchParams.get('provider');
  const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 20, 1), 50);
  const offset = Math.max(Number(searchParams.get('offset')) || 0, 0);

  if (!q) {
    return NextResponse.json({ error: 'Missing query' }, { status: 400 });
  }

  if (searchParams.has('source') && searchParams.get('source') !== 'channel') {
    return NextResponse.json({ error: '不支持该搜索来源' }, { status: 400 });
  }
  const resolvedProviderName = providerName && providerName !== 'all' ? providerName : DEFAULT_CHANNEL_ID;
  const { status, note } = getChannelAvailability(resolvedProviderName);
  const allowOfflineProbe = process.env.COCO_PROBE_ALLOW_OFFLINE === '1' && getMusicChannel(resolvedProviderName) !== undefined;
  if (status === 'offline' && !allowOfflineProbe) {
    return NextResponse.json({ error: `该渠道暂不可用。${note || '请选择其他渠道。'}` }, { status: 422 });
  }

  try {
    const provider = getProvider(resolvedProviderName);
    if (provider.searchPage) {
      const continuation = searchParams.get('continue') ?? undefined;
      return NextResponse.json(await provider.searchPage(q, limit, offset, continuation));
    }
    return NextResponse.json({ items: await provider.search(q, limit, offset) });
  } catch (error) {
    return NextResponse.json({ error: providerErrorMessage(error) }, { status: 502 });
  }
}
