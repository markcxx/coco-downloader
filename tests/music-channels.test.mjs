import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getChannelAvailability, isChannelSelectable, MUSIC_PLATFORMS, resolveDefaultChannelId } from '../src/lib/music-channels.ts';

test('registry exposes audited statuses and rejects unknown and offline channels', () => {
  const channels = MUSIC_PLATFORMS.flatMap(platform => platform.channels);
  assert.equal(channels.length, 17);
  for (const channel of channels) {
    assert.match(channel.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(['available', 'unstable', 'offline'].includes(channel.availability));
    assert.equal(isChannelSelectable(channel.id), channel.availability !== 'offline');
    assert.equal(getChannelAvailability(channel.id).status, channel.availability);
    if (channel.availability !== 'available') assert.ok(getChannelAvailability(channel.id).note);
  }
  assert.equal(isChannelSelectable('removed'), false);
  assert.equal(getChannelAvailability('removed').status, 'offline');
  assert.equal(resolveDefaultChannelId(['removed']), '');
});

test('README lists every platform and channel in registry order with its availability', () => {
  const readme = readFileSync('README.md', 'utf8');
  const section = readme.split(/^## 平台与渠道\s*$/m)[1].split(/^## /m)[0];
  const rows = section.split('\n').filter(line => line.startsWith('|')).slice(2);
  const parsed = rows.map(row => row.slice(1, -1).split('|').map(value => value.trim()));
  const suffix = { offline: '（离线）', unstable: '（不稳定）', available: '' };
  const expected = MUSIC_PLATFORMS.map(platform => [
    platform.name, platform.channels.map(channel => channel.name + suffix[channel.availability]).join('、') || platform.unavailableReason,
  ]);
  assert.deepEqual(parsed, expected);
});
