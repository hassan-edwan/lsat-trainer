import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speakable, sentences, chunkText, buildSegments } from '../src/lib/speech.js';
import { parseDeepText } from '../src/lib/deepText.js';

test('speakable strips Arabic script, diacritics, ayn/hamza marks and markdown', () => {
  assert.equal(speakable('The word ʿaql (عقل) means “reason”.'), 'The word aql means “reason”.');
  assert.equal(speakable('al-Ḥasan al-Baṣrī and the Qurʾān'), 'al-Hasan al-Basri and the Quran');
  assert.equal(speakable('**Bold**, *italic* and [a link](http://x).'), 'Bold, italic and a link.');
  assert.equal(speakable('“I’ll do it,” he said.'), '“I’ll do it,” he said.'); // quotes stay as punctuation
});

test('sentences split at sentence ends but not after common abbreviations', () => {
  assert.deepEqual(sentences('One. Two? "Three." Four'), ['One.', 'Two?', '"Three."', 'Four']);
  assert.deepEqual(sentences('See Dr. Smith today. Then go.'), ['See Dr. Smith today.', 'Then go.']);
});

test('chunkText keeps chunks within the model limit', () => {
  const long = Array.from({ length: 30 }, (_, i) => `This is sentence number ${i + 1}, which goes on for a little while.`).join(' ');
  const chunks = chunkText(long);
  assert.ok(chunks.length > 3);
  assert.ok(chunks.every((c) => c.length <= 360));
  assert.equal(chunks.join(' '), long);
  const run = `${'word, '.repeat(120)}end.`;
  assert.ok(chunkText(run).every((c) => c.length <= 360));
});

test('buildSegments reads headings, prose and English verse lines; skips word studies', () => {
  const text = 'Opening paragraph.\n\n## A heading\n\n:::verse\nar: قفا نبك / من ذكرى\ntr: qifā nabki\nen: Stop, let us weep\n:::\n\n:::words\nعقل | ʿaql | ع ق ل | reason\n:::\n\nLast one.';
  const segs = buildSegments(parseDeepText(text), 'Title: sub');
  assert.deepEqual(segs.map((s) => [s.b, s.sec, s.text]), [
    [-1, -1, 'Title: sub.'],
    [0, -1, 'Opening paragraph.'],
    [1, 0, 'A heading.'],
    [2, 0, 'Stop, let us weep'],
    [4, 0, 'Last one.'],
  ]);
  assert.ok(segs[2].head && segs[2].last);
});
