import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { navigate } from '../lib/nav.js';
import { createDrillSession } from '../lib/session.js';
import { passageMap } from '../lib/passages.js';
import { seenIds } from '../lib/mastery.js';
import { nextReadingTarget } from '../lib/readingDrill.js';
import { INTERESTS, INTEREST_GROUPS } from '../lib/taxonomy.js';
import { PageHeader } from '../components/Layout.jsx';
import { startReadingDrill } from './DrillBuilder.jsx';

const PAGE = 24;
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

function teaser(text = '') {
  const flat = text.replace(/\s+/g, ' ').replace(/^Passage A\s*/, '').trim();
  if (flat.length <= 190) return flat;
  return `${flat.slice(0, 190).replace(/\s+\S*$/, '')}…`;
}

const authors = (sources = []) => [...new Set(sources.map((s) => s.author).filter(Boolean))].slice(0, 2).join(', ');

/**
 * The reading room: every passage written from real scholarship, by topic. Pick one and read it
 * with its questions, or start a timed drill of two unread passages from the topic you're on.
 */
export default function Reading() {
  const store = useStore();
  const { tests, questions, deepQuestions = [], attempts, sessions, allTests, index, prefs, savePrefs, saveSession } = store;
  const topic = prefs.readingTopic || 'all';
  const [query, setQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [deepOnly, setDeepOnly] = useState(false);
  const [timed, setTimed] = useState(true);
  const [shown, setShown] = useState(PAGE);
  const bar = useRef(null);
  // On a phone the topics scroll sideways; keep the chosen one in view.
  useEffect(() => { bar.current?.querySelector('.topic-chip.active')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [topic]);

  const seen = useMemo(() => seenIds({ attempts, sessions, tests: allTests }), [attempts, sessions, allTests]);
  const target = useMemo(() => nextReadingTarget(sessions, index), [sessions, index]);

  // Every passage with topics, with its questions and how you did on it.
  const passages = useMemo(() => {
    const groups = passageMap(questions);
    const byQid = new Map();
    for (const a of attempts) {
      const prev = byQid.get(a.qid);
      if (!prev || a.at > prev.at) byQid.set(a.qid, a);
    }
    const active = Object.values(sessions).filter((s) => s.phase !== 'done');
    const out = [];
    for (const t of tests) {
      for (const sec of t.sections) {
        for (const p of sec.passages || []) {
          if (!p.topics?.length) continue;
          const qs = groups.get(`${t.id}:${p.id}`);
          if (!qs?.length) continue;
          const last = qs.map((q) => byQid.get(q.id)).filter(Boolean);
          const open = active.find((s) => s.sections.some((x) => x.qids.includes(qs[0].id)));
          out.push({
            key: `${t.id}:${p.id}`, passage: p, questions: qs,
            read: qs.some((q) => seen.has(q.id)),
            right: last.length ? last.filter((a) => a.first === a.answer).length : null,
            answered: last.length,
            lastSession: last.sort((a, b) => b.at.localeCompare(a.at))[0]?.sessionId || null,
            open: open?.id || null,
          });
        }
      }
    }
    return out;
  }, [tests, questions, attempts, sessions, seen]);

  // Deep readings, keyed by the passage they go deeper on.
  const deep = useMemo(() => {
    const out = new Map();
    const all = Object.values(sessions);
    for (const t of tests) {
      if (t.purpose !== 'deep') continue;
      for (const sec of t.sections) {
        for (const p of sec.passages || []) {
          if (!p.followsUp) continue;
          const qs = deepQuestions.filter((q) => q.testId === t.id && q.passageId === p.id);
          const mine = all.filter((x) => x.sections.some((y) => y.qids.some((id) => qs.some((q) => q.id === id))));
          out.set(p.followsUp, {
            passage: p, questions: qs,
            minutes: Math.max(1, Math.round((p.text || '').split(/\s+/).length / 230)),
            open: mine.find((x) => x.phase !== 'done')?.id || null,
            done: mine.filter((x) => x.phase === 'done').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.id || null,
          });
        }
      }
    }
    return out;
  }, [tests, deepQuestions, sessions]);
  const deepOf = (p) => deep.get(p.passage.id);

  const counts = useMemo(() => {
    const c = { all: passages.length };
    for (const p of passages) for (const t of p.passage.topics) c[t] = (c[t] || 0) + 1;
    return c;
  }, [passages]);
  const unreadIn = (id) => passages.filter((p) => !p.read && (id === 'all' || p.passage.topics.includes(id))).length;

  const q = query.trim().toLowerCase();
  const list = passages
    .filter((p) => topic === 'all' || p.passage.topics.includes(topic))
    .filter((p) => !unreadOnly || !p.read)
    .filter((p) => !deepOnly || deepOf(p))
    .filter((p) => !q || `${p.passage.title} ${authors(p.passage.sources)} ${p.passage.text || ''}`.toLowerCase().includes(q))
    .sort((a, b) => Number(a.read) - Number(b.read));

  const pick = (id) => { savePrefs({ readingTopic: id === 'all' ? null : id }); setShown(PAGE); };

  const read = async (p) => {
    if (p.open) return navigate(`/session/${p.open}`);
    const s = createDrillSession(p.questions, { title: p.passage.title || 'Reading passage', secondsPerQuestion: timed ? 80 : null, blindReview: true });
    const saved = await saveSession(s);
    navigate(`/session/${saved.id}`);
  };

  const goDeeper = async (d) => {
    if (d.open) return navigate(`/session/${d.open}`);
    const s = createDrillSession(d.questions, { title: d.passage.title || 'Deep reading', secondsPerQuestion: null, blindReview: false, kind: 'deep' });
    const saved = await saveSession(s);
    navigate(`/session/${saved.id}`);
  };

  const topicLabel = topic === 'all' ? 'any topic' : INTERESTS[topic] || topic;
  const unreadHere = unreadIn(topic);

  if (!passages.length) {
    return (
      <div className="stack">
        <PageHeader title="Reading" subtitle="Passages written from real scholarship, by topic." />
        <section className="card"><p className="muted">No reading passages are loaded yet. Load the practice tests from the Tests tab.</p></section>
      </div>
    );
  }

  return (
    <div className="stack">
      <PageHeader
        title="Reading"
        subtitle="Passages written from real scholarship, in the scholars' own terms. Pick a topic and read whatever catches your eye; each passage comes with its LSAT questions, and its sources show after you answer."
      />

      <nav className="topic-bar" aria-label="Topics" ref={bar}>
        <button className={`topic-chip ${topic === 'all' ? 'active' : ''}`} aria-pressed={topic === 'all'} onClick={() => pick('all')}>
          All <span className="topic-count">{counts.all}</span>
        </button>
        {INTEREST_GROUPS.map((g) => (
          <div key={g.label} className="topic-group">
            <span className="topic-group-label">{g.label}</span>
            {g.ids.filter((id) => counts[id]).map((id) => (
              <button key={id} className={`topic-chip ${topic === id ? 'active' : ''}`} aria-pressed={topic === id} onClick={() => pick(id)}>
                {INTERESTS[id]} <span className="topic-count">{counts[id]}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>

      <section className="reading-drill-bar">
        <div>
          <strong>Timed reading drill · target {mmss(target)}</strong>
          <span className="small-text">
            Two unread passages from {topicLabel}, read against your target. Meet it with 75% right and the next drill aims 15 seconds faster.
          </span>
        </div>
        <button className="primary" disabled={!unreadHere} onClick={() => startReadingDrill(store, 2, topic === 'all' ? [] : [topic])}>
          ▶ Start drill
        </button>
      </section>

      <div className="reading-tools">
        <input type="search" placeholder="Search titles, scholars, text…" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} aria-label="Search passages" />
        <label><input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> Unread only</label>
        {deep.size > 0 && (
          <label title="Passages with a longer reading attached: the scholarship behind the passage, in the scholars' own words where possible. Untimed, and not part of your score.">
            <input type="checkbox" checked={deepOnly} onChange={(e) => { setDeepOnly(e.target.checked); setShown(PAGE); }} /> With a deep reading
          </label>
        )}
        <label title="On: about 3.5 minutes to read plus 47 seconds per question, as on the test. Off: no clock, and the passage won't count toward your predicted score.">
          <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} /> Timed at test pace
        </label>
        <span className="muted small-text">{list.length} passage{list.length === 1 ? '' : 's'} · {unreadHere} unread</span>
      </div>

      {list.length === 0 ? (
        <p className="muted">Nothing matches. Try another topic or clear the search.</p>
      ) : (
        <div className="passage-grid">
          {list.slice(0, shown).map((p) => (
            <article key={p.key} className={`passage-card ${p.read ? 'is-read' : ''}`}>
              <div className="passage-topics">
                {p.passage.topics.filter((t) => INTERESTS[t]).map((t) => (
                  <button key={t} className={`chip ${t === topic ? 'chip-on' : ''}`} onClick={() => pick(t)}>{INTERESTS[t]}</button>
                ))}
              </div>
              <h3>{p.passage.title || 'Untitled passage'}</h3>
              {authors(p.passage.sources) && <div className="passage-by small-text">Drawing on {authors(p.passage.sources)}</div>}
              <p className="passage-teaser small-text">{teaser(p.passage.text)}</p>
              {deepOf(p) && (
                <button className="deep-link" onClick={() => goDeeper(deepOf(p))} title="A longer, untimed reading on the same subject, built from the scholarship. Not part of your score.">
                  <span className="deep-link-label">{deepOf(p).open ? 'Continue the deep reading' : deepOf(p).done ? 'Deep reading · read' : 'Go deeper'}</span>
                  <span className="deep-link-meta">{deepOf(p).minutes} min · {deepOf(p).questions.length} questions →</span>
                </button>
              )}
              <div className="passage-foot">
                <span className="small-text muted">
                  {p.questions.length} questions
                  {p.open ? ' · in progress' : p.answered ? ` · ${p.right}/${p.answered} right` : p.read ? ' · started' : ''}
                </span>
                <div className="row" style={{ gap: '0.4rem' }}>
                  {p.lastSession && !p.open && <a className="button small" href={`#/session/${p.lastSession}`}>Review</a>}
                  <button className={`small ${p.read && !p.open ? '' : 'primary'}`} onClick={() => read(p)}>
                    {p.open ? 'Resume' : p.read ? 'Read again' : 'Read'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {list.length > shown && (
        <button className="show-more" onClick={() => setShown((n) => n + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button>
      )}
    </div>
  );
}
