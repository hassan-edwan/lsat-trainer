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

test('buildSegments: one sentence per segment, Arabic script as its own segment, verse original then English', () => {
  const text = 'Opening paragraph. A second sentence.\n\n## A heading\n\n:::verse\nar: قفا نبك / من ذكرى\ntr: qifā nabki\nen: Stop, let us weep\n:::\n\n:::words\nعقل | ʿaql | ع ق ل | reason\n:::\n\nHe wrote «الحرب كانت حتمية» (this reading\'s translation: "the war was inevitable"). The word naksa (نكسة) stuck.';
  const segs = buildSegments(parseDeepText(text), 'Title: sub');
  assert.deepEqual(segs.map((s) => [s.b, s.sec, s.lang, s.end, s.text]), [
    [-1, -1, 'en', 'head', 'Title: sub.'],
    [0, -1, 'en', 'sentence', 'Opening paragraph.'],
    [0, -1, 'en', 'para', 'A second sentence.'],
    [1, 0, 'en', 'head', 'A heading.'],
    [2, 0, 'ar', 'clause+', 'قفا نبك، من ذكرى'],
    [2, 0, 'en', 'para', 'Stop, let us weep'],
    [4, 0, 'en', 'breath', 'He wrote'],
    [4, 0, 'ar', 'clause+', 'الحرب كانت حتمية'],
    [4, 0, 'en', 'semi', 'this reading\'s translation:'],
    [4, 0, 'en', 'sentence', '"the war was inevitable".'],
    [4, 0, 'en', 'para', 'The word naksa stuck.'],
  ]);
  assert.ok(segs[3].head && segs[3].last);
});

test('transliterated Arabic is marked with its pronunciation; abbreviations are said in full', () => {
  const segs = buildSegments(parseDeepText('Ibn Khaldūn (d. 1406) wrote on ʿaṣabiyya, pp. 12–15. Khaldun\'s idea lasted.'));
  // Cut at the commas (brackets read as an aside), each piece keeping its mark.
  assert.deepEqual(segs.map((s) => s.say), ['Ibn ⟪χældˈuːn⟫,', 'died 1406,', 'wrote on ⟪ʔæsəbˈiːje⟫,', 'pages 12 to 15.', '⟪χældˈuːnz⟫ idea lasted.']);
  assert.deepEqual(segs.map((s) => s.end), ['comma', 'comma', 'comma', 'sentence', 'para']);
  assert.equal(segs[0].text, 'Ibn Khaldun,');
  assert.match(segs[0].sayN, /⟪ʔibn χɑlˈduːn⟫|Ibn ⟪χɑlˈduːn⟫/);
});

test('Sanskrit transliteration is left to the English voice in a reading about Sanskrit texts', () => {
  const segs = buildSegments(parseDeepText('Nāgārjuna and the Mādhyamika śūnyatā, the Pāṇini grammar, the Ṛgveda and Śaṅkara.'));
  assert.doesNotMatch(segs[0].say, /⟪/);
});

test('Arabic names are written in Arabic script for the device Arabic voice', async () => {
  const { toArabicScript } = await import('../src/lib/pronounce.js');
  const { buildSegments, expandNames } = await import('../src/lib/speech.js');
  const { parseDeepText } = await import('../src/lib/deepText.js');
  assert.equal(toArabicScript('Khaldūn'), 'خَلْدُون');
  assert.equal(toArabicScript('al-Ghazālī'), 'الغَزَالِي');
  assert.equal(toArabicScript('khalīfa'), 'خَلِيفَة');
  assert.equal(toArabicScript('al-Shāfiʿī').normalize('NFC'), 'الشَّافِعِي'.normalize('NFC'));
  assert.equal(toArabicScript('Qurʾān'), 'قُرْآن');
  const segs = expandNames(buildSegments(parseDeepText('Ibn Khaldūn wrote on ʿaṣabiyya and power.')));
  assert.deepEqual(segs.map((s) => s.lang), ['ar', 'en', 'ar', 'en']);
  assert.equal(segs[0].text, 'إِبْن خَلْدُون');
  assert.match(segs[0].fb, /^⟪ɪbn χældˈuːn⟫$/);
  assert.equal(segs[1].end, 'word');
  assert.equal(segs.at(-1).end, 'para');
});

test('Said is Saʿīd where it is the name', () => {
  const segs = buildSegments(parseDeepText('Edward Said wrote Orientalism. Said argued it. He said nothing.'));
  assert.match(segs[0].sayN, /⟪saˈʕiːd⟫/);
  assert.match(segs[1].sayN, /^⟪saˈʕiːd⟫ argued/);
  assert.match(segs[2].say, /He said nothing/);
});
