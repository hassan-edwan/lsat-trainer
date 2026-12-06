import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { PageHeader } from '../components/Layout.jsx';
import { navigate } from '../lib/nav.js';
import { LADDERS, LEVELS, diagnosticOrder, ladderQuestions, ladderResults } from '../lib/diagnostic.js';
import {
  DIAGNOSIS, calibrate, chanceAt, masteryTrack, mixedSet, predictScore, predictionHistory, seenIds, shownEntries, skillProfile, trainingPool, trainingSet,
} from '../lib/mastery.js';
import { createDrillSession } from '../lib/session.js';
import { loadBundledTests } from '../lib/bundle.js';

const CELL = {
  correct: { label: '✓', title: 'Correct on the timed pass' },
  'br-fixed': { label: '½', title: 'Missed under time, fixed in blind review: a slip, not a skill gap' },
  wrong: { label: '✗', title: 'Still wrong after blind review: a genuine gap' },
  untried: { label: '·', title: 'Not attempted yet' },
  none: { label: '', title: 'No question at this level' },
};

const MASTERY_CELL = {
  mastered: { label: '★', title: 'Mastered: 3 of your last 4 right under time, none still wrong after blind review' },
  placed: { label: '✓', title: 'Placed out: your results say you get these right' },
  working: { label: '…', title: 'In progress' },
  new: { label: '·', title: 'Not started' },
  none: { label: '', title: 'No training questions at this level yet' },
};

const PACES = [['90', '1:30 per question'], ['80', 'Test pace (1:20)'], ['0', 'Untimed']];
export const MIN_FOR_SCORE = 15;

export function useSkillProfile() {
  const { attempts, index, sessions, journal } = useStore();
  return useMemo(() => skillProfile({ attempts, index, sessions, journal }), [attempts, index, sessions, journal]);
}

/** Questions sitting in unfinished sessions, so a new set doesn't repeat them. */
export const pendingQids = (sessions) => Object.values(sessions)
  .filter((s) => s.phase !== 'done').flatMap((s) => s.sections.flatMap((sec) => sec.qids));

/** Unfinished training sets for a skill. */
export const openTraining = (sessions, skillId) => Object.values(sessions)
  .filter((s) => s.phase !== 'done' && s.training?.skill === skillId)
  .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

/** Reopen the most recent unfinished set for a skill. */
export function resumeTraining(skill, { sessions }) {
  const open = openTraining(sessions, skill.id)[0];
  if (open) navigate(`/session/${open.id}`);
}

/**
 * Start a new training set of questions you haven't seen. Unfinished sets for
 * the skill are closed first: the questions you answered are scored (without
 * blind review if you never reached it), and none of their questions, answered
 * or not, go into the new set.
 */
export async function startTraining(skill, level, { questions, attempts, sessions, saveSession, finishSession, allTests }, extra = {}, count = 8) {
  const seenInOpen = [];
  for (const old of openTraining(sessions, skill.id)) {
    old.sections.forEach((sec) => seenInOpen.push(...sec.qids));
    const answered = (id) => old.responses[id]?.first;
    const shownQids = old.sections.flatMap((sec) => sec.qids);
    const kept = old.sections.map((sec) => ({ ...sec, qids: sec.qids.filter(answered) })).filter((sec) => sec.qids.length);
    if (!kept.length) {
      // Nothing answered: keep a record of what it showed you, hidden from history.
      await saveSession({ ...old, phase: 'done', abandoned: true, finishedAt: new Date().toISOString(), shownQids,
        summary: { total: 0, firstCorrect: 0, brCorrect: 0, outcomes: {}, bySection: [] } });
      continue;
    }
    const reviewed = old.phase === 'br' && old.settings.blindReview;
    await finishSession({ ...old, sections: kept, shownQids, settings: { ...old.settings, blindReview: reviewed } });
  }
  const closed = new Set(openTraining(sessions, skill.id).map((x) => x.id));
  const pending = [...pendingQids(Object.fromEntries(Object.entries(sessions).filter(([id]) => !closed.has(id)))), ...seenInOpen];
  const picked = trainingSet(skill.id, level, { questions, attempts: [...attempts, ...shownEntries(sessions)], pending, count, tests: allTests });
  if (!picked.length) {
    alert(`You've answered every ${skill.title} question near level ${level}. Questions you answered at least two weeks ago come back after that; until then, train another skill.`);
    return;
  }
  const s = await saveSession({
    ...createDrillSession(picked, { title: `Train ${skill.title}: level ${level}`, secondsPerQuestion: 80, training: { skill: skill.id, level } }),
    ...extra,
  });
  navigate(`/session/${s.id}`);
}

/**
 * Start a mixed set: about 60% from your weak spots and 40% variety (skills you
 * haven't practiced in a while first), all questions you've never seen, mostly level 3+.
 */
export async function startMixed({ questions, attempts, index, sessions, journal, saveSession, allTests }, extra = {}) {
  const profile = skillProfile({ attempts, index, sessions, journal });
  const tracks = Object.fromEntries(profile.skills.map((x) => [x.id, masteryTrack(x, profile.rows, trainingPool(x.id, questions))]));
  const mix = mixedSet({ profile, tracks, questions, seen: seenIds({ attempts, sessions, tests: allTests }) });
  if (!mix.questions.length) { alert('There are no questions left that you haven\'t seen.'); return; }
  const title = (id) => LADDERS.find((l) => l.id === id)?.title;
  const s = await saveSession({
    ...createDrillSession(mix.questions, { title: mix.weak.length ? `Mixed set: ${mix.weak.map(title).join(', ')} + variety` : 'Mixed set', secondsPerQuestion: 80 }),
    mix: { weak: mix.weak, variety: mix.variety },
    ...extra,
  });
  navigate(`/session/${s.id}`);
}

export const ago = (s) => (s.daysSince == null ? 'never practiced'
  : `last practiced ${s.daysSince < 1 ? 'today' : `${Math.floor(s.daysSince)} day${Math.floor(s.daysSince) === 1 ? '' : 's'} ago`}, ${s.answersSince} answer${s.answersSince === 1 ? '' : 's'} ago`);

export function evidenceLine(s) {
  const parts = [`${s.counts.correct + s.counts['br-broke']} right`];
  if (s.counts.execution) parts.push(`${s.counts.execution} fixed in blind review`);
  if (s.counts.genuine) parts.push(`${s.counts.genuine} still wrong after blind review`);
  if (s.counts.unreviewed) parts.push(`${s.counts.unreviewed} missed without blind review`);
  const traps = Object.entries(s.traps).map(([t, n]) => `${n} tagged “${t.toLowerCase()}”`);
  return `${s.n} answer${s.n === 1 ? '' : 's'}: ${parts.join(' · ')}${traps.length ? ` (${traps.join(', ')})` : ''}`;
}

/**
 * A skill's level in words. Past level 5 the 1–5 scale tops out, so it says how many of the
 * hardest questions you'd get right instead, which still tells strong skills apart.
 */
export function levelText(s) {
  if (s.level < 5) return `Skill level ${s.level.toFixed(1)} after blind review · ${s.timedLevel.toFixed(1)} under time.`;
  const pct = (th) => Math.round(chanceAt(th, 5) * 100);
  return `Past level 5: about ${pct(s.timed.theta)}% of level-5 questions right under time, ${pct(s.understanding.theta)}% after blind review.`;
}

/** Official PrepTest scores you logged, each next to what the prediction said that day. */
export function OfficialScores({ store, history }) {
  const list = [...(store.prefs.officialScores || [])].sort((a, b) => b.at - a.at);
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [score, setScore] = useState('');
  const [label, setLabel] = useState('');
  const n = Number(score);
  const valid = Number.isInteger(n) && n >= 120 && n <= 180 && date;
  const add = () => {
    if (!valid) return;
    const entry = { id: `${Date.now()}`, at: new Date(`${date}T12:00:00`).getTime(), score: n, label: label.trim() };
    store.savePrefs({ officialScores: [...(store.prefs.officialScores || []), entry] });
    setScore(''); setLabel('');
  };
  const remove = (id) => confirm('Remove this score?') && store.savePrefs({ officialScores: (store.prefs.officialScores || []).filter((o) => o.id !== id) });
  // The prediction as of that day: the latest day's estimate on or before it.
  const predictedOn = (t) => [...history].reverse().find((p) => p.at <= new Date(t).setHours(23, 59, 59, 999));
  const gaps = list.map((o) => ({ o, p: predictedOn(o.at) })).filter((x) => x.p).map((x) => x.p.score - x.o.score);
  const avg = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null;
  return (
    <>
      <div className="row official-form">
        <label>Date <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Score <input type="number" min="120" max="180" placeholder="e.g. 165" value={score} onChange={(e) => setScore(e.target.value)} /></label>
        <label>Test <input type="text" placeholder="PrepTest 141 (optional)" value={label} onChange={(e) => setLabel(e.target.value)} /></label>
        <button className="primary small" disabled={!valid} onClick={add}>Log score</button>
      </div>
      {list.length > 0 && (
        <>
          {avg != null && (
            <p><strong>{avg === 0 ? 'The prediction matched your official scores on average.' : `The prediction ran ${Math.abs(avg)} point${Math.abs(avg) === 1 ? '' : 's'} ${avg > 0 ? 'high' : 'low'} on average${avg > 0 ? ', so read it as a ceiling for now' : ''}.`}</strong></p>
          )}
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Date</th><th>Test</th><th>Official</th><th>Predicted that day</th><th>Gap</th><th /></tr></thead>
            <tbody>
              {list.map((o) => {
                const p = predictedOn(o.at);
                const gap = p ? p.score - o.score : null;
                return (
                  <tr key={o.id}>
                    <td>{new Date(o.at).toLocaleDateString()}</td>
                    <td>{o.label || 'PrepTest'}</td>
                    <td><strong>{o.score}</strong></td>
                    <td>{p ? `${p.score} (${p.low}–${p.high})` : '—'}</td>
                    <td>{gap == null ? '—' : gap === 0 ? '0' : `${gap > 0 ? '+' : ''}${gap}`}</td>
                    <td className="right"><button className="small" onClick={() => remove(o.id)}>Remove</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        </>
      )}
    </>
  );
}

/** One line on how close past predictions came: the typical gap and how many landed within 10 points. */
export function TrackSummary({ rows }) {
  const gaps = rows.map((r) => Math.abs(r.actual - r.expected) * 100);
  const avg = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
  const within = gaps.filter((g) => g <= 10).length;
  const bias = Math.round(rows.reduce((t, r) => t + (r.actual - r.expected), 0) / rows.length * 100);
  return (
    <strong>
      Off by {avg} point{avg === 1 ? '' : 's'} of accuracy on average; within 10 points in {within} of {rows.length} sessions
      {Math.abs(bias) >= 5 ? (bias > 0 ? ', and you tend to beat it.' : ', and it tends to run high, so read it as a ceiling.') : '.'}
    </strong>
  );
}

export default function Diagnostic() {
  const store = useStore();
  const { diagnosticQuestions, questions, attempts, journal, installBundle, saveSession } = store;
  const available = useMemo(() => ladderQuestions(diagnosticQuestions), [diagnosticQuestions]);
  const ladders = LADDERS.filter((l) => available[l.id]);
  const [selected, setSelected] = useState(() => new Set(LADDERS.map((l) => l.id)));
  const [pace, setPace] = useState('90');
  const results = useMemo(() => ladderResults(diagnosticQuestions, attempts), [diagnosticQuestions, attempts]);
  const profile = useSkillProfile();
  const prediction = useMemo(() => predictScore(profile), [profile]);
  const history = useMemo(() => predictionHistory({ attempts, index: store.index, sessions: store.sessions, minAnswers: MIN_FOR_SCORE }), [attempts, store.index, store.sessions]);
  const tracks = useMemo(() => Object.fromEntries(profile.skills.map((s) => [s.id, masteryTrack(s, profile.rows, trainingPool(s.id, questions))])), [profile, questions]);

  const start = async (ids) => {
    const picked = diagnosticOrder(diagnosticQuestions, ids);
    if (!picked.length) return;
    const title = ids.length === 1 ? `Diagnostic: ${LADDERS.find((l) => l.id === ids[0]).title}` : 'Skill diagnostic';
    const s = await saveSession(createDrillSession(picked, { title, secondsPerQuestion: Number(pace), kind: 'diagnostic' }));
    navigate(`/session/${s.id}`);
  };
  const train = (skill) => {
    const t = tracks[skill.id];
    return startTraining(skill, t.next ?? 5, store);
  };
  const openSet = (skill) => openTraining(store.sessions, skill.id).length > 0;

  if (!ladders.length) {
    return (
      <section className="card empty-state">
        <div className="empty-icon">🩺</div>
        <h2>The diagnostic isn't loaded yet</h2>
        <button className="primary" onClick={() => loadBundledTests(installBundle)}>Load the built-in tests</button>
      </section>
    );
  }

  const count = diagnosticOrder(diagnosticQuestions, [...selected]).length;
  const taken = results.some((r) => r.levels.some((x) => x.attempts));
  const enough = prediction.n >= MIN_FOR_SCORE;

  return (
    <div className="stack">
      <PageHeader
        title="Skills"
        subtitle="Train each skill level by level until it's mastered, and find where each one breaks with the diagnostic."
      />

      {enough && (
        <a className="card overview-link" href="#/stats">
          <span>Predicted score <strong>{calibrate(prediction, { official: store.prefs.officialScores || [], history }).score}</strong></span>
          <span className="muted small-text">What to work on next, the skill map and how far to trust the estimate are on Overview →</span>
        </a>
      )}

      <section className="card">
        <h2>Mastery path</h2>
        <p className="card-sub">
          Train one level at a time with 8-question sets. A level is mastered (★) when 3 of your last 4 answers there are right under time
          and none is still wrong after blind review.
        </p>
        <details className="fold-inline" style={{ marginTop: 0, marginBottom: '0.75rem' }}>
          <summary>How sets are built</summary>
          <p className="card-sub">
            Every set is questions you haven't answered: mostly at your level, one below to keep it solid, and two above as a stretch.
            Repeats come back only once a skill's nearby questions are all used, never within two weeks, and a repeat within two weeks
            doesn't count toward mastery. Diagnostic ladder questions are kept out so retests stay fresh, and journal misses come back in
            the mistake review instead.
          </p>
        </details>
        <div className="table-wrap"><table className="table ladder-grid">
          <thead><tr><th>Skill</th>{LEVELS.map((l) => <th key={l} className="center">L{l}</th>)}<th>Level</th><th /></tr></thead>
          <tbody>
            {profile.skills.map((s) => {
              const t = tracks[s.id];
              return (
                <tr key={s.id}>
                  <td>{s.title}</td>
                  {t.levels.map((x) => (
                    <td key={x.level} className="center">
                      <span className={`ladder-cell mc-${x.status}`} title={`${MASTERY_CELL[x.status].title}${x.recent ? ` · ${x.right} of last ${x.recent} right` : ''}${x.available ? ` · ${x.unseen} of ${x.available} questions not answered in the last two weeks` : ''}`}>
                        {x.status === 'working' ? `${x.right}/${x.recent}` : MASTERY_CELL[x.status].label}
                      </span>
                    </td>
                  ))}
                  <td>{s.n >= 3 ? s.level.toFixed(1) : <span className="muted">—</span>}</td>
                  <td className="right">
                    {t.complete
                      ? <span className="oc-correct">Mastered</span>
                      : (
                        <span className="row" style={{ justifyContent: 'flex-end' }}>
                          {openSet(s) && <button className="small" onClick={() => resumeTraining(s, store)}>Resume</button>}
                          <button className="small" onClick={() => train(s)} title={`${t.levels[t.next - 1].unseen} new questions at level ${t.next}`}>{openSet(s) ? 'New' : 'Train'} L{t.next}</button>
                        </span>
                      )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
        <p className="muted small-text">★ mastered · ✓ placed out · 2/3 right of your recent answers at that level · · not started. Skill level is where you'd get about half right after blind review (1–5).</p>
      </section>

      <details className="card fold" open={!taken}>
        <summary><h2>Take the diagnostic</h2>{taken && <span className="muted small-text">{count} questions selected · retake any ladder from the table below</span>}</summary>
        <p className="card-sub">
          Each skill has a ladder of five questions from level 1 (a typical early-section question) to level 5 (the hardest on recent tests).
          Levels run in order: every level 1 first, then level 2, and so on. Every miss goes to your <a href="#/journal">mistake journal</a>.
          Tag misreads there (“Misread the stem”) so they show up as slips.
        </p>
        <div className="type-grid">
          <h3>{count} questions selected</h3>
          {ladders.map((l) => (
            <label key={l.id}>
              <input type="checkbox" checked={selected.has(l.id)} onChange={() => {
                const next = new Set(selected);
                if (next.has(l.id)) next.delete(l.id); else next.add(l.id);
                setSelected(next);
              }} />
              {l.title}
            </label>
          ))}
        </div>
        <div className="form-row">
          <label>Timing
            <select value={pace} onChange={(e) => setPace(e.target.value)}>
              {PACES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <button onClick={() => setSelected(new Set(ladders.map((l) => l.id)))}>Select all</button>
          <button onClick={() => setSelected(new Set())}>Clear</button>
        </div>
        <button className="primary" disabled={!count} onClick={() => start([...selected])}>Start diagnostic</button>
      </details>

      <details className="card fold" open={!taken}>
        <summary><h2>Diagnostic ladders</h2>{taken && <span className="muted small-text">{results.filter((r) => r.breaksAt).length} of {results.filter((r) => r.levels.some((x) => x.attempts)).length} skills taken break before level 5</span>}</summary>
        <p className="card-sub">Your most recent ladder result at each level. A skill breaks at the first level you still miss after blind review. A miss you fix in blind review (½) is a slip.</p>
        <div className="table-wrap"><table className="table ladder-grid">
          <thead>
            <tr><th>Skill</th>{LEVELS.map((l) => <th key={l} className="center">L{l}</th>)}<th>Breaks at</th><th /></tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id}>
                <td>{r.title}</td>
                {r.levels.map((x) => (
                  <td key={x.level} className="center">
                    <span className={`ladder-cell lc-${x.status}`} title={CELL[x.status].title}>{CELL[x.status].label}</span>
                  </td>
                ))}
                <td>
                  {r.breaksAt ? <strong className="oc-wrong-twice">Level {r.breaksAt}</strong>
                    : r.complete && r.levels.some((x) => x.attempts) ? <span className="oc-correct">Cleared{r.slipsAt ? ' (with a slip)' : ''}</span>
                      : r.slipsAt ? <span className="muted">Slip at L{r.slipsAt}</span>
                        : <span className="muted">—</span>}
                </td>
                <td className="right"><button className="small" onClick={() => start([r.id])}>{r.levels.some((x) => x.attempts) ? 'Retake' : 'Take'} ladder</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
        <p className="muted small-text">✓ correct · ½ missed under time, fixed in blind review · ✗ still wrong after blind review · · not tried yet. Retaking reuses the same five questions, so it's most useful after a few weeks of training.</p>
      </details>
    </div>
  );
}
