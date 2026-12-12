import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildQualityValue, buildDownloadFilename, collectQualityOptions, applyQualityChoice, getQualityItems, shouldPromptQuality } from '../src/lib/quality.ts';
import { createDownloadQueue, needsBatchConfirmation, prepareRetry } from '../src/hooks/download-queue.ts';
import { mergePage } from '../src/hooks/channel-search.ts';

const high = { value: 'exhigh', label: '极高', format: 'mp3', quality: '320' };
const lossless = { value: 'lossless', label: '无损', format: 'flac', quality: '999' };
const song = { id: '1', provider: 'netease', title: '  One   Song ', artist: 'Singer',
  extra: { qualityOptions: [high, lossless], selectedLevel: 'exhigh' } };

test('quality choices deduplicate values, preserve metadata and resolve filenames', () => {
  const plain = { ...song, extra: undefined };
  assert.deepEqual(getQualityItems([plain, song]), [song]);
  assert.deepEqual(collectQualityOptions([song, plain, song]), [lossless, high]);
  assert.equal(buildQualityValue(song.extra), high.value);
  assert.equal(buildQualityValue({ qualityOptions: [high] }), high.value);
  assert.equal(buildQualityValue({ selectedQuality: '320', selectedFormat: 'mp3' }), '320:mp3');
  assert.equal(buildQualityValue(), '');
  assert.equal(buildDownloadFilename(plain), 'One Song.mp3');
  for (const provider of ['netease', 'gdstudio-netease']) {
    const item = { ...song, provider };
    const selected = applyQualityChoice(item, lossless.value);
    assert.equal(selected.extra.level, lossless.value);
    assert.equal(buildQualityValue(selected.extra), lossless.value);
    assert.equal(item.extra.selectedLevel, high.value);
    assert.equal(applyQualityChoice(item, 'absent'), item);
  }
  for (const provider of ['qq', 'kugou']) {
    const selected = applyQualityChoice({ ...song, provider }, lossless.value);
    assert.equal(buildQualityValue(selected.extra), lossless.value);
    assert.equal(buildDownloadFilename(selected), 'One Song.flac');
  }
});

test('single downloads prompt for quality only when the channel can use the options before download', () => {
  assert.equal(shouldPromptQuality(song, 'direct'), true);
  assert.equal(shouldPromptQuality(song, 'browser'), false);
  assert.equal(shouldPromptQuality(song, 'source-page'), false);
  assert.equal(shouldPromptQuality({ ...song, extra: undefined }, 'direct'), false);
});

test('the shared download queue caps overlapping requests at three and releases failed slots', async () => {
  const enqueue = createDownloadQueue();
  let active = 0, peak = 0;
  const started = [];
  const work = async index => {
    started.push(index);
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    if (index === 0) throw Error('unavailable');
  };
  const jobs = Array.from({ length: 12 }, (_, i) => enqueue(() => work(i)));
  assert.deepEqual(started, [0, 1, 2]);
  const outcomes = await Promise.allSettled(jobs);
  assert.equal(outcomes.filter(result => result.status === 'rejected').length, 1);
  assert.deepEqual(started, jobs.map((_, i) => i));
  assert.equal(peak, 3);
  assert.equal(active, 0);
});

test('batch confirmation starts at six songs', () => {
  assert.equal(needsBatchConfirmation(0), false);
  assert.equal(needsBatchConfirmation(5), false);
  assert.equal(needsBatchConfirmation(6), true);
});

test('retry preserves the task identity and chosen song, discarding stale transfer state', () => {
  const task = { id: 'task1', musicItem: song, fileName: 'One Song.mp3', status: 'error', startTime: 1,
    progress: 83, receivedBytes: 99, totalBytes: 120, error: 'failure', notice: 'old', sourceUrl: 'expired' };
  assert.deepEqual(prepareRetry(task, 10), { id: task.id, musicItem: song, fileName: task.fileName,
    startTime: 10, progress: 0, status: 'pending' });
  for (const status of ['pending', 'downloading', 'browser-ready', 'completed', 'handed-off']) {
    assert.equal(prepareRetry({ ...task, status }, 10), undefined);
  }
});

test('pagination preserves the first item for each ID across and within pages', () => {
  const next = { ...song, id: '2' };
  assert.deepEqual(mergePage([song], [{ ...song, title: 'again' }, next, next]), [song, next]);
});

test('sampled Jianbin Kuwo ADTS audio is recognized by the channel probe', async () => {
  const { audioMimeFromSignature } = await import('../src/lib/audio-signature.ts');
  assert.equal(audioMimeFromSignature(Buffer.from('fff1504011627401402280a3', 'hex')), 'audio/aac');
  assert.equal(audioMimeFromSignature(Buffer.from('fff15040000274', 'hex')), undefined);
});
