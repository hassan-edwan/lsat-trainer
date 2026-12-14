import { useEffect, useMemo } from 'react';
import { useStore } from '../store.jsx';
import { navigate } from '../lib/nav.js';
import { deepReadings, startDeepQuestions } from '../lib/deep.js';
import { INTERESTS } from '../lib/taxonomy.js';
import { PageHeader } from '../components/Layout.jsx';

const authors = (sources = [], n = 3) => {
  const names = [...new Set(sources.map((s) => s.author).filter(Boolean))];
  return names.length > n ? `${names.slice(0, n).join(', ')} and others` : names.join(', ');
};

function teaser(text = '') {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= 230 ? flat : `${flat.slice(0, 230).replace(/\s+\S*$/, '')}…`;
}

/**
 * Deep reading: long essays and readings built from what has actually been written on a subject, read for their
 * own sake. Untimed, and none of it counts toward the score, stats, drills or the mistake journal.
 */
export default function Deep({ id }) {
  const { tests, deepQuestions = [], sessions, saveSession } = useStore();
  const all = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const titles = useMemo(() => {
    const m = new Map();
    for (const t of tests) for (const s of t.sections) for (const p of s.passages || []) if (p.title) m.set(p.id, p.title);
    return m;
  }, [tests]);

  const start = async (d) => navigate(`/session/${await startDeepQuestions(d, saveSession)}`);

  if (id) {
    const d = all.find((x) => x.id === decodeURIComponent(id));
    return d ? <Reader d={d} original={titles.get(d.passage.followsUp)} start={start} /> : (
      <div className="stack">
        <PageHeader title="Deep reading" />
        <section className="card"><p className="muted">That reading isn't loaded. <a href="#/deep">Back to all deep readings</a></p></section>
      </div>
    );
  }

  const essays = all.filter((d) => !d.passage.followsUp);
  const deeper = all.filter((d) => d.passage.followsUp);

  return (
    <div className="stack">
      <PageHeader
        title="Deep reading"
        subtitle="Long essays built from what has actually been written on a subject, every claim credited to its source. Untimed, with questions that never count toward your score."
      />
      {!all.length && <section className="card"><p className="muted">No deep readings are loaded yet. Load the practice tests from the Tests tab.</p></section>}
      {essays.length > 0 && (
        <section className="stack">
          <h2 className="deep-shelf">Essays</h2>
          <div className="deep-grid">{essays.map((d) => <Card key={d.id} d={d} />)}</div>
        </section>
      )}
      {deeper.length > 0 && (
        <section className="stack">
          <h2 className="deep-shelf">Going deeper on a passage</h2>
          <div className="deep-grid">{deeper.map((d) => <Card key={d.id} d={d} original={titles.get(d.passage.followsUp)} />)}</div>
        </section>
      )}
    </div>
  );
}

function Card({ d, original }) {
  const p = d.passage;
  return (
    <a className="deep-card" href={`#/deep/${encodeURIComponent(d.id)}`}>
      <div className="deep-card-topics small-text muted">{(p.topics || []).slice(0, 2).map((t) => INTERESTS[t] || t).join(' · ')}</div>
      <h3>{p.title}</h3>
      {original && <div className="small-text muted">Goes deeper on “{original}”</div>}
      <p className="deep-card-teaser">{teaser(p.text)}</p>
      <div className="deep-card-foot small-text muted">
        <span>Drawing on {authors(p.sources)}</span>
        <span>{d.minutes} min{d.done ? ' · read' : d.open ? ' · questions in progress' : ''}</span>
      </div>
    </a>
  );
}

function Reader({ d, original, start }) {
  const p = d.passage;
  useEffect(() => { window.scrollTo(0, 0); }, [d.id]);
  const paras = (p.text || '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  return (
    <article className="deep-reader">
      <a className="small-text deep-back" href="#/deep">← All deep readings</a>
      <header className="deep-head">
        <div className="small-text muted">{(p.topics || []).slice(0, 3).map((t) => INTERESTS[t] || t).join(' · ')} · {d.minutes} min</div>
        <h1>{p.title}</h1>
        {original && <div className="small-text muted">Goes deeper on the Reading passage “{original}”</div>}
      </header>
      <div className="deep-body">
        {paras.map((x, i) => <p key={i} className={x.includes('\n') ? 'verse' : undefined}>{x}</p>)}
      </div>
      {!!p.sources?.length && (
        <footer className="deep-sources">
          <h2>Sources</h2>
          <ol>
            {p.sources.map((s, i) => (
              <li key={i}><span className="deep-src-author">{s.author}</span>, <i>{s.title}</i>{s.year ? ` (${s.year})` : ''}</li>
            ))}
          </ol>
        </footer>
      )}
      {d.questions.length > 0 && (
        <div className="deep-actions">
          <button className="primary" onClick={() => start(d)}>
            {d.open ? 'Continue the questions' : d.done ? `Answer the ${d.questions.length} questions again` : `Answer the ${d.questions.length} questions`}
          </button>
          {d.done && <a className="button" href={`#/session/${d.done}`}>Review your answers</a>}
          <span className="small-text muted">Untimed. Not part of your score.</span>
        </div>
      )}
    </article>
  );
}
