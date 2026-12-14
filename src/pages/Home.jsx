import { useState } from 'react';
import { useStore } from '../store.jsx';
import { navigate } from '../lib/nav.js';
import { createPTSession, pickUnscoredSection } from '../lib/session.js';
import { scaledScore } from '../lib/analytics.js';
import { PageHeader } from '../components/Layout.jsx';
import BundleUpdate from '../components/BundleUpdate.jsx';
import { loadBundledTests } from '../lib/bundle.js';
import { sessionAnswered } from '../lib/progress.js';

function scoreText(session, test) {
  const s = session.summary;
  if (!s) return '';
  const scaled = scaledScore(test, s.firstCorrect);
  const scaledBR = scaledScore(test, s.brCorrect);
  const raw = s.firstCorrect === s.brCorrect ? `${s.firstCorrect}/${s.total}` : `${s.firstCorrect}/${s.total} → ${s.brCorrect}/${s.total}`;
  return scaled ? `${scaled} → ${scaledBR} (${raw})` : raw;
}

// The library, grouped so it reads as a few shelves rather than one long wall of cards.
const LIBRARY_GROUPS = [
  { id: 'full', title: 'Full practice tests', open: true, desc: 'LR, RC, LR under test-day conditions: 35-minute sections, a break after section 2, then blind review. Take one a week to track your score.' },
  { id: 'ideas', title: 'Reading Through Ideas', open: true, compact: true, desc: 'The passages from the Reading tab, gathered into timed sections: open Sections to take one 35-minute section, or start a whole test of three. To pick single passages by topic, use Reading.' },
  { id: 'sets', title: 'Practice sets', open: false, desc: 'Targeted sets: flaw patterns, skill builders for the mastery path, and full reading sections.' },
  { id: 'hard', title: 'Harder than the LSAT', open: false, desc: 'Overdrive: questions written to be harder than the real test. Kept out of automatic drills; missing them barely moves your predicted score.' },
  { id: 'mine', title: 'Your imported tests', open: true, desc: 'Tests you imported. They stay in your browser.' },
];
function groupOf(t) {
  if (t.purpose === 'overdrive') return 'hard';
  if (t.id.startsWith('classic-style-test')) return 'full';
  if (t.id.startsWith('reading-through-ideas')) return 'ideas';
  if (/^(flaw-pattern-practice|skill-builder|rc-sections)/.test(t.id)) return 'sets';
  return 'mine';
}

export default function Home() {
  const { tests, sessions, prefs, installBundle, saveSession, discardSession } = useStore();
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const all = Object.values(sessions).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const active = all.filter((s) => s.phase !== 'done');
  const done = all.filter((s) => s.phase === 'done' && !s.abandoned);
  const answeredTotal = done.reduce((t, s) => t + sessionAnswered(s), 0);
  const questionCount = (s) => s.sections.reduce((t, x) => t + x.qids.length, 0);
  const testById = Object.fromEntries(tests.map((t) => [t.id, t]));
  const practiceTests = tests.filter((t) => t.purpose !== 'diagnostic' && t.purpose !== 'deep');
  const hasDiagnostic = tests.some((t) => t.purpose === 'diagnostic');

  const start = async (test) => {
    const unscored = prefs.unscoredSection ? pickUnscoredSection(tests, test) : null;
    const session = await saveSession(createPTSession(test, { unscored }));
    navigate(`/session/${session.id}`);
  };

  const KIND = { LR: 'Logical Reasoning', RC: 'Reading Comp', AR: 'Logic Games' };
  const card = (t) => {
    const taken = done.filter((s) => s.kind === 'pt' && s.testId === t.id);
    const qCount = t.sections.reduce((n, s) => n + s.questions.length, 0);
    return (
      <article key={t.id} className="test-card">
        <div>
          <h3>{t.name}</h3>
          <div className="meta" style={{ marginTop: '0.5rem' }}>
            {Object.entries(t.sections.reduce((acc, s) => ({ ...acc, [s.kind]: (acc[s.kind] || 0) + 1 }), {})).map(([k, n]) => (
              <span key={k} className="chip">{KIND[k] || k}{n > 1 ? ` ×${n}` : ''}</span>
            ))}
          </div>
        </div>
        <div className="score">
          {qCount} questions · {t.sections.length} section{t.sections.length === 1 ? '' : 's'}
          <br />
          {taken[0] ? <>Last score: <strong style={{ color: 'var(--text)' }}>{scoreText(taken[0], t)}</strong></> : 'Not taken yet'}
        </div>
        <div className="actions">
          <button className="primary" onClick={() => start(t)}>{taken.length ? 'Retake' : 'Start test'}</button>
          <a className="button" href={`#/test/${encodeURIComponent(t.id)}`}>Details</a>
        </div>
      </article>
    );
  };

  // A compact row for a long series: the reading topics it covers, at a glance.
  const row = (t) => {
    const taken = done.some((s) => s.kind === 'pt' && s.testId === t.id);
    const topics = t.sections.flatMap((s) => s.passages.map((p) => p.title)).filter(Boolean);
    return (
      <div key={t.id} className="series-row">
        <div className="series-text">
          <strong>{t.name}</strong>{taken && <span className="badge">taken</span>}
          <span className="muted small-text">{topics.join(' · ')}</span>
        </div>
        <div className="series-actions">
          <a className="button small" href={`#/test/${encodeURIComponent(t.id)}`}>Sections</a>
          <button className="small" onClick={() => start(t)}>Whole test</button>
        </div>
      </div>
    );
  };

  return (
    <div className="stack">
      <PageHeader
        title="Tests"
        subtitle="Every test and set in one place, grouped by kind. Click a group to open or close it."
        actions={<a className="button" href="#/import">Import a test</a>}
      />

      <BundleUpdate />

      {tests.length === 0 && (
        <section className="card hero">
          <h2>No tests loaded yet</h2>
          <p className="muted">
            The built-in tests are original LSAT-style tests written for this project. Official LSAC PrepTests aren't
            included because they're copyrighted, but you can import tests you have the right to use.
          </p>
          <div className="row">
            <button className="primary" disabled={busy} onClick={async () => { setBusy(true); await loadBundledTests(installBundle); setBusy(false); }}>
              Load the practice tests
            </button>
            <a className="button" href="#/import">Import tests</a>
          </div>
        </section>
      )}

      {active.length > 0 && (
        <section className="card">
          <h2>Pick up where you left off</h2>
          <div className="stack" style={{ gap: '0.6rem' }}>
            {active.map((s) => (
              <div key={s.id} className="plan-item">
                <span className="plan-icon">↻</span>
                <div className="plan-text">
                  <strong>{s.title}</strong>
                  <span className="muted small-text">
                    {s.phase === 'br' ? 'Blind review' : `Section ${s.current.section + 1} of ${s.sections.length}`} · last opened {new Date(s.updatedAt).toLocaleString()}
                  </span>
                </div>
                <button className="primary small" onClick={() => navigate(`/session/${s.id}`)}>Resume</button>
                <button className="small" onClick={() => confirm('Discard this session? Questions you already saw in it stay marked as seen.') && discardSession(s.id)}>Discard</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {practiceTests.length > 0 && LIBRARY_GROUPS.map((g) => {
        const list = practiceTests.filter((t) => groupOf(t) === g.id);
        if (!list.length) return null;
        return (
          <details key={g.id} className="library-group" open={g.open}>
            <summary>
              <span className="library-title">{g.title}</span>
              <span className="muted small-text">{list.length} {list.length === 1 ? 'test' : 'tests'}</span>
            </summary>
            <p className="muted small-text library-desc">{g.desc}</p>
            {g.compact ? <div className="series-list">{list.map(row)}</div> : <div className="test-grid">{list.map(card)}</div>}
          </details>
        );
      })}

      {hasDiagnostic && (
        <section className="card row spread">
          <div>
            <h2>Not sure where to start?</h2>
            <p className="card-sub" style={{ margin: 0 }}>The skill diagnostic finds the difficulty level where each question type starts to break down for you.</p>
          </div>
          <a className="button primary" href="#/diagnostic">Open the diagnostic</a>
        </section>
      )}

      {done.length > 0 && (
        <details className="card fold">
          <summary>
            <h2>History</h2>
            <span className="muted small-text">{done.length} session{done.length === 1 ? '' : 's'} · {answeredTotal} questions answered · last {new Date(done[0].finishedAt || done[0].updatedAt).toLocaleDateString()}</span>
          </summary>
          <p className="card-sub">Every finished test, drill and diagnostic, newest first. Scores show timed → after blind review.</p>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Session</th><th>Type</th><th>Finished</th><th>Answered</th><th>Score</th><th /></tr></thead>
              <tbody>
                {(showAll ? done : done.slice(0, 30)).map((s) => (
                  <tr key={s.id}>
                    <td>{s.title}</td>
                    <td><span className="chip">{s.kind === 'pt' ? 'Test' : s.kind === 'stamina' ? 'Stamina' : s.kind === 'diagnostic' ? 'Diagnostic' : s.kind === 'deep' ? 'Deep reading' : 'Drill'}</span></td>
                    <td className="muted">{new Date(s.finishedAt || s.updatedAt).toLocaleDateString()}</td>
                    <td className="muted">{sessionAnswered(s)}{sessionAnswered(s) < questionCount(s) ? ` of ${questionCount(s)}` : ''}</td>
                    <td>{scoreText(s, testById[s.testId])}</td>
                    <td className="right"><a className="button small" href={`#/session/${s.id}`}>Review</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {done.length > 30 && (
            <button className="small" onClick={() => setShowAll((v) => !v)}>{showAll ? 'Show the latest 30' : `Show all ${done.length}`}</button>
          )}
        </details>
      )}
    </div>
  );
}
