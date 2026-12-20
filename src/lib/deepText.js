// Turns a deep reading's text into blocks the reader can render.
//
// Paragraphs are separated by blank lines. Besides plain paragraphs there are:
//   ## Heading
//   :::verse            one or more lines of poetry, each started by "ar:"
//   ar: first half-line / second half-line
//   tr: transliteration (optional)
//   en: translation (optional)
//   note: a short gloss (optional)
//   :::
//   :::words            one word per line: arabic | transliteration | root | meaning | note
//   غريب | gharīb | غ ر ب | stranger, foreigner | the same root gives gharb, "west"
//   :::

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
// A run of Arabic, allowing spaces, slashes and Arabic punctuation between words.
const ARABIC_RUN = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:[\s/،؛؟.:\-–—]+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;

export const hasArabic = (s) => ARABIC.test(s || '');

// Splits a string into [{ar: bool, text}] runs so Arabic can be isolated for right-to-left display.
export function arabicRuns(s) {
  const out = [];
  let last = 0;
  for (const m of (s || '').matchAll(ARABIC_RUN)) {
    if (m.index > last) out.push({ ar: false, text: s.slice(last, m.index) });
    out.push({ ar: true, text: m[0] });
    last = m.index + m[0].length;
  }
  if (last < (s || '').length) out.push({ ar: false, text: s.slice(last) });
  return out;
}

function parseVerse(body) {
  const lines = [];
  let cur = null;
  for (const raw of body.split('\n')) {
    const m = raw.match(/^\s*(ar|tr|en|note)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === 'ar') {
      cur = { ar: val.split(/\s+\/\s+/).map((h) => h.trim()).filter(Boolean) };
      lines.push(cur);
    } else if (cur) {
      cur[key] = val;
    }
  }
  return { type: 'verse', lines };
}

function parseWords(body) {
  const words = body.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [ar = '', tr = '', root = '', meaning = '', note = ''] = l.split('|').map((x) => x.trim());
    return { ar, tr, root, meaning, note };
  }).filter((w) => w.ar || w.tr);
  return { type: 'words', words };
}

export function parseDeepText(text) {
  const blocks = [];
  for (const para of (text || '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean)) {
    const fence = para.match(/^:::(verse|words)\s*\n([\s\S]*?)\n?:::\s*$/);
    if (fence) blocks.push(fence[1] === 'verse' ? parseVerse(fence[2]) : parseWords(fence[2]));
    else if (para.startsWith('## ')) blocks.push({ type: 'h2', text: para.slice(3) });
    else blocks.push({ type: 'p', text: para, lines: para.includes('\n') });
  }
  return blocks;
}

// Plain text for word counts and for views that show raw text (the question runner):
// drops fence markers and field labels, keeping one line per field.
export function plainDeepText(text) {
  if (!(text || '').includes(':::')) return text || '';
  return parseDeepText(text).map((b) => {
    if (b.type === 'verse') return b.lines.map((l) => [l.ar.join('  /  '), l.tr, l.en, l.note].filter(Boolean).join('\n')).join('\n\n');
    if (b.type === 'words') return b.words.map((w) => [w.ar, w.tr && `(${w.tr})`, w.root && `root ${w.root}`, w.meaning && `: ${w.meaning}`, w.note && `. ${w.note}`].filter(Boolean).join(' ')).join('\n');
    return b.type === 'h2' ? `## ${b.text}` : b.text;
  }).join('\n\n');
}
