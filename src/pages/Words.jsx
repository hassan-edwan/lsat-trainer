import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Search, RotateCcw, ChevronRight, Check, X, Layers, ListChecks, BookOpen } from 'lucide-react';
import { useStore } from '../store.jsx';
import { deepReadings } from '../lib/deep.js';
import { collectWords, groupByRoot, matches, reviewQueue, schedule, stage } from '../lib/wordbank.js';
import { WithArabic, dirOf } from '../components/ArabicText.jsx';
import { Sheet, Ring } from '../components/DeepReaderKit.jsx';
import { useCrossLinks } from '../components/CrossLinks.jsx';
import { goToSection } from './Search.jsx';

const LANGS = { ar: 'Arabic', fa: 'Persian', ur: 'Urdu', pa: 'Punjabi', grc: 'Greek', sa: 'Sanskrit', zh: 'Chinese', pi: 'Pali' };
const VOICE = { ar: 'ar', fa: 'fa', ur: 'ur', pa: 'pa', grc: 'el', sa: 'hi', zh: 'zh', pi: 'hi' };
const href = (id) => `#/deep/${encodeURIComponent(id)}`;
const PAGE = 24;

/** Lane-based and dictionary notes for roots and words (public/samples/word-notes.json), loaded once. */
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

/** Text-to-speech, if the device has a voice for the language. */
function useVoice(lang) {
  const [voice, setVoice] = useState(null);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    const pick = () => {
      const want = VOICE[lang];
      setVoice(window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith(want)) || null);
    };
    pick();
    window.speechSynthesis.addEventListener?.('voiceschanged', pick);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', pick);
  }, [lang]);
  const say = useCallback((text) => {
    if (!voice) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = 0.85;
    window.speechSynthesis.speak(u);
  }, [voice]);
  return voice ? say : null;
}

const realRoot = (r) => !!r && /^[\u0600-\u06FF\s\-–/]+$/.test(r) && /[\u0600-\u06FF]/.test(r);
const glossOf = (e, notes) => notes.words[e.key]?.gloss || (e.senses[0]?.meaning || '').replace(/\s*\(Lane\)\s*$/, '').split(/[;:]/)[0].replace(/^["“]|["”]$/g, '').slice(0, 80);
const when = (i) => (i === 0 ? '10 min' : i === 1 ? '1 day' : i < 30 ? `${i} days` : `${Math.round(i / 30)} mo`);

/** Every word studied in a deep reading, for learning: a daily review, a quiz, and a dictionary to browse. */
export default function Words({ id }) {
  const { tests, deepQuestions = [], sessions, prefs, savePrefs } = useStore();
  const readings = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const entries = useMemo(() => collectWords(readings), [readings]);
  const notes = useWordNotes();
  const review = prefs.wordReview || {};
  const [lang, setLang] = useState(prefs.wordLang || 'ar');
  const [mode, setMode] = useState('home');
  const [open, setOpen] = useState(null);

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
  const grade = useCallback((e, g) => savePrefs({ wordReview: { ...(prefs.wordReview || {}), [e.key]: schedule((prefs.wordReview || {})[e.key], g) } }), [prefs.wordReview, savePrefs]);
  const pickLang = (l) => { setLang(l); setMode('home'); savePrefs({ wordLang: l }); };
  useEffect(() => { window.scrollTo(0, 0); }, [mode]);
  // Arriving from a link to one word (search, the foot of a reading): open it in its language.
  useEffect(() => {
    const e = id && entries.find((x) => x.key === id);
    if (e) { setLang(e.lang); setOpen(e); }
  }, [id, entries]);

  if (!entries.length) {
    return (
      <div className="wb2">
        <h1 className="wb2-title">Word bank</h1>
        <p className="muted">No word studies are loaded yet. Open Library and tap Update now.</p>
      </div>
    );
  }

  const total = mine.length || 1;
  const toDo = due.length + fresh.length;

  return (
    <div className="wb2">
      {mode === 'home' && (
        <>
          <h1 className="wb2-title">Word bank</h1>
          <div className="wb2-langs" role="tablist">
            {langs.map(([l, n]) => (
              <button key={l} role="tab" aria-selected={l === lang} className={`wb2-lang ${l === lang ? 'on' : ''}`} onClick={() => pickLang(l)}>
                {LANGS[l] || l}<span>{n}</span>
              </button>
            ))}
          </div>

          <section className="wb2-today">
            <Ring value={(counts.known + counts.learning * 0.5) / total} color="var(--accent)" size={84} stroke={7}>
              <b>{Math.round((100 * counts.known) / total)}%</b><small>known</small>
            </Ring>
            <div className="wb2-today-text">
              <div className="wb2-today-big">{toDo ? `${toDo} to review today` : 'All caught up'}</div>
              <div className="wb2-bar" aria-hidden="true">
                <i className="k" style={{ width: `${(100 * counts.known) / total}%` }} />
                <i className="l" style={{ width: `${(100 * counts.learning) / total}%` }} />
              </div>
              <div className="wb2-legend"><span className="k">{counts.known} known</span><span className="l">{counts.learning} learning</span><span>{counts.new} new</span></div>
            </div>
          </section>

          <div className="wb2-modes">
            <button className="wb2-mode primary" disabled={!toDo} onClick={() => setMode('cards')}>
              <Layers size={22} /><span><b>Flashcards</b><small>{toDo ? `${due.length} due · ${fresh.length} new` : 'Nothing due'}</small></span><ChevronRight size={18} />
            </button>
            <button className="wb2-mode" disabled={mine.length < 4} onClick={() => setMode('quiz')}>
              <ListChecks size={22} /><span><b>Quick quiz</b><small>Ten words, four choices each</small></span><ChevronRight size={18} />
            </button>
            <button className="wb2-mode" onClick={() => setMode('browse')}>
              <BookOpen size={22} /><span><b>Browse the dictionary</b><small>{groupByRoot(mine).filter((g) => g.rootKey && realRoot(g.root)).length ? 'By root, with the history of each word' : 'Every word, with its history'}</small></span><ChevronRight size={18} />
            </button>
          </div>
        </>
      )}

      {mode === 'cards' && <Cards key={lang} lang={lang} due={due} fresh={fresh} grade={grade} notes={notes} review={review} onDone={() => setMode('home')} onOpen={setOpen} />}
      {mode === 'quiz' && <Quiz key={lang} lang={lang} pool={mine} grade={grade} notes={notes} onDone={() => setMode('home')} onOpen={setOpen} />}
      {mode === 'browse' && <Browse lang={lang} entries={mine} review={review} notes={notes} onBack={() => setMode('home')} onOpen={setOpen} />}

      {open && <WordSheet e={open} lang={lang} notes={notes} st={stage(review[open.key])} grade={grade} onClose={() => setOpen(null)} />}
    </div>
  );
}

function TopBar({ label, i, n, onBack }) {
  return (
    <div className="wb2-top">
      <button className="wb2-x" onClick={onBack} aria-label="Close"><X size={20} /></button>
      <div className="wb2-progress"><i style={{ width: `${n ? (100 * i) / n : 0}%` }} /></div>
      <span className="wb2-count">{label}</span>
    </div>
  );
}

function Listen({ lang, text, big }) {
  const say = useVoice(lang);
  if (!say) return null;
  return <button className={`wb2-listen ${big ? 'big' : ''}`} onClick={(ev) => { ev.stopPropagation(); say(text); }} aria-label="Listen"><Volume2 size={big ? 22 : 18} /></button>;
}

/** Spaced-repetition flashcards: tap to flip, then grade; swipe right for Good, left for Again. */
function Cards({ lang, due, fresh, grade, notes, review, onDone, onOpen }) {
  const [queue] = useState(() => [...due, ...fresh]);
  const [again, setAgain] = useState([]);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [tally, setTally] = useState({ again: 0, good: 0, easy: 0 });
  const drag = useRef(null);
  const card = useRef(null);
  const all = [...queue, ...again];
  const e = all[i];

  const next = useCallback((g) => {
    if (!e) return;
    grade(e, g);
    setTally((t) => ({ ...t, [g]: t[g] + 1 }));
    if (g === 'again') setAgain((a) => [...a, e]);
    setFlip(false);
    setI((x) => x + 1);
  }, [e, grade]);

  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); setFlip((f) => !f); }
      else if (flip && ev.key === '1') next('again');
      else if (flip && ev.key === '2') next('good');
      else if (flip && ev.key === '3') next('easy');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flip, next]);

  if (!e) return <Done tally={tally} onDone={onDone} />;
  const n = notes.words[e.key];
  const r = notes.roots[e.rootKey];
  const st = review[e.key];
  const start = (ev) => { drag.current = { x: ev.touches[0].clientX, dx: 0 }; };
  const move = (ev) => {
    if (!drag.current || !flip) return;
    drag.current.dx = ev.touches[0].clientX - drag.current.x;
    if (card.current) card.current.style.transform = `translateX(${drag.current.dx}px) rotate(${drag.current.dx / 30}deg)`;
  };
  const end = () => {
    const dx = drag.current?.dx || 0; drag.current = null;
    if (card.current) card.current.style.transform = '';
    if (flip && dx > 90) next('good');
    else if (flip && dx < -90) next('again');
  };

  return (
    <div className="wb2-session">
      <TopBar label={`${Math.min(i + 1, all.length)} / ${all.length}`} i={i} n={all.length} onBack={onDone} />
      <div className={`wb2-card ${flip ? 'flipped' : ''}`} ref={card} onClick={() => setFlip((f) => !f)} onTouchStart={start} onTouchMove={move} onTouchEnd={end} role="button" tabIndex={0} aria-label={flip ? 'Answer shown' : 'Tap to show the meaning'}>
        <div className="wb2-face front">
          <span className="wb2-tag">{i < due.length ? 'Review' : i < queue.length ? 'New word' : 'Again'}</span>
          <div className="wb2-word" lang={lang} dir={dirOf(lang)}>{e.ar}</div>
          <Listen lang={lang} text={e.ar} big />
          {realRoot(e.root) && <div className="wb2-root">root <bdi lang={lang} dir={dirOf(lang)}>{e.root}</bdi></div>}
          <div className="wb2-hint">Tap to see the meaning</div>
        </div>
        <div className="wb2-face back">
          <div className="wb2-word sm" lang={lang} dir={dirOf(lang)}>{e.ar}</div>
          {e.tr && <div className="wb2-tr">{e.tr}</div>}
          <div className="wb2-gloss">{glossOf(e, notes)}</div>
          {n?.form && <div className="wb2-form">{n.form}</div>}
          {n?.note && <p className="wb2-note"><WithArabic text={n.note} /></p>}
          {!n?.note && r?.first && <p className="wb2-note"><WithArabic text={r.first} /></p>}
          <button className="wb2-more" onClick={(ev) => { ev.stopPropagation(); onOpen(e); }}>Root, related words, history <ChevronRight size={16} /></button>
        </div>
      </div>
      {flip ? (
        <div className="wb2-grades">
          {['again', 'good', 'easy'].map((g) => (
            <button key={g} className={`wb2-grade ${g}`} onClick={() => next(g)}>
              <b>{g === 'again' ? 'Again' : g === 'good' ? 'Good' : 'Easy'}</b><small>{when(schedule(st, g).i)}</small>
            </button>
          ))}
        </div>
      ) : (
        <button className="wb2-show" onClick={() => setFlip(true)}>Show meaning</button>
      )}
    </div>
  );
}

function Done({ tally, onDone, score }) {
  return (
    <section className="wb2-done">
      <div className="wb2-done-mark"><Check size={36} /></div>
      <h2>{score != null ? `${score.right} of ${score.total} right` : 'Session complete'}</h2>
      {tally && <p className="muted">{tally.good + tally.easy} remembered · {tally.again} to see again</p>}
      <button className="wb2-show" onClick={onDone}>Back to the word bank</button>
    </section>
  );
}

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Ten multiple-choice questions, alternating word-to-meaning and meaning-to-word. */
function Quiz({ lang, pool, grade, notes, onDone, onOpen }) {
  const [qs] = useState(() => shuffle(pool).slice(0, 10).map((e, k) => {
    const g = glossOf(e, notes);
    const others = shuffle(pool.filter((x) => x.key !== e.key && glossOf(x, notes) !== g)).slice(0, 3);
    return { e, reverse: k % 2 === 1, options: shuffle([e, ...others]) };
  }));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [right, setRight] = useState(0);
  const q = qs[i];
  if (!q) return <Done score={{ right, total: qs.length }} onDone={onDone} />;
  const choose = (o) => {
    if (pick) return;
    setPick(o.key);
    const ok = o.key === q.e.key;
    if (ok) setRight((r) => r + 1);
    grade(q.e, ok ? 'good' : 'again');
    if (navigator.vibrate) navigator.vibrate(ok ? 8 : [20, 40, 20]);
  };
  return (
    <div className="wb2-session">
      <TopBar label={`${i + 1} / ${qs.length}`} i={i} n={qs.length} onBack={onDone} />
      <div className="wb2-q">
        <span className="wb2-tag">{q.reverse ? 'Which word means' : 'What does this mean?'}</span>
        {q.reverse
          ? <div className="wb2-gloss big">{glossOf(q.e, notes)}</div>
          : <><div className="wb2-word" lang={lang} dir={dirOf(lang)}>{q.e.ar}</div><Listen lang={lang} text={q.e.ar} big /></>}
      </div>
      <div className="wb2-opts">
        {q.options.map((o) => {
          const cls = pick ? (o.key === q.e.key ? 'right' : o.key === pick ? 'wrong' : 'dim') : '';
          return (
            <button key={o.key} className={`wb2-opt ${cls}`} onClick={() => choose(o)}>
              {q.reverse ? <span lang={lang} dir={dirOf(lang)} className="wb2-opt-ar">{o.ar}</span> : glossOf(o, notes)}
            </button>
          );
        })}
      </div>
      {pick && (
        <div className="wb2-after">
          <button className="ghost" onClick={() => onOpen(q.e)}>About this word</button>
          <button className="wb2-show" onClick={() => { setPick(null); setI(i + 1); }}>{i + 1 < qs.length ? 'Next' : 'See results'}</button>
        </div>
      )}
    </div>
  );
}

/** The dictionary: search, filter by stage, roots as compact rows that open; words open a detail sheet. */
function Browse({ lang, entries, review, notes, onBack, onOpen }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [openRoot, setOpenRoot] = useState(null);
  const [n, setN] = useState(PAGE);
  const more = useRef(null);
  const list = useMemo(() => entries.filter((e) => matches(e, q) && (f === 'all' || stage(review[e.key]) === f)), [entries, q, f, review]);
  const groups = useMemo(() => {
    const g = groupByRoot(list);
    const rooted = g.filter((x) => x.rootKey && realRoot(x.root));
    const loose = g.filter((x) => !x.rootKey || !realRoot(x.root)).flatMap((x) => x.entries);
    return [...rooted, ...loose.map((e) => ({ rootKey: `w:${e.key}`, single: e, entries: [e] }))];
  }, [list]);
  useEffect(() => { setN(PAGE); }, [q, f, lang]);
  useEffect(() => {
    const el = more.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((xs) => { if (xs[0].isIntersecting) setN((k) => k + PAGE); }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [groups.length, n]);

  return (
    <div className="wb2-browse">
      <div className="wb2-browse-head">
        <button className="wb2-x" onClick={onBack} aria-label="Back"><X size={20} /></button>
        <label className="wb2-search"><Search size={16} /><input type="search" placeholder="Search words, roots, meanings" value={q} onChange={(ev) => setQ(ev.target.value)} /></label>
      </div>
      <div className="wb2-filters">
        {['all', 'new', 'learning', 'known'].map((x) => (
          <button key={x} className={`wb2-chip ${f === x ? 'on' : ''}`} onClick={() => setF(x)}>{x === 'all' ? `All ${list.length}` : x[0].toUpperCase() + x.slice(1)}</button>
        ))}
      </div>
      {!groups.length && <p className="muted">No words match.</p>}
      <ul className="wb2-list">
        {groups.slice(0, n).map((g) => {
          if (g.single) return <WordRow key={g.rootKey} e={g.single} lang={lang} notes={notes} st={stage(review[g.single.key])} onOpen={onOpen} />;
          const r = notes.roots[g.rootKey];
          const isOpen = openRoot === g.rootKey;
          return (
            <li key={g.rootKey} className={`wb2-rootrow ${isOpen ? 'open' : ''}`}>
              <button className="wb2-rootbtn" onClick={() => setOpenRoot(isOpen ? null : g.rootKey)} aria-expanded={isOpen}>
                <bdi className="wb2-rootletters" lang={lang} dir={dirOf(lang)}>{g.root}</bdi>
                <span className="wb2-rootfirst">{r?.first ? r.first.replace(/"[^"]*"/g, (m) => m).slice(0, 90) + (r.first.length > 90 ? '…' : '') : g.entries.map((e) => e.ar).join(' · ')}</span>
                <span className="wb2-rootn">{g.entries.length}</span>
              </button>
              {isOpen && (
                <div className="wb2-rootbody">
                  {r?.first && <p className="wb2-note"><WithArabic text={r.first} /></p>}
                  <ul className="wb2-list inner">
                    {g.entries.map((e) => <WordRow key={e.key} e={e} lang={lang} notes={notes} st={stage(review[e.key])} onOpen={onOpen} />)}
                  </ul>
                  {r?.family?.length > 0 && (
                    <div className="wb2-sec"><h4>From the same root</h4>
                      {r.family.map((x, k) => <div key={k} className="wb2-fam"><span lang={lang} dir={dirOf(lang)}>{x.ar}</span> <i>{x.tr}</i><div><WithArabic text={x.text} /></div></div>)}
                    </div>
                  )}
                  {r?.history && <div className="wb2-sec"><h4>History</h4><p><WithArabic text={r.history} /></p></div>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {n < groups.length && <div ref={more} className="wb2-more-sentinel">Loading more…</div>}
    </div>
  );
}

function WordRow({ e, lang, notes, st, onOpen }) {
  return (
    <li>
      <button className="wb2-wordrow" onClick={() => onOpen(e)}>
        <span className={`wb2-dot ${st}`} aria-label={st} />
        <span className="wb2-wr-ar" lang={lang} dir={dirOf(lang)}>{e.ar}</span>
        <span className="wb2-wr-main"><span className="wb2-wr-tr">{e.tr}</span><span className="wb2-wr-gloss">{glossOf(e, notes)}</span></span>
        <ChevronRight size={16} className="muted" />
      </button>
    </li>
  );
}

/** Everything about one word, in a bottom sheet. */
function WordSheet({ e, lang, notes, st, grade, onClose }) {
  const n = notes.words[e.key];
  const r = notes.roots[e.rootKey];
  return (
    <Sheet title={LANGS[lang] || 'Word'} onClose={onClose}>
      <div className="wb2-sheet">
        <div className="wb2-sheet-head">
          <span className="wb2-word md" lang={lang} dir={dirOf(lang)}>{e.ar}</span>
          <Listen lang={lang} text={e.ar} />
        </div>
        {e.tr && <div className="wb2-tr">{e.tr}</div>}
        <div className="wb2-gloss">{glossOf(e, notes)}</div>
        <div className="wb2-form">{[n?.form, realRoot(e.root) && `root ${e.root}`].filter(Boolean).join(' · ')}</div>
        {n?.note && <p className="wb2-note"><WithArabic text={n.note} /></p>}
        {r?.first && <div className="wb2-sec"><h4>The root</h4><p><WithArabic text={r.first} /></p></div>}
        {(n?.family?.length > 0 || r?.family?.length > 0) && (
          <div className="wb2-sec"><h4>Related words</h4>
            {(n?.family || []).map((x, k) => <div key={`w${k}`} className="wb2-fam"><span lang={lang} dir={dirOf(lang)}>{x.w}</span> <i>{x.tr}</i><div><WithArabic text={x.text} /></div></div>)}
            {(r?.family || []).map((x, k) => <div key={`r${k}`} className="wb2-fam"><span lang={lang} dir={dirOf(lang)}>{x.ar}</span> <i>{x.tr}</i><div><WithArabic text={x.text} /></div></div>)}
          </div>
        )}
        {(n?.history || r?.history) && <div className="wb2-sec"><h4>History</h4>{n?.history && <p><WithArabic text={n.history} /></p>}{r?.history && <p><WithArabic text={r.history} /></p>}</div>}
        <Elsewhere k={e.key} sources={e.sources} />
        {e.senses.some((s) => s.note) && (
          <div className="wb2-sec"><h4>In the readings</h4>{e.senses.filter((s) => s.note).map((s, k) => <p key={k}><WithArabic text={s.note} /></p>)}</div>
        )}
        <div className="wb2-src">
          Studied in {e.sources.map((s, k) => <span key={s.id}>{k > 0 && (k === e.sources.length - 1 ? ' and ' : ', ')}<a href={href(s.id)}>{s.title}</a></span>)}
          {n?.source && <> · Source: {n.source}</>}
        </div>
        <div className="wb2-sheet-actions">
          {st === 'new'
            ? <button className="wb2-show" onClick={() => { grade(e, 'again'); onClose(); }}><RotateCcw size={16} /> Learn this word</button>
            : <span className={`wb2-stage ${st}`}>{st === 'known' ? 'Known' : 'Learning'}</span>}
          {st !== 'known' && <button className="ghost" onClick={() => { grade(e, 'easy'); onClose(); }}>I know this</button>}
        </div>
      </div>
    </Sheet>
  );
}

/** Readings where the idea behind a word comes up, found by meaning, beyond the ones that study it. */
function Elsewhere({ k, sources }) {
  const d = useCrossLinks();
  const own = new Set(sources.map((s) => s.id));
  const xs = (d?.w?.[k] || []).filter(([pid]) => !own.has(pid));
  if (!xs.length) return null;
  return (
    <div className="wb2-sec"><h4>Where the idea comes up</h4>
      {xs.map(([pid, sec, title, sub]) => (
        <a key={pid} className="wb2-else" href={href(pid)} onClick={(ev) => { ev.preventDefault(); goToSection(href(pid), sec); }}>
          <b>{sub}</b><span>{title.split(/:\s/)[0]}</span>
        </a>
      ))}
    </div>
  );
}
