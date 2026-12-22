import { parseDeepText } from './deepText.js';

/**
 * The word bank: every word studied in a deep reading's :::words blocks, gathered into one list you can browse by
 * root and review with spaced repetition. Pure functions, so the scheduling can be tested without the app.
 */

// Strip short vowels, shadda, sukun, dagger alif and tatweel, and unify alif and ya forms, so that the same word
// written with and without vowels counts once.
export function normArabic(s = '') {
  return s
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىی]/g, 'ي')
    .replace(/[ةۃ]/g, 'ه')
    .replace(/[کك]/g, 'ك')
    .replace(/\s+/g, ' ')
    .trim();
}

const rootKey = (root = '') => normArabic(root).replace(/[\s\-–—_.,،/]+/g, '');

/**
 * Collect every studied word from the readings. Returns one entry per word (per language), with every reading that
 * studies it as a source and each distinct sense it is given.
 * @param {{id: string, passage: {title?: string, text?: string}}[]} readings
 */
export function collectWords(readings) {
  const byKey = new Map();
  for (const d of readings) {
    const text = d.passage?.text;
    if (!text || !text.includes(':::words')) continue;
    for (const b of parseDeepText(text)) {
      if (b.type !== 'words') continue;
      const lang = b.lang || 'ar';
      for (const w of b.words) {
        const head = normArabic(w.ar);
        if (!head) continue;
        const key = `${lang}:${head}`;
        let e = byKey.get(key);
        if (!e) {
          e = { key, lang, ar: w.ar, tr: w.tr || '', root: w.root || '', rootKey: rootKey(w.root), senses: [], sources: [] };
          byKey.set(key, e);
        }
        if (!e.tr && w.tr) e.tr = w.tr;
        if (!e.root && w.root) { e.root = w.root; e.rootKey = rootKey(w.root); }
        if (w.meaning && !e.senses.some((s) => s.meaning === w.meaning)) e.senses.push({ meaning: w.meaning, note: w.note || '', from: d.id });
        if (!e.sources.some((s) => s.id === d.id)) e.sources.push({ id: d.id, title: d.passage.title || d.id });
      }
    }
  }
  return [...byKey.values()];
}

/** Group entries by root, roots in Arabic alphabetical order, words without a root last. */
export function groupByRoot(entries) {
  const groups = new Map();
  for (const e of entries) {
    const k = e.rootKey || '';
    if (!groups.has(k)) groups.set(k, { rootKey: k, root: e.root, entries: [] });
    groups.get(k).entries.push(e);
  }
  return [...groups.values()].sort((a, b) => {
    if (!a.rootKey) return 1;
    if (!b.rootKey) return -1;
    return a.rootKey.localeCompare(b.rootKey, 'ar');
  });
}

/** Does the entry match a search? Matches the Arabic (vowels ignored), the transliteration, the root or a meaning. */
export function matches(e, q) {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  const n = normArabic(q);
  if (n && (normArabic(e.ar).includes(n) || (e.rootKey && e.rootKey.includes(n.replace(/\s/g, ''))))) return true;
  return (e.tr || '').toLowerCase().includes(s) || e.senses.some((x) => x.meaning.toLowerCase().includes(s));
}

const DAY = 86400000;

/**
 * Schedule a card after a review. State: { i: interval in days, d: due time (ISO), n: reviews }.
 * 'again' brings it back in ten minutes; 'good' grows the interval about 2.5x; 'easy' about 4x.
 */
export function schedule(state, grade, now = Date.now()) {
  const prev = state || { i: 0, n: 0 };
  let i;
  if (grade === 'again') i = 0;
  else if (grade === 'easy') i = prev.i ? Math.round(prev.i * 4) : 4;
  else i = prev.i ? Math.max(prev.i + 1, Math.round(prev.i * 2.5)) : 1;
  const due = grade === 'again' ? now + 10 * 60000 : now + i * DAY;
  return { i, d: new Date(due).toISOString(), n: (prev.n || 0) + 1 };
}

/**
 * The cards to review now: due cards first (most overdue first), then up to `newLimit` cards never seen before,
 * in the order the entries are given.
 */
export function reviewQueue(entries, review = {}, { now = Date.now(), newLimit = 10 } = {}) {
  const due = entries
    .filter((e) => review[e.key] && Date.parse(review[e.key].d) <= now)
    .sort((a, b) => Date.parse(review[a.key].d) - Date.parse(review[b.key].d));
  const fresh = entries.filter((e) => !review[e.key]).slice(0, Math.max(0, newLimit));
  return { due, fresh, queue: [...due, ...fresh] };
}

/** How well you know a word: 'new' (never reviewed), 'learning' (interval under 3 weeks) or 'known'. */
export function stage(state) {
  if (!state) return 'new';
  return state.i >= 21 ? 'known' : 'learning';
}
