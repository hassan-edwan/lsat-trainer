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

test('verse and word blocks carry a language, and Urdu runs are detected', () => {
  const b = parseDeepText(':::verse ur\nar: نقش فریادی ہے کس کی شوخیٔ تحریر کا / کاغذی ہے پیرہن ہر پیکر تصویر کا\nen: x\n:::\n\n:::words ur\nکاغذ | kāġhaz | | paper |\n:::\n\n:::verse\nar: قفا نبك / بسقط اللوى\n:::');
  assert.equal(b[0].lang, 'ur');
  assert.equal(b[0].lines[0].ar.length, 2);
  assert.equal(b[1].lang, 'ur');
  assert.equal(b[2].lang, 'ar');
  const runs = arabicRuns('Ghalib: کاغذی ہے پیرہن and Imru al-Qays: قفا نبك');
  assert.deepEqual(runs.filter((r) => r.ar).map((r) => r.lang), ['ur', 'ar']);
});

test('a verse line may be given in transliteration only', () => {
  const [v] = parseDeepText(':::verse ur\nar:\ntr: first line\nen: one\ntr: second line\nen: two\n:::');
  assert.equal(v.lines.length, 2);
  assert.deepEqual(v.lines[0].ar, []);
  assert.equal(v.lines[1].tr, 'second line');
  assert.ok(!plainDeepText(':::verse ur\ntr: only this\nen: x\n:::').includes('/'));
});
