/**
 * What the read-aloud voice says: a reading's blocks turned into short spoken segments.
 *
 * Headings and prose paragraphs are read; word-study tables are skipped; for verse only the English lines are read.
 * Arabic script is left out (the voice is English), and transliterations lose their diacritics and ʿ/ʾ marks so the
 * voice reads them as plain Latin letters. Markdown markers are stripped; nothing else is expanded.
 * Long paragraphs are split at sentence boundaries into groups short enough for the model (and quick to generate).
 */
const ARABIC_RUN = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:[\s/،؛؟.:\-–—]+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;

/** Text cleaned for the voice. */
export function speakable(s = '') {
  let t = String(s)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // [text](link)
    .replace(/(\*\*|__)(.+?)\1/g, '$2') // **bold**
    .replace(/(^|[\s(“"])[*_]([^*_\n]+)[*_](?=[\s.,;:!?)”"]|$)/g, '$1$2') // *italic*
    .replace(/^#+\s*/gm, '')
    .replace(/`/g, '')
    .replace(ARABIC_RUN, ' ')
    .replace(/[ʿʾʻʼ]/g, '') // ʿayn and hamza marks in transliteration
    .normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
  // Brackets and quotes emptied by removing Arabic: "( )", "“ ”".
  t = t.replace(/\(\s*[,;/]?\s*\)/g, '').replace(/[“"]\s*[”"]/g, '').replace(/\[\s*\]/g, '');
  return t.replace(/\s+([,.;:!?])/g, '$1').replace(/\s{2,}/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
}

const ABBR = /\b(?:Mr|Mrs|Ms|Dr|St|Mt|Prof|Gen|Col|Capt|Sr|Jr|vs|cf|ca|c|vol|no|pp|p|ed|eds|trans|al|e\.g|i\.e)\.$/i;

/** Splits text into sentences. */
export function sentences(text) {
  const out = [];
  const re = /[.!?…]+["”’)\]]*\s+(?=["“‘(\[]?[A-Z0-9])/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    const piece = text.slice(last, end).trim();
    if (ABBR.test(text.slice(last, m.index + 1).trim())) continue;
    out.push(piece);
    last = end;
  }
  const rest = text.slice(last).trim();
  if (rest) out.push(rest);
  return out;
}

/** Splits an over-long sentence at a comma, semicolon or dash near its middle. */
function splitLong(s, max) {
  if (s.length <= max) return [s];
  const mid = s.length / 2;
  let best = -1;
  for (const m of s.matchAll(/[;:,—–]\s/g)) if (best < 0 || Math.abs(m.index - mid) < Math.abs(best - mid)) best = m.index;
  if (best < 20 || best > s.length - 20) {
    const sp = s.lastIndexOf(' ', Math.round(mid));
    if (sp < 1) return [s];
    best = sp - 1;
  }
  return [...splitLong(s.slice(0, best + 1).trim(), max), ...splitLong(s.slice(best + 1).trim(), max)];
}

/** Groups sentences into chunks of up to `target` characters (none over `max`). */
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

/**
 * The spoken segments of a reading. `title` (optional) is read first as block -1.
 * Each segment: { b: block index, sec: section index (-1 before the first heading), text, last: last of its block,
 * head: is a heading }.
 */
export function buildSegments(blocks, title) {
  const segs = [];
  let sec = -1;
  if (title) {
    const t = speakable(title);
    if (t) segs.push({ b: -1, sec: -1, text: endPunct(t) ? t : `${t}.`, last: true, head: true });
  }
  blocks.forEach((b, i) => {
    let text = '';
    if (b.type === 'h2') { sec += 1; text = speakable(b.text); if (text && !endPunct(text)) text += '.'; }
    else if (b.type === 'p') text = speakable(b.lines ? joinLines(b.text.split('\n')) : b.text);
    else if (b.type === 'verse') text = speakable(joinLines(b.lines.map((l) => l.en || '')));
    if (!text || !/[A-Za-z0-9]/.test(text)) return;
    const chunks = b.type === 'h2' ? [text] : chunkText(text);
    chunks.forEach((c, k) => segs.push({ b: i, sec, text: c, last: k === chunks.length - 1, head: b.type === 'h2', part: k, parts: chunks.length }));
  });
  return segs;
}
