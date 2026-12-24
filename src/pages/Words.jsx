import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { deepReadings } from '../lib/deep.js';
import { collectWords, groupByRoot, matches, reviewQueue, schedule, stage } from '../lib/wordbank.js';
import { PageHeader } from '../components/Layout.jsx';
import { WithArabic, dirOf } from '../components/ArabicText.jsx';

const LANGS = { ar: 'Arabic', fa: 'Persian', ur: 'Urdu', pa: 'Punjabi', grc: 'Greek', sa: 'Sanskrit', zh: 'Chinese', pi: 'Pali' };
const href = (id) => `#/deep/${encodeURIComponent(id)}`;

/** Lane-based notes for roots and words (public/samples/word-notes.json), loaded once. */
let notesCache = null;
function useWordNotes() {
  const [notes, setNotes] = useState(notesCache || { roots: {}, words: {} });
  useEffect(() => {
    if (notesCache) return;
    fetch(`${import.meta.env.BASE_URL}samples/word-notes.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) { notesCache = { roots: d.roots || {}, words: d.words || {} }; setNotes(notesCache); } })
      .catch(() => {});
  }, []);
  return notes;
}

/** Every word the deep readings study, by root, with spaced-repetition review. */
export default function Words() {
  const { tests, deepQuestions = [], sessions, prefs, savePrefs } = useStore();
  const readings = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const entries = useMemo(() => collectWords(readings), [readings]);
  const review = prefs.wordReview || {};
  const notes = useWordNotes();
  const [mode, setMode] = useState('browse');
  const [lang, setLang] = useState('ar');
  const [q, setQ] = useState('');

  const langs = useMemo(() => {
    const c = {};
    for (const e of entries) c[e.lang] = (c[e.lang] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [entries]);
  const mine = useMemo(() => entries.filter((e) => e.lang === lang), [entries, lang]);
  const counts = useMemo(() => {
    const c = { new: 0, learning: 0, known: 0 };
    for (const e of mine) c[stage(review[e.key])]++;
    return c;
  }, [mine, review]);
  const { due, fresh } = useMemo(() => reviewQueue(mine, review), [mine, review]);

  if (!entries.length) {
    return (
      <div className="stack">
        <PageHeader title="Word bank" />
        <section className="card"><p className="muted">No word studies are loaded yet. Load the practice tests from the Tests tab.</p></section>
      </div>
    );
  }

  const grade = (e, g) => savePrefs({ wordReview: { ...review, [e.key]: schedule(review[e.key], g) } });

  return (
    <div className="stack">
      <PageHeader
        title="Word bank"
        subtitle="Every word studied in a deep reading, gathered by root, with the reading it came from. Review them a few at a time; the ones you know come back less often."
      />
      <div className="wb-bar">
        <div className="wb-tabs" role="tablist">
          {langs.map(([l, n]) => (
            <button key={l} role="tab" aria-selected={l === lang} className={`chip ${l === lang ? 'active' : ''}`} onClick={() => setLang(l)}>
              {LANGS[l] || l} <span className="muted">{n}</span>
            </button>
          ))}
        </div>
        <div className="wb-tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'browse'} className={`chip ${mode === 'browse' ? 'active' : ''}`} onClick={() => setMode('browse')}>Browse by root</button>
          <button role="tab" aria-selected={mode === 'review'} className={`chip ${mode === 'review' ? 'active' : ''}`} onClick={() => setMode('review')}>
            Review {due.length + fresh.length > 0 && <span className="wb-badge">{due.length + fresh.length}</span>}
          </button>
        </div>
      </div>
      <div className="small-text muted">{mine.length} words · {counts.known} known · {counts.learning} learning · {counts.new} new</div>

      {mode === 'review'
        ? <Review key={lang} lang={lang} due={due} fresh={fresh} grade={grade} notes={notes} />
        : <Browse lang={lang} entries={mine} q={q} setQ={setQ} review={review} notes={notes} />}
    </div>
  );
}

function Browse({ lang, entries, q, setQ, review, notes }) {
  const groups = useMemo(() => groupByRoot(entries.filter((e) => matches(e, q))), [entries, q]);
  return (
    <>
      <input className="wb-search" type="search" placeholder="Search Arabic, transliteration, root or meaning" value={q} onChange={(e) => setQ(e.target.value)} />
      {!groups.length && <p className="muted">No words match.</p>}
      <div className="wb-roots">
        {groups.map((g) => (
          <section key={g.rootKey || '_'} className="wb-root card">
            <h2 className="wb-root-head">
              {g.rootKey ? <><span className="ar-root-label">root</span> <bdi lang={lang} dir={dirOf(lang)}>{g.root}</bdi></> : <span className="muted">No root given</span>}
              {g.entries.length > 1 && <span className="small-text muted"> · {g.entries.length} words</span>}
            </h2>
            {notes.roots[g.rootKey] && <RootNote n={notes.roots[g.rootKey]} lang={lang} />}
            {g.entries.map((e) => <Entry key={e.key} e={e} lang={lang} st={stage(review[e.key])} n={notes.words[e.key]} />)}
          </section>
        ))}
      </div>
    </>
  );
}

function RootNote({ n, lang }) {
  return (
    <div className="wb-rootnote">
      {n.first && <p className="wb-first"><WithArabic text={n.first} /></p>}
      {n.family?.length > 0 && (
        <div className="wb-family">
          <div className="wb-label">From the same root</div>
          <ul>
            {n.family.map((f, i) => (
              <li key={i}>
                <span className="wb-fam-ar" lang={lang} dir={dirOf(lang)}>{f.ar}</span>{' '}
                {f.tr && <span className="ar-word-tr">{f.tr}</span>}{' '}
                <div className="wb-fam-text"><WithArabic text={f.text} /></div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {n.history && <p className="wb-history"><span className="wb-label">History</span> <WithArabic text={n.history} /></p>}
    </div>
  );
}

function Entry({ e, lang, st, bare, n }) {
  return (
    <div className={`wb-entry${bare ? ' bare' : ''}`}>
      {!bare && <div className="ar-word-head">
        <span className="ar-word-ar" lang={lang} dir={dirOf(lang)}>{e.ar}</span>
        {e.tr && <span className="ar-word-tr">{e.tr}</span>}
        {st && <span className={`wb-stage wb-${st}`}>{st}</span>}
      </div>}
      {n ? (
        <>
          <div className="wb-gloss">{n.gloss}{n.form && <span className="muted"> · {n.form}</span>}</div>
          {n.note && <div className="ar-word-meaning"><WithArabic text={n.note} /></div>}
          {n.family?.length > 0 && (
            <div className="wb-family">
              <div className="wb-label">Related words</div>
              <ul>
                {n.family.map((f, i) => (
                  <li key={i}>
                    <span className="wb-fam-ar" lang={lang} dir={dirOf(lang)}>{f.w}</span>{' '}
                    {f.tr && <span className="ar-word-tr">{f.tr}</span>}
                    <div className="wb-fam-text"><WithArabic text={f.text} /></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {n.history && <p className="wb-history"><span className="wb-label">History</span> <WithArabic text={n.history} /></p>}
          {n.source && <div className="small-text muted">Source: {n.source}</div>}
          {e.senses.filter((s) => s.note).map((s, i) => (
            <div key={i} className="ar-word-note"><span className="wb-label">In the readings</span> <WithArabic text={s.note} /></div>
          ))}
        </>
      ) : e.senses.map((s, i) => (
        <div key={i} className="wb-sense">
          <div className="ar-word-meaning"><WithArabic text={s.meaning} /></div>
          {s.note && <div className="ar-word-note"><WithArabic text={s.note} /></div>}
        </div>
      ))}
      <div className="small-text muted wb-src">
        Studied in {e.sources.map((s, i) => (
          <span key={s.id}>{i > 0 && (i === e.sources.length - 1 ? ' and ' : ', ')}<a href={href(s.id)}>{s.title}</a></span>
        ))}
      </div>
    </div>
  );
}

function Review({ lang, due, fresh, grade, notes }) {
  // Freeze the session's queue so cards don't reshuffle as they are graded.
  const [queue] = useState(() => [...due, ...fresh]);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [again, setAgain] = useState([]);
  const all = [...queue, ...again];
  const e = all[i];

  if (!e) {
    return (
      <section className="card wb-done">
        <p>{queue.length ? 'Done for now. The words you marked come back when they are due.' : 'Nothing is due. Come back tomorrow, or browse by root.'}</p>
      </section>
    );
  }
  const next = (g) => {
    grade(e, g);
    if (g === 'again') setAgain((a) => [...a, e]);
    setShown(false);
    setI(i + 1);
  };
  return (
    <section className="card wb-card">
      <div className="small-text muted">{i + 1} of {all.length}{i < due.length ? ' · due' : ' · new'}</div>
      <div className="wb-front">
        <span className="wb-big" lang={lang} dir={dirOf(lang)}>{e.ar}</span>
        {e.root && <div className="small-text muted"><span className="ar-root-label">root</span> <bdi lang={lang} dir={dirOf(lang)}>{e.root}</bdi></div>}
      </div>
      {shown ? (
        <>
          {e.tr && <div className="ar-word-tr wb-tr">{e.tr}</div>}
          <Entry e={e} lang={lang} st={null} bare n={notes.words[e.key]} />
          {notes.roots[e.rootKey]?.first && <p className="wb-first small-text"><WithArabic text={notes.roots[e.rootKey].first} /></p>}
          <div className="wb-grades">
            <button className="ghost" onClick={() => next('again')}>Again</button>
            <button className="primary" onClick={() => next('good')}>Good</button>
            <button className="ghost" onClick={() => next('easy')}>Easy</button>
          </div>
        </>
      ) : (
        <div className="wb-grades"><button className="primary" onClick={() => setShown(true)}>Show meaning</button></div>
      )}
    </section>
  );
}
