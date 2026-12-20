import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { navigate } from '../lib/nav.js';
import { deepReadings, startDeepQuestions } from '../lib/deep.js';
import { buildMap, statusOf, readNext } from '../lib/deepMap.js';
import { TRACKS, NODES, LINKS } from '../data/deepMap.js';
import { INTERESTS } from '../lib/taxonomy.js';
import { PageHeader } from '../components/Layout.jsx';

const VIEW_KEY = 'deep-view';
const loadView = () => { try { return localStorage.getItem(VIEW_KEY) || 'paths'; } catch { return 'paths'; } };
const keepView = (v) => { try { localStorage.setItem(VIEW_KEY, v); } catch { /* private mode */ } };
const href = (id) => `#/deep/${encodeURIComponent(id)}`;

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

  return <MapPage all={all} map={map} byId={byId} read={read} />;
}

function MapPage({ all, map, byId, read }) {
  const [view, setView] = useState(loadView);
  const choose = (v) => { setView(v); keepView(v); };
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

      <div className="dm-toolbar">
        <div className="segmented" role="tablist" aria-label="View">
          <button role="tab" aria-selected={view === 'paths'} className={view === 'paths' ? 'active' : ''} onClick={() => choose('paths')}>Paths</button>
          <button role="tab" aria-selected={view === 'map'} className={view === 'map' ? 'active' : ''} onClick={() => choose('map')}>Map</button>
        </div>
        <Legend />
      </div>

      {view === 'map' ? <Network map={map} byId={byId} read={read} /> : <Paths map={map} byId={byId} read={read} />}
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
      <div className="small-text muted">{d.minutes} min{x.start ? ' · a starting point' : ''}</div>
    </a>
  );
}

function Legend() {
  return (
    <div className="dm-legend small-text muted">
      <span><i className="dm-dot read" /> Read</span>
      <span><i className="dm-dot next" /> Ready</span>
      <span><i className="dm-dot later" /> Later</span>
    </div>
  );
}

/** Each track as a path from its starting point inward, with links from other tracks named. */
function Paths({ map, byId, read }) {
  return (
    <div className="dm-tracks">
      {map.tracks.map((t) => {
        const base = Math.min(...t.ids.map((x) => map.depth.get(x)));
        const done = t.ids.filter((x) => read.has(x)).length;
        return (
          <section key={t.id} className="dm-track" style={{ '--track': t.color }}>
            <header className="dm-track-head">
              <h2>{t.title}</h2>
              <span className="small-text muted">{done}/{t.ids.length}</span>
            </header>
            {t.blurb && <p className="small-text muted dm-track-blurb">{t.blurb}</p>}
            <ol className="dm-path">
              {t.ids.map((x) => {
                const d = byId.get(x);
                const st = statusOf(map, x, read);
                const ps = map.parents.get(x);
                return (
                  <li key={x} className={`dm-step ${st}`} style={{ '--indent': Math.min(3, map.depth.get(x) - base) }}>
                    <i className={`dm-dot ${st}`} aria-label={st} />
                    <a href={href(x)} className="dm-step-link">
                      <span className="dm-step-title">{d.passage.title}</span>
                      <span className="small-text muted"> · {d.minutes} min</span>
                    </a>
                    {ps.length > 0 && (
                      <div className="dm-after small-text muted">
                        After {ps.map((e, i) => {
                          const pt = trackOf(map, e.from);
                          return (
                            <span key={e.from}>
                              {i > 0 && (i === ps.length - 1 ? ' or ' : ', ')}
                              <a href={href(e.from)} className={read.has(e.from) ? 'dm-after-read' : ''} style={{ '--track': pt.color }}>{byId.get(e.from)?.passage.title}</a>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** The whole map: columns by depth, a band per track, curved links. Scrolls sideways on a phone. */
function Network({ map, byId, read }) {
  const W = 196, H = 54, GX = 70, GY = 14, PAD = 12;
  const layout = useMemo(() => {
    const pos = new Map();
    let y = PAD;
    const bands = [];
    for (const t of map.tracks) {
      const cols = new Map();
      for (const x of t.ids) { const c = map.depth.get(x); cols.set(c, [...(cols.get(c) || []), x]); }
      const rows = Math.max(...[...cols.values()].map((v) => v.length));
      for (const [c, xs] of cols) xs.forEach((x, i) => pos.set(x, { x: PAD + c * (W + GX), y: y + i * (H + GY) }));
      const h = rows * (H + GY) - GY;
      bands.push({ t, y, h });
      y += h + GY * 2.5;
    }
    return { pos, bands, width: PAD * 2 + (map.maxDepth + 1) * (W + GX) - GX, height: y };
  }, [map]);

  const lines = (title) => {
    const words = title.replace(/:.*$/, '').split(' ');
    const out = [''];
    for (const w of words) {
      if ((out[out.length - 1] + ' ' + w).trim().length > 24 && out.length < 2) out.push(w);
      else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim();
    }
    if (out[1] && out[1].length > 26) out[1] = `${out[1].slice(0, 25)}…`;
    return out;
  };

  return (
    <div className="dm-network-wrap">
      <svg className="dm-network" width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label="Map of the deep readings">
        {layout.bands.map(({ t, y, h }) => (
          <g key={t.id}>
            <rect x={2} y={y - 6} width={layout.width - 4} height={h + 12} rx={10} className="dm-band" style={{ '--track': t.color }} />
          </g>
        ))}
        {map.edges.map((e) => {
          const a = layout.pos.get(e.from), b = layout.pos.get(e.to);
          const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, mx = (x1 + x2) / 2;
          const lit = read.has(e.from);
          return <path key={`${e.from}>${e.to}`} d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} className={`dm-edge ${lit ? 'lit' : ''}`} style={{ '--track': trackOf(map, e.from).color }} />;
        })}
        {map.ids.map((x) => {
          const p = layout.pos.get(x);
          const st = statusOf(map, x, read);
          const t = trackOf(map, x);
          const [l1, l2] = lines(byId.get(x).passage.title);
          return (
            <a key={x} href={href(x)} className={`dm-node ${st}`} style={{ '--track': t.color }}>
              <title>{byId.get(x).passage.title}</title>
              <rect x={p.x} y={p.y} width={W} height={H} rx={9} />
              <text x={p.x + 12} y={p.y + (l2 ? 22 : 31)}>{l1}</text>
              {l2 && <text x={p.x + 12} y={p.y + 40}>{l2}</text>}
            </a>
          );
        })}
      </svg>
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
        <div className="small-text dm-track-label">{t.title}{ins.length ? '' : ' · a starting point'}</div>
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
