import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { navigate } from '../lib/nav.js';
import { deepReadings, startDeepQuestions } from '../lib/deep.js';
import { buildMap, statusOf, readNext } from '../lib/deepMap.js';
import { TRACKS, NODES, LINKS, LEVELS } from '../data/deepMap.js';
import { INTERESTS } from '../lib/taxonomy.js';
import { PageHeader } from '../components/Layout.jsx';
import { Check, Lock, BookOpen, X } from 'lucide-react';

const TRACK_KEY = 'deep-track';
const loadTrack = () => { try { return localStorage.getItem(TRACK_KEY); } catch { return null; } };
const keepTrack = (v) => { try { localStorage.setItem(TRACK_KEY, v); } catch { /* private mode */ } };
const splitTitle = (title = '') => { const m = title.match(/^(.+?)(: |\? )(.+)$/); return m ? [m[2] === '? ' ? `${m[1]}?` : m[1], m[3]] : [title, '']; };
const href = (id) => `#/deep/${encodeURIComponent(id)}`;
const isHub = (id) => id.startsWith('deep-hub-') && id !== 'deep-hub-islam';

/**
 * Deep reading: long essays built from one thesis or book each, arranged as a map. Each track starts broad and
 * links onward; every link says why the next reading follows. What you've read is remembered, so the map shows
 * where you are and what comes next. Untimed, and none of it counts toward the score.
 */
export default function Deep({ id }) {
  const { tests, deepQuestions = [], sessions, saveSession, prefs, savePrefs } = useStore();
  const all = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const byId = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]);
  const map = useMemo(() => buildMap({ tracks: TRACKS, nodes: NODES, links: LINKS }, all.map((d) => d.id)), [all]);
  const titles = useMemo(() => {
    const m = new Map();
    for (const t of tests) for (const s of t.sections) for (const p of s.passages || []) if (p.title) m.set(p.id, p.title);
    return m;
  }, [tests]);

  // A reading counts as read once you reach its end, or once you've finished its questions.
  const marked = prefs.deepRead || {};
  const read = useMemo(() => new Set(all.filter((d) => marked[d.id] || (d.done && marked[d.id] !== false)).map((d) => d.id)), [marked, all]);
  const markedRef = useRef(marked);
  markedRef.current = marked;
  const setRead = (rid, on) => {
    const next = { ...markedRef.current };
    next[rid] = on ? (next[rid] || new Date().toISOString()) : false;
    savePrefs({ deepRead: next });
  };
  const start = async (d) => navigate(`/session/${await startDeepQuestions(d, saveSession)}`);

  if (id) {
    const d = byId.get(decodeURIComponent(id));
    return d ? (
      <Reader d={d} map={map} byId={byId} read={read} setRead={setRead} original={titles.get(d.passage.followsUp)} start={start} />
    ) : (
      <div className="stack">
        <PageHeader title="Deep reading" />
        <section className="card"><p className="muted">That reading isn't loaded. <a href="#/deep">Back to the map</a></p></section>
      </div>
    );
  }

  return <MapPage all={all} map={map} byId={byId} read={read} setRead={setRead} />;
}

function MapPage({ all, map, byId, read, setRead }) {
  const next = useMemo(() => readNext(map, read, 3), [map, read]);
  const count = map.ids.filter((x) => read.has(x)).length;

  if (!all.length) {
    return (
      <div className="stack">
        <PageHeader title="Deep reading" />
        <section className="card"><p className="muted">No deep readings are loaded yet. Load the practice tests from the Tests tab.</p></section>
      </div>
    );
  }

  return (
    <div className="stack">
      <PageHeader
        title="Deep reading"
        subtitle="Long essays, each built on one thesis or book, arranged as a map. Every track starts broad and leads on to narrower, harder readings; each link says why it comes next."
      />
      <div className="dm-progress">
        <div className="dm-progress-bar"><span style={{ width: `${(count / map.ids.length) * 100}%` }} /></div>
        <span className="small-text muted">{count} of {map.ids.length} read</span>
      </div>

      {next.length > 0 && (
        <section className="stack">
          <h2 className="deep-shelf">{read.size ? 'Read next' : 'Start here'}</h2>
          <div className="dm-next">
            {next.map((x) => <NextCard key={x.id} x={x} d={byId.get(x.id)} map={map} byId={byId} />)}
          </div>
        </section>
      )}

      <SkillTree map={map} byId={byId} read={read} setRead={setRead} next={next} />
    </div>
  );
}

function trackOf(map, id) { return map.tracks.find((t) => t.id === map.trackOf(id)) || { title: '', color: '#888' }; }

function NextCard({ x, d, map, byId }) {
  const t = trackOf(map, x.id);
  return (
    <a className="dm-next-card" href={href(x.id)} style={{ '--track': t.color }}>
      <div className="small-text dm-track-label">{t.title}</div>
      <h3>{d.passage.title}</h3>
      <p className="small-text">
        {x.via ? <>After <i>{byId.get(x.via.from)?.passage.title}</i>: {x.via.why}</> : t.blurb}
      </p>
      <div className="small-text muted">{d.minutes} min{isHub(x.id) ? ' · the overview' : x.start ? ' · a starting point' : ''}</div>
    </a>
  );
}

/** Rows of the chosen track: by depth, with empty depths closed up and each row ordered under its parents. */
function treeLayout(map, track) {
  const levels = [...new Set(track.ids.map((x) => map.level.get(x)))].sort((a, b) => a - b);
  const rows = levels.map((l) => track.ids.filter((x) => map.level.get(x) === l));
  const xOf = new Map();
  rows.forEach((row, r) => {
    if (r > 0) {
      const bary = (x) => {
        const ps = map.parents.get(x).map((e) => xOf.get(e.from)).filter((v) => v != null);
        return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 50;
      };
      row.sort((a, b) => bary(a) - bary(b));
    }
    row.forEach((x, i) => xOf.set(x, ((i + 1) / (row.length + 1)) * 100));
  });
  const rowOf = new Map(rows.flatMap((row, r) => row.map((x) => [x, r])));
  return { rows, levels, xOf, rowOf };
}

function Ring({ value, color, size = 34 }) {
  const r = size / 2 - 3, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="st-ring" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} className="st-ring-bg" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeDasharray={`${c * value} ${c}`} className="st-ring-fg" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

function SkillTree({ map, byId, read, setRead, next }) {
  const first = next[0] ? map.trackOf(next[0].id) : map.tracks[0]?.id;
  const [tid, setTid] = useState(() => { const v = loadTrack(); return map.tracks.some((t) => t.id === v) ? v : first; });
  const [open, setOpen] = useState(null);
  const pick = (v) => { setTid(v); keepTrack(v); };
  const track = map.tracks.find((t) => t.id === tid) || map.tracks[0];
  const { rows, levels, xOf, rowOf } = useMemo(() => treeLayout(map, track), [map, track]);
  const ROW = 176, R = 30, TOP = 58, LABEL = 62;
  const height = rows.length * ROW;
  const yOf = (x) => TOP + rowOf.get(x) * ROW;
  const inTrack = new Set(track.ids);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <section className="st">
      <div className="st-tracks" role="tablist" aria-label="Tracks">
        {map.tracks.map((t) => {
          const done = t.ids.filter((x) => read.has(x)).length;
          return (
            <button key={t.id} role="tab" aria-selected={t.id === track.id} className={`st-track ${t.id === track.id ? 'active' : ''}`} style={{ '--track': t.color }} onClick={() => pick(t.id)}>
              <Ring value={done / t.ids.length} color={t.color} />
              <span className="st-track-text">
                <span className="st-track-title">{t.title}</span>
                <span className="st-track-count">{done}/{t.ids.length}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="st-board" style={{ '--track': track.color }}>
        <p className="st-blurb">{track.blurb}</p>
        <div className="st-tree" style={{ height }}>
          <svg className="st-edges" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
            {map.edges.filter((e) => inTrack.has(e.from) && inTrack.has(e.to) && rowOf.get(e.from) < rowOf.get(e.to)).map((e) => {
              const x1 = xOf.get(e.from), y1 = yOf(e.from) + R + LABEL, x2 = xOf.get(e.to), y2 = yOf(e.to) - R - 4, my = (y1 + y2) / 2;
              return <path key={`${e.from}>${e.to}`} d={`M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`} className={`st-edge ${read.has(e.from) ? 'lit' : ''}`} vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {levels.map((l, r) => <div key={l} className="st-level" style={{ top: TOP + r * ROW - R - 26 }}>{LEVELS[l]}</div>)}
          {track.ids.map((x) => {
            const st = statusOf(map, x, read);
            const [main] = splitTitle(byId.get(x).passage.title);
            const foreign = map.parents.get(x).filter((e) => !inTrack.has(e.from));
            return (
              <button key={x} className={`st-node ${st} ${isHub(x) ? 'hub' : ''}`} style={{ left: `${xOf.get(x)}%`, top: yOf(x) - R, '--n': rows[rowOf.get(x)].length }} onClick={() => setOpen(x)} aria-label={`${byId.get(x).passage.title} (${st === 'later' ? 'later' : st})`}>
                <span className="st-orb">
                  {st === 'read' ? <Check size={26} strokeWidth={3} /> : st === 'next' ? <BookOpen size={22} /> : <Lock size={18} />}
                  {foreign.length > 0 && (
                    <span className="st-foreign">{foreign.map((e) => <i key={e.from} style={{ background: trackOf(map, e.from).color }} />)}</span>
                  )}
                </span>
                <span className="st-label">{main}</span>
              </button>
            );
          })}
        </div>
        <div className="st-legend small-text muted">
          <span><i className="st-key read" /> Read</span>
          <span><i className="st-key next" /> Ready</span>
          <span><i className="st-key later" /> Later</span>
          <span><i className="st-key foreign" /> Also follows another track</span>
        </div>
      </div>

      {open && <Preview id={open} map={map} byId={byId} read={read} setRead={setRead} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Preview({ id, map, byId, read, setRead, onClose }) {
  const d = byId.get(id);
  const t = trackOf(map, id);
  const st = statusOf(map, id, read);
  const [main, sub] = splitTitle(d.passage.title);
  const ins = map.parents.get(id);
  const outs = map.children.get(id);
  const via = ins.find((e) => read.has(e.from)) || ins[0];
  const missing = ins.filter((e) => !read.has(e.from));
  return (
    <div className="st-sheet-back" onClick={onClose}>
      <div className="st-sheet" role="dialog" aria-modal="true" aria-label={d.passage.title} style={{ '--track': t.color }} onClick={(e) => e.stopPropagation()}>
        <button className="ghost st-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <div className="small-text dm-track-label">{t.title}{isHub(id) ? ' · overview' : ''}</div>
        <h2 className="st-sheet-title">{main}</h2>
        {sub && <p className="st-sheet-sub">{sub}</p>}
        <div className="st-meta small-text">
          <span className={`st-pill ${st}`}>{st === 'read' ? 'Read' : st === 'next' ? 'Ready to read' : 'Later on the path'}</span>
          <span className="muted">{d.minutes} min · {d.questions.length} questions</span>
        </div>
        <p className="st-why">{via ? via.why : t.blurb}</p>
        {st === 'later' && missing.length > 0 && (
          <p className="small-text muted">Best after {missing.map((e, i) => <span key={e.from}>{i > 0 && ' or '}<i>{splitTitle(byId.get(e.from).passage.title)[0]}</i></span>)}, though you can read it now.</p>
        )}
        {ins.length > 0 && (
          <div className="st-rel small-text"><span className="muted">Builds on</span> {ins.map((e) => <a key={e.from} href={href(e.from)} className="st-chip" style={{ '--c': trackOf(map, e.from).color }}>{read.has(e.from) ? '✓ ' : ''}{splitTitle(byId.get(e.from).passage.title)[0]}</a>)}</div>
        )}
        {outs.length > 0 && (
          <div className="st-rel small-text"><span className="muted">Opens</span> {outs.map((e) => <a key={e.to} href={href(e.to)} className="st-chip" style={{ '--c': trackOf(map, e.to).color }}>{splitTitle(byId.get(e.to).passage.title)[0]}</a>)}</div>
        )}
        <div className="st-actions">
          <a className="button primary" href={href(id)}>{st === 'read' ? 'Read again' : 'Read'}</a>
          <button className="ghost small" onClick={() => setRead(id, st !== 'read')}>{st === 'read' ? 'Mark unread' : 'Mark as read'}</button>
        </div>
      </div>
    </div>
  );
}


function Links({ title, items, byId, map, read, dir }) {
  if (!items.length) return null;
  return (
    <section className="dm-links">
      <h2>{title}</h2>
      <ul>
        {items.map((e) => {
          const other = dir === 'out' ? e.to : e.from;
          const t = trackOf(map, other);
          return (
            <li key={other} style={{ '--track': t.color }}>
              <a href={href(other)} className="dm-link-title">
                <i className={`dm-dot ${statusOf(map, other, read)}`} /> {byId.get(other)?.passage.title}
              </a>
              <span className="small-text muted"> · {t.title}</span>
              <p className="small-text">{e.why}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Reader({ d, map, byId, read, setRead, original, start }) {
  const p = d.passage;
  const end = useRef(null);
  const isRead = read.has(d.id);
  useEffect(() => { window.scrollTo(0, 0); }, [d.id]);
  // Reaching the end of the text counts as having read it.
  useEffect(() => {
    if (isRead) return undefined;
    let done = false;
    const check = () => {
      if (done || !end.current) return;
      if (end.current.getBoundingClientRect().top < window.innerHeight) { done = true; setRead(d.id, true); }
    };
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [d.id, isRead]); // eslint-disable-line react-hooks/exhaustive-deps

  const paras = (p.text || '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  const t = trackOf(map, d.id);
  const ins = map.parents.get(d.id) || [];
  const outs = map.children.get(d.id) || [];
  return (
    <article className="deep-reader" style={{ '--track': t.color }}>
      <a className="small-text deep-back" href="#/deep">← The reading map</a>
      <header className="deep-head">
        <div className="small-text dm-track-label">{t.title}{isHub(d.id) ? ' · overview' : ins.length ? '' : ' · a starting point'}</div>
        <div className="small-text muted">{(p.topics || []).slice(0, 3).map((x) => INTERESTS[x] || x).join(' · ')} · {d.minutes} min</div>
        <h1>{p.title}</h1>
        {original && <div className="small-text muted">Goes deeper on the Reading passage “{original}”</div>}
        {ins.length > 0 && (
          <div className="small-text muted dm-builds">
            Builds on {ins.map((e, i) => (
              <span key={e.from}>{i > 0 && (i === ins.length - 1 ? ' and ' : ', ')}<a href={href(e.from)}>{byId.get(e.from)?.passage.title}</a></span>
            ))}
          </div>
        )}
      </header>
      <div className="deep-body">
        {paras.map((x, i) => <p key={i} className={x.includes('\n') ? 'verse' : undefined}>{x}</p>)}
      </div>
      <div ref={end} aria-hidden="true" />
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
      <div className="deep-actions">
        {d.questions.length > 0 && (
          <button className="primary" onClick={() => start(d)}>
            {d.open ? 'Continue the questions' : d.done ? `Answer the ${d.questions.length} questions again` : `Answer the ${d.questions.length} questions`}
          </button>
        )}
        {d.done && <a className="button" href={`#/session/${d.done}`}>Review your answers</a>}
        <button className="ghost small" onClick={() => setRead(d.id, !isRead)}>{isRead ? '✓ Read · mark unread' : 'Mark as read'}</button>
        <span className="small-text muted">Untimed. Not part of your score.</span>
      </div>
      <Links title="Where this leads" items={outs} byId={byId} map={map} read={read} dir="out" />
      <Links title="Builds on" items={ins} byId={byId} map={map} read={read} dir="in" />
    </article>
  );
}
