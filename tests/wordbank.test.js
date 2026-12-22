import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normArabic, collectWords, groupByRoot, matches, schedule, reviewQueue, stage } from '../src/lib/wordbank.js';
import { DEBATES } from '../src/data/debates.js';
import { NODES } from '../src/data/deepMap.js';

const r = (id, text) => ({ id, passage: { title: id, text } });
const W = (rows) => `Intro.\n\n:::words ar\n${rows.join('\n')}\n:::\n\nEnd.`;

test('normArabic ignores vowels and alif forms', () => {
  assert.equal(normArabic('النَّفْسُ'), normArabic('النفس'));
  assert.equal(normArabic('أمة'), normArabic('امة'));
});

test('collectWords merges the same word across readings and keeps each sense', () => {
  const e = collectWords([
    r('a', W(['نَفْس | nafs | ن ف س | soul | note a'])),
    r('b', W(['نفس | nafs | ن ف س | breath | note b', 'روح | ruh | ر و ح | spirit |'])),
  ]);
  assert.equal(e.length, 2);
  const nafs = e.find((x) => x.tr === 'nafs');
  assert.deepEqual(nafs.sources.map((s) => s.id), ['a', 'b']);
  assert.deepEqual(nafs.senses.map((s) => s.meaning), ['soul', 'breath']);
  assert.equal(groupByRoot(e).length, 2);
  assert.ok(matches(nafs, 'breath') && matches(nafs, 'نفس') && !matches(nafs, 'spirit'));
});

test('schedule grows the interval and "again" resets it', () => {
  const now = Date.parse('2026-01-01T00:00:00Z');
  const a = schedule(null, 'good', now);
  assert.equal(a.i, 1);
  const b = schedule(a, 'good', now);
  assert.ok(b.i > a.i);
  const c = schedule(b, 'again', now);
  assert.equal(c.i, 0);
  assert.equal(stage(null), 'new');
  assert.equal(stage({ i: 30 }), 'known');
});

test('reviewQueue puts due cards first and limits new ones', () => {
  const now = Date.parse('2026-01-10T00:00:00Z');
  const es = ['x', 'y', 'z', 'w'].map((k) => ({ key: k }));
  const q = reviewQueue(es, { x: { i: 1, d: '2026-01-09T00:00:00Z' }, y: { i: 5, d: '2026-02-01T00:00:00Z' } }, { now, newLimit: 1 });
  assert.deepEqual(q.queue.map((e) => e.key), ['x', 'z']);
});

test('every debate has sides and names only readings on the map', () => {
  const ids = new Set();
  for (const d of DEBATES) {
    assert.ok(!ids.has(d.id), d.id); ids.add(d.id);
    assert.ok(d.sides.length >= 2, d.id);
    for (const x of d.readings) assert.ok(NODES[x], `${d.id}: ${x} is not on the map`);
  }
});
