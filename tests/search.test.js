import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rank, tokens, norm } from '../src/lib/search.js';

const mk = (rows, vecs) => {
  const D = 2;
  const items = rows.map(([t, g, title, sub], i) => ({ i, t, g, title, sub, k: norm(`${title} ${sub}`) }));
  const scale = new Float32Array(vecs.map(() => 1 / 127));
  const q = new Int8Array(vecs.flat().map((x) => Math.round(x * 127)));
  return { items, scale, q, D, post: new Map([['taif', [2]]]) };
};

test('tokens fold case, diacritics and Arabic letter forms', () => {
  assert.deepEqual(tokens('The Ṭāʾif Agreement'), ['taif', 'agreement']);
  assert.equal(norm('أمّة'), norm('امه'));
});

test('rank: keywords alone, then meaning, grouped by section', () => {
  const idx = mk(
    [['r', 'a', 'Gate of ijtihad', 'Opening'], ['r', 'a', 'Gate of ijtihad', 'Opening'], ['r', 'b', 'Lebanon', 'The settlement'], ['w', 'c', 'أمة', 'community']],
    [[1, 0], [0.9, 0.1], [0, 1], [0.6, 0.8]],
  );
  assert.deepEqual(rank(idx, 'ijtihad', null).map((r) => r.g), ['a']);
  assert.deepEqual(rank(idx, 'taif', null).map((r) => r.g), ['b']); // found through the full-text term index
  const byMeaning = rank(idx, 'reasoning', [1, 0]);
  assert.equal(byMeaning[0].g, 'a');
  assert.equal(byMeaning.filter((r) => r.g === 'a').length, 1);
});
