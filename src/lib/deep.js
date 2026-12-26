import { plainDeepText } from './deepText.js';
import { createDrillSession } from './session.js';

// Count words without building an array of 7,000 strings per essay.
const words = (text = '') => {
  let n = 0, inWord = false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    const space = c === 32 || c === 10 || c === 9 || c === 13 || c === 160;
    if (!space && !inWord) n++;
    inWord = !space;
  }
  return n;
};
// The counts never change for a given passage, so work them out once.
const counted = new WeakMap();
const countsOf = (p) => {
  let c = counted.get(p);
  if (!c) { c = { words: words(p.text), minutes: Math.max(1, Math.round(words(plainDeepText(p.text)) / 230)) }; counted.set(p, c); }
  return c;
};

/**
 * Every deep reading, in the order of the bundle: standalone essays first, then the readings that go deeper on a
 * Reading passage (those carry `followsUp`). Each comes with its questions and whether you have a session open on
 * it or have finished one.
 */
export function deepReadings(tests, deepQuestions, sessions) {
  const all = Object.values(sessions);
  const out = [];
  // index the questions and sessions once, rather than scanning them for every reading
  const qBy = new Map();
  for (const q of deepQuestions) { const k = `${q.testId}|${q.passageId}`; if (!qBy.has(k)) qBy.set(k, []); qBy.get(k).push(q); }
  const sBy = new Map();
  for (const x of all) for (const y of x.sections) for (const id of y.qids) { if (!sBy.has(id)) sBy.set(id, new Set()); sBy.get(id).add(x); }
  for (const t of tests) {
    if (t.purpose !== 'deep') continue;
    for (const sec of t.sections) {
      for (const p of sec.passages || []) {
        const qs = qBy.get(`${t.id}|${p.id}`) || [];
        const mineSet = new Set();
        for (const q of qs) for (const x of sBy.get(q.id) || []) mineSet.add(x);
        const mine = [...mineSet];
        const c = countsOf(p);
        out.push({
          id: p.id, passage: p, questions: qs,
          words: c.words,
          minutes: c.minutes,
          open: mine.find((x) => x.phase !== 'done')?.id || null,
          done: mine.filter((x) => x.phase === 'done').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.id || null,
        });
      }
    }
  }
  return out;
}

/** Start (or resume) the untimed questions on a deep reading. Not scored, no blind review. Returns the session id. */
export async function startDeepQuestions(d, saveSession) {
  if (d.open) return d.open;
  const s = createDrillSession(d.questions, { title: d.passage.title || 'Deep reading', secondsPerQuestion: null, blindReview: false, kind: 'deep' });
  const saved = await saveSession(s);
  return saved.id;
}
