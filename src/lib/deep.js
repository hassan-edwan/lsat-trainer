import { plainDeepText } from './deepText.js';
import { createDrillSession } from './session.js';

const words = (text = '') => text.split(/\s+/).filter(Boolean).length;

/**
 * Every deep reading, in the order of the bundle: standalone essays first, then the readings that go deeper on a
 * Reading passage (those carry `followsUp`). Each comes with its questions and whether you have a session open on
 * it or have finished one.
 */
export function deepReadings(tests, deepQuestions, sessions) {
  const all = Object.values(sessions);
  const out = [];
  for (const t of tests) {
    if (t.purpose !== 'deep') continue;
    for (const sec of t.sections) {
      for (const p of sec.passages || []) {
        const qs = deepQuestions.filter((q) => q.testId === t.id && q.passageId === p.id);
        const ids = new Set(qs.map((q) => q.id));
        const mine = all.filter((x) => x.sections.some((y) => y.qids.some((id) => ids.has(id))));
        out.push({
          id: p.id, passage: p, questions: qs,
          words: words(p.text),
          minutes: Math.max(1, Math.round(words(plainDeepText(p.text)) / 230)),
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
