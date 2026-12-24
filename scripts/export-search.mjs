// Build the item list for site-wide search: every deep-reading section, every Reading passage, every word.
// Usage: node scripts/export-search.mjs > /tmp/items.json   (embeddings are added by scripts/embed-search.py)
import fs from 'node:fs';
import { parseDeepText } from '../src/lib/deepText.js';
import { collectWords } from '../src/lib/wordbank.js';
import { NODES, TRACKS } from '../src/data/deepMap.js';

const S = 'public/samples/';
const clean = (t) => t.replace(/\s+/g, ' ').trim();
const items = [];
const field = Object.fromEntries(TRACKS.map((t) => [t.id, t.label || t.title || t.id]));

const deep = JSON.parse(fs.readFileSync(S + 'deep-readings.json'));
const readings = [];
for (const sec of deep.tests[0].sections) {
  const p = sec.passages[0];
  readings.push({ id: p.id, passage: p });
  const blocks = parseDeepText(p.text);
  const node = NODES[p.id];
  const where = node ? field[node[0]] : '';
  // the opening, before the first heading
  let head = null, buf = [], idx = null;
  const flush = () => {
    const text = clean(buf.join(' '));
    if (text.length < 80) return;
    const base = { type: 'reading', g: `d:${p.id}:${idx ?? 'top'}`, pid: p.id, title: p.title, sub: head || 'Opening', field: where, href: `#/deep/${encodeURIComponent(p.id)}`, sec: idx == null ? null : `sec-${idx}` };
    // chunks of about 170 words on sentence boundaries, so a search can land on the passage that answers it
    const sents = text.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) || [text];
    let cur = [], n = 0, k = 0;
    const out = () => { if (cur.length) { items.push({ ...base, id: `${base.g}:${k++}`, text: (k === 1 && head ? head + '. ' : '') + cur.join('').trim() }); cur = []; n = 0; } };
    for (const x of sents) { cur.push(x); n += x.split(' ').length; if (n >= 170) out(); }
    if (n < 60 && k > 0) { items[items.length - 1].text += ' ' + cur.join('').trim(); cur = []; } else out();
  };
  blocks.forEach((b, i) => {
    if (b.type === 'h2') { flush(); head = b.text; idx = i; buf = []; }
    else if (b.type === 'p') buf.push(b.text);
    else if (b.type === 'words') buf.push(b.words.map((w) => `${w.tr} ${w.meaning}`).join('. '));
  });
  flush();
}

for (const f of ['reading-through-ideas.json']) {
  const d = JSON.parse(fs.readFileSync(S + f));
  for (const t of d.tests || [d]) for (const s of t.sections) for (const p of s.passages || []) {
    if (!p.text) continue;
    items.push({ id: `p:${t.id}:${p.id}`, g: `p:${t.id}:${p.id}`, type: 'passage', title: p.title, sub: (p.topics || []).join(', '), field: 'Reading', href: '#/reading', q: p.title, text: clean(p.text) });
  }
}

const notes = JSON.parse(fs.readFileSync(S + 'word-notes.json'));
const LANG = { ar: 'Arabic', fa: 'Persian', ur: 'Urdu', pa: 'Punjabi', grc: 'Greek', sa: 'Sanskrit', zh: 'Chinese', pi: 'Pali' };
for (const e of collectWords(readings)) {
  const n = notes.words[e.key] || {}, r = notes.roots[e.rootKey] || {};
  const gloss = n.gloss || (e.senses[0]?.meaning || '').slice(0, 80);
  items.push({ id: `w:${e.key}`, g: `w:${e.key}`, type: 'word', title: e.ar, tr: e.tr, sub: gloss, field: LANG[e.lang] || e.lang, lang: e.lang, key: e.key,
    text: clean([gloss, n.form, n.note, r.first, n.history, r.history, ...e.senses.map((s) => s.note)].filter(Boolean).join(' ')) });
}
process.stdout.write(JSON.stringify(items));
console.error(items.length, 'items:', Object.entries(items.reduce((a, x) => ((a[x.type] = (a[x.type] || 0) + 1), a), {})).map((x) => x.join(' ')).join(', '));
