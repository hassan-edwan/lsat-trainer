import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { plainDeepText } from '../lib/deepText.js';
import HighlightText from './HighlightText.jsx';
import { AllChoiceNotes, ChoiceNote } from './Breakdown.jsx';
import { formatMs } from '../lib/analytics.js';
import { readingKey } from '../lib/session.js';
import { paceSec, readTargetSec } from '../lib/passages.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
// Matches the August 2026 LSAT interface: four colors, each with its own underline style.
const HL_COLORS = ['yellow', 'pink', 'green', 'blue'];
// A color system for reading passages, shown on the reading card and in the highlight buttons' tooltips.
const RC_KEY = {
  yellow: { label: "Author's view", hint: 'main point, conclusions' },
  pink: { label: 'Other views', hint: 'who claims what' },
  green: { label: 'Turns and tone', hint: 'however, recently, unfortunately' },
  blue: { label: 'Details to find again', hint: 'definitions, lists, examples' },
};
const SAVE_EVERY_MS = 4000;

function highlightKey(entry) {
  return entry.passage
    ? `p:${entry.test.id}:${entry.section.id}:${entry.passage.id}`
    : `q:${entry.question.id}`;
}

/**
 * The exam interface. Used for the timed pass and for blind review.
 * Owns a working copy of the session and persists it via `onSave`.
 */
export default function Runner({ initial, index, onSave, onFinish, onExit }) {
  const [session, setSession] = useState(initial);
  const [tool, setTool] = useState(null);
  const [fontSize, setFontSize] = useState(() => Number(localStorage.getItem('lsat.fontSize')) || 16);
  const [hideTimer, setHideTimer] = useState(false);
  const [masking, setMasking] = useState(false);
  // A clock for the question on screen. Not on the real test, so it can be turned off.
  const [qClock, setQClock] = useState(() => localStorage.getItem('lsat.qClock') !== 'off');
  // RC: read each passage with the question clock stopped, then start the questions.
  const [readPause, setReadPause] = useState(() => localStorage.getItem('lsat.rcReadPause') !== 'off');
  // A reading drill always reads with the pause on: timing the reading is the point.
  const readOn = (readPause && initial.kind !== 'deep') || !!initial.readingDrill;
  const readPauseRef = useRef(readOn);
  readPauseRef.current = readOn;
  const indexRef = useRef(index);
  indexRef.current = index;
  const [spacing, setSpacing] = useState(() => Number(localStorage.getItem('lsat.lineSpacing')) || 1.6);
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [missedOnly, setMissedOnly] = useState(false);
  // Blind review circles the questions missed under time (without revealing the answer).
  const [circleMisses, setCircleMisses] = useState(() => localStorage.getItem('lsat.circleMisses') !== 'off');
  const [toast, setToast] = useState('');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const lastSave = useRef(0);
  const warned = useRef(new Set());
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const isBR = session.phase === 'br';
  // Instant-feedback drills: check each answer as you go, no blind review.
  const instant = !!session.settings.instant;
  const isBreak = session.phase === 'break';
  const sec = session.sections[session.current.section];
  const qid = sec.qids[session.current.index];
  const entry = index[qid];
  const resp = session.responses[qid];

  // Persist after every change: immediately for answers/navigation,
  // at most every few seconds for timer ticks.
  const forceSave = useRef(false);
  const update = useCallback((fn, force = true) => {
    if (force) forceSave.current = true;
    setSession(fn);
  }, []);
  useEffect(() => {
    const now = Date.now();
    if (forceSave.current || now - lastSave.current > SAVE_EVERY_MS) {
      forceSave.current = false;
      lastSave.current = now;
      onSave(session);
    }
  }, [session, onSave]);

  // Save on unmount / tab close (a finishing session is saved by onFinish).
  // onSave changes identity whenever the store's sessions change, so read it
  // through a ref: flushing on every identity change would save in a loop.
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  useEffect(() => {
    const flush = () => { if (sessionRef.current.phase !== 'finishing') onSaveRef.current(sessionRef.current); };
    window.addEventListener('beforeunload', flush);
    return () => { window.removeEventListener('beforeunload', flush); flush(); };
  }, []);

  useEffect(() => { localStorage.setItem('lsat.fontSize', String(fontSize)); }, [fontSize]);

  // ---- section flow -------------------------------------------------------
  const endSection = useCallback(() => {
    setConfirmEnd(false);
    update((s) => {
      const i = s.current.section;
      if (i + 1 < s.sections.length) {
        if (s.settings.breakAfterSection === i && s.settings.breakMinutes) {
          return { ...s, phase: 'break', breakEndsAt: Date.now() + s.settings.breakMinutes * 60_000, current: { section: i + 1, index: 0 } };
        }
        return { ...s, current: { section: i + 1, index: 0 } };
      }
      if (s.settings.blindReview) {
        const responses = Object.fromEntries(Object.entries(s.responses).map(([k, r]) => [k, { ...r, br: r.first }]));
        return { ...s, phase: 'br', responses, current: { section: 0, index: 0 } };
      }
      return { ...s, phase: 'finishing' };
    });
  }, [update]);

  useEffect(() => {
    if (session.phase === 'finishing') onFinish(session);
  }, [session, onFinish]);

  // ---- timer --------------------------------------------------------------
  useEffect(() => {
    if (session.phase !== 'timed' && session.phase !== 'br' && session.phase !== 'break') return undefined;
    if (session.pausedAt && session.phase !== 'break') return undefined;
    const id = setInterval(() => {
      setSession((prev) => {
        if (prev.phase === 'break') {
          if (Date.now() >= prev.breakEndsAt) {
            forceSave.current = true;
            return { ...prev, phase: 'timed', breakEndsAt: null };
          }
          return { ...prev };
        }
        const s = prev.sections[prev.current.section];
        const q = s.qids[prev.current.index];
        const r = prev.responses[q];
        const timeField = prev.phase === 'br' ? 'brTimeMs' : 'timeMs';
        const sections = prev.phase === 'timed'
          ? prev.sections.map((x, i) => (i === prev.current.section ? { ...x, elapsedSec: x.elapsedSec + 1 } : x))
          : prev.sections;
        const rk = prev.phase === 'timed' && readPauseRef.current ? readingKey(prev.current.section, indexRef.current[q]) : null;
        if (rk && !prev.reading?.[rk]?.done) {
          const cur = prev.reading?.[rk] || { ms: 0, done: false };
          return { ...prev, sections, reading: { ...(prev.reading || {}), [rk]: { ...cur, ms: cur.ms + 1000 } } };
        }
        return { ...prev, sections, responses: { ...prev.responses, [q]: { ...r, [timeField]: r[timeField] + 1000 } } };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [session.phase, session.pausedAt]);

  // ---- pause ---------------------------------------------------------------
  // Stops the section and question clocks and hides the question. Each pause is logged
  // (the real test has no pause), so long-sitting results can say how often you stopped.
  const paused = !!session.pausedAt && session.phase !== 'break';
  const canPause = session.phase === 'timed' || session.phase === 'br';
  const pause = useCallback(() => update((s) => (s.pausedAt ? s : { ...s, pausedAt: new Date().toISOString() })), [update]);
  const resume = useCallback(() => update((s) => {
    if (!s.pausedAt) return s;
    const ms = Date.now() - new Date(s.pausedAt).getTime();
    return { ...s, pausedAt: null, pauses: [...(s.pauses || []), { at: s.pausedAt, ms, phase: s.phase }] };
  }), [update]);

  const remaining = sec.timeLimitSec != null ? sec.timeLimitSec - sec.elapsedSec : null;
  // In RC the pace leaves out reading time, which has its own clock.
  const targetSec = useMemo(() => paceSec(sec, index), [sec, index]);
  useEffect(() => {
    if (session.phase !== 'timed' || remaining == null) return;
    const key = session.current.section;
    // Only sections longer than six minutes get the warning; a short drill would get it at the start.
    if (sec.timeLimitSec > 360 && remaining <= 300 && remaining > 0 && !warned.current.has(key)) {
      warned.current.add(key);
      setToast('Five minutes remaining in this section.');
      setTimeout(() => setToast(''), 6000);
    }
    if (remaining <= 0) endSection();
  }, [remaining, session.phase, session.current.section, endSection, sec.timeLimitSec]);

  // ---- navigation & answering --------------------------------------------
  const visible = useMemo(() => {
    const list = sec.qids.map((id, i) => ({ id, i }));
    if (!isBR) return list;
    return list.filter((x) => (!flaggedOnly || session.responses[x.id].flagged)
      && (!missedOnly || !circleMisses || session.responses[x.id].first !== index[x.id]?.question.answer));
  }, [sec, isBR, flaggedOnly, missedOnly, circleMisses, session.responses, index]);

  const go = useCallback((sectionIdx, idx) => update((s) => ({ ...s, current: { section: sectionIdx, index: idx } }), false), [update]);
  const step = useCallback((d) => {
    const pos = visible.findIndex((x) => x.i === session.current.index);
    const target = visible[pos + d] ?? (pos === -1 ? visible[0] : null);
    if (target) go(session.current.section, target.i);
  }, [visible, session.current, go]);

  const setResp = useCallback((patch) => update((s) => ({
    ...s, responses: { ...s.responses, [qid]: { ...s.responses[qid], ...patch(s.responses[qid]) } },
  })), [update, qid]);

  const rKey = session.phase === 'timed' && readOn ? readingKey(session.current.section, entry) : null;
  const reading = !!rKey && !session.reading?.[rKey]?.done;
  const readMs = rKey ? session.reading?.[rKey]?.ms || 0 : 0;
  // Reading target for this section: 3:30 at test pace, scaled to the drill's pace.
  const readTarget = useMemo(() => session.readingDrill?.targetSec ?? readTargetSec(sec, index), [session.readingDrill, sec, index]);
  const readNote = rKey ? session.readingNotes?.[rKey] || '' : '';
  const setReadNote = (text) => update((s) => ({ ...s, readingNotes: { ...(s.readingNotes || {}), [rKey]: text } }), false);
  const readState = readMs / 1000 > readTarget * 1.4 ? 'way-over' : readMs / 1000 > readTarget ? 'over' : readMs / 1000 > readTarget * 0.8 ? 'near' : 'ok';
  const startQuestions = () => update((s) => ({
    ...s, reading: { ...(s.reading || {}), [rKey]: { ms: s.reading?.[rKey]?.ms || 0, done: true } },
  }));
  const toggleReadPause = () => setReadPause((on) => {
    try { localStorage.setItem('lsat.rcReadPause', on ? 'off' : 'on'); } catch { /* ignore */ }
    return !on;
  });

  const answerField = isBR ? 'br' : 'first';
  const elimField = isBR ? 'brEliminated' : 'eliminated';
  const choose = (letter) => {
    if (instant && resp?.checked) return;
    setResp((r) => ({ [answerField]: r[answerField] === letter && !isBR ? null : letter }));
  };
  const allChecked = instant && sec.qids.every((id) => session.responses[id].checked);
  const check = () => {
    if (!instant || !resp?.first || resp.checked) return;
    const right = resp.first === entry.question.answer;
    update((s) => {
      const combo = right ? (s.combo || 0) + 1 : 0;
      return {
        ...s,
        combo,
        bestCombo: Math.max(s.bestCombo || 0, combo),
        responses: { ...s.responses, [qid]: { ...s.responses[qid], checked: true } },
      };
    });
    if (right && [5, 10, 15, 20, 25].includes((session.combo || 0) + 1)) {
      setToast(`🔥 ${(session.combo || 0) + 1} in a row!`);
      setTimeout(() => setToast(''), 2500);
    }
  };
  const nextOrFinish = () => {
    const nextUnchecked = sec.qids.findIndex((id, i) => i > session.current.index && !session.responses[id].checked);
    if (nextUnchecked >= 0) go(session.current.section, nextUnchecked);
    else if (allChecked && session.current.section + 1 < session.sections.length) go(session.current.section + 1, 0);
    else if (allChecked) update((x) => ({ ...x, phase: 'finishing' }));
    else step(1);
  };
  const toggleElim = (letter) => setResp((r) => ({
    [elimField]: r[elimField].includes(letter) ? r[elimField].filter((l) => l !== letter) : [...r[elimField], letter],
  }));
  const toggleFlag = () => setResp((r) => ({ flagged: !r.flagged }));
  const resetResponse = () => {
    if (instant && resp?.checked) return;
    setResp(() => ({ [answerField]: null, [elimField]: [] }));
  };
  const toggleQClock = () => setQClock((on) => {
    try { localStorage.setItem('lsat.qClock', on ? 'off' : 'on'); } catch { /* ignore */ }
    return !on;
  });
  const cycleSpacing = () => setSpacing((v) => {
    const next = v < 1.7 ? 1.9 : v < 2 ? 2.2 : 1.6;
    try { localStorage.setItem('lsat.lineSpacing', String(next)); } catch { /* ignore */ }
    return next;
  });

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('textarea, select, input:not([type=checkbox])') || e.metaKey || e.ctrlKey || isBreak) return;
      if (paused) {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); resume(); }
        return;
      }
      if ((e.key === 'p' || e.key === 'P') && canPause) { e.preventDefault(); pause(); return; }
      const k = e.key.toUpperCase();
      const n = entry?.question.choices.length ?? 5;
      if (reading) {
        if (e.key === 'Enter') { e.preventDefault(); startQuestions(); }
        else if (e.key === 'ArrowRight') step(1);
        else if (e.key === 'ArrowLeft') step(-1);
        return;
      }
      if (LETTERS.slice(0, n).includes(k)) {
        e.preventDefault();
        if (e.shiftKey) toggleElim(k); else choose(k);
      } else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (k === 'F') toggleFlag();
      else if (e.key === 'Enter' && instant) {
        e.preventDefault();
        if (resp?.checked) nextOrFinish(); else check();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- break screen -------------------------------------------------------
  if (isBreak) {
    const left = Math.max(0, session.breakEndsAt - Date.now());
    return (
      <div className="exam break-screen">
        <div className="card center">
          <h1>Intermission</h1>
          <p>The next section begins when the break ends.</p>
          <div className="big-timer">{formatMs(left)}</div>
          <button className="primary" onClick={() => update((s) => ({ ...s, phase: 'timed', breakEndsAt: null }))}>Resume now</button>
        </div>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="exam"><div className="card center">
        <p>This question is no longer in your library (the test may have been deleted).</p>
        <button onClick={() => step(1)}>Next</button> <button onClick={onExit}>Exit</button>
      </div></div>
    );
  }

  const { question, passage } = entry;
  const hlKey = highlightKey(entry);
  const highlights = session.highlights?.[hlKey] || [];
  const setHighlights = (list) => update((s) => ({ ...s, highlights: { ...(s.highlights || {}), [hlKey]: list } }));
  const leftText = passage ? plainDeepText(passage.text) : question.stimulus;
  const chosen = resp[answerField];
  const eliminated = resp[elimField];
  const unanswered = sec.qids.filter((id) => !session.responses[id][answerField]).length;

  return (
    <div className="exam" style={{ '--exam-font': `${fontSize}px`, '--exam-leading': spacing }}>
      <header className={`exam-top ${isBR ? 'br' : ''}`}>
        <div className="exam-title">
          <button className="ghost" onClick={onExit} title="Save and exit">✕</button>
          <span>{session.title}</span>
          <span className="muted-on-dark">
            {isBR ? 'Blind Review — untimed' : `Section ${session.current.section + 1} of ${session.sections.length} · ${sec.title}`}
          </span>
        </div>
        <div className="exam-timer">
          {instant ? (
            <span className="combo-display" title="Correct answers in a row">
              {session.combo ? `🔥 ${session.combo} in a row` : 'Instant feedback'} · {formatMs(resp.timeMs)}
            </span>
          ) : isBR ? (
            <span className="muted-on-dark">Blind review is untimed</span>
          ) : remaining == null ? (
            <span className="muted-on-dark">Untimed · {formatMs(sec.elapsedSec * 1000)}</span>
          ) : hideTimer && remaining > 300 ? (
            <button className="ghost timer-line" onClick={() => setHideTimer(false)} title="Show time" aria-label="Show time" />
          ) : (
            <button className={`ghost timer ${remaining <= 300 ? 'low' : ''}`} onClick={() => setHideTimer(true)} title="Click to hide">
              {formatMs(remaining * 1000)}
            </button>
          )}
          {qClock && !instant && !isBreak && reading && (
            <span className={`q-clock reading ${readState === 'over' || readState === 'way-over' ? 'over' : ''}`} title={`Reading time for this passage (target ${formatMs(readTarget * 1000)}). The question clock is stopped.`}>Reading {formatMs(readMs)}</span>
          )}
          {qClock && !instant && !isBreak && !reading && (() => {
            const ms = isBR ? resp.brTimeMs : resp.timeMs;
            const over = !isBR && targetSec && ms / 1000 > targetSec;
            return (
              <span className={`q-clock ${over ? 'over' : ''}`} title={isBR ? 'Time on this question in blind review' : `Time on this question (pace: ${formatMs(targetSec * 1000)} each)`}>
                Q {formatMs(ms)}
              </span>
            );
          })()}
        </div>
        <div className="exam-tools">
          {HL_COLORS.map((c) => (
            <button key={c} className={`tool swatch hl-${c} ${tool === c ? 'on' : ''}`} title={sec.kind === 'RC' ? `Highlight ${c}: ${RC_KEY[c].label.toLowerCase()} (${RC_KEY[c].hint})` : `Highlight (${c})`} onClick={() => setTool(tool === c ? null : c)} />
          ))}
          <button className={`tool ${tool === 'erase' ? 'on' : ''}`} title="Erase highlights: select highlighted text" onClick={() => setTool(tool === 'erase' ? null : 'erase')}>⌫</button>
 <button className={`tool ${masking ? 'on' : ''}`} title="Response masking: click choices to gray them out" onClick={() => setMasking((m) => !m)}>{masking ? 'Mask on' : 'Mask'}</button>
          <button className={`tool ${qClock ? 'on' : ''}`} title="Show time on this question (not on the real test)" onClick={toggleQClock}>⏱</button>
          {sec.kind === 'RC' && !isBR && !session.readingDrill && (
            <button className={`tool ${readPause ? 'on' : ''}`} title="Reading pause: read each passage first with the question clock stopped" onClick={toggleReadPause}>📖</button>
          )}
          {canPause && <button className="tool" title="Pause (P): stops the clock and hides the question" onClick={pause}>⏸</button>}
          <button className="tool" title="Line spacing" onClick={cycleSpacing}>↕</button>
          <button className="tool" title="Smaller text" onClick={() => setFontSize((f) => Math.max(12, f - 1))}>A−</button>
          <button className="tool" title="Larger text" onClick={() => setFontSize((f) => Math.min(24, f + 1))}>A+</button>
        </div>
      </header>

      <div className="exam-nav">
        {isBR && session.sections.length > 1 && (
          <select value={session.current.section} onChange={(e) => go(Number(e.target.value), 0)}>
            {session.sections.map((s, i) => <option key={i} value={i}>Section {i + 1}: {s.title}</option>)}
          </select>
        )}
        <div className="bubbles">
          {visible.map(({ id, i }, vi) => {
            const r = session.responses[id];
            const prevId = vi > 0 ? visible[vi - 1].id : null;
            const newPassage = prevId && index[id]?.passage && index[prevId]?.passage && index[id].passage.id !== index[prevId].passage.id;
            const missed = isBR && circleMisses && r.first !== index[id]?.question.answer;
            return [
              newPassage && <span key={`${id}-div`} className="passage-divider" aria-hidden="true" />,
              <button key={id} onClick={() => go(session.current.section, i)}
                className={`bubble ${i === session.current.index ? 'current' : ''} ${r[answerField] ? 'answered' : ''} ${
                  instant && r.checked ? (r.first === index[id]?.question.answer ? 'right' : 'wrong') : ''} ${missed ? 'missed' : ''}`}
                title={missed ? 'Missed under time' : undefined}>
                {r.flagged && <span className="flag-dot">⚑</span>}
                {i + 1}
              </button>,
            ];
          })}
        </div>
        {isBR && (
          <div className="br-filters">
            <label className="flag-filter"><input type="checkbox" checked={circleMisses} onChange={(e) => {
              setCircleMisses(e.target.checked);
              try { localStorage.setItem('lsat.circleMisses', e.target.checked ? 'on' : 'off'); } catch { /* ignore */ }
            }} /> Circle misses</label>
            {circleMisses && <label className="flag-filter"><input type="checkbox" checked={missedOnly} onChange={(e) => setMissedOnly(e.target.checked)} /> Missed only</label>}
            <label className="flag-filter"><input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} /> Flagged only</label>
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}

      {paused && (
        <div className="pause-screen" role="dialog" aria-label="Paused">
          <div className="card center">
            <h1>Paused</h1>
            <p>The clock is stopped{remaining != null && !isBR ? ` with ${formatMs(remaining * 1000)} left in this section` : ''}. The question is hidden until you resume.</p>
            <button className="primary big" onClick={resume} autoFocus>▶ Resume</button>
            <p className="muted small-text">P, Enter or Space also resumes. The real test has no pause, so long-sitting results note how often you paused.</p>
          </div>
        </div>
      )}

      <div className={`exam-body ${leftText ? '' : 'single'}`}>
        {leftText && (
          <div className="pane left">
            {passage?.title && <div className="passage-title">{passage.title}</div>}
            <HighlightText text={leftText} highlights={highlights} tool={tool} onChange={setHighlights} />
          </div>
        )}
        <div className="pane right">
          {isBR && (
            <div className="br-note">
              Your timed answer: <strong>{resp.first ?? '—'}</strong>
              {resp.flagged && ' · flagged'}
              {circleMisses && resp.first !== question.answer && <span className="br-missed"> · ◯ missed under time. Rethink it before you change anything.</span>}
            </div>
          )}
          {reading ? (
            <div className={`reading-card read-${readState}`}>
              <div className="q-number">Reading the passage</div>
              <div className="reading-time">{formatMs(readMs)} <span className="reading-target">/ {formatMs(readTarget * 1000)} target</span></div>
              <div className="read-meter" role="meter" aria-label="Reading time against target" aria-valuemin={0} aria-valuemax={readTarget} aria-valuenow={Math.round(readMs / 1000)}>
                <div style={{ width: `${Math.min(100, (readMs / 10 / readTarget))}%` }} />
              </div>
              {readState === 'near' && <p className="read-note">Nearly at your target. Slow down only for turns, viewpoints and the author's opinion.</p>}
              {readState === 'over' && <p className="read-note warn">⚠ Past your target. Finish the paragraph you're on, then start the questions: they'll send you back to any detail you need.</p>}
              {readState === 'way-over' && <p className="read-note warn">⚠ Well past your target. Start the questions now. You don't need every detail; you need the structure.</p>}
              <p>Your question clock is stopped while you read. The section clock keeps running, as on test day.</p>
              <div className="hl-key" role="group" aria-label="Highlight colors">
                {HL_COLORS.map((c) => (
                  <button key={c} className={`hl-key-item ${tool === c ? 'on' : ''}`} onClick={() => setTool(tool === c ? null : c)} title={`Highlight in ${c}`}>
                    <span className={`hl-key-swatch hl-${c}`} aria-hidden="true" />
                    <span><strong>{RC_KEY[c].label}</strong> <span className="muted">{RC_KEY[c].hint}</span></span>
                  </button>
                ))}
              </div>
              <p className="muted small-text">Keep it to 1–3 short phrases per paragraph. Pick a color here or in the toolbar, then select text in the passage.</p>
              {session.readingDrill && (
                <label className="read-note-input">
                  <span>Before you start: the main point, in a few words</span>
                  <input type="text" value={readNote} placeholder="e.g. telegraph, not seed, ended the famines; credit mattered too"
                    onChange={(e) => setReadNote(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); startQuestions(); } }} />
                </label>
              )}
              <button className="primary big" onClick={startQuestions}>Start the questions ▶</button>
              <p className="muted small-text">Enter also starts. Turn this off with the 📖 button.</p>
            </div>
          ) : (<>
          <div className="q-number">Question {session.current.index + 1}</div>
          <div className="stem">{question.stem}</div>
          <div className="choices">
            {question.choices.map((c, i) => {
              const L = LETTERS[i];
              const elim = eliminated.includes(L);
              const reveal = instant && resp.checked
                ? (L === question.answer ? 'reveal-right' : L === chosen ? 'reveal-wrong' : '') : '';
              return (
                <div key={L} className={`choice ${chosen === L ? 'selected' : ''} ${elim ? 'eliminated' : ''} ${masking ? 'masking' : ''} ${reveal}`}>
                  <button className="choice-main" onClick={() => (masking ? toggleElim(L) : choose(L))}>
                    <span className="radio">{L}</span>
                    <span className="choice-text">{c}</span>
                  </button>
                </div>
              );
            })}
          </div>
          {instant && resp.checked && (
            <div className={`feedback ${chosen === question.answer ? 'good' : 'bad'}`}>
              <div className="feedback-head">
                {chosen === question.answer
                  ? <>✓ Correct{(session.combo || 0) > 1 ? ` · 🔥 ${session.combo} in a row` : ''}</>
                  : <>✗ The answer is ({question.answer}). This one goes to your mistake journal.</>}
              </div>
              {question.breakdown ? (
                <>
                  {question.breakdown.analysis && <p>{question.breakdown.analysis}</p>}
                  {chosen !== question.answer && (
                    <div className="bd-pair"><strong>Your answer ({chosen}):</strong> <ChoiceNote note={question.breakdown.choices[LETTERS.indexOf(chosen)]} /></div>
                  )}
                  <div className="bd-pair"><strong>({question.answer}):</strong> <ChoiceNote note={question.breakdown.choices[LETTERS.indexOf(question.answer)]} isAnswer /></div>
                  <details className="bd-all">
                    <summary>Why every other choice is wrong</summary>
                    <AllChoiceNotes breakdown={question.breakdown} answer={question.answer} />
                  </details>
                </>
              ) : question.explanation && <p>{question.explanation}</p>}
            </div>
          )}
          </>)}
        </div>
      </div>

      <footer className="exam-bottom">
        <button onClick={() => step(-1)} aria-label="Previous">←<span className="sm-hide"> Previous</span></button>
        <button className={resp.flagged ? 'flagged' : ''} onClick={toggleFlag} aria-label={resp.flagged ? 'Flagged' : 'Flag'}>⚑<span className="sm-hide"> {resp.flagged ? 'Flagged' : 'Flag'}</span></button>
        <button onClick={() => step(1)} aria-label="Next"><span className="sm-hide">Next </span>→</button>
        <button onClick={resetResponse} disabled={instant && resp.checked} title="Clear your answer and masked choices" aria-label="Reset response">↺<span className="sm-hide"> Reset response</span></button>
        <span className="spacer" />
        <span className="hint">{reading ? 'Keys: Enter start the questions · ←/→ move' : `Keys: A–E answer · Shift+A–E mask · ←/→ move · F flag${instant ? ' · Enter check / continue' : ''}`}</span>
        {instant ? (
          resp.checked
            ? <button className="primary" onClick={nextOrFinish}>{allChecked ? (session.current.section + 1 < session.sections.length ? 'Next section →' : 'See results') : 'Continue →'}</button>
            : <button className="primary" disabled={!resp.first} onClick={check}>Check</button>
        ) : (
          <button className="primary" onClick={() => setConfirmEnd(true)}>
            {isBR ? 'Finish blind review' : session.current.section + 1 < session.sections.length ? 'End section' : 'End test'}
          </button>
        )}
      </footer>

      {confirmEnd && (
        <div className="modal-backdrop" onClick={() => setConfirmEnd(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            {isBR ? (
              <>
                <h2>Finish blind review?</h2>
                <p>Your test will be scored. Questions you got wrong both times go to your mistake journal.</p>
                <button className="primary" onClick={() => { setConfirmEnd(false); update((s) => ({ ...s, phase: 'finishing' })); }}>Finish and score</button>
              </>
            ) : (
              <>
                <h2>End this section?</h2>
                <p>{unanswered ? `You have ${unanswered} unanswered question${unanswered === 1 ? '' : 's'}. ` : ''}You can't return to this section until blind review.</p>
                <button className="primary" onClick={endSection}>End section</button>
              </>
            )}{' '}
            <button onClick={() => setConfirmEnd(false)}>Keep working</button>
          </div>
        </div>
      )}
    </div>
  );
}
