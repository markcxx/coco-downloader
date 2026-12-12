import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as cheerio from 'cheerio';
import * as downloadUrl from '../src/lib/download-url.ts';
import * as catalogAudio from '../src/lib/providers/catalog-audio.ts';

function loadProvider(name, axios, dependencies = {}) {
  const context = { exports: {}, URL, console: { error() {} }, require(id) {
    if (id in dependencies) return dependencies[id];
    if (id === '@/lib/download-url') return downloadUrl;
    if (id === '../catalog-audio') return catalogAudio;
    if (id === '@/lib/lyrics/kuwo') {
      const contextWithLyrics = { ...context, exports: {} };
      vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/lyrics/kuwo.ts', 'utf8'), {
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
      }).outputText, contextWithLyrics);
      return contextWithLyrics.exports;
    }
    if (id === 'axios') return { default: axios };
    if (id === 'cheerio') return cheerio;
    if (id === '@/lib/providers/audio-link') return { validateAudioLink: async url => ({ url }) };
    throw Error(id);
  } };
  const path = `src/lib/providers/impl/${name}.ts`;
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText, context);
  return context.exports;
}

test('Livepoo distinguishes a replaced catalog from a valid empty song list', async () => {
  let html = '<title>ModZoo</title><main>软件目录</main>';
  const { LivepooProvider } = loadProvider('livepoo', { get: async () => ({ data: html }) });
  const provider = new LivepooProvider();
  await assert.rejects(provider.search('test'), /页面结构/);
  html = '<ul class="tuij_song"></ul>';
  assert.equal((await provider.search('test')).length, 0);
  html = '<ul class="tuij_song"><li class="song_item2"><a href="/music/info.html?id=MUSIC_12">歌手《歌曲》</a></li></ul>';
  const [item] = await provider.search('test');
  assert.equal(item.id, '12');
  assert.equal(item.artist, '歌手');
});

test('QQ reports a login requirement returned inside HTTP 200', async () => {
  const data = { code: 0, 'music.search.SearchCgiService.DoSearchForQQMusicMobile': { code: 2001 } };
  const { QQProvider } = loadProvider('qq', { post: async () => ({ data }) });
  await assert.rejects(new QQProvider().search('test'), /要求登录/);
});

test('QQMP3 parses its embedded lyrics and omits upstream failure placeholders', async () => {
  let lrc = '[00:01.25]示例';
  const { QQMp3Provider } = loadProvider('qqmp3', { get: async () => ({ data: { code: 200, data: { lrc } } }) });
  const provider = new QQMp3Provider();
  const result = await provider.getLyric('50');
  assert.equal(result.lines[0].time, 1.25);
  assert.equal(result.lines[0].text, '示例');
  lrc = '歌词获取失败';
  assert.equal((await provider.getLyric('50')).lrc, '');
});

test('QQ reports an upstream account restriction without repeating the same request at every quality', async () => {
  let calls = 0;
  const { QQProvider } = loadProvider('qq', { async get() { calls++; return { data: { code: 110001 } }; } });
  await assert.rejects(new QQProvider().getPlayInfo('song'), /账户受限/);
  assert.equal(calls, 1);
});

test('Jianbin preserves rate limiting without immediately opening another session', async () => {
  const error = Object.assign(new Error('rate limit'), { response: { status: 429 } });
  let sessions = 0;
  const { JianbinProvider } = loadProvider('jianbin', { isAxiosError: () => true }, {
    '@/lib/providers/jbsou-session': { createJbsouSession: async () => { sessions++; return 'visit'; } },
    '@/lib/providers/audio-link': { validateAudioLink: async () => { throw error; } },
  });
  await assert.rejects(new JianbinProvider('jianbin-kuwo', 'kuwo').getPlayInfo('https://www.jbsou.cn/song'), /rate limit/);
  assert.equal(sessions, 1);
});

test('QQMP3 reads the alternate top-level lyric when the nested field is a placeholder', async () => {
  const { QQMp3Provider } = loadProvider('qqmp3', { get: async () => ({ data: {
    code: 200, data: { lrc: '歌词获取失败' }, lrc: '[00:02]第二行',
  } }) });
  assert.equal((await new QQMp3Provider().getLyric('50')).lines[0].time, 2);
});

test('Audius filters gated tracks and rechecks creator permissions at resolution', async () => {
  const track = { id: 'free1', title: 'Piano', user: { name: 'Pianist' }, album_backlink: { playlist_name: 'Live' },
    artwork: { '480x480': 'https://example.org/cover.jpg' }, duration: 83, orig_filename: 'live.wav',
    is_downloadable: true, is_download_gated: false, is_stream_gated: false, access: { stream: true, download: true } };
  let detail = track;
  const { AudiusProvider } = loadProvider('audius', { async get(url, { params }) {
    if (url.endsWith('/search')) {
      assert.equal(params.has_downloads, 'true');
      return { data: { data: [{ ...track, is_download_gated: true }, { ...track, is_downloadable: false }, track] } };
    }
    return { data: { data: detail } };
  } });
  const provider = new AudiusProvider();
  const items = await provider.search('piano');
  assert.equal(items.length, 1);
  const [song] = items;
  assert.equal(song.duration, '1:23');
  assert.equal(song.album, 'Live');
  assert.equal(song.extra.selectedFormat, 'wav');
  assert.match((await provider.getPlayInfo(song.id)).url, /\/free1\/download\?/);
  assert.equal((await provider.getPlayInfo(song.id, { usage: 'playback' })).type, 'mp3');
  detail = { ...track, access: { stream: true, download: false } };
  await assert.rejects(provider.getPlayInfo(song.id, { is_downloadable: true }), /未开放/);
});

test('Commons returns original audio, credits, licensing and duration while excluding videos', async () => {
  const url = 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Test.ogg';
  const info = { width: 0, height: 0, mime: 'application/ogg', duration: 90, url: url + '?utm_source=test',
    extmetadata: { Artist: { value: '<a>A &amp; B</a>' }, LicenseShortName: { value: 'CC BY' } } };
  const page = { pageid: 1, title: 'File:Test.ogg', videoinfo: [info] };
  const { CommonsProvider } = loadProvider('commons', { get: async () => ({ data: { query: {
    pages: [page, { ...page, videoinfo: [{ ...info, width: 500, height: 300 }] }],
  } } }) });
  const provider = new CommonsProvider();
  const items = await provider.search('test');
  assert.equal(items.length, 1);
  assert.equal(items[0].artist, 'A & B');
  assert.equal(items[0].duration, '1:30');
  assert.equal(items[0].extra.license, 'CC BY');
  assert.equal((await provider.getPlayInfo(items[0].id)).url, info.url);
  await assert.rejects(provider.getPlayInfo('https://example.net/sample.ogg'));
});

test('Audius can resolve the official download after a media node outage, and stops on a rate limit', async () => {
  const media = 'https://audio.example.org/song.flac';
  const track = { id: 'free1', orig_filename: 'song.flac', is_downloadable: true, is_download_gated: false,
    is_stream_gated: false, access: { download: true, stream: true }, download: { url: media } };
  let status = 503;
  const calls = [];
  const { AudiusProvider } = loadProvider('audius', {
    get: async () => ({ data: { data: track } }), isAxiosError: () => true,
  }, {
    '@/lib/providers/audio-link': { async validateAudioLink(url) {
      calls.push(url);
      if (url === media) throw Object.assign(new Error('upstream error'), { response: { status } });
      return { url: 'https://backup.example.org/song.flac' };
    } },
  });
  const provider = new AudiusProvider();
  assert.equal((await provider.getPlayInfo('free1')).type, 'flac');
  assert.deepEqual(calls, [media, 'https://api.audius.co/v1/tracks/free1/download?app_name=CoCo']);
  calls.length = 0;
  status = 429;
  await assert.rejects(provider.getPlayInfo('free1'), /upstream error/);
  assert.deepEqual(calls, [media]);
});
