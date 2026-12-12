import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import * as cheerio from 'cheerio';
import ts from 'typescript';
import * as channels from '../src/lib/music-channels.ts';
import * as catalogAudio from '../src/lib/providers/catalog-audio.ts';
import * as channelSearch from '../src/hooks/channel-search.ts';

function load(path, dependencies) {
  const source = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const context = { exports: {}, URL, process: { env: {} }, require: id => dependencies[id] };
  vm.runInNewContext(source, context);
  return context.exports;
}

function file(index, supported) {
  const name = `Track${index}.${supported ? 'ogg' : 'mid'}`;
  return { title: 'File:' + name, videoinfo: [{
    mime: 'audio/ogg', url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/' + name,
  }] };
}

function searchHook() {
  const cells = [];
  let cursor;
  const { useChannelSearch } = load('src/hooks/useChannelSearch.ts', {
    react: {
      useEffect() {},
      useRef(initial) { return cells[cursor++] ||= { current: initial }; },
      useState(initial) {
        const index = cursor++;
        if (!(index in cells)) cells[index] = initial;
        return [cells[index], value => { cells[index] = typeof value === 'function' ? value(cells[index]) : value; }];
      },
    },
    '@/lib/music-channels': channels, '@/lib/search-preferences': {}, './channel-search': channelSearch,
  });
  return () => { cursor = 0; return useChannelSearch(); };
}

for (const supported of [19, 0]) {
  test(`Commons loads the next page after filtering the first page to ${supported} tracks`, async t => {
    const requests = [];
    const { CommonsProvider } = load('src/lib/providers/impl/commons.ts', {
      cheerio, '../catalog-audio': catalogAudio,
      axios: { default: { async get(url, { params }) {
        requests.push([params.gsroffset, params.continue]);
        if (params.gsroffset === 0) return { data: {
          query: { pages: Array.from({ length: 20 }, (_, i) => file(i, i < supported)) },
          continue: { gsroffset: 40, continue: 'gsroffset||' },
        } };
        return { data: { query: { pages: Array.from({ length: 20 }, (_, i) => file(40 + i, true)) } } };
      } } },
    });
    const { GET } = load('src/app/api/search/route.ts', {
      'next/server': { NextResponse: Response },
      '@/lib/providers': { getProvider: () => new CommonsProvider() },
      '@/lib/music-channels': channels, '@/lib/api-error': { providerErrorMessage: e => e.message },
    });
    t.mock.method(globalThis, 'fetch', url => GET({ nextUrl: new URL(url, 'https://local') }));
    const render = searchHook();
    render().changeChannel('commons');
    await render().performSearch('track');
    assert.equal(render().results.length, supported);
    assert.equal(render().hasMore, true);
    await render().loadMore();
    assert.deepEqual(requests, [[0, undefined], [40, 'gsroffset||']]);
    assert.equal(render().results.length, supported + 20);
    assert.equal(render().results.at(-1).title, 'Track59.ogg');
    assert.equal(render().hasMore, false);
  });
}
