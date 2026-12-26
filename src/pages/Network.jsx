import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Minus, Maximize2, Search, X, ChevronRight, ArrowLeft } from 'lucide-react';
import { useStore } from '../store.jsx';
import { deepReadings } from '../lib/deep.js';
import { statusOf } from '../lib/deepMap.js';
import { NODES, GROUPS } from '../data/deepMap.js';
import { layoutNetwork, networkMap } from '../lib/netLayout.js';
import PRE from '../data/netLayout.json';
import { usePanZoom, KIND, initials, ProgressOrb } from '../components/ReadingGraph.jsx';
import { Check } from 'lucide-react';

const href = (id) => `#/deep/${encodeURIComponent(id)}`;
const short = (t = '') => t.split(/:\s/)[0];
const FIELD_SHORT = { 'How domination ends': 'Liberation', 'Economic, social and political theory': 'Theory', 'Poetry and literature in Arabic': 'Arabic literature', 'Knowledge, science and reasoning': 'Knowledge & reasoning', "Modern Muslim thought and Europe's philosophers": 'Modern Muslim thought', 'Other civilisations on their own terms': 'Other civilisations', 'Colonialism and its critics': 'Colonialism', 'Classical Arab and Islamic history': 'Classical history', 'The power you live inside': 'Power now', 'The wider Muslim world': 'Muslim world', 'Art, architecture and music': 'Art and music', 'Science, medicine and the House of Wisdom': 'Science' };
const fieldName = (t = '') => FIELD_SHORT[short(t)] || short(t);
const useLayout = (map, single) => useMemo(() => layoutNetwork(map, single, PRE), [map, single]);

/** Every deep reading on one map: the paths through each field, the see-also links, and links found by meaning. */
export default function Network({ shelf }) {
  const { tests, deepQuestions = [], sessions, prefs } = useStore();
  const all = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const byId = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]);
  const group = GROUPS.find((g) => g.id === shelf);
  const map = useMemo(() => networkMap(all.map((d) => d.id), group?.id), [all, group]);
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
  // the drawing only redraws when the zoom crosses one of its two thresholds, never while panning or pinching
  const mode = pz.t.k >= FULL ? 2 : pz.t.k >= NAMES ? 1 : 0;
  // Zoomed in, only the readings on or near the screen get their full card; the rest stay dots. The window is
  // snapped to a coarse grid so small pans don't redraw anything.
  let view = '';
  if (mode === 2 && pz.ref.current) {
    const { k, x, y } = pz.t, w = pz.ref.current.clientWidth / k, h = pz.ref.current.clientHeight / k;
    const cell = 500, snap = (v) => Math.floor(v / cell) * cell;
    view = [snap(-x / k - w * 0.6), snap(-y / k - h * 0.6), snap(-x / k + w * 1.6) + cell, snap(-y / k + h * 1.6) + cell].join(',');
  }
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
        <EdgeCanvas L={L} pz={pz} color={color} read={read} sel={sel} field={field} kinds={kinds} single={group?.id} />
        <div ref={pz.stageRef} className="rg-stage">
          <Canvas L={L} map={map} color={color} read={read} sel={sel} near={near} field={field} kinds={kinds} mode={mode} view={view} label={label} onPick={onPick} single={group?.id} />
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

/**
 * The links, drawn on a canvas the size of the screen and redrawn on every frame of a pan, pinch or glide with
 * only the links that are in view. Far cheaper than an SVG the size of the whole map, which the browser would
 * have to repaint at every zoom step.
 */
function EdgeCanvas({ L, pz, color, read, sel, field, kinds, single }) {
  const ref = useRef(null);
  // everything to draw, worked out once per change of selection, filter or reading progress
  const scene = useMemo(() => {
    const { pos, links } = L;
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim() || '#26231f';
    const lines = [];
    for (const sh of L.shelves) {
      const dim = field && !sh.fields.includes(field);
      if (!single) lines.push({ x0: 0, y0: 0, cx: sh.x * 0.5, cy: sh.y * 0.5 + 40, x1: sh.x, y1: sh.y, c: ink, a: dim ? 0.08 : 0.4, w: 5 });
      for (const f of sh.fields) {
        const ov = L.nodes.find((n) => n.f === f && n.lv === 1) || L.anchor[f];
        lines.push({ x0: sh.x, y0: sh.y, cx: (sh.x + ov.x) / 2 + (ov.y - sh.y) * 0.08, cy: (sh.y + ov.y) / 2 - (ov.x - sh.x) * 0.08, x1: ov.x, y1: ov.y, c: color[f], a: dim ? 0.15 : 0.75, w: 3 });
      }
    }
    const top = [];
    for (const l of links) {
      if (!kinds[l.kind]) continue;
      const a = pos.get(l.a), b = pos.get(l.b);
      const on = sel ? l.a === sel || l.b === sel : field ? a.f === field && b.f === field : false;
      const dim = (sel || field) && !on;
      const cross = a.f !== b.f;
      const walked = read.has(l.a) && read.has(l.b);
      const dx = b.x - a.x, dy = b.y - a.y, sg = 0.14 * bend(l.a + l.b);
      const e = { x0: a.x, y0: a.y, cx: (a.x + b.x) / 2 - dy * sg, cy: (a.y + b.y) / 2 + dx * sg, x1: b.x, y1: b.y };
      e.c = cross && !on ? '#9096ab' : color[a.f];
      e.w = on ? 2.6 : walked ? 2.4 : l.kind === 'found' ? 2 : 1.5;
      e.a = on ? 1 : dim ? 0.06 : walked ? 0.9 : cross ? 0.22 : l.kind === 'path' ? 0.42 : 0.35;
      e.dash = on ? null : l.kind === 'rel' ? [5, 6] : l.kind === 'found' ? [1, 6] : null;
      (on ? top : lines).push(e);
    }
    return lines.concat(top);
  }, [L, color, read, sel, field, kinds, single]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    let base = null;
    // Drawn with a margin of half a screen on every side, at the view the gesture started from. While a pan, pinch
    // or glide is under way the drawing just moves and scales as a picture; it is redrawn once the view settles.
    const draw = (v) => {
      base = v;
      const r = pz.size(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const mw = r.width / 2, mh = r.height / 2, cw = r.width + 2 * mw, ch = r.height + 2 * mh;
      const W = Math.round(cw * dpr), H = Math.round(ch * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = `${cw}px`; cv.style.height = `${ch}px`; cv.style.left = `${-mw}px`; cv.style.top = `${-mh}px`; }
      cv.style.transform = '';
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.setTransform(dpr * v.k, 0, 0, dpr * v.k, dpr * (v.x + mw), dpr * (v.y + mh));
      ctx.lineCap = 'round';
      ctx.setLineDash([]);
      const m = 80 / v.k;
      const x0 = (-v.x - mw) / v.k - m, y0 = (-v.y - mh) / v.k - m, x1 = (r.width + mw - v.x) / v.k + m, y1 = (r.height + mh - v.y) / v.k + m;
      let c = '', a = -1, w = -1, d = '';
      for (const e of scene) {
        if (Math.max(e.x0, e.x1, e.cx) < x0 || Math.min(e.x0, e.x1, e.cx) > x1 || Math.max(e.y0, e.y1, e.cy) < y0 || Math.min(e.y0, e.y1, e.cy) > y1) continue;
        // a link keeps the same width on screen whatever the zoom
        if (e.c !== c) { ctx.strokeStyle = c = e.c; }
        if (e.a !== a) { ctx.globalAlpha = a = e.a; }
        if (e.w !== w) { ctx.lineWidth = (w = e.w) / v.k; }
        const dk = e.dash ? e.dash.join() : '';
        if (dk !== d) { ctx.setLineDash(e.dash ? e.dash.map((x) => x / v.k) : []); d = dk; }
        ctx.beginPath(); ctx.moveTo(e.x0, e.y0); ctx.quadraticCurveTo(e.cx, e.cy, e.x1, e.y1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    const shift = (v) => {
      const r = pz.size(), mw = r.width / 2, mh = r.height / 2, sc = v.k / base.k;
      cv.style.transform = `translate3d(${v.x + mw - sc * (base.x + mw)}px, ${v.y + mh - sc * (base.y + mh)}px, 0) scale(${sc})`;
    };
    return pz.follow((v, exact) => { if (exact || !base) draw(v); else shift(v); });
  }, [scene, pz.follow, pz.size]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} className="net-edges" aria-hidden="true" />;
}

const bend = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return h & 1 ? 1 : -1; };

/**
 * The drawing, in the look of the field maps: paper, curved links in each field's colour, the overview orbs,
 * theme pills, thinker avatars and work cards. Zoomed far out, everything but the orbs becomes a small dot that
 * keeps its size on screen, and each orb carries its field's name. Memoised so panning never redraws it.
 */
const FULL = 0.3;
const NAMES = 0.085; // below this zoom, fields show as orbs without names
const Canvas = memo(function Canvas({ L, map, color, read, sel, near, field, kinds, mode, view, label, onPick, single }) {
  const { nodes, pos } = L;
  const [vx0, vy0, vx1, vy1] = view ? view.split(',').map(Number) : [0, 0, 0, 0];
  const inView = (n) => n.x >= vx0 && n.x <= vx1 && n.y >= vy0 && n.y <= vy1;
  const lit = (id) => (sel ? id === sel || near?.has(id) : field ? pos.get(id).f === field : true);
  const progress = useMemo(() => {
    const p = {};
    for (const t of map.tracks) p[t.id] = t.ids.length ? t.ids.filter((x) => read.has(x)).length / t.ids.length : 0;
    return p;
  }, [map, read]);
  const tracks = useMemo(() => Object.fromEntries(map.tracks.map((t) => [t.id, t])), [map]);

  return (
    <>
      {!single && <button className="rg-node nw-root nw-mini" style={{ left: 0, top: 0, '--track': 'var(--accent)' }} onClick={() => onPick('__root')} aria-label="All readings">
        <span className="nw-root-orb"><span>{nodes.length}</span></span>
        <span className="rg-label nw-field"><span className="rg-text">All readings</span></span>
      </button>}
      {L.shelves.map((sh) => (
        <button key={sh.id} className={`rg-node nw-shelf nw-mini ${field && !sh.fields.includes(field) ? 'dim' : ''}`} style={{ left: sh.x, top: sh.y, '--track': 'var(--accent)' }} onClick={() => onPick(`__shelf:${sh.id}`)} aria-label={sh.title}>
          <span className="nw-shelf-pill">{sh.title.split(':')[0]}</span>
        </button>
      ))}
      {nodes.map((n) => {
        const kind = KIND[n.lv] || 'theme';
        const st = read.has(n.id) ? 'read' : statusOf(map, n.id, read);
        const on = lit(n.id);
        const mini = mode < 2 || (!inView(n) && n.id !== sel);
        const cls = ['rg-node', kind, st, mini && 'nw-mini', n.id === sel && 'sel', !on && 'dim', on && (sel || field) && n.id !== sel && 'kin'].filter(Boolean).join(' ');
        const style = { left: n.x, top: n.y, '--track': color[n.f] };
        if (mini) {
          return (
            <button key={n.id} className={cls} style={style} onClick={() => onPick(n.id, true)} aria-label={label(n.id)}>
              {kind === 'overview'
                ? <><ProgressOrb value={progress[n.f]} />{(single || mode >= 1) && <span className="rg-label nw-field" style={{ translate: `${n.x < L.centre.x - 300 ? 22 : n.x > L.centre.x + 300 ? -22 : 0}% 0` }}><span className="rg-text">{tracks[n.f]?.short || fieldName(tracks[n.f]?.title)}</span></span>}</>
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
