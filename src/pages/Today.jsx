import { lazy, Suspense, useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { navigate } from '../lib/nav.js';
import { buildDrill } from '../lib/analytics.js';
import { createDrillSession, createPTSession, pickUnscoredSection } from '../lib/session.js';
import { dailyPlan } from '../lib/plan.js';
import { ACHIEVEMENTS, dayKey } from '../lib/progress.js';
import { AchievementGrid, GoalRing, Heatmap } from '../components/ProgressWidgets.jsx';
import { loadBundledTests } from '../lib/bundle.js';
import BundleUpdate from '../components/BundleUpdate.jsx';
// Loaded on its own so the reader and its map data stay out of the first download.
const ContinueReading = lazy(() => import('./Deep.jsx').then((m) => ({ default: m.ContinueReading })));
import { MIN_FOR_SCORE, startMixed, startTraining, useSkillProfile } from './Diagnostic.jsx';
import { calibrate, predictScore, predictionHistory } from '../lib/mastery.js';
import { LADDERS } from '../lib/diagnostic.js';
import { createStaminaSession, outOfText } from '../lib/stamina.js';

/** Start a plan task; returns false if it has nothing to start. */
export async function startTask(task, store) {
  const { tests, attempts, prefs, saveSession } = store;
  const a = task.action;
  if (!a) return false;
  if (a.kind === 'link') { window.location.hash = a.href.replace(/^#/, ''); return true; }
  const queue = { day: dayKey(Date.now()), task: task.id };
  if (a.kind === 'mixed') { await startMixed(store, { queue }); return true; }
  // Skill training goes through the mastery path so it closes unfinished sets and never repeats questions.
  if (a.kind === 'drill' && a.opts?.training) {
    const { skill, level } = a.opts.training;
    await startTraining(LADDERS.find((l) => l.id === skill), level, store, { queue });
    return true;
  }
  let session;
  if (a.kind === 'test') {
    const test = tests.find((t) => t.id === a.testId);
    session = createPTSession(test, { unscored: prefs?.unscoredSection ? pickUnscoredSection(tests, test) : null });
  }
  else if (a.kind === 'stamina') {
    session = createStaminaSession(a.level, store.allTests, attempts || [], store.sessions);
    if (session.outOf) { alert(outOfText(session.outOf)); return false; }
  }
  else session = createDrillSession(a.questions, a.opts);
  const saved = await saveSession({ ...session, queue });
  navigate(`/session/${saved.id}`);
  return true;
}

export default function Today() {
  const store = useStore();
  const { tests, sessions, attempts, journal, index, questions, progress, prefs, installBundle, saveSession } = store;
  const [busy, setBusy] = useState(false);
  const plan = useMemo(
    () => dailyPlan({ tests, allTests: store.allTests, sessions, attempts, journal, index, questions, progress }),
    [tests, sessions, attempts, journal, index, questions, progress],
  );
  const next = plan.find((t) => !t.done && t.action);
  const doneCount = plan.filter((t) => t.done).length;
  const inProgress = Object.values(sessions).filter((s) => s.phase !== 'done').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const { streak, level, today, byDay } = progress;
  const game = prefs.gamification;
  const profile = useSkillProfile();
  const score = useMemo(() => {
    const p = predictScore(profile);
    if (p.n < MIN_FOR_SCORE) return null;
    const official = prefs.officialScores || [];
    const history = official.length ? predictionHistory({ attempts, index, sessions, minAnswers: MIN_FOR_SCORE }) : [];
    return calibrate(p, { official, history });
  }, [profile, prefs.officialScores, attempts, index, sessions]);

  if (!tests.length) {
    return (
      <section className="card hero">
        <div className="eyebrow">👋 Welcome</div>
        <h1>Let's get you a 170+</h1>
        <p className="today-msg">
          LSAT Trainer comes with six full practice tests, a skill diagnostic, and a flaw-pattern set, all original,
          written in the style of PrepTests 150–159, and fully explained. Load them and you'll get a personalized plan every day.
        </p>
        <div className="row">
          <button className="primary big" disabled={busy} onClick={async () => { setBusy(true); await loadBundledTests(installBundle); setBusy(false); }}>
            {busy ? 'Loading…' : 'Load the practice tests'}
          </button>
          <a className="button big" href="#/import">Import my own</a>
        </div>
      </section>
    );
  }

  const quick5 = async () => {
    const picked = buildDrill(questions, attempts, journal, { mode: 'smart', kinds: ['LR'], count: 5 });
    const s = await saveSession(createDrillSession(picked, { title: 'Quick 5', instant: true }));
    navigate(`/session/${s.id}`);
  };

  const remaining = Math.max(0, prefs.dailyGoal - today);
  const message = remaining === 0
    ? (game ? `Goal met${streak.current > 1 ? ` — ${streak.current} days in a row` : ''}. Anything more is bonus XP.` : 'Daily goal met. Nice work.')
    : game && streak.current > 0 && !streak.todayDone
      ? `${remaining} more question${remaining === 1 ? '' : 's'} to keep your ${streak.current}-day streak alive.`
      : `${remaining} question${remaining === 1 ? '' : 's'} to reach today's goal of ${prefs.dailyGoal}.`;

  return (
    <div className="stack">
      <BundleUpdate />
      <Suspense fallback={null}><ContinueReading /></Suspense>
      <section className="card today-hero">
        <GoalRing value={today} goal={prefs.dailyGoal} size={112} />
        <div className="today-focus">
          <div className="eyebrow">{greeting()} · {message}</div>
          {inProgress ? (
            <>
              <h1>Pick up where you left off</h1>
              <p className="today-msg">“{inProgress.title}” is still open. Finishing it is the best next step.</p>
              <div className="row">
                <a className="button primary big" href={`#/session/${inProgress.id}`}>↻ Resume</a>
                {next && <button className="big" onClick={() => startTask(next, store)}>Or start: {next.title}</button>}
              </div>
            </>
          ) : next ? (
            <>
              <h1><span aria-hidden="true">{next.icon}</span> {next.title}</h1>
              <p className="today-msg">{next.detail}</p>
              <div className="row">
                <button className="primary big" onClick={() => startTask(next, store)}>▶ Start</button>
                <button className="big" onClick={quick5} title="Five questions with instant feedback">⚡ Only have a minute? Quick 5</button>
              </div>
            </>
          ) : (
            <>
              <h1>You're done for today</h1>
              <p className="today-msg">Today's plan is complete. Keep going with a quick set, or come back tomorrow.</p>
              <div className="row"><button className="primary big" onClick={quick5}>⚡ Quick 5</button></div>
            </>
          )}
        </div>
      </section>

      <section className="card">
        <div className="row spread">
          <div>
            <h2>The rest of today's plan</h2>
            <p className="card-sub">Built from your history: review what you missed, then work your weakest area.</p>
          </div>
          <span className="badge">{doneCount} of {plan.length} done</span>
        </div>
        <ol className="plan">
          {plan.filter((t) => inProgress || t.id !== next?.id).map((t) => (
            <li key={t.id} className={`plan-item ${t.done ? 'done' : ''}`}>
              <span className="plan-icon">{t.done ? '✓' : t.icon}</span>
              <div className="plan-text">
                <strong>{t.title}</strong>
                <span className="muted small-text">{t.detail}</span>
              </div>
              {!t.done && t.action && <button onClick={() => startTask(t, store)}>Start</button>}
            </li>
          ))}
        </ol>
        {doneCount === plan.length && <p className="plan-complete">🎉 Plan complete. Come back tomorrow for a fresh one{game ? ', or keep going for bonus XP' : ''}.</p>}
      </section>

      <section className="card glance">
        <div className="glance-row">
          {score && (
            <a className="glance-cell" href="#/stats" title="Your predicted score, what to work on and how far to trust it">
              <span className="glance-label">Predicted</span>
              <span className="glance-value">{score.score}</span>
              <span className="glance-sub">{score.low}–{score.high} · Overview →</span>
            </a>
          )}
          <a className="glance-cell" href="#/journal">
            <span className="glance-label">Mistakes due</span>
            <span className="glance-value">{progress.due.length}</span>
            <span className="glance-sub">{progress.due.length ? 'ready to retry →' : 'none right now'}</span>
          </a>
          {game && (
            <div className="glance-cell">
              <span className="glance-label">Streak</span>
              <span className="glance-value"><span className={streak.todayDone ? 'flame-lit' : 'flame-dim'}>🔥</span> {streak.current}</span>
              <span className="glance-sub">best {streak.best}{streak.freezes ? ` · ❄️ ${streak.freezes}` : ''}</span>
            </div>
          )}
          {game && (
            <div className="glance-cell" title={`${level.levelSize - level.intoLevel} XP to rank ${level.level + 1}`}>
              <span className="glance-label">Rank {level.level}</span>
              <span className="glance-value glance-title">{level.title}</span>
              <span className="xp-track"><span className="xp-fill" style={{ width: `${Math.round(level.progress * 100)}%` }} /></span>
            </div>
          )}
        </div>
        <div className="glance-activity">
          <div className="row spread">
            <span className="glance-label">Last 12 weeks</span>
            <span className="muted small-text">{Object.values(byDay).reduce((a, b) => a + b, 0)} answered all-time · darker means more</span>
          </div>
          <Heatmap byDay={byDay} goal={prefs.dailyGoal} frozen={streak.frozenDays} />
        </div>
      </section>

      {game && (
        <details className="card fold">
          <summary className="row spread">
            <h2>Achievements</h2>
            <span className="badge">{progress.earned.length} / {ACHIEVEMENTS.length}</span>
          </summary>
          <p className="card-sub">Milestones for consistency, volume, and mastery.</p>
          <AchievementGrid earned={progress.earned} />
        </details>
      )}
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
