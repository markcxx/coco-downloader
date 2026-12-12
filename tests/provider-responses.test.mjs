import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as cheerio from 'cheerio';

function loadProvider(name, axios, dependencies = {}) {
  const context = { exports: {}, URL, console: { error() {} }, require(id) {
    if (id in dependencies) return dependencies[id];
    if (id === '@/lib/lyrics/kuwo') {
      const contextWithLyrics = { ...context, exports: {} };
      vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/lyrics/kuwo.ts', 'utf8'), {
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
      }).outputText, contextWithLyrics);
      return contextWithLyrics.exports;
    }
    if (id === 'axios') return { default: axios };
    if (id === 'cheerio') return cheerio;
    if (id === '@/lib/providers/audio-link') return {};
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
