import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { PageHeader } from '../components/Layout.jsx';
import { STATUSES, TRAP_TAGS, journalPatterns, toCSV, toMarkdown } from '../lib/journal.js';
import { CATEGORY_GROUPS, categoriesOf, categoryLabel, typeLabel } from '../lib/taxonomy.js';
import { download, today } from '../lib/download.js';
import QuestionReview from '../components/QuestionReview.jsx';
import { XP, isWrittenUp, journalDueAt } from '../lib/progress.js';
import { TUTOR_MODES, applyTutorNote, buildTutorPack, parseTutorNotes } from '../lib/tutorExport.js';
import { categoryStats, shuffle, typeStats } from '../lib/analytics.js';
import { createDrillSession } from '../lib/session.js';
import { navigate } from '../lib/nav.js';
import { ladderResults } from '../lib/diagnostic.js';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback for browsers that block the async clipboard API.
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

/** The student's weak spots, for the tutor pack's profile section. */
function useTutorProfile() {
  const { attempts, diagnosticQuestions } = useStore();
  return useMemo(() => {
    const byWeakness = (stats) => Object.values(stats).filter((x) => x.n >= 3).sort((a, b) => a.firstAccuracy - b.firstAccuracy).slice(0, 5);
    const cats = Object.fromEntries(Object.entries(categoryStats(attempts)).filter(([k]) => !k.startsWith('family:') && !k.startsWith('subject:')));
    return {
      weakCategories: byWeakness(cats),
      weakTypes: byWeakness(typeStats(attempts)),
      ladders: ladderResults(diagnosticQuestions, attempts).filter((r) => r.breaksAt),
    };
  }, [attempts, diagnosticQuestions]);
}

const FIELDS = [
  ['myReasoning', 'My thought process', 'What were you thinking when you picked your answer, in the timed pass and in blind review?'],
  ['tricky', 'What was tricky', 'What made this question hard? Which wrong answer was attractive, and why?'],
  ['correctReasoning', 'Why the right answer is right', 'Explain the correct answer in your own words, and why your answer is wrong.'],
  ['takeaway', 'Takeaway for next time', 'A rule or habit to use next time you see this kind of question.'],
];

function dueLabel(entry) {
  const due = journalDueAt(entry);
  if (due === Infinity) return 'Mastered';
  const days = Math.ceil((due - Date.now()) / 86_400_000);
  return days <= 0 ? '🔁 Due for review' : `Review in ${days} day${days === 1 ? '' : 's'}`;
}

function snapshotEntry(e, breakdownOf = () => undefined) {
  // QuestionReview expects the library shape; journal entries carry a snapshot.
  return {
    question: { stimulus: e.stimulus, stem: e.stem, choices: e.choices, answer: e.answer, types: e.types, explanation: e.explanation, breakdown: e.breakdown || breakdownOf(e.qid) },
    passage: e.passage ? { text: e.passage } : null,
  };
}

function EntryCard({ entry, onSave, onDelete, defaultOpen, onCopyForAI, breakdownOf }) {
  const [open, setOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState(entry);
  useEffect(() => { setDraft(entry); }, [entry]);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const commit = (patch = {}) => onSave({ ...draft, ...patch });
  const filled = FIELDS.filter(([k]) => entry[k]?.trim()).length;

  return (
    <div className={`journal-entry status-${entry.status}`}>
      <div className="journal-head" onClick={() => setOpen(!open)}>
        <div>
          <strong>{entry.testName}</strong> · {entry.sectionTitle} Q{entry.number}
          <div className="chips">
            {entry.types.map((t) => <span key={t} className="chip">{typeLabel(t)}</span>)}
            {categoriesOf(entry).filter((c) => !c.startsWith('family:')).map((c) => <span key={c} className="chip cat">{categoryLabel(c)}</span>)}
            {entry.traps.map((t) => <span key={t} className="chip trap">{t}</span>)}
          </div>
        </div>
        <div className="journal-meta">
          <span>Timed {entry.first ?? '—'} · BR {entry.br ?? '—'} · Correct {entry.answer}</span>
          <span className="muted">{dueLabel(entry)} · Missed {entry.occurrences.length}× · {filled}/4 notes{entry.retries.length ? ` · retries ${entry.retries.filter((r) => r.correct).length}/${entry.retries.length}` : ''}</span>
          <select value={entry.status} onClick={(e) => e.stopPropagation()} onChange={(e) => commit({ status: e.target.value })}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {open && (
        <div className="journal-body">
          <QuestionReview entry={snapshotEntry(entry, breakdownOf)} first={entry.first} br={entry.br} />
          {!isWrittenUp(entry) && <div className="xp-hint">✍️ Fill in all four notes for +{XP.journalWriteup} XP. Writing it down is what makes the lesson stick.</div>}
          <div className="journal-fields">
            {FIELDS.map(([k, label, hint]) => (
              <label key={k}>
                <span>{label}</span>
                <textarea rows={3} placeholder={hint} value={draft[k]} onChange={(e) => set({ [k]: e.target.value })} onBlur={() => commit()} />
              </label>
            ))}
          </div>
          <div>
            <span className="field-label">Traps that got me</span>
            <div className="chips">
              {TRAP_TAGS.map((t) => (
                <button key={t} className={`chip toggle ${draft.traps.includes(t) ? 'on' : ''}`}
                  onClick={() => commit({ traps: draft.traps.includes(t) ? draft.traps.filter((x) => x !== t) : [...draft.traps, t] })}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="row spread">
            <span className="muted small-text">Added {new Date(entry.addedAt).toLocaleDateString()} ({{ auto: 'wrong twice', diagnostic: 'missed in diagnostic', manual: 'added by hand' }[entry.source] || entry.source})</span>
            <div className="row">
              <button className="small" onClick={() => onCopyForAI(entry)} title="Copy this mistake with tutor instructions, to paste into an AI chat">🤖 Copy for AI</button>
              <button className="danger small" onClick={() => confirm('Remove this question from your journal?') && onDelete(entry.qid)}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const PAGE = 15;

export default function Journal() {
  const { journal, index, progress, saveSession, saveJournalEntry, deleteJournalEntry } = useStore();
  const [shown, setShown] = useState(PAGE);
  const [status, setStatus] = useState('open');
  const [type, setType] = useState('');
  const [trap, setTrap] = useState('');
  const [q, setQ] = useState('');

  // Entries saved before categories existed get their tags from the library.
  const all = useMemo(() => Object.values(journal)
    .map((e) => (e.tags ? e : { ...e, tags: index[e.qid]?.question.tags || [] }))
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt)), [journal, index]);
  const entries = all.filter((e) =>
    (status === 'all' || (status === 'open' ? e.status !== 'mastered' : e.status === status))
    && (!type || e.types.includes(type) || categoriesOf(e).includes(type))
    && (!trap || e.traps.includes(trap))
    && (!q || `${e.stimulus} ${e.stem} ${e.myReasoning} ${e.tricky} ${e.takeaway} ${e.testName}`.toLowerCase().includes(q.toLowerCase())));
  const patterns = journalPatterns(all.filter((e) => e.status !== 'mastered'));
  const open = all.filter((e) => e.status !== 'mastered' && index[e.qid]);
  const due = progress.due;
  const unwritten = open.filter((e) => !isWrittenUp(e)).length;
  // Due entries first (spaced review), then the rest of what isn't mastered.
  const retry = async () => {
    const dueIds = new Set(due.map((e) => e.qid));
    const picked = [...due, ...shuffle(open.filter((e) => !dueIds.has(e.qid)))].slice(0, 10)
      .map((e) => index[e.qid]).filter(Boolean)
      .map(({ question, section, test }) => ({ ...question, kind: section.kind, testId: test.id }));
    if (!picked.length) return;
    const saved = await saveSession(createDrillSession(picked, { title: 'Mistake journal retry', secondsPerQuestion: 80, blindReview: true }));
    navigate(`/session/${saved.id}`);
  };
  const allTypes = [...new Set(all.flatMap((e) => e.types))];
  const allCats = new Set(all.flatMap((e) => categoriesOf(e)));

  const profile = useTutorProfile();
  const [mode, setMode] = useState('socratic');
  const [limit, setLimit] = useState(8);
  const [notice, setNotice] = useState('');
  const [pasted, setPasted] = useState('');
  const noticeTimer = useRef(null);
  const flash = (msg) => {
    clearTimeout(noticeTimer.current);
    setNotice(msg);
    noticeTimer.current = setTimeout(() => setNotice(''), 4000);
  };
  const explanationOf = (qid) => index[qid]?.question.explanation || '';
  const pack = (list) => buildTutorPack(list, { mode, profile, explanationOf, breakdownOf: (qid) => index[qid]?.question.breakdown });
  const packEntries = entries.slice(0, limit);
  const importNotes = async () => {
    try {
      const notes = parseTutorNotes(pasted);
      let n = 0;
      for (const note of notes) {
        const e = journal[note.id];
        if (!e) continue;
        await saveJournalEntry(applyTutorNote(e, note));
        n += 1;
      }
      setPasted('');
      flash(n ? `Added tutor notes to ${n} journal entr${n === 1 ? 'y' : 'ies'}.` : 'None of those ids are in your journal.');
    } catch (err) {
      flash(err.message);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Mistake journal"
        subtitle="Every question still wrong after blind review lands here. Retry them on schedule until they stick, and write down what tripped you up."
        actions={(
          <>
            <button className="small" disabled={!entries.length} onClick={() => download(`lsat-mistakes-${today()}.md`, toMarkdown(entries), 'text/markdown')}>Export .md</button>
            <button className="small" disabled={!entries.length} onClick={() => download(`lsat-mistakes-${today()}.csv`, toCSV(entries), 'text/csv')}>.csv</button>
            <button className="small" disabled={!entries.length} onClick={() => download(`lsat-mistakes-${today()}.json`, JSON.stringify(entries, null, 2), 'application/json')}>.json</button>
          </>
        )}
      />
      {all.length > 0 && (
        <section className="card journal-now">
          <div>
            <strong>{due.length ? `${due.length} due for a retry` : 'Nothing due right now'}</strong>
            <span className="muted small-text">
              {open.length} not mastered{unwritten ? ` · ${unwritten} without a write-up (+${XP.journalWriteup} XP each)` : ''}. Retries are timed, with blind review. Get one right on two retries in a row and it's mastered.
            </span>
          </div>
          <button className="primary" disabled={!open.length} onClick={retry}>▶ {due.length ? `Retry ${Math.min(10, due.length)} due` : `Retry ${Math.min(10, open.length)} early`}</button>
        </section>
      )}

      <section className="card">
        {patterns.types.length > 0 && (
          <div className="miss-chips">
            <span className="glance-label">Most missed</span>
            {[...patterns.types.slice(0, 5).map(([t, n]) => [t, typeLabel(t), n]), ...patterns.categories.slice(0, 4).map(([c, n]) => [c, categoryLabel(c), n])].map(([k, label, n]) => (
              <button key={k} className={`topic-chip ${type === k ? 'active' : ''}`} aria-pressed={type === k} onClick={() => { setType(type === k ? '' : k); setShown(PAGE); }}>
                {label} <span className="topic-count">{n}</span>
              </button>
            ))}
            {patterns.traps.slice(0, 3).map(([t, n]) => (
              <button key={t} className={`topic-chip ${trap === t ? 'active' : ''}`} aria-pressed={trap === t} onClick={() => { setTrap(trap === t ? '' : t); setShown(PAGE); }}>
                {t} <span className="topic-count">{n}</span>
              </button>
            ))}
          </div>
        )}
        <div className="form-row">
          <label>Status
            <select value={status} onChange={(e) => { setStatus(e.target.value); setShown(PAGE); }}>
              <option value="open">Not mastered</option><option value="all">All</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>Type or category
            <select value={type} onChange={(e) => { setType(e.target.value); setShown(PAGE); }}>
              <option value="">All types</option>
              <optgroup label="Question type">
                {allTypes.map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
              </optgroup>
              {CATEGORY_GROUPS.map((g) => {
                const keys = Object.keys(g.entries).map((id) => `${g.id}:${id}`).filter((k) => allCats.has(k));
                return keys.length ? (
                  <optgroup key={g.id} label={g.label}>
                    {keys.map((k) => <option key={k} value={k}>{categoryLabel(k)}</option>)}
                  </optgroup>
                ) : null;
              })}
            </select>
          </label>
          <label>Trap
            <select value={trap} onChange={(e) => { setTrap(e.target.value); setShown(PAGE); }}>
              <option value="">Any</option>
              {TRAP_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label>Search <input value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="text or notes" /></label>
        </div>
      </section>

      {all.length > 0 && (
        <details className="card fold tutor-card">
          <summary><h2>🤖 Study with an AI tutor</h2><span className="muted small-text">a tutoring pack of your missed questions for any AI chat</span></summary>
          <p>
            Download a tutoring pack and paste it into ChatGPT, Claude, Gemini, or any AI chat (or attach the file). It
            tells the AI how to tutor you: hear your reasoning first, pinpoint the exact gap, teach it, test you on a
            fresh question, and lock in a takeaway. It includes the correct answers, hidden from you until you've
            explained your thinking, and your weak-spot profile.
          </p>
          <div className="form-row">
            <label>Teaching style
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                {Object.entries(TUTOR_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Questions per session
              <input type="number" min={1} max={50} value={limit} onChange={(e) => setLimit(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} />
            </label>
          </div>
          <div className="row">
            <button className="primary" disabled={!packEntries.length} onClick={() => download(`lsat-tutor-session-${today()}.md`, pack(packEntries), 'text/markdown')}>
              Download tutor pack ({packEntries.length})
            </button>
            <button disabled={!packEntries.length} onClick={async () => { await copyText(pack(packEntries)); flash('Copied. Paste it into your AI chat as the first message.'); }}>
              Copy to clipboard
            </button>
            <span className="muted small-text">Uses the first {packEntries.length} of the {entries.length} entries matching your filters. Filter by category to work on one weakness.</span>
          </div>
          <details className="tutor-import">
            <summary>Bring the tutor's notes back into your journal</summary>
            <p className="muted small-text">
              At the end of the session (or when you say "wrap up"), the tutor writes a <code>lsat-trainer-notes</code> block.
              Paste its final message here to add the reasoning, takeaways, and trap tags to these entries.
            </p>
            <textarea rows={5} className="code" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Paste the tutor's final message here" />
            <button disabled={!pasted.trim()} onClick={importNotes}>Add notes to journal</button>
          </details>
        </details>
      )}


      {entries.length === 0 ? (
        <section className="card empty-state">
          <div className="empty-icon">{all.length ? '🔍' : '📓'}</div>
          {all.length ? 'No entries match these filters.' : 'Nothing here yet. Questions you miss will show up here, ready to review.'}
        </section>
      ) : entries.slice(0, shown).map((e, i) => <EntryCard key={e.qid} entry={e} defaultOpen={i === 0} onSave={saveJournalEntry} onDelete={deleteJournalEntry} breakdownOf={(qid) => index[qid]?.question.breakdown}
        onCopyForAI={async (entry) => { await copyText(pack([entry])); flash('Copied this question with tutor instructions. Paste it into your AI chat.'); }} />)}
      {entries.length > shown && (
        <button className="show-more" onClick={() => setShown((n) => n + PAGE)}>Show {Math.min(PAGE, entries.length - shown)} more of {entries.length - shown}</button>
      )}
      {notice && <p className="notice" role="status">{notice}</p>}
    </div>
  );
}
