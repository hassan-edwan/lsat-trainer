// Writes a small copy of your progress for sharing or analysis: every session,
// answer, timing and journal entry, but the tests reduced to each question's
// id, type, difficulty, skills and correct answer (no passage or question text).
//
//   node scripts/progress-summary.mjs                 reads data/
//   node scripts/progress-summary.mjs backup.json     reads a downloaded backup
//
// Output: progress-summary.json in the current folder.

import fs from 'node:fs';
import path from 'node:path';

const STORES = ['tests', 'sessions', 'attempts', 'journal', 'settings'];
const arg = process.argv[2];

let data;
if (arg) {
  data = JSON.parse(fs.readFileSync(arg, 'utf8'));
} else {
  const dir = path.resolve('data');
  data = {};
  for (const s of STORES) {
    const f = path.join(dir, `${s}.json`);
    data[s] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
  }
}

const TEXT = new Set(['stimulus', 'stem', 'choices', 'explanation', 'breakdown', 'text', 'body', 'paragraphs', 'passageA', 'passageB']);
const strip = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !TEXT.has(k)));

const tests = (data.tests || []).map((t) => ({
  ...strip(t),
  sections: (t.sections || []).map((s) => ({
    ...strip(s),
    questions: (s.questions || []).map(strip),
    ...(s.passages ? { passages: s.passages.map(strip) } : {}),
  })),
}));

const out = {
  format: 'lsat-trainer-progress-summary/v1',
  exportedAt: new Date().toISOString(),
  tests,
  sessions: data.sessions || [],
  attempts: data.attempts || [],
  journal: data.journal || [],
  settings: data.settings || [],
};

const json = JSON.stringify(out);
fs.writeFileSync('progress-summary.json', json);
const mb = (n) => `${(n / 1024 / 1024).toFixed(2)} MB`;
console.log(`Wrote progress-summary.json (${mb(json.length)}): ${out.sessions.length} sessions, ${out.attempts.length} answers, ${out.journal.length} journal entries.`);
