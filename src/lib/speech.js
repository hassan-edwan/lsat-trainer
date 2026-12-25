/**
 * What the read-aloud voice says: a reading's blocks turned into short spoken segments.
 *
 * Headings and prose paragraphs are read; word-study tables are skipped; verse is read line by line, the original
 * (in its own language's voice, when the device has one) and then the English.
 *
 * Arabic script becomes its own segment, read by an Arabic voice (see narrator.js), except a one- or two-word gloss
 * set right beside its transliteration, which would only say the same word twice. Arabic written in Latin letters is
 * marked with its pronunciation for the neural voice (pronounce.js). Scholarly abbreviations are said in full
 * (c. 1850 → circa 1850, pp. 12–15 → pages 12 to 15).
 *
 * Each segment is one sentence, or part of a long one, so the pause after it can be set by what ends it:
 * a heading, a paragraph, a sentence or a clause.
 */
import { buildLexicon, isIndicText, markPronunciation } from './pronounce.js';
import { PRON_LEXICON } from '../data/pronLexicon.js';
import { toArabicScript, arabicIPA, nabraIPA } from './pronounce.js';
import { FOREIGN_LEXICON } from '../data/foreignLexicon.js';

const AR_CHARS = '\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
const ARABIC_RUN = new RegExp(`[${AR_CHARS}]+(?:[\\s/،؛؟.:\\-–—"“”«»]+[${AR_CHARS}]+)*`, 'g');
const HAS_ARABIC = new RegExp(`[${AR_CHARS}]`);

/** Markdown and link syntax removed; Arabic script kept. */
function plainMarkdown(s = '') {
  return String(s)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // [text](link)
    .replace(/(\*\*|__)(.+?)\1/g, '$2') // **bold**
    .replace(/(^|[\s(“"])[*_]([^*_\n]+)[*_](?=[\s.,;:!?)”"]|$)/g, '$1$2') // *italic*
    .replace(/^#+\s*/gm, '')
    .replace(/`/g, '');
}

// Abbreviations a listener should hear in full. Order matters (pp. before p.).
const EXPAND = [
  [/\bpp\.\s*(?=\d)/g, 'pages '],
  [/\bp\.\s*(?=\d)/g, 'page '],
  [/\bchs?\.\s*(?=\d)/g, (m) => (m.startsWith('chs') ? 'chapters ' : 'chapter ')],
  [/\bvols?\.\s*(?=\d)/g, (m) => (m.startsWith('vols') ? 'volumes ' : 'volume ')],
  [/\b[Nn]o\.\s*(?=\d)/g, 'number '],
  [/(^|[\s(])c\.\s*(?=\d)/g, '$1circa '],
  [/(^|[\s(])ca\.\s*(?=\d)/g, '$1circa '],
  [/(^|[\s(])d\.\s*(?=\d)/g, '$1died '],
  [/(^|[\s(])b\.\s*(?=\d)/g, '$1born '],
  [/(^|[\s(])r\.\s*(?=\d)/g, '$1reigned '],
  [/(^|[\s(])fl\.\s*(?=\d)/g, '$1flourished '],
  [/\be\.g\.,?/g, 'for example,'],
  [/\bi\.e\.,?/g, 'that is,'],
  [/\bcf\.\s*/g, 'compare '],
  [/\bet al\./g, 'and others'],
  [/\bed\.\s+by\b/g, 'edited by'],
  [/\btrans\.\s+by\b/g, 'translated by'],
  [/(\d)\s*[–—]\s*(\d)/g, '$1 to $2'], // 1967–70
  [/\s&\s/g, ' and '],
  [/\bCE\b/g, 'C E'],
  [/\bBCE\b/g, 'B C E'],
  [/(\d)\s?AH\b/g, '$1 A H'],
];
export function expandAbbreviations(t) {
  for (const [re, to] of EXPAND) t = t.replace(re, to);
  return t;
}

const tidy = (t) => t
  .replace(/\(\s*[,;/:]?\s*\)/g, '').replace(/[“"]\s*[”"]/g, '').replace(/\[\s*\]/g, '').replace(/«\s*»/g, '')
  .replace(/[«»]/g, '"')
  .replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:])(?:\s*[,;:])+/g, '$1')
  .replace(/\s{2,}/g, ' ').replace(/\s*\n\s*/g, ' ').trim();

/** Text cleaned for an English voice that can't read Arabic script or diacritics (the device's own voice). */
export function speakable(s = '') {
  const t = expandAbbreviations(plainMarkdown(s))
    .replace(ARABIC_RUN, ' ')
    .replace(/[ʿʾʻʼ]/g, '')
    .normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
  return tidy(t);
}

const ABBR = /\b(?:Mr|Mrs|Ms|Dr|St|Mt|Prof|Gen|Col|Capt|Sr|Jr|vs|cf|ca|c|vol|no|pp|p|ed|eds|trans|al|e\.g|i\.e|[A-Z])\.$/;

/** Splits text into sentences. */
export function sentences(text) {
  const out = [];
  const re = /[.!?…]+["”’)\]]*\s+(?=["“‘(\[]?[A-Z0-9⟪])/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    if (ABBR.test(text.slice(last, m.index + 1).trim())) continue;
    out.push(text.slice(last, end).trim());
    last = end;
  }
  const rest = text.slice(last).trim();
  if (rest) out.push(rest);
  return out;
}

/** Splits an over-long sentence at a semicolon, colon, dash or comma near its middle (never inside ⟪…⟫). */
function splitLong(s, max) {
  if (s.length <= max) return [s];
  const mid = s.length / 2;
  let best = -1, bestScore = Infinity;
  for (const m of s.matchAll(/[;:,—–)]\s/g)) {
    if ((s.slice(0, m.index).match(/⟪/g) || []).length !== (s.slice(0, m.index).match(/⟫/g) || []).length) continue;
    // Prefer stronger breaks: a semicolon or dash a little off the middle beats a comma right at it.
    const weight = /[;:—–]/.test(m[0]) ? 0.6 : 1;
    const score = Math.abs(m.index - mid) * weight;
    if (score < bestScore) { best = m.index; bestScore = score; }
  }
  if (best < 20 || best > s.length - 20) {
    const sp = s.lastIndexOf(' ', Math.round(mid));
    if (sp < 1) return [s];
    best = sp - 1;
  }
  return [...splitLong(s.slice(0, best + 1).trim(), max), ...splitLong(s.slice(best + 1).trim(), max)];
}

/** Groups sentences into chunks of up to `target` characters (none over `max`). Kept for callers that want it. */
export function chunkText(text, { target = 230, max = 360 } = {}) {
  const parts = sentences(text).flatMap((s) => splitLong(s, max));
  const out = [];
  let cur = '';
  for (const s of parts) {
    if (cur && cur.length + 1 + s.length > target) { out.push(cur); cur = s; } else cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  return out;
}

const endPunct = (s) => /[.!?…:;,"”’)]$/.test(s);
const joinLines = (lines) => lines.map((l) => l.trim()).filter(Boolean).map((l, i, a) => (i < a.length - 1 && !endPunct(l) ? `${l},` : l)).join(' ');
const MAX = 320; // characters: whole sentences where possible, so the voice phrases them itself

/** How a piece of English ends, for the pause after it. */
const endOf = (s) => (/[.!?…]["”’)\]]*$/.test(s) ? 'sentence'
  : /[;:]["”’)]*$/.test(s) ? 'semi'
  : /[—–]["”’)]*$/.test(s) ? 'dash'
  : /,["”’)]*$/.test(s) ? 'comma' : 'breath');

/**
 * A sentence cut where a reader would pause: after each comma, semicolon, colon or dash (the mark stays with the
 * words before it, so the voice keeps the rise or fall of the clause), and in a long run with no punctuation, before
 * a word like "which" or "because". Brackets become a pause either side. Pieces of a word or two stay with the next.
 */
export function phrases(sentence) {
  let t = sentence.replace(/\s*\(([^()⟪⟫]{3,})\)\s*/g, (m, inner) => `, ${inner.trim()}, `)
    .replace(/\s+[—–]\s+|[—–]/g, (m) => '— ').replace(/,\s*,/g, ',').replace(/,\s*([.!?;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  const cuts = [];
  let depth = 0, q = false;
  for (let i = 0; i < t.length; i += 1) {
    const ch = t[i];
    if (ch === '⟪') depth += 1; else if (ch === '⟫') depth -= 1;
    else if (ch === '"' || ch === '“' || ch === '”') q = ch === '"' ? !q : ch === '“';
    if (depth || q) continue;
    if (/[,;:—–]/.test(ch) && t[i + 1] === ' ' && !/\d/.test(t[i - 1] || '') ) cuts.push(i + 1);
    else if (/[,;:]/.test(ch) && t[i + 1] === ' ') cuts.push(i + 1);
  }
  let parts = [];
  let at = 0;
  for (const c of cuts) { parts.push(t.slice(at, c).trim()); at = c; }
  parts.push(t.slice(at).trim());
  parts = parts.map((x) => x.replace(/^[,;:\s]+/, '')).filter((x) => /[\p{L}\p{N}⟪]/u.test(x));
  // A long stretch with no punctuation gets a breath before a joining word.
  parts = parts.flatMap((p) => {
    if (p.replace(/⟪[^⟫]*⟫/g, 'xxxxxx').length < 150) return [p];
    const m = [...p.matchAll(/ (?=(?:which|because|while|although|though|whereas|where|when|so that|but|and then|until|unless|rather than|as if) )/g)]
      .map((x) => x.index).filter((k) => k > 50 && k < p.length - 25);
    if (!m.length) return [p];
    const k = m.reduce((a, b) => (Math.abs(b - p.length / 2) < Math.abs(a - p.length / 2) ? b : a));
    return [p.slice(0, k).trim(), p.slice(k).trim()];
  });
  // Keep tiny pieces ("Yet," "In 1798,") with what follows unless they are the sentence's opener of three words+.
  const out = [];
  for (const p of parts) {
    const words = p.replace(/⟪[^⟫]*⟫/g, 'x').split(/\s+/).length;
    if (out.length && out.at(-1).short) { const prev = out.pop(); out.push({ t: `${prev.t} ${p}`, short: false }); continue; }
    const short = words < 2 && !/[.!?]$/.test(p);
    // A one-word aside between commas ("solidarity, ʿaṣabiyya,") goes with the words before it.
    if (short && out.length && /,$/.test(out.at(-1).t) && /,$/.test(p)) { out.at(-1).t += ` ${p}`; continue; }
    out.push({ t: p, short });
  }
  if (out.length > 1 && out.at(-1).short) { const last = out.pop(); out.at(-1).t += ` ${last.t}`; }
  return out.map((x) => x.t);
}

/**
 * A paragraph split into English and Arabic-script pieces, in order. Short Arabic glosses beside a transliteration
 * ("naksa (نكسة)", "نكسة (naksa)") are dropped, since the transliteration is read.
 */
function splitScripts(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(ARABIC_RUN)) {
    const ar = m[0].replace(/[«»"“”]/g, '').trim();
    const before = text.slice(last, m.index);
    const after = text.slice(m.index + m[0].length);
    const words = ar.split(/\s+/).filter(Boolean).length;
    const glossed = words <= 2 && (/\(\s*[«"“]?$/.test(before) || /^[»"”]?\s*\(\s*[\p{Script=Latin}ʿʾ]/u.test(after) || /[\p{Script=Latin}ʿʾ][’']?\s*[,:]?\s*$/u.test(before.slice(-3)) && /[āīūḥṣḍṭẓʿʾ]\S*\s*$/.test(before));
    // Quote marks around the Arabic belong to it, not to the English either side.
    out.push({ lang: 'en', text: before.replace(/[«"“]\s*$/, '') });
    if (!glossed && ar.replace(/[^\p{L}]/gu, '').length > 2) out.push({ lang: 'ar', text: ar });
    last = m.index + m[0].length + (after.match(/^\s*[»"”]/)?.[0].length || 0);
  }
  out.push({ lang: 'en', text: text.slice(last) });
  // Merge neighbouring English pieces (a dropped gloss leaves two).
  const merged = [];
  for (const p of out) {
    if (merged.length && merged.at(-1).lang === p.lang && p.lang === 'en') merged.at(-1).text += p.text;
    else merged.push({ ...p });
  }
  return merged;
}

/**
 * The spoken segments of a reading. `title` (optional) is read first as block -1.
 * Each segment: { b: block index, sec: section index (-1 before the first heading), text (plain, for the device
 * voice and for display), say (for the neural voice, with ⟪phonemes⟫), lang ('en', or the script's language),
 * end ('head' | 'para' | 'sentence' | 'clause' | 'clause+'), last: last of its block, head: is a heading,
 * part/parts: its place in the block }.
 */
const NAME_LEAD = /(?:^|\s)((?:Ibn|ibn|Bin|bin|Bint|bint|Abū|Abu|abū|Umm|umm|Sayyid|Shaykh|Sheikh)\s+)+$/;
/**
 * A marked sentence split into what the English voice says and the Arabic names (in Arabic script) that the
 * device's Arabic voice says: [{lang:'en', say}, {lang:'ar', text}, …]. Null if it has no Arabic names.
 */
export function arabicPieces(tagged) {
  if (!tagged.includes('¦')) return null;
  const out = [];
  const re = /⟪([^⟫¦]*)¦([^⟫]*)⟫/g;
  let at = 0, m;
  while ((m = re.exec(tagged))) {
    let en = tagged.slice(at, m.index).replace(/¦[^⟫]*/g, '');
    let ar = toArabicScript(m[2]);
    at = re.lastIndex;
    let ipa = m[1], plain = m[2];
    if (!ar) { en += `⟪${m[1]}⟫`; if (out.at(-1)?.lang === 'en') out.at(-1).say += en; else out.push({ lang: 'en', say: en }); continue; }
    // "Ibn", "Abū" and the like go with the name; names side by side are said in one breath.
    const lead = en.match(NAME_LEAD);
    if (lead) { const lw = lead[0].trim().replace(/\bAbu\b/gi, 'Abū'); ar = `${toArabicScript(lw)} ${ar}`; ipa = `${lw.split(/\s+/).map(arabicIPA).join(' ')} ${ipa}`; plain = `${lead[0].trim()} ${plain}`; en = en.slice(0, en.length - lead[0].length + (lead[0].startsWith(' ') ? 1 : 0)); }
    if (out.at(-1)?.lang === 'ar' && !/[\p{L}\p{N}]/u.test(en)) { const o = out.at(-1); o.text += ` ${ar}`; o.ipa += ` ${ipa}`; o.plain += ` ${plain}`; continue; }
    if (/[\p{L}\p{N}]/u.test(en)) out.push({ lang: 'en', say: en });
    else if (out.length && out.at(-1).lang === 'en') out.at(-1).say += en;
    out.push({ lang: 'ar', text: ar, ipa, plain });
  }
  const rest = tagged.slice(at).replace(/¦[^⟫]*/g, '');
  if (/[\p{L}\p{N}]/u.test(rest)) out.push({ lang: 'en', say: rest });
  // "Abū" written with its macron but "Bakr" plain: the next capitalized word belongs to the name.
  for (let k = 0; k < out.length - 1; k += 1) {
    if (out[k].lang !== 'ar' || !/(^|\s)(أَبُو|إِبْن|أُمّ|بِنْت)$/.test(out[k].text) || out[k + 1].lang !== 'en') continue;
    const mm = out[k + 1].say.match(/^\s*(\p{Lu}[\p{L}]+)/u);
    if (!mm) continue;
    const ar = toArabicScript(mm[1]);
    if (ar) { out[k].text += ` ${ar}`; out[k].ipa += ` ${arabicIPA(mm[1])}`; out[k].plain += ` ${mm[1]}`; out[k + 1].say = out[k + 1].say.slice(mm[0].length); }
  }
  return out.map((p) => (p.lang === 'en' ? { ...p, say: p.say.trim() } : p)).filter((p) => (p.lang === 'ar' ? p.text : p.say));
}

/**
 * Segments with each sentence's Arabic names split out for the device's Arabic voice. A name piece keeps `fb`,
 * how the English voice says it, for when the device has no Arabic voice.
 */
export function expandNames(segs) {
  return segs.flatMap((seg) => {
    if (!seg.alt) return [seg];
    const n = seg.alt.length;
    return seg.alt.map((p, k) => {
      const tail = k === n - 1 ? { end: seg.end, last: seg.last } : { end: 'word', last: false };
      const { alt, ...base } = seg;
      return p.lang === 'ar'
        ? { ...base, ...tail, lang: 'ar', name: true, text: p.text, say: p.text, fb: `⟪${p.ipa}⟫`, plain: p.plain }
        : { ...base, ...tail, lang: 'en', text: speakable(p.say.replace(/⟪[^⟫]*⟫/g, '').replace(/\s+/g, ' ').trim()) || p.say, say: p.say };
    });
  });
}

export function buildSegments(blocks, title) {
  const all = blocks.map((b) => (b.type === 'verse' ? b.lines.map((l) => `${l.tr || ''} ${l.en || ''}`).join(' ') : b.text || '')).join('\n');
  // In a reading about Edward Said, a capital "Said" is him even at the start of a sentence.
  const opts = { indic: isIndicText(all), foreign: FOREIGN_LEXICON, tag: true, saidName: /Edward (W\. )?Said\b/.test(`${title || ''} ${all}`) };
  // This reading's own spellings first, then the names as other readings spell them.
  const lex = buildLexicon([title || '', all], opts);
  if (!opts.indic) for (const [k, v] of Object.entries(PRON_LEXICON)) if (!lex.has(k)) lex.set(k, v);
  // Marked text keeps each Arabic name's spelling (⟪ipa¦form⟫): `say` drops it, `alt` uses it to hand the names
  // to the device's Arabic voice.
  const tagged = (t) => tidy(markPronunciation(t, lex, opts));
  const say = (t) => tagged(t).replace(/¦[^⟫]*/g, '');
  // For the Arabic-trained voice, the same text with each name in its native phonemes (`sayN`).
  const withAlt = (seg, raw) => {
    const tg = tagged(raw);
    const a = arabicPieces(tg);
    if (!a) return seg;
    const sayN = tidy(tg.replace(/⟪([^⟫¦]*)¦([^⟫]*)⟫/g, (m, ipa, form) => { const n = nabraIPA(form); return `⟪${n ? n + (/['’]s$/.test(form) ? 'z' : '') : ipa}⟫`; }))
      // "Ibn", "Abū", "bin" before a name are said the Arabic way too.
      .replace(/\b(Ibn|ibn|Bin|bin|Abu|Abū|abū|Umm) (?=⟪)/g, (m, w) => `⟪${/^[Ii]bn$/.test(w) ? 'ʔibn' : /^[Bb]in$/.test(w) ? 'bin' : /^Umm$/.test(w) ? 'ʔumm' : 'ʔabuː'}⟫ `);
    return { ...seg, alt: a, sayN };
  };
  const enSeg = (raw) => {
    const t = tidy(expandAbbreviations(raw).replace(/[«»]/g, '"'));
    if (!/[\p{L}\p{N}]/u.test(t)) return null;
    return withAlt({ text: speakable(t), say: tidy(say(t)) }, t);
  };

  const segs = [];
  let sec = -1;
  const push = (b, pieces, head) => {
    pieces = pieces.filter((p) => p && p.text && (p.lang !== 'en' || /[A-Za-z0-9]/.test(p.text)));
    pieces.forEach((p, k) => segs.push({ b, sec, ...p, head, last: k === pieces.length - 1, part: k, parts: pieces.length }));
    if (pieces.length) segs.at(-1).end = head ? 'head' : 'para';
  };
  if (title) {
    const t = enSeg(title);
    if (t) push(-1, [{ lang: 'en', text: endPunct(t.text) ? t.text : `${t.text}.`, say: endPunct(t.say) ? t.say : `${t.say}.`, end: 'head' }], true);
  }
  // English prose → one segment per sentence (long ones split at a clause), each with how it ends.
  const english = (raw) => {
    const t = tidy(expandAbbreviations(raw).replace(/[«»]/g, '"'));
    if (!/[\p{L}\p{N}]/u.test(t)) return [];
    return sentences(t).flatMap((x) => phrases(x)).flatMap((x) => splitLong(x, MAX)).map((x) => withAlt({ lang: 'en', text: speakable(x), say: tidy(say(x)), end: endOf(x) }, x));
  };
  blocks.forEach((b, i) => {
    if (b.type === 'h2') {
      sec += 1;
      const t = enSeg(b.text);
      if (t) push(i, [{ lang: 'en', text: endPunct(t.text) ? t.text : `${t.text}.`, say: endPunct(t.say) ? t.say : `${t.say}.` }], true);
      return;
    }
    if (b.type === 'p') {
      const text = plainMarkdown(b.lines ? joinLines(b.text.split('\n')) : b.text);
      const pieces = splitScripts(text).flatMap((p) => (p.lang === 'ar'
        ? splitLong(p.text, MAX).map((x) => ({ lang: 'ar', text: x, say: x, end: 'clause+' }))
        : english(p.text)));
      push(i, pieces, false);
      return;
    }
    if (b.type === 'verse') {
      const pieces = [];
      for (const l of b.lines) {
        const orig = (l.ar || []).join('، ').trim();
        if (orig && HAS_ARABIC.test(orig)) pieces.push({ lang: b.lang || 'ar', text: orig, say: orig, end: 'clause+' });
        if (l.en) pieces.push(...english(l.en).map((x) => ({ ...x, end: endPunct(x.text) ? x.end : 'clause+' })));
      }
      push(i, pieces, false);
    }
  });
  return segs;
}
