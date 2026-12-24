import { useEffect, useMemo, useRef, useState } from 'react';
import { Search as SearchIcon, X, Sparkles, BookOpen, Languages, FileText } from 'lucide-react';
import { loadIndex, loadModel, embedQuery, rank } from '../lib/search.js';
import { dirOf } from '../components/ArabicText.jsx';

const KINDS = [
  { id: 'all', label: 'All' },
  { id: 'r', label: 'Readings', icon: BookOpen },
  { id: 'w', label: 'Words', icon: Languages },
  { id: 'p', label: 'Practice', icon: FileText },
];
const IDEAS = [
  'was the gate of ijtihad closed',
  'what makes a ruler legitimate',
  'how language shapes the way we see the world',
  'colonial schools and the mother tongue',
  'love and longing in Sufi poetry',
  'Arab nationalism after 1967',
  'reason and revelation',
  'the self in Buddhist thought',
];
const LANG_OF = { Arabic: 'ar', Persian: 'fa', Urdu: 'ur', Punjabi: 'pa', Greek: 'grc', Sanskrit: 'sa', Chinese: 'zh', Pali: 'pi' };

/** Open a reading at a section: the reader picks this up when it mounts. */
export function goToSection(href, sec) {
  if (sec) sessionStorage.setItem('deep-jump', JSON.stringify({ href, sec }));
  window.location.hash = href.slice(1);
}

/** Search across the whole site, by keyword at once and by meaning once the model has loaded. */
export default function Search() {
  const [q, setQ] = useState(() => sessionStorage.getItem('search-q') || '');
  const [kind, setKind] = useState('all');
  const [idx, setIdx] = useState(null);
  const [model, setModel] = useState(null);
  const [load, setLoad] = useState({ state: 'idle', pct: 0 });
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    input.current?.focus();
    loadIndex().then(setIdx).catch(() => setLoad({ state: 'error', pct: 0 }));
    setLoad({ state: 'loading', pct: 0 });
    const files = {};
    loadModel((p) => {
      if (p.status === 'progress' && p.total) {
        files[p.file] = [p.loaded, p.total];
        const [a, b] = Object.values(files).reduce((s, [l, t]) => [s[0] + l, s[1] + t], [0, 0]);
        setLoad({ state: 'loading', pct: Math.round((100 * a) / b) });
      }
    }).then((m) => { setModel(() => m); setLoad({ state: 'ready', pct: 100 }); }).catch(() => setLoad({ state: 'error', pct: 0 }));
  }, []);

  useEffect(() => {
    sessionStorage.setItem('search-q', q);
    if (!idx || q.trim().length < 2) { setResults([]); return undefined; }
    let live = true;
    const t = setTimeout(async () => {
      setResults(rank(idx, q, null));
      if (model) {
        setBusy(true);
        try {
          const v = await embedQuery(model, q.trim());
          if (live) setResults(rank(idx, q, v));
        } finally { if (live) setBusy(false); }
      }
    }, model ? 220 : 80);
    return () => { live = false; clearTimeout(t); };
  }, [q, idx, model]);

  const shown = useMemo(() => results.filter((r) => kind === 'all' || r.t === kind), [results, kind]);
  const counts = useMemo(() => results.reduce((c, r) => ((c[r.t] = (c[r.t] || 0) + 1), c), {}), [results]);

  return (
    <div className="sr">
      <div className="sr-bar">
        <label className="sr-field">
          <SearchIcon size={18} />
          <input ref={input} type="search" enterKeyHint="search" placeholder="Search ideas, people, words…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button className="sr-clear" onClick={() => { setQ(''); input.current?.focus(); }} aria-label="Clear"><X size={16} /></button>}
        </label>
      </div>
      <div className={`sr-status ${load.state}`}>
        <Sparkles size={13} />
        {load.state === 'ready' && (busy ? 'Searching by meaning…' : 'Searching by meaning and by keyword')}
        {load.state === 'loading' && <>Loading the meaning model{load.pct ? ` · ${load.pct}%` : ''}. Keyword results meanwhile.</>}
        {load.state === 'error' && 'Keyword search only: the meaning model could not load.'}
        {load.state === 'loading' && <i className="sr-load" style={{ width: `${load.pct}%` }} />}
      </div>

      {q.trim().length >= 2 && (
        <div className="sr-kinds">
          {KINDS.map((k) => (
            <button key={k.id} className={`wb2-chip ${kind === k.id ? 'on' : ''}`} onClick={() => setKind(k.id)}>
              {k.label}{k.id !== 'all' && counts[k.id] ? ` ${counts[k.id]}` : ''}
            </button>
          ))}
        </div>
      )}

      {q.trim().length < 2 ? (
        <section className="sr-ideas">
          <h2>Try an idea</h2>
          <div className="sr-idea-list">
            {IDEAS.map((x) => <button key={x} className="sr-idea" onClick={() => setQ(x)}>{x}</button>)}
          </div>
          <p className="muted small-text">Search looks at meaning, not just matching words: ask a question or describe an idea, and it finds the sections of the readings, the words and the practice passages that take it up.</p>
        </section>
      ) : (
        <ul className="sr-list">
          {shown.map((r) => <Result key={r.g} r={r} />)}
          {idx && !shown.length && <li className="muted">Nothing found{load.state === 'loading' ? ' by keyword yet' : ''}.</li>}
        </ul>
      )}
    </div>
  );
}

function Result({ r }) {
  if (r.t === 'w') {
    const lang = LANG_OF[r.field] || 'ar';
    return (
      <li>
        <a className="sr-item word" href={r.href}>
          <span className="sr-word" lang={lang} dir={dirOf(lang)}>{r.title}</span>
          <span className="sr-main">
            <span className="sr-kicker">{r.field} word{r.extra ? ` · ${r.extra}` : ''}</span>
            <span className="sr-title">{r.sub}</span>
          </span>
        </a>
      </li>
    );
  }
  const [main, sub] = r.title.split(/:\s(.+)/);
  return (
    <li>
      <a className="sr-item" href={r.href} onClick={(e) => { if (r.t === 'r') { e.preventDefault(); goToSection(r.href, r.sec); } }}>
        <span className="sr-kicker">{r.t === 'r' ? main : `Reading practice · ${main}`}</span>
        <span className="sr-title">{r.t === 'r' ? r.sub : (sub || main)}</span>
        <span className="sr-snip">{r.snip}…</span>
      </a>
    </li>
  );
}
