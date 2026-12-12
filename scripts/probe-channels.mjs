import { parseArgs } from 'node:util';
import { writeFile } from 'node:fs/promises';
import { MUSIC_PLATFORMS } from '../src/lib/music-channels.ts';

import { audioMimeFromSignature } from '../src/lib/audio-signature.ts';

const { values } = parseArgs({ options: {
  base: { type: 'string', default: 'http://localhost:3000' },
  output: { type: 'string' },
  provider: { type: 'string' },
  'include-offline': { type: 'boolean', default: false },
} });
const catalogQueries = ['piano', 'violin'];
const queries = ['周杰伦 晴天', '陈奕迅'];

function classify(message, status) {
  if (/timeout|timed out|超时/i.test(message)) return 'timeout';
  if (/ENOTFOUND|EAI_AGAIN|DNS|域名解析/i.test(message)) return 'dns';
  if (/签名|signature/i.test(message)) return 'signature';
  if ([401, 403, 429, 451].includes(status) || /\b(401|403|429|451)\b|forbidden|验证码|拒绝访问|过于频繁|要求登录|拦截/i.test(message)) return 'blocked';
  if (/empty|暂无|为空|未提供可用的音频地址|Failed to get play url/i.test(message)) return 'empty';
  if (/schema|json|magic|non-audio|页面结构|响应结构|未返回有效数据/i.test(message)) return 'schema-changed';
  return 'http';
}

async function prefix(response) {
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (size < 4096) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunk = value.subarray(0, 4096 - size);
      chunks.push(chunk);
      size += chunk.length;
    }
  } finally { await reader.cancel(); }
  const data = Buffer.concat(chunks);
  const mime = audioMimeFromSignature(data);
  if (!mime) throw Error('Unknown audio magic (' + data.subarray(0, 12).toString('hex') + ')');
  return { bytesRead: size, mime };
}

async function probe(channel) {
  const provider = channel.id;
  const steps = [];
  async function step(name, url, validate, detail) {
    const started = Date.now();
    const entry = { name, ...detail, ok: false, status: null, latencyMs: 0, error: null, failureClass: null };
    steps.push(entry);
    try {
      const audio = name.endsWith('-audio');
      const headers = audio ? { Range: 'bytes=0-4095' } : {};
      if (audio && provider === 'commons') headers['User-Agent'] = 'CoCo-Downloader/0.2 (https://github.com/markcxx/coco-downloader)';
      const response = await fetch(url, { signal: AbortSignal.timeout(20000), headers });
      entry.status = response.status;
      if (audio && !response.ok) { await response.body?.cancel(); throw Error('HTTP ' + response.status); }
      const data = audio ? await prefix(response) : await response.json();
      if (!response.ok) throw Error(data.error || 'HTTP ' + response.status);
      validate(data);
      if (audio) Object.assign(entry, data);
      if (name === 'search') {
        entry.count = data.items.length;
        entry.samples = data.items.slice(0, 2).map(({ title, artist, album, cover, duration }) =>
          ({ title, artist, album, hasCover: Boolean(cover), duration }));
      }
      if (name === 'lyric' && data.supported === false) entry.supported = false;
      entry.ok = true;
      return data;
    } catch (error) {
      entry.error = [error.message, error.cause?.code].filter(Boolean).join(' ');
      entry.failureClass = classify(entry.error, entry.status);
    } finally { entry.latencyMs = Date.now() - started; }
  }
  function api(route, params) {
    return new URL('/api/' + route + '?' + new URLSearchParams({ provider, ...params }), values.base);
  }
  let checkedLyric = false;
  for (const query of (['audius', 'commons'].includes(provider) ? catalogQueries : queries)) {
    const result = await step('search', api('search', { q: query }), data => {
      if (!Array.isArray(data.items)) throw Error('Invalid items schema');
      if (!data.items.length) throw Error('Empty results');
      if (data.items.slice(0, 2).some(item => !item?.id || !item.title || !item.artist || item.provider !== provider)) {
        throw Error('Invalid search item schema');
      }
    }, { query });
    if (channel.availability === 'offline' && steps.at(-1).status === 422) {
      console.warn(`${provider}: HTTP 422，离线渠道未探测。请使用 COCO_PROBE_ALLOW_OFFLINE=1 重新启动本地 Web 服务。`);
      break;
    }
    for (const item of result?.items.slice(0, 2) || []) {
      const detail = { query, title: item.title };
      const params = { id: item.id };
      if (item.extra !== undefined) params.extra = JSON.stringify(item.extra);
      if (!checkedLyric) {
        checkedLyric = true;
        await step('lyric', api('lyric', params), data => {
          if (channel.lyrics === 'unavailable') {
            if (data.supported !== false || data.lrc !== '' || data.lines?.length !== 0) throw Error('Invalid lyric capability');
          } else if (!data.lrc && !data.lines?.length) throw Error('Empty lyrics');
        }, detail);
      }
      for (const route of ['url', 'download']) {
        const info = await step(route, api(route, route === 'url' ? { ...params, extra: JSON.stringify({ ...item.extra, usage: 'playback' }) } : params), data => {
          if (typeof data.url !== 'string' || !data.url) throw Error('Empty URL');
          if (!/^https?:\/\//i.test(data.url)) throw Error('Invalid URL schema');
        }, detail);
        if (info && info.delivery !== 'source-page') {
          await step(route + '-audio', info.url, () => {}, detail);
          if (provider === 'commons' && steps.at(-1).status === 429) {
            return { provider, downloadMode: channel.download, steps };
          }
        }
      }
    }
  }
  return { provider, downloadMode: channel.download, steps };
}

const channels = MUSIC_PLATFORMS.flatMap(platform => platform.channels);
const results = [];
if (values.provider && !channels.some(channel => channel.id === values.provider)) throw Error('Unknown provider');
const queue = channels.filter(channel => (!values.provider || channel.id === values.provider) &&
  (values['include-offline'] || channel.availability !== 'offline'));
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) results.push(await probe(queue.shift()));
}));
const json = JSON.stringify(results.sort((a, b) => a.provider.localeCompare(b.provider)), null, 2) + '\n';
if (values.output) await writeFile(values.output, json);
else process.stdout.write(json);
