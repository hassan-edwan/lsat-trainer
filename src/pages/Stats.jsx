import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { PageHeader } from '../components/Layout.jsx';
import { navigate } from '../lib/nav.js';
import { buildDrill, categoryStats, formatMs, typeStats } from '../lib/analytics.js';
import { createDrillSession } from '../lib/session.js';
import { CATEGORY_GROUPS, categoryLabel, typeLabel, QUESTION_TYPES } from '../lib/taxonomy.js';
import { DIAGNOSIS, calibrate, masteryTrack, predictScore, predictionHistory, priorities, trackRecord, trainingPool } from '../lib/mastery.js';
import { RC_READ_SEC, readingHistory } from '../lib/passages.js';
import { PredictionHistory, ReadingTrend, ScoreCurve, ScoreRange, ScoreSteps, TrackRecord } from '../components/ScoreCharts.jsx';
import { MIN_FOR_SCORE, OfficialScores, TrackSummary, ago, evidenceLine, openTraining, resumeTraining, startMixed, startTraining, useSkillProfile } from './Diagnostic.jsx';
import { startReadingDrill } from './DrillBuilder.jsx';

const pct = (x) => `${Math.round(x * 100)}%`;
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(Math.abs(sec) % 60)).padStart(2, '0')}`;
const DAY = 86_400_000;
const openCheck = () => { const d = document.getElementById('check'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); } };

/**
 * Progress at a glance, built to act on: the predicted score and how far to trust it, the few
 * things most worth doing next, and every skill on one chart. The detail sits in folds below.
 */
export default function Stats() {
  const store = useStore();
  const { attempts, sessions, questions, journal, index, prefs, progress, saveSession } = store;
  const profile = useSkillProfile();
  const ranked = useMemo(() => priorities(profile), [profile]);
  const history = useMemo(() => predictionHistory({ attempts, index, sessions, minAnswers: MIN_FOR_SCORE }), [attempts, index, sessions]);
  const record = useMemo(() => trackRecord({ attempts, index, sessions }), [attempts, index, sessions]);
  const official = prefs.officialScores || [];
  const prediction = useMemo(() => calibrate(predictScore(profile), { official, history }), [profile, official, history]);
  const potential = useMemo(() => calibrate(predictScore(profile, { field: 'understanding' }), { official, history }), [profile, official, history]);
  const tracks = useMemo(() => Object.fromEntries(profile.skills.map((s) => [s.id, masteryTrack(s, profile.rows, trainingPool(s.id, questions))])), [profile, questions]);
  const reads = useMemo(() => readingHistory(sessions, index), [sessions, index]);
  const enough = prediction.n >= MIN_FOR_SCORE;

  if (!attempts.length) {
    return (
      <div className="stack">
        <PageHeader title="Overview" subtitle="Your predicted score, what to do next, and where each skill stands." />
        <section className="card empty-state">
          <div className="empty-icon">📊</div>
          <p>Nothing to show yet. The skill diagnostic is the fastest way to a first estimate.</p>
          <a className="button primary" href="#/diagnostic">Take the diagnostic</a>
        </section>
      </div>
    );
  }

  const train = (s) => (openTraining(sessions, s.id).length ? resumeTraining(s, store) : startTraining(s, tracks[s.id].next ?? 5, store));
  const moves = nextMoves({ profile, ranked, tracks, prediction, potential, reads, progress, sessions, enough, store, train });

  return (
    <div className="stack">
      <PageHeader title="Overview" subtitle="Your predicted score and how far to trust it, what to do next, and where each skill stands." />

      <section className="card overview-score">
        {enough ? (
          <>
            <div className="score-hero">
              <span className="hero-value">{prediction.score}</span>
              <span className="muted">likely {prediction.low}–{prediction.high} if you sat a test today</span>
            </div>
            <ScoreRange prediction={prediction} potential={potential} />
            <TrustList profile={profile} prediction={prediction} potential={potential} record={record} sessions={sessions} />
          </>
        ) : (
          <p className="muted">Answer at least {MIN_FOR_SCORE} timed questions for a first estimate ({prediction.n} so far). The diagnostic gets you there fastest.</p>
        )}
      </section>

      <section className="card">
        <h2>Do next</h2>
        <ol className="moves">
          {moves.map((m, i) => (
            <li key={m.id} className="move">
              <span className="move-n">{i + 1}</span>
              <div className="move-text">
                <strong>{m.title}</strong>
                <span className="small-text muted">{m.why}</span>
              </div>
              {m.href ? <a className={`button small ${i === 0 ? 'primary' : ''}`} href={m.href}>{m.cta}</a>
                : <button className={`small ${i === 0 ? 'primary' : ''}`} onClick={m.run}>{m.cta}</button>}
            </li>
          ))}
        </ol>
      </section>

      {enough && (
        <section className="card">
          <h2>Skill map</h2>
          <p className="card-sub">
            Each skill's level: <span className="key-dot" /> under time and <span className="key-ring" /> after blind review. A long line between them
            means you know it but slip under time; both far left means a real gap. Sorted by what's worth the most points.
          </p>
          <SkillMap ranked={ranked} tracks={tracks} train={train} store={store} />
        </section>
      )}

      {enough && (
        <details className="card fold">
          <summary><h2>How the estimate works</h2></summary>
          <p className="card-sub">
            Each skill gets an ability estimate from how hard the questions you got right and wrong were, with recent answers counting more.
            Only answers under a clock count toward the test-day number, at full weight at test pace and less on a looser one. A question
            you've already seen counts for little, and nothing within two weeks. In a full timed test, questions you ran out of time on
            count as guesses. Those give the share you'd get right on a test-day mix of questions in two scored LR sections and one RC,
            which goes through the score curve.
          </p>
          <div className="score-explain">
            <ScoreSteps prediction={prediction} />
            <ScoreCurve prediction={prediction} />
          </div>
          {history.length >= 2 && (
            <>
              <h3>How it has moved</h3>
              <p className="card-sub">The estimate at the end of each day you practiced, from the answers you had then, before any adjustment from official scores.</p>
              <PredictionHistory points={history} official={official} />
            </>
          )}
        </details>
      )}

      {enough && (
        <details className="card fold" id="check">
          <summary><h2>Check it: past predictions and official scores</h2></summary>
          {record.length ? (
            <>
              <p className="card-sub">
                Before each recent session, the model used only your earlier answers to predict how many of that session's questions you'd
                get right under time. <TrackSummary rows={record} />
              </p>
              <TrackRecord rows={record} />
            </>
          ) : <p className="muted">After a few more sessions, this compares the prediction made before each one with your result.</p>}
          <h3>Official PrepTests</h3>
          <p className="card-sub">
            The questions here are written in the LSAT's style, so the real check is an official test (LawHub has free ones). Log the
            score and the estimate above adjusts to it.
          </p>
          <OfficialScores store={store} history={history} />
        </details>
      )}

      <ReadingPace reads={reads} store={store} />

      <Breakdown attempts={attempts} questions={questions} journal={journal} saveSession={saveSession} />
    </div>
  );
}

/** How far to trust the number, as a short checklist; each line says what would firm it up. */
function TrustList({ profile, prediction, potential, record, sessions }) {
  const g = profile.global;
  const timedN = Math.round(g.LR.timedWeight + g.RC.timedWeight);
  const lastFull = Object.values(sessions).filter((s) => (s.kind === 'pt' || s.kind === 'stamina') && s.phase === 'done' && !s.abandoned)
    .map((s) => new Date(s.finishedAt).getTime()).sort((a, b) => b - a)[0];
  const items = [];
  items.push({
    state: timedN >= 150 ? 'good' : timedN >= 50 ? 'warn' : 'bad',
    title: `${timedN} timed answers behind it`,
    detail: [
      g.LR.untimed + g.RC.untimed ? `${g.LR.untimed + g.RC.untimed} untimed or instant-feedback answers count only for understanding` : null,
      g.LR.repeats + g.RC.repeats ? `${g.LR.repeats + g.RC.repeats} repeats count little or nothing` : null,
      timedN < 150 ? 'about 150 at test pace makes it steady' : null,
    ].filter(Boolean).join('; ') || 'Enough for a steady estimate.',
  });
  if (g.RC.timedWeight < 25) {
    items.push({ state: 'warn', title: `Little timed reading (${Math.round(g.RC.timedWeight)} RC answers)`, detail: 'RC is a third of the score; until a few timed passages are in, its share leans on the starting guess.' });
  }
  if (!lastFull || Date.now() - lastFull > 21 * DAY) {
    items.push({ state: 'warn', title: lastFull ? 'No full timed test in three weeks' : 'No full timed test yet', detail: 'Drills miss fatigue and the section clock. In a full test, questions you run out of time on count as guesses.' });
  }
  if (record.length >= 3) {
    const bias = Math.round(record.reduce((t, r) => t + (r.actual - r.expected), 0) / record.length * 100);
    items.push({
      state: Math.abs(bias) < 5 ? 'good' : 'warn',
      title: Math.abs(bias) < 5 ? 'Past predictions held up' : bias > 0 ? 'You have been beating its predictions' : 'It has been predicting too high',
      detail: `Across your last ${record.length} sessions, ${Math.abs(bias) < 5 ? 'within 5 points of accuracy on average' : `off by ${Math.abs(bias)} points of accuracy on average`}.`,
    });
  }
  items.push(prediction.officialN
    ? { state: 'good', title: `Adjusted to ${prediction.officialN} official score${prediction.officialN === 1 ? '' : 's'}`, detail: `Moved ${prediction.shift >= 0 ? 'up' : 'down'} ${Math.abs(prediction.shift).toFixed(1)} points to match them.` }
    : { state: 'warn', title: 'Not checked against an official test', detail: 'Question difficulty here is set by the writers, not measured on real test takers, so the range allows ±4 points for that. One official PrepTest score fixes it.', href: '#check' });
  const slips = Math.max(0, potential.score - prediction.score);
  return (
    <>
      {slips > 0 && <p className="slip-line"><strong>{slips} point{slips === 1 ? '' : 's'} lost to slips</strong> <span className="muted">— misses you fix in blind review. With none, you'd be at {potential.score}.</span></p>}
      <ul className="trust">
        {items.map((it) => (
          <li key={it.title} className={`trust-${it.state}`}>
            <span className="trust-icon" aria-hidden="true">{it.state === 'good' ? '✓' : it.state === 'warn' ? '!' : '✗'}</span>
            <div>
              <strong>{it.title}</strong> <span className="muted small-text">{it.detail}{it.href && <> <a href="#/stats" onClick={(e) => { e.preventDefault(); openCheck(); }}>Log a score</a></>}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The few things most worth doing, in order, each with one button. */
function nextMoves({ profile, ranked, tracks, prediction, potential, reads, progress, sessions, enough, store, train }) {
  const out = [];
  if (!enough) {
    out.push({ id: 'diag', title: 'Take the skill diagnostic', why: 'A ladder of five questions per skill, easy to hard, gives a first estimate and shows where each skill breaks.', cta: 'Open', href: '#/diagnostic' });
  }
  for (const s of ranked.filter((x) => x.diagnosis === 'gap' || x.diagnosis === 'execution').slice(0, 2)) {
    const level = tracks[s.id].next ?? 5;
    out.push({
      id: `skill-${s.id}`,
      title: `${s.diagnosis === 'gap' ? 'Learn' : 'Steady'} ${s.title} · level ${level}`,
      why: `${s.diagnosis === 'gap' ? `Still wrong after blind review on ${s.counts.genuine} of ${s.n}.` : `Fixed in blind review ${s.counts.execution} times: you know it, but slip under time.`}${s.gain != null ? ` Worth about ${s.gain.toFixed(1)} points a level.` : ''}`,
      cta: openTraining(sessions, s.id).length ? 'Resume' : 'Train', run: () => train(s),
    });
  }
  if (progress.due.length) {
    out.push({ id: 'due', title: `Review ${progress.due.length} mistake${progress.due.length === 1 ? '' : 's'} due`, why: 'Spaced retries of questions you missed, so the fix sticks.', cta: 'Review', href: '#/journal' });
  }
  if (reads.length >= 2) {
    const recent = reads.slice(-4);
    const avg = recent.reduce((t, r) => t + r.ms / 1000, 0) / recent.length;
    if (avg > RC_READ_SEC + 20) {
      out.push({ id: 'read', title: `Read faster: ${mmss(avg)} a passage`, why: `${mmss(avg - RC_READ_SEC)} over the test's 3:30. Cut it from reading, not from the questions.`, cta: 'Reading drill', run: () => startReadingDrill(store) });
    }
  }
  const slips = potential.score - prediction.score;
  if (enough && slips >= 2 && !out.some((m) => m.title.startsWith('Steady'))) {
    out.push({ id: 'slips', title: `Win back ${slips} points of slips`, why: 'You fix these in blind review. Read the stem first and pin down the conclusion before the choices.', cta: 'Mixed set', run: () => startMixed(store) });
  }
  const lastFull = Object.values(sessions).filter((s) => (s.kind === 'pt' || s.kind === 'stamina') && s.phase === 'done').length;
  if (enough && !lastFull && prediction.n >= 100) {
    out.push({ id: 'full', title: 'Take a full timed test', why: 'The estimate has no full-length evidence yet: no fatigue, no section clock.', cta: 'Tests', href: '#/library' });
  }
  const stale = profile.skills.filter((s) => s.stale).sort((a, b) => (b.answersSince ?? 0) - (a.answersSince ?? 0))[0];
  if (stale) out.push({ id: `stale-${stale.id}`, title: `Check in on ${stale.title}`, why: `${ago(stale)[0].toUpperCase()}${ago(stale).slice(1)}. Four questions shows whether it has slipped.`, cta: 'Check in', run: () => startTraining(stale, Math.max(3, tracks[stale.id].next ?? 5), store, {}, 4) });
  if (enough && !prediction.officialN && prediction.n >= 200) {
    out.push({ id: 'official', title: 'Check the estimate against an official test', why: 'An official PrepTest score is the only check on the difficulty scale itself.', cta: 'Log a score', run: openCheck });
  }
  if (!out.length) out.push({ id: 'mixed', title: 'Keep it sharp with a mixed set', why: 'Nothing urgent. Ten new questions, mostly hard, led by skills you haven\'t practiced in a while.', cta: 'Mixed set', run: () => startMixed(store) });
  return out.slice(0, 4);
}

/** Every skill on one scale: under time (dot) and after blind review (ring), with one button each. */
function SkillMap({ ranked, tracks, train, store }) {
  const x = (level) => `${((Math.max(0.5, Math.min(5.5, level)) - 0.5) / 5) * 100}%`;
  return ['LR', 'RC'].map((kind) => {
    const rows = ranked.filter((s) => s.kind === kind);
    if (!rows.length) return null;
    return (
      <div key={kind} className="skill-map">
        <div className="skill-map-head">
          <span>{kind === 'LR' ? 'Logical Reasoning' : 'Reading Comprehension'}</span>
          <div className="skill-axis" aria-hidden="true">{[1, 2, 3, 4, 5].map((l) => <span key={l} style={{ left: x(l) }}>{l}</span>)}</div>
          <span />
        </div>
        {rows.map((s) => {
          const none = s.diagnosis === 'no-data';
          const lo = Math.min(s.timedLevel, s.level);
          const hi = Math.max(s.timedLevel, s.level);
          return (
            <div key={s.id} className={`skill-row dx-row-${s.diagnosis}`}>
              <div className="skill-name">
                <strong>{s.title}</strong>
                <span className={`chip dx-${s.diagnosis}`} title={DIAGNOSIS[s.diagnosis].tip}>{DIAGNOSIS[s.diagnosis].label}</span>
              </div>
              <div className="skill-track" title={none ? 'Not enough answers yet' : `${evidenceLine(s)}. Level ${s.timedLevel.toFixed(1)} under time, ${s.level.toFixed(1)} after blind review.`}>
                {[1, 2, 3, 4, 5].map((l) => <span key={l} className="skill-tick" style={{ left: x(l) }} />)}
                {!none && (
                  <>
                    <span className="skill-span" style={{ left: x(lo), width: `calc(${x(hi)} - ${x(lo)})` }} />
                    <span className="skill-ring" style={{ left: x(s.level) }} />
                    <span className="skill-dot" style={{ left: x(s.timedLevel) }} />
                  </>
                )}
                {none && <span className="skill-none">{s.n ? `${s.n} answer${s.n === 1 ? '' : 's'} so far` : 'no answers yet'}</span>}
              </div>
              <div className="skill-act">
                {!none && s.gain != null && <span className="small-text muted">+{s.gain.toFixed(1)}/lvl</span>}
                {none
                  ? <a className="button small" href="#/diagnostic">Ladder</a>
                  : tracks[s.id].complete ? <span className="small-text oc-correct">Mastered</span>
                    : <button className="small" onClick={() => train(s)}>{openTraining(store.sessions, s.id).length ? 'Resume' : `Train L${tracks[s.id].next}`}</button>}
              </div>
            </div>
          );
        })}
      </div>
    );
  });
}

/** RC reading time per passage against the 3:30 target, folded unless you've read with the reading pause. */
function ReadingPace({ reads, store }) {
  if (!reads.length) return null;
  const avg = (xs) => xs.reduce((t, r) => t + r.ms / 1000, 0) / xs.length;
  const acc = (xs) => Math.round(100 * xs.reduce((t, r) => t + r.right, 0) / Math.max(1, xs.reduce((t, r) => t + r.n, 0)));
  const recent = reads.slice(-4);
  const gap = Math.round(avg(recent) - RC_READ_SEC);
  return (
    <details className="card fold">
      <summary>
        <h2>Reading pace</h2>
        <span className="muted small-text">{mmss(avg(recent))} a passage lately · {gap > 0 ? `${mmss(gap)} over 3:30` : 'at or under 3:30'} · {acc(recent)}% right</span>
      </summary>
      <p className="card-sub">Time to read each RC passage (with the reading pause, 📖) against the test's 3:30, with accuracy alongside. Cut time from reading, not the questions, and check accuracy holds.</p>
      <ReadingTrend passages={reads} targetSec={RC_READ_SEC} />
      <button className="small" onClick={() => startReadingDrill(store)}>▶ Reading drill</button>
    </details>
  );
}

/** Accuracy by question type and by category, weakest first, each with a drill. */
function Breakdown({ attempts, questions, journal, saveSession }) {
  const [group, setGroup] = useState('type');
  const types = useMemo(() => typeStats(attempts), [attempts]);
  const cats = useMemo(() => categoryStats(attempts), [attempts]);
  const rows = group === 'type'
    ? Object.values(types).filter((r) => QUESTION_TYPES[r.type]).map((r) => ({ ...r, label: typeLabel(r.type), kind: QUESTION_TYPES[r.type].kind }))
    : Object.values(cats).filter((c) => c.type.startsWith(`${group}:`)).map((c) => ({ ...c, label: categoryLabel(c.type) }));
  rows.sort((a, b) => a.firstAccuracy - b.firstAccuracy || b.n - a.n);

  const drill = async (r) => {
    const opts = group === 'type' ? { types: [r.type], kinds: [r.kind] } : { categories: [r.type], kinds: ['LR', 'RC'] };
    const picked = buildDrill(questions, attempts, journal, { mode: 'types', count: 10, ...opts });
    if (!picked.length) { alert('No questions for this in your library.'); return; }
    const s = await saveSession(createDrillSession(picked, { title: `Drill: ${r.label}` }));
    navigate(`/session/${s.id}`);
  };

  return (
    <details className="card fold">
      <summary><h2>Accuracy by type and category</h2><span className="muted small-text">raw percentages, weakest first</span></summary>
      <p className="card-sub">
        Plain percent right, not adjusted for difficulty, so a type you've only seen hard questions of looks worse than it is. The skill map
        above accounts for that; use this to find a narrow pattern, like one flaw type, to drill.
      </p>
      <div className="tabs">
        <button className={group === 'type' ? 'tab active' : 'tab'} onClick={() => setGroup('type')}>Question type</button>
        {CATEGORY_GROUPS.filter((g) => g.id !== 'family').map((g) => (
          <button key={g.id} className={group === g.id ? 'tab active' : 'tab'} onClick={() => setGroup(g.id)}>{g.label}</button>
        ))}
      </div>
      {rows.length === 0 ? <p className="muted">No answers in this group yet.</p> : (
        <div className="table-wrap"><table className="table compact-table">
          <thead><tr><th>{group === 'type' ? 'Type' : 'Category'}</th><th>Answers</th><th>Timed</th><th>After BR</th><th>Avg time</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.type} className={r.n < 5 ? 'thin' : ''}>
                <td>{r.label}{r.kind ? <span className="muted small-text"> · {r.kind}</span> : null}</td>
                <td>{r.n}</td>
                <td><div className="acc"><div className="bar"><div style={{ width: pct(r.firstAccuracy) }} /></div>{pct(r.firstAccuracy)}</div></td>
                <td>{pct(r.brAccuracy)}</td>
                <td>{formatMs(r.avgTimeMs)}</td>
                <td className="right"><button className="small" onClick={() => drill(r)}>Drill 10</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <p className="muted small-text">Faded rows have fewer than 5 answers.</p>
    </details>
  );
}
