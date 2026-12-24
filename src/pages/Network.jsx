import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY } from 'd3-force';
import { Plus, Minus, Maximize2, Search, X, ChevronRight, ArrowLeft } from 'lucide-react';
import { useStore } from '../store.jsx';
import { deepReadings } from '../lib/deep.js';
import { buildMap, statusOf } from '../lib/deepMap.js';
import { TRACKS, NODES, LINKS as HAND_LINKS, GROUPS } from '../data/deepMap.js';
import { SEMANTIC_LINKS } from '../data/semanticLinks.js';
import { usePanZoom, KIND, initials, ProgressOrb } from '../components/ReadingGraph.jsx';
import { Check } from 'lucide-react';

const LINKS = [...HAND_LINKS, ...SEMANTIC_LINKS];
const FOUND = new Set(SEMANTIC_LINKS.map(([a, b]) => `${a}|${b}`));
const href = (id) => `#/deep/${encodeURIComponent(id)}`;
const short = (t = '') => t.split(/:\s/)[0];
const FIELD_SHORT = { 'How domination ends': 'Liberation', 'Economic, social and political theory': 'Theory', 'Poetry and literature in Arabic': 'Arabic literature', 'Knowledge, science and reasoning': 'Knowledge & reasoning', "Modern Muslim thought and Europe's philosophers": 'Modern Muslim thought', 'Other civilisations on their own terms': 'Other civilisations', 'Colonialism and its critics': 'Colonialism', 'Classical Arab and Islamic history': 'Classical history', 'The power you live inside': 'Power now', 'The wider Muslim world': 'Muslim world', 'Art, architecture and music': 'Art and music', 'Science, medicine and the House of Wisdom': 'Science' };
const fieldName = (t = '') => FIELD_SHORT[short(t)] || short(t);
// a fixed jitter per reading, so the map comes out the same every time
const jit = (id, k) => { let h = 2166136261 ^ k; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) / 4294967296 - 0.5) * 50; };

/** Lay the whole network out once: a force layout, each field pulled gently toward its own region. */
let layoutCache = null;
function useLayout(map, single) {
  return useMemo(() => {
    const key = map.ids.join(',') + map.edges.length + (single || '');
    if (layoutCache?.key === key) return layoutCache.v;
    const fields = map.tracks.map((t) => t.id);
    const R = 2300, GAP = 0.9;
    const place = (a, r) => ({ x: Math.cos(a) * r * 0.85, y: Math.sin(a) * r * 1.25 });
    // a tree: the root at the centre, each shelf on its own arc, its fields fanned out along that arc
    const shelfOf = Object.fromEntries(map.tracks.map((t) => [t.id, t.group || 'other']));
    const order = [...GROUPS.map((g) => g.id), 'other'].filter((g) => fields.some((f) => shelfOf[f] === g));
    const slots = fields.length + order.length * GAP;
    const angle = {}; const shelfAngles = {};
    let slot = GAP / 2;
    for (const g of order) {
      const fs = fields.filter((f) => shelfOf[f] === g);
      const as = fs.map((f, i) => { const a = ((slot + i + 0.5) / slots) * Math.PI * 2 - Math.PI / 2; angle[f] = a; return a; });
      shelfAngles[g] = (as[0] + as[as.length - 1]) / 2;
      slot += fs.length + GAP;
    }
    const anchor = Object.fromEntries(fields.map((f) => [f, place(angle[f], R)]));
    const shelves = order.map((g) => ({ id: g, title: (GROUPS.find((x) => x.id === g) || {}).short || (GROUPS.find((x) => x.id === g) || { title: 'Other' }).title, ...(single ? { x: 0, y: 0 } : place(shelfAngles[g], R * 0.66)), fields: fields.filter((f) => shelfOf[f] === g) }));
    const deg = new Map(map.ids.map((id) => [id, 0]));
    const links = [];
    for (const e of map.edges) links.push({ source: e.from, target: e.to, kind: 'path' });
    for (const id of map.ids) for (const r of map.related.get(id) || []) {
      if (id < r.other) links.push({ source: id, target: r.other, kind: FOUND.has(`${id}|${r.other}`) || FOUND.has(`${r.other}|${id}`) ? 'found' : 'rel' });
    }
    for (const l of links) { deg.set(l.source, deg.get(l.source) + 1); deg.set(l.target, deg.get(l.target) + 1); }
    // room for each node as the field maps draw it: orb, pill, avatar with name, or card
    const ROOM = { 1: 78, 2: 74, 3: 56, 4: 92 };
    const nodes = map.ids.map((id) => {
      const f = map.trackOf(id), lv = map.level.get(id) || 2;
      const r = ROOM[lv] || 60;
      return { id, f, lv, r, x: anchor[f].x + jit(id, 1), y: anchor[f].y + jit(id, 2) };
    });
    const sim = forceSimulation(nodes)
      .force('link', forceLink(links.map((l) => ({ ...l }))).id((d) => d.id).distance((l) => (l.kind === 'path' ? 150 : 260)).strength((l) => (l.kind === 'path' ? 0.3 : 0.04)))
      .force('charge', forceManyBody().strength(-300).distanceMax(900))
      .force('collide', forceCollide((d) => d.r + 6).iterations(2))
      .force('x', forceX((d) => anchor[d.f].x).strength((d) => (d.lv === 1 ? 0.9 : 0.2)))
      .force('y', forceY((d) => anchor[d.f].y).strength((d) => (d.lv === 1 ? 0.9 : 0.2)))
      .stop();
    for (let i = 0; i < 360; i++) sim.tick();
    const pos = new Map(nodes.map((n) => [n.id, n]));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of nodes) { x0 = Math.min(x0, n.x - n.r); y0 = Math.min(y0, n.y - n.r); x1 = Math.max(x1, n.x + n.r); y1 = Math.max(y1, n.y + n.r); }
    const box = { x: x0 - 260, y: y0 - 200, w: x1 - x0 + 520, h: y1 - y0 + 400 };
    const centres = Object.fromEntries(fields.map((f) => {
      const ns = nodes.filter((n) => n.f === f);
      return [f, { x: ns.reduce((s, n) => s + n.x, 0) / ns.length, y: Math.min(...ns.map((n) => n.y)) - 26 }];
    }));
    const v = { nodes, pos, shelves, anchor, links: links.map((l) => ({ a: l.source, b: l.target, kind: l.kind })), box, centres, centre: { x: box.x + box.w / 2, y: box.y + box.h / 2 } };
    layoutCache = { key, v };
    return v;
  }, [map]);
}

/** Every deep reading on one map: the paths through each field, the see-also links, and links found by meaning. */
export default function Network({ shelf }) {
  const { tests, deepQuestions = [], sessions, prefs } = useStore();
  const all = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const byId = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]);
  const group = GROUPS.find((g) => g.id === shelf);
  const map = useMemo(() => {
    if (!group) return buildMap({ tracks: TRACKS, nodes: NODES, links: LINKS }, all.map((d) => d.id));
    const tracks = TRACKS.filter((t) => t.group === group.id);
    const keep = new Set(tracks.map((t) => t.id));
    const nodes = Object.fromEntries(Object.entries(NODES).filter(([, v]) => keep.has(Array.isArray(v) ? v[0] : v)));
    return buildMap({ tracks, nodes, links: LINKS }, all.map((d) => d.id).filter((id) => nodes[id]));
  }, [all, group]);
  const marked = prefs.deepRead || {};
  const read = useMemo(() => new Set(all.filter((d) => marked[d.id] || (d.done && marked[d.id] !== false)).map((d) => d.id)), [marked, all]);
  const L = useLayout(map, group?.id);
  const pz = usePanZoom(L.box, L.centre, { readable: false, minK: 0.04, maxK: 1.6 });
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
  const select = (id) => {
    setSel(id); setFinding(false);
    if (!id) return;
    const n = L.pos.get(id);
    pz.fitBox({ x: n.x - 330, y: n.y - 200, w: 660, h: 820 }, 1);
  };
  const pickField = (f) => {
    setField(f); setSel(null);
    if (!f) { showAll(); return; }
    const ns = L.nodes.filter((n) => n.f === f);
    const x0 = Math.min(...ns.map((n) => n.x)) - 40, x1 = Math.max(...ns.map((n) => n.x)) + 40;
    const y0 = Math.min(...ns.map((n) => n.y)) - 50, y1 = Math.max(...ns.map((n) => n.y)) + 50;
    pz.fitBox({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  };
  // the whole view, with room at the edges for the field names
  const showAll = () => pz.fit(true);
  // fit again once the panel has its final size (the page settles after the first paint)
  useEffect(() => { const t = setTimeout(() => pz.fit(false), 120); return () => clearTimeout(t); }, [L]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickShelf = (g) => {
    if (pz.dragged()) return;
    const sh = L.shelves.find((x) => x.id === g); if (!sh) return;
    setField(null); setSel(null);
    const ns = L.nodes.filter((n) => sh.fields.includes(n.f)).concat([{ x: sh.x, y: sh.y }]);
    const x0 = Math.min(...ns.map((n) => n.x)) - 80, x1 = Math.max(...ns.map((n) => n.x)) + 80;
    const y0 = Math.min(...ns.map((n) => n.y)) - 80, y1 = Math.max(...ns.map((n) => n.y)) + 80;
    pz.fitBox({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  };
  const pickRef = useRef(null);
  pickRef.current = (id, mini) => {
    if (pz.dragged()) return;
    if (id === '__root') { setField(null); setSel(null); showAll(); return; }
    if (id.startsWith('__shelf:')) { if (group) pickShelf(id.slice(8)); else window.location.hash = `/network/${id.slice(8)}`; return; }
    const n = L.pos.get(id);
    if (mini && n?.lv === 1) { pickField(n.f); return; }
    select(id === sel ? null : id);
  };
  const onPick = useCallback((id, mini) => pickRef.current(id, mini), []);

  const hits = q.trim().length > 1 ? map.ids.filter((id) => `${label(id)} ${byId.get(id)?.passage.title}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  // zoom, rounded so the drawing only redraws when the scale really changes (never while panning)
  const k = Math.round(pz.t.k * 40) / 40;
  const s = sel && byId.get(sel);
  const st = sel && map.tracks.find((t) => t.id === map.trackOf(sel));

  return (
    <div className="net">
      <div className="net-top">
        <a className="net-back" href={group ? '#/network' : '#/deep'} aria-label={group ? 'Back to all readings' : 'Back to deep reading'}><ArrowLeft size={18} /></a>
        <div className="net-title"><b>{group ? group.title : 'All readings'}</b><small>{map.ids.length} readings · {map.ids.filter((x) => read.has(x)).length} read{group && <> · <a href="#/network">see all shelves</a></>}</small></div>
        <button className="net-back" onClick={() => setFinding((f) => !f)} aria-label="Find a reading">{finding ? <X size={18} /> : <Search size={18} />}</button>
      </div>
      {finding && (
        <div className="net-find">
          <input autoFocus type="search" placeholder="Find a reading" value={q} onChange={(e) => setQ(e.target.value)} />
          {hits.map((id) => <button key={id} onClick={() => select(id)}><i style={{ background: color[map.trackOf(id)] }} />{label(id)}</button>)}
        </div>
      )}
      <div className="rg net-stage-wrap" ref={pz.ref} {...pz.handlers} style={{ '--track': field ? color[field] : 'var(--accent)' }}>
        <div className={`rg-stage ${pz.glide ? 'glide' : ''}`} style={{ transform: `translate(${pz.t.x}px, ${pz.t.y}px) scale(${pz.t.k})` }}>
          <Canvas L={L} map={map} color={color} read={read} sel={sel} near={near} field={field} kinds={kinds} k={k} label={label} onPick={onPick} single={group?.id} />
        </div>
        <div className="rg-controls">
          <button onClick={pz.zoomIn} aria-label="Zoom in"><Plus size={16} /></button>
          <button onClick={pz.zoomOut} aria-label="Zoom out"><Minus size={16} /></button>
          <button onClick={() => { setSel(null); setField(null); showAll(); }} aria-label="Show everything"><Maximize2 size={15} /></button>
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

const bend = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return h & 1 ? 1 : -1; };

/**
 * The drawing, in the look of the field maps: paper, curved links in each field's colour, the overview orbs,
 * theme pills, thinker avatars and work cards. Zoomed far out, everything but the orbs becomes a small dot that
 * keeps its size on screen, and each orb carries its field's name. Memoised so panning never redraws it.
 */
const FULL = 0.3;
const NAMES = 0.085; // below this zoom, fields show as orbs without names
const Canvas = memo(function Canvas({ L, map, color, read, sel, near, field, kinds, k, label, onPick, single }) {
  const { box, nodes, links, pos } = L;
  const full = k >= FULL;
  const inv = 1 / Math.max(k, 0.04);
  const lit = (id) => (sel ? id === sel || near?.has(id) : field ? pos.get(id).f === field : true);
  const progress = useMemo(() => {
    const p = {};
    for (const t of map.tracks) p[t.id] = t.ids.length ? t.ids.filter((x) => read.has(x)).length / t.ids.length : 0;
    return p;
  }, [map, read]);
  const tracks = useMemo(() => Object.fromEntries(map.tracks.map((t) => [t.id, t])), [map]);

  return (
    <>
      <svg className="rg-edges" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true">
        {L.shelves.map((sh) => (
          <g key={sh.id} className={`nw-branch ${field && !sh.fields.includes(field) ? 'dim' : ''}`}>
            {!single && <path d={`M0,0 Q${sh.x * 0.5},${sh.y * 0.5 + 40} ${sh.x},${sh.y}`} className="nw-trunk" vectorEffect="non-scaling-stroke" />}
            {sh.fields.map((f) => {
              const ov = nodes.find((n) => n.f === f && n.lv === 1) || L.anchor[f];
              return <path key={f} d={`M${sh.x},${sh.y} Q${(sh.x + ov.x) / 2 + (ov.y - sh.y) * 0.08},${(sh.y + ov.y) / 2 - (ov.x - sh.x) * 0.08} ${ov.x},${ov.y}`} className="nw-bough" style={{ '--track': color[f] }} vectorEffect="non-scaling-stroke" />;
            })}
          </g>
        ))}
        {links.map((l) => {
          if (!kinds[l.kind]) return null;
          const a = pos.get(l.a), b = pos.get(l.b);
          const on = sel ? l.a === sel || l.b === sel : field ? a.f === field && b.f === field : false;
          const dim = (sel || field) && !on;
          const cross = a.f !== b.f;
          const dx = b.x - a.x, dy = b.y - a.y, s = 0.14 * bend(l.a + l.b);
          const d = `M${a.x},${a.y} Q${(a.x + b.x) / 2 - dy * s},${(a.y + b.y) / 2 + dx * s} ${b.x},${b.y}`;
          const walked = read.has(l.a) && read.has(l.b);
          const cls = ['rg-edge', 'nw-edge', l.kind, cross && 'cross', walked && 'walked', on && 'on', dim && 'dim'].filter(Boolean).join(' ');
          return <path key={`${l.a}|${l.b}`} d={d} className={cls} vectorEffect="non-scaling-stroke" style={{ '--track': cross ? '#9096ab' : color[a.f] }} />;
        })}
      </svg>
      {!single && <button className="rg-node nw-root nw-mini" style={{ left: 0, top: 0, '--inv': inv, '--track': 'var(--accent)' }} onClick={() => onPick('__root')} aria-label="All readings">
        <span className="nw-root-orb"><span>{nodes.length}</span></span>
        <span className="rg-label nw-field"><span className="rg-text">All readings</span></span>
      </button>}
      {L.shelves.map((sh) => (
        <button key={sh.id} className={`rg-node nw-shelf nw-mini ${field && !sh.fields.includes(field) ? 'dim' : ''}`} style={{ left: sh.x, top: sh.y, '--inv': inv, '--track': 'var(--accent)' }} onClick={() => onPick(`__shelf:${sh.id}`)} aria-label={sh.title}>
          <span className="nw-shelf-pill">{sh.title.split(':')[0]}</span>
        </button>
      ))}
      {nodes.map((n, i) => {
        const kind = KIND[n.lv] || 'theme';
        const st = read.has(n.id) ? 'read' : statusOf(map, n.id, read);
        const on = lit(n.id);
        const cls = ['rg-node', kind, st, !full && 'nw-mini', n.id === sel && 'sel', !on && 'dim', on && (sel || field) && n.id !== sel && 'kin'].filter(Boolean).join(' ');
        const style = { left: n.x, top: n.y, '--track': color[n.f], '--d': `${(i % 40) * 18}ms`, '--inv': inv };
        if (!full) {
          return (
            <button key={n.id} className={cls} style={style} onClick={() => onPick(n.id, true)} aria-label={label(n.id)}>
              {kind === 'overview'
                ? <><ProgressOrb value={progress[n.f]} />{(single || k >= NAMES) && <span className="rg-label nw-field" style={{ translate: `${n.x < L.centre.x - 300 ? 22 : n.x > L.centre.x + 300 ? -22 : 0}% 0` }}><span className="rg-text">{tracks[n.f]?.short || fieldName(tracks[n.f]?.title)}</span></span>}</>
                : <span className="nw-dot" />}
            </button>
          );
        }
        return (
          <button key={n.id} className={cls} style={style} onClick={() => onPick(n.id)} aria-label={label(n.id)}>
            {kind === 'overview' && <ProgressOrb value={progress[n.f]} />}
            {kind === 'thinker' && <span className="rg-avatar">{st === 'read' ? <Check size={20} strokeWidth={3} /> : initials(label(n.id))}</span>}
            <span className="rg-label">
              {kind === 'overview' && <span className="rg-kicker">{tracks[n.f]?.short || fieldName(tracks[n.f]?.title)}</span>}
              {kind === 'argument' && <span className="rg-kicker">{st === 'read' ? <><Check size={11} strokeWidth={3} /> Read</> : 'Work'}</span>}
              {kind === 'theme' && st === 'read' && <Check size={13} strokeWidth={3} className="rg-tick" />}
              <span className="rg-text">{label(n.id)}</span>
            </span>
          </button>
        );
      })}
    </>
  );
});
