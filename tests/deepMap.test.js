import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildMap, statusOf, readNext } from '../src/lib/deepMap.js';
import { TRACKS, NODES, LINKS } from '../src/data/deepMap.js';

const bundle = JSON.parse(readFileSync(new URL('../public/samples/deep-readings.json', import.meta.url)));
const ids = bundle.tests[0].sections.map((s) => s.passages[0].id);
const map = buildMap({ tracks: TRACKS, nodes: NODES, links: LINKS }, ids);

test('every deep reading in the bundle has a place on the map, and every map entry exists', () => {
  for (const id of ids) assert.ok(NODES[id], `${id} is not on the map`);
  for (const [f, l] of Object.values(NODES)) assert.ok(TRACKS.some((t) => t.id === f) && l >= 1 && l <= 4);
  for (const [a, b, why] of LINKS) {
    assert.ok(NODES[a] && NODES[b], `link ${a} -> ${b} names an unknown reading`);
    assert.ok(why && why.length > 20, `link ${a} -> ${b} needs a reason`);
  }
});

test('the map has no cycles, and each track has a starting point', () => {
  assert.ok(map.maxDepth >= 2);
  for (const t of map.tracks) assert.ok(t.ids.some((x) => !map.parents.get(x).length || map.depth.get(x) === Math.min(...t.ids.map((y) => map.depth.get(y)))), t.id);
});

test('each field overview is a starting point: nothing links into it', () => {
  for (const [id, v] of Object.entries(NODES)) {
    if (Array.isArray(v) && v[1] === 1) assert.deepEqual(LINKS.filter((l) => l[1] === id).map((l) => l[0]), [], id);
  }
});

test('with nothing read, Start here offers one starting point per track', () => {
  const next = readNext(map, new Set(), 6);
  assert.ok(next.length >= 4);
  assert.equal(new Set(next.map((x) => map.trackOf(x.id))).size, next.length);
  for (const x of next) assert.equal(map.parents.get(x.id).length, 0);
});

test('reading something unlocks what it leads to, with the reason', () => {
  const read = new Set(['deep-essay-exile']);
  const next = readNext(map, read, 10);
  const kan = next.find((x) => x.id === 'deep-essay-kanafani');
  assert.ok(kan && kan.via.from === 'deep-essay-exile' && kan.full);
  assert.equal(map.level.get('deep-hub-exile'), 1);
  assert.equal(statusOf(map, 'deep-essay-kanafani', read), 'next');
  assert.equal(statusOf(map, 'deep-essay-khoury', read), 'next');
  assert.equal(statusOf(map, 'deep-essay-exile', read), 'read');
  assert.ok(next[0].full, 'fully unlocked readings come first');
});

test('readings not yet on the map still appear, as starting points in Other', () => {
  const m = buildMap({ tracks: TRACKS, nodes: NODES, links: LINKS }, [...ids, 'deep-essay-new']);
  assert.equal(m.trackOf('deep-essay-new'), 'other');
  assert.equal(statusOf(m, 'deep-essay-new', new Set()), 'next');
});
