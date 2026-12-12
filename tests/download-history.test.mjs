import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function loadSource(path, dependencies = {}, globals = {}) {
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const context = { exports: {}, ...globals, require(id) {
    return id in dependencies ? dependencies[id] : require(id);
  }};
  vm.runInNewContext(code, context);
  return context.exports;
}
const key = 'coco-download-tasks';
function task(status, extra = {}) {
  return { id: status, status, fileName: 'song.mp3', progress: 0, startTime: 1,
    musicItem: { id: 'song', title: `Song ${status}`, artist: 'Artist', provider: 'qq' }, ...extra };
}
function storage(initial) {
  const data = new Map(initial === undefined ? [] : [[key, initial]]);
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
}
function loadHistory(localStorage) {
  return loadSource('src/lib/download-history.ts', {}, { window: { localStorage } });
}

test('refresh restores finished records and actionable browser links, excluding in-flight transfers', () => {
  const store = storage();
  const history = loadHistory(store);
  history.saveDownloadTasks(['pending', 'downloading', 'browser-ready', 'completed', 'error', 'handed-off'].map(s => task(s)));
  assert.deepEqual(Array.from(history.readDownloadTasks(), t => t.status), ['browser-ready', 'completed', 'error', 'handed-off']);
  assert.equal(loadHistory(store).readDownloadTasks().length, 4);
});

test('deleting one record and clearing history survive a refresh without losing actionable links', () => {
  const store = storage();
  const history = loadHistory(store);
  history.saveDownloadTasks([task('completed'), task('error'), task('browser-ready')]);
  history.saveDownloadTasks(history.readDownloadTasks().filter(t => t.status !== 'error'));
  assert.deepEqual(Array.from(loadHistory(store).readDownloadTasks(), t => t.status), ['completed', 'browser-ready']);
  history.saveDownloadTasks(history.readDownloadTasks().filter(t => !history.isClearableTask(t)));
  assert.deepEqual(Array.from(loadHistory(store).readDownloadTasks(), t => t.status), ['browser-ready']);
  history.saveDownloadTasks([]);
  assert.equal(store.getItem(key), null);
  assert.equal(loadHistory(store).readDownloadTasks().length, 0);
});

test('corrupt JSON and invalid stored task shapes do not crash the download list', () => {
  for (const saved of ['{broken', 'null', '{}', '42']) {
    assert.equal(loadHistory(storage(saved)).readDownloadTasks().length, 0);
  }
  const invalid = [null, {}, task('pending'), task('completed', { musicItem: null }), task('error', { error: {} }), task('completed', { progress: 'NaN' })];
  const history = loadHistory(storage(JSON.stringify([...invalid, task('completed')])));
  assert.equal(history.readDownloadTasks().length, 1);
});

test('denied storage access, quota exhaustion and server rendering remain safe', () => {
  const denied = { get localStorage() { throw new Error('SecurityError'); } };
  const history = loadSource('src/lib/download-history.ts', {}, { window: denied });
  assert.equal(history.readDownloadTasks().length, 0);
  assert.doesNotThrow(() => history.saveDownloadTasks([task('completed')]));
  const failing = loadHistory({ getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceededError'); }, removeItem() { throw new Error('SecurityError'); } });
  assert.equal(failing.readDownloadTasks().length, 0);
  assert.doesNotThrow(() => failing.saveDownloadTasks([task('completed')]));
  assert.doesNotThrow(() => failing.saveDownloadTasks([]));
  const server = loadSource('src/lib/download-history.ts');
  assert.equal(server.readDownloadTasks().length, 0);
  assert.doesNotThrow(() => server.saveDownloadTasks([]));
});

function loadDrawer(history) {
  const utils = { cn: (...values) => values.filter(Boolean).join(' ') };
  const focusUtils = loadSource('src/components/ui/focus-utils.ts');
  const panelMod = loadSource('src/components/ui/Panel.tsx', {
    '@/lib/utils': utils,
    './focus-utils': focusUtils,
  });
  return loadSource('src/components/DownloadDrawer.tsx', {
    react: React,
    '@/lib/download-history': history,
    '@/lib/utils': utils,
    '@/components/ui/Panel': panelMod,
  }).DownloadDrawer;
}

test('drawer lists every status and preserves browser download links', () => {
  const drawer = loadDrawer(loadHistory(storage()));
  const tasks = ['completed', 'error', 'handed-off', 'pending', 'downloading', 'browser-ready'].map((status, index) => task(status, { startTime: index + 1, sourceUrl: `https://audio.example/${status}.mp3` }));
  tasks.push(task('error', { id: 'later', startTime: 7, musicItem: { ...task('error').musicItem, title: 'Later error' } }));
  const props = { tasks, isOpen: true, onOpen() {}, onClose() {}, onRemoveTask() {}, onClearCompleted() {}, onBrowserHandoff() {} };
  const html = renderToStaticMarkup(drawer(props));
  for (const status of ['pending', 'downloading', 'browser-ready', 'completed', 'error', 'handed-off']) {
    assert.ok(html.includes(`Song ${status}`));
  }
  assert.deepEqual(Array.from(html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g), match => match[1]), [
    'Song browser-ready', 'Song downloading', 'Song pending', 'Later error', 'Song error', 'Song handed-off', 'Song completed',
  ]);
  const errorIndex = html.indexOf('Song error');
  assert.ok(errorIndex >= 0);
  for (const status of ['pending', 'downloading', 'browser-ready']) {
    assert.ok(html.indexOf(`Song ${status}`) < errorIndex);
  }
  for (const status of ['completed', 'handed-off']) {
    assert.ok(errorIndex < html.indexOf(`Song ${status}`));
  }
  assert.ok(html.includes('href="https://audio.example/browser-ready.mp3"'));
  assert.ok(html.includes('href="https://audio.example/handed-off.mp3"'));
});

test('clearing completed downloads keeps the failed row and its retry action', () => {
  const history = loadHistory(storage());
  const Drawer = loadDrawer(history);
  let tasks = ['pending', 'downloading', 'browser-ready', 'completed', 'handed-off', 'error'].map(status => task(status));
  const { useDownloadManager: renderManager } = loadSource('src/hooks/useDownloadManager.ts', {
    react: { useEffect() {}, useRef: current => ({ current }), useState: value => [value, () => {}] },
    '@/lib/music-channels': {}, '@/lib/quality': { collectQualityOptions: () => [] },
    '@/lib/browser-download': {}, '@/lib/download-history': history,
    './download-queue': loadSource('src/hooks/download-queue.ts'),
    '@/hooks/useDownloadTasks': { useDownloadTasks: () => [tasks, update => { tasks = update(tasks); }] },
  });
  function render(manager) {
    return renderToStaticMarkup(React.createElement(Drawer, { isOpen: true, tasks: manager.tasks,
      onClearCompleted: manager.clearHistory, onRetryTask: manager.retryTask }));
  }
  const manager = renderManager();
  assert.match(render(manager), /清除已完成/);
  manager.clearHistory();
  const html = render(renderManager());
  assert.deepEqual(tasks.map(t => t.status), ['pending', 'downloading', 'browser-ready', 'error']);
  assert.match(html, /aria-label="重试下载 Song error"/);
  assert.doesNotMatch(html, /清除已完成/);
});
