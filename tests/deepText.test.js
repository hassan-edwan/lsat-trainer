import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDeepText, plainDeepText, arabicRuns } from '../src/lib/deepText.js';

const sample = `## The palm

A line with Arabic inside: قفا نبك من ذكرى حبيب, then English.

:::verse
ar: تبدت لنا وسط الرصافة نخلة / تناءت بأرض الغرب عن بلد النخل
tr: tabaddat lanā wasṭa r-Ruṣāfati nakhlatun
en: A palm appeared to us in the middle of al-Rusafa
note: from Habeeb
:::

:::words
غريب | gharīb | غ ر ب | stranger | the root also gives غرب, west
:::`;

test('parses headings, paragraphs, verse and word blocks', () => {
  const b = parseDeepText(sample);
  assert.deepEqual(b.map((x) => x.type), ['h2', 'p', 'verse', 'words']);
  assert.equal(b[2].lines.length, 1);
  assert.equal(b[2].lines[0].ar.length, 2);
  assert.equal(b[2].lines[0].en, 'A palm appeared to us in the middle of al-Rusafa');
  assert.equal(b[3].words[0].root, 'غ ر ب');
  assert.equal(b[3].words[0].note, 'the root also gives غرب, west');
});

test('plain text drops fences and labels but keeps the words', () => {
  const t = plainDeepText(sample);
  assert.ok(!t.includes(':::'));
  assert.ok(!/\bar:/.test(t));
  assert.ok(t.includes('gharīb'));
  assert.equal(plainDeepText('no blocks here'), 'no blocks here');
});

test('splits Arabic runs out of mixed text', () => {
  const r = arabicRuns('see قفا نبك here');
  assert.deepEqual(r.map((x) => x.ar), [false, true, false]);
  assert.equal(r[1].text, 'قفا نبك');
});
