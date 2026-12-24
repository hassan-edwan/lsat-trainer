import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY } from 'd3-force';
import { Plus, Minus, Maximize2, Search, X, ChevronRight, ArrowLeft } from 'lucide-react';
import { useStore } from '../store.jsx';
import { deepReadings } from '../lib/deep.js';
import { buildMap, statusOf } from '../lib/deepMap.js';
import { TRACKS, NODES, LINKS as HAND_LINKS } from '../data/deepMap.js';
import { SEMANTIC_LINKS } from '../data/semanticLinks.js';
import { usePanZoom } from '../components/ReadingGraph.jsx';

const LINKS = [...HAND_LINKS, ...SEMANTIC_LINKS];
const FOUND = new Set(SEMANTIC_LINKS.map(([a, b]) => `${a}|${b}`));
const href = (id) => `#/deep/${encodeURIComponent(id)}`;
const short = (t = '') => t.split(/:\s/)[0];
// a fixed jitter per reading, so the map comes out the same every time
const jit = (id, k) => { let h = 2166136261 ^ k; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) / 4294967296 - 0.5) * 50; };

/** Lay the whole network out once: a force layout, each field pulled gently toward its own region. */
let layoutCache = null;
function useLayout(map) {
  return useMemo(() => {
    const key = map.ids.join(',') + map.edges.length;
    if (layoutCache?.key === key) return layoutCache.v;
    const fields = map.tracks.map((t) => t.id);
    const R = 680;
    const anchor = Object.fromEntries(fields.map((f, i) => {
      const a = (i / fields.length) * Math.PI * 2 - Math.PI / 2;
      return [f, { x: Math.cos(a) * R, y: Math.sin(a) * R * 0.9 }];
    }));
    const deg = new Map(map.ids.map((id) => [id, 0]));
    const links = [];
    for (const e of map.edges) links.push({ source: e.from, target: e.to, kind: 'path' });
    for (const id of map.ids) for (const r of map.related.get(id) || []) {
      if (id < r.other) links.push({ source: id, target: r.other, kind: FOUND.has(`${id}|${r.other}`) || FOUND.has(`${r.other}|${id}`) ? 'found' : 'rel' });
    }
    for (const l of links) { deg.set(l.source, deg.get(l.source) + 1); deg.set(l.target, deg.get(l.target) + 1); }
    const nodes = map.ids.map((id) => {
      const f = map.trackOf(id), lv = map.level.get(id);
      const r = lv === 1 ? 16 : 4 + Math.sqrt(deg.get(id)) * 1.5;
      return { id, f, lv, r, x: anchor[f].x + jit(id, 1), y: anchor[f].y + jit(id, 2) };
    });
    const sim = forceSimulation(nodes)
      .force('link', forceLink(links.map((l) => ({ ...l }))).id((d) => d.id).distance((l) => (l.kind === 'path' ? 38 : 70)).strength((l) => (l.kind === 'path' ? 0.35 : 0.06)))
      .force('charge', forceManyBody().strength(-70).distanceMax(400))
      .force('collide', forceCollide((d) => d.r + 3))
      .force('x', forceX((d) => anchor[d.f].x).strength(0.1))
      .force('y', forceY((d) => anchor[d.f].y).strength(0.1))
      .stop();
    for (let i = 0; i < 360; i++) sim.tick();
    const pos = new Map(nodes.map((n) => [n.id, n]));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of nodes) { x0 = Math.min(x0, n.x - n.r); y0 = Math.min(y0, n.y - n.r); x1 = Math.max(x1, n.x + n.r); y1 = Math.max(y1, n.y + n.r); }
    const box = { x: x0 - 60, y: y0 - 60, w: x1 - x0 + 120, h: y1 - y0 + 120 };
    const centres = Object.fromEntries(fields.map((f) => {
      const ns = nodes.filter((n) => n.f === f);
      return [f, { x: ns.reduce((s, n) => s + n.x, 0) / ns.length, y: Math.min(...ns.map((n) => n.y)) - 26 }];
    }));
    const v = { nodes, pos, links: links.map((l) => ({ a: l.source, b: l.target, kind: l.kind })), box, centres, centre: { x: box.x + box.w / 2, y: box.y + box.h / 2 } };
    layoutCache = { key, v };
    return v;
  }, [map]);
}

/** Every deep reading on one map: the paths through each field, the see-also links, and links found by meaning. */
export default function Network() {
  const { tests, deepQuestions = [], sessions, prefs } = useStore();
  const all = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const byId = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]);
  const map = useMemo(() => buildMap({ tracks: TRACKS, nodes: NODES, links: LINKS }, all.map((d) => d.id)), [all]);
  const marked = prefs.deepRead || {};
  const read = useMemo(() => new Set(all.filter((d) => marked[d.id] || (d.done && marked[d.id] !== false)).map((d) => d.id)), [marked, all]);
  const L = useLayout(map);
  const pz = usePanZoom(L.box, L.centre, { readable: false, minK: 0.12, maxK: 3 });
  const [sel, setSel] = useState(null);
  const [field, setField] = useState(null);
  const [kinds, setKinds] = useState({ path: true, rel: true, found: true });
  const [q, setQ] = useState('');
  const [finding, setFinding] = useState(false);

  const color = useMemo(() => Object.fromEntries(map.tracks.map((t) => [t.id, t.color])), [map]);
  const label = useCallback((id) => (NODES[id] && NODES[id][2]) || short(byId.get(id)?.passage.title), [byId]);
  const near = useMemo(() => {
    if (!sel) return null;
    const s = new Map();
    for (const l of L.links) {
      if (!kinds[l.kind]) continue;
      if (l.a === sel) s.set(l.b, l.kind);
      if (l.b === sel) s.set(l.a, l.kind);
    }
    return s;
  }, [sel, L, kinds]);
  const select = (id) => { setSel(id); setFinding(false); if (id) pz.focusOn(L.pos.get(id)); };
  const pickRef = useRef(null);
  pickRef.current = (id) => { if (!pz.dragged()) select(id === sel ? null : id); };
  const onPick = useCallback((id) => pickRef.current(id), []);

  const hits = q.trim().length > 1 ? map.ids.filter((id) => `${label(id)} ${byId.get(id)?.passage.title}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  const zoomed = pz.t.k > 0.9;
  const s = sel && byId.get(sel);
  const st = sel && map.tracks.find((t) => t.id === map.trackOf(sel));

  return (
    <div className="net">
      <div className="net-top">
        <a className="net-back" href="#/deep" aria-label="Back to deep reading"><ArrowLeft size={18} /></a>
        <div className="net-title"><b>All readings</b><small>{map.ids.length} readings · {L.links.length} links · {read.size} read</small></div>
        <button className="net-back" onClick={() => setFinding((f) => !f)} aria-label="Find a reading">{finding ? <X size={18} /> : <Search size={18} />}</button>
      </div>
      {finding && (
        <div className="net-find">
          <input autoFocus type="search" placeholder="Find a reading" value={q} onChange={(e) => setQ(e.target.value)} />
          {hits.map((id) => <button key={id} onClick={() => select(id)}><i style={{ background: color[map.trackOf(id)] }} />{label(id)}</button>)}
        </div>
      )}
      <div className="net-fields">
        {map.tracks.map((t) => (
          <button key={t.id} className={`net-chip ${field === t.id ? 'on' : ''}`} style={{ '--c': t.color }} onClick={() => { setField(field === t.id ? null : t.id); setSel(null); }}>
            <i />{short(t.title)}
          </button>
        ))}
      </div>

      <div className="net-stage-wrap" ref={pz.ref} {...pz.handlers}>
        <div className={`rg-stage ${pz.glide ? 'glide' : ''}`} style={{ transform: `translate(${pz.t.x}px, ${pz.t.y}px) scale(${pz.t.k})` }}>
          <Canvas L={L} color={color} read={read} sel={sel} near={near} field={field} kinds={kinds} zoomed={zoomed} label={label} titles={map.tracks} onPick={onPick} />
        </div>
        <div className="rg-controls">
          <button onClick={pz.zoomIn} aria-label="Zoom in"><Plus size={16} /></button>
          <button onClick={pz.zoomOut} aria-label="Zoom out"><Minus size={16} /></button>
          <button onClick={() => { setSel(null); setField(null); pz.fit(true); }} aria-label="Show everything"><Maximize2 size={15} /></button>
        </div>
        <div className="net-key">
          {[['path', 'Paths'], ['rel', 'See also'], ['found', 'Found by meaning']].map(([k, t]) => (
            <button key={k} className={`net-key-item ${k} ${kinds[k] ? 'on' : ''}`} onClick={() => setKinds((x) => ({ ...x, [k]: !x[k] }))}><i />{t}</button>
          ))}
        </div>
      </div>

      {s && (
        <section className="net-card" style={{ '--c': st?.color }}>
          <button className="net-card-x" onClick={() => setSel(null)} aria-label="Close"><X size={18} /></button>
          <span className="net-card-field">{st?.title}{read.has(sel) ? ' · read' : statusOf(map, sel, read) === 'next' ? ' · ready to read' : ''}</span>
          <h2>{s.passage.title}</h2>
          <a className="net-open" href={href(sel)}>Open the reading · {s.minutes} min <ChevronRight size={16} /></a>
          {near?.size > 0 && (
            <div className="net-near">
              <h3>Connected to {near.size}</h3>
              {[...near].map(([id, kind]) => (
                <button key={id} onClick={() => select(id)}>
                  <i style={{ background: color[map.trackOf(id)] }} />
                  <span>{label(id)}</span>
                  <small>{kind === 'path' ? 'path' : kind === 'found' ? 'by meaning' : 'see also'}</small>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** The drawing itself; memoised so panning doesn't redraw a thousand paths. */
const Canvas = memo(function Canvas({ L, color, read, sel, near, field, kinds, zoomed, label, titles, onPick }) {
  const { box, nodes, links, pos, centres } = L;
  const lit = (id) => (sel ? id === sel || near?.has(id) : field ? pos.get(id).f === field : true);
  return (
    <svg className="net-svg" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}>
      <g>
        {links.map((l) => {
          if (!kinds[l.kind]) return null;
          const a = pos.get(l.a), b = pos.get(l.b);
          const on = sel ? l.a === sel || l.b === sel : field ? a.f === field && b.f === field : false;
          const dim = (sel || field) && !on;
          const c = a.f === b.f ? color[a.f] : '#8b8fa3';
          return <line key={`${l.a}|${l.b}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`net-edge ${l.kind} ${on ? 'on' : ''} ${dim ? 'dim' : ''}`} stroke={c} />;
        })}
      </g>
      {!sel && titles.map((t) => centres[t.id] && (
        <text key={t.id} x={centres[t.id].x} y={centres[t.id].y} className={`net-field-label ${field && field !== t.id ? 'dim' : ''}`} fill={t.color} textAnchor="middle">{t.title.split(/:\s/)[0]}</text>
      ))}
      {nodes.map((n) => {
        const on = lit(n.id);
        return (
          <g key={n.id} className={`net-node ${on ? '' : 'dim'} ${n.id === sel ? 'sel' : ''}`} transform={`translate(${n.x},${n.y})`} onClick={() => onPick(n.id)}>
            <circle r={n.r + 10} className="net-hit" />
            <circle r={n.r} fill={read.has(n.id) ? color[n.f] : 'var(--surface)'} stroke={color[n.f]} strokeWidth={n.lv === 1 ? 4 : 2.2} />
            {(n.lv === 1 || (sel && on) || (zoomed && on) || (field && on && n.r > 7)) && (
              <text y={n.r + 13} textAnchor="middle" className={`net-label ${n.lv === 1 ? 'hub' : ''}`}>{label(n.id)}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
});
