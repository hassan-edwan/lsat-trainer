import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, Compass, Minus, Plus, Maximize2 } from 'lucide-react';
import { LEVELS } from '../data/deepMap.js';

export const KIND = { 1: 'overview', 2: 'theme', 3: 'thinker', 4: 'argument' };
// Arc length each kind of node needs on its ring, so neighbours never touch.
const SPACE = { 2: 210, 3: 165, 4: 210 };
const RING_GAP = 150;
const RING_NAME = { 2: LEVELS[2], 3: 'Thinkers & countries', 4: 'Works & arguments' };
const TAU = Math.PI * 2;

export const initials = (label = '') => {
  const words = label.replace(/^(al-|the |ibn )/i, '').split(/[\s-]+/).filter((w) => /^[A-Za-z]/.test(w));
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
};
const circMean = (as) => Math.atan2(as.reduce((s, a) => s + Math.sin(a), 0), as.reduce((s, a) => s + Math.cos(a), 0));
const norm = (a) => ((a % TAU) + TAU) % TAU;

/**
 * Lay the field out as concentric rings: the overview at the centre, then themes, thinkers and works. Each reading
 * is placed at the angle of the readings it builds on, then the ring is spaced evenly in that order, so links run as
 * short arcs outward instead of crossing the map. Deterministic: the same field always draws the same way.
 */
function useLayout(map, track, aspect) {
  return useMemo(() => {
    // Stretch the rings into ellipses that match the screen: wide on a desktop, tall on a phone.
    const sx = Math.sqrt(aspect), sy = 1 / sx;
    const place = (a, r) => ({ x: Math.cos(a) * r * sx, y: Math.sin(a) * r * sy });
    const ids = track.ids;
    const set = new Set(ids);
    const lv = (id) => map.level.get(id);
    const levels = [...new Set(ids.map(lv))].sort((a, b) => a - b);
    const pos = new Map();
    const rings = [];
    let prev = 0;
    for (const l of levels) {
      const here = ids.filter((id) => lv(id) === l);
      if (l === 1) {
        here.forEach((id, i) => pos.set(id, { id, kind: 1, a: 0, r: 0, ...place(i * 2.4, i ? 110 : 0) }));
        continue;
      }
      const r = Math.max(prev + RING_GAP, (here.length * SPACE[l]) / TAU / Math.min(sx, sy), 175);
      prev = r;
      // Keep a quiet gap at the top of each ring for its name.
      const gap = Math.min(0.55, 170 / r);
      // Angle measured from the top of the ring (0 = 12 o'clock), so sorting runs clockwise from the gap.
      const want = here.map((id, i) => {
        const ps = (map.parents.get(id) || []).map((e) => pos.get(e.from)).filter((p) => p && p.r > 0);
        return { id, d: ps.length ? norm(circMean(ps.map((p) => p.a)) + Math.PI / 2) : ((i + 0.5) / here.length) * TAU };
      });
      want.sort((x, y) => x.d - y.d);
      const step = (TAU - gap) / here.length;
      want.forEach((w, k) => {
        const a = -Math.PI / 2 + gap / 2 + step * (k + 0.5);
        pos.set(w.id, { id: w.id, kind: l, a, r, ...place(a, r) });
      });
      rings.push({ level: l, r });
    }
    const nodes = ids.map((id) => pos.get(id));
    const links = map.edges.filter((e) => set.has(e.from) && set.has(e.to)).map((e) => {
      const a = pos.get(e.from), b = pos.get(e.to);
      let c;
      if (!a.r || !b.r) c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      else c = place(circMean([a.a, b.a]), a.r === b.r ? a.r * 0.72 : (a.r + b.r) / 2);
      return { e, d: `M${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}` };
    });
    // See-also links (hand-made and found by meaning), drawn only when one end is in focus.
    const rel = [];
    for (const id of ids) for (const r of map.related?.get(id) || []) {
      if (id < r.other && set.has(r.other)) {
        const a = pos.get(id), b = pos.get(r.other);
        const c = { x: (a.x + b.x) / 2 * 0.55, y: (a.y + b.y) / 2 * 0.55 };
        rel.push({ a: id, b: r.other, d: `M${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}` });
      }
    }
    const outer = rings[rings.length - 1]?.r || 120;
    const ox = outer * sx + 120, oy = outer * sy + 90;
    const box = { x: -ox, y: -oy, w: ox * 2, h: oy * 2 };
    return { nodes, links, rel, rings, box, sx, sy, centre: nodes.find((n) => n.kind === 1) || { x: 0, y: 0 } };
  }, [map, track, aspect]);
}

/**
 * Pan and pinch-zoom for a stage, with fit-to-view and a smooth glide for programmatic moves.
 * Gestures write the transform straight to the stage element once per frame; React only hears about the new
 * view when the gesture pauses, so dragging a big map never re-renders it. Put `stageRef` on the stage element.
 */
export function usePanZoom(box, centre, { readable = true, minK = 0.25, maxK = 2.5 } = {}) {
  const ref = useRef(null);
  const stageRef = useRef(null);
  const [t, setT] = useState({ k: 1, x: 0, y: 0 });
  const glide = false;
  const cur = useRef(t);
  const pointers = useRef(new Map());
  const last = useRef(null);
  const moved = useRef(0);
  const frame = useRef(0);
  const settle = useRef(0);
  const rect = useRef(null);
  const invK = useRef(0);
  const tween = useRef(0);
  // anything else that must follow the view frame by frame (e.g. a canvas of links) registers here
  const followers = useRef(new Set());
  const follow = useCallback((fn) => { followers.current.add(fn); fn(cur.current, true); return () => followers.current.delete(fn); }, []);

  // `--inv` lets dots and labels keep their size on screen; changing it restyles every node, so mid-gesture it
  // only follows the zoom in coarse steps, and settles exactly once the gesture stops.
  const paint = (exact = true) => {
    frame.current = 0;
    const el = stageRef.current, v = cur.current;
    if (!el) return;
    el.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.k})`;
    const r = invK.current ? v.k / invK.current : 0;
    if (exact ? r !== 1 : r < 0.7 || r > 1.4) { invK.current = v.k; el.style.setProperty('--inv', String(1 / Math.max(v.k, 0.04))); }
    for (const fn of followers.current) fn(v, exact);
  };
  // a move from a gesture: draw it on the next frame, tell React once things are still
  const move = (fn) => {
    cancelAnimationFrame(tween.current); tween.current = 0;
    cur.current = fn(cur.current);
    if (!frame.current) frame.current = requestAnimationFrame(() => paint(false));
    clearTimeout(settle.current);
    settle.current = setTimeout(() => { paint(); setT(cur.current); }, 140);
  };
  // a move from a button or a fit: draw it now (with the glide) and tell React straight away
  // (the glide is a tween in script, not a CSS transition, so anything following the view glides with it)
  const jump = (v, animate) => {
    cancelAnimationFrame(tween.current); tween.current = 0;
    const from = cur.current, to = typeof v === 'function' ? v(cur.current) : v;
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduce) { cur.current = to; paint(); setT(to); return; }
    const t0 = performance.now(), D = 550;
    const ease = (u) => 1 - Math.pow(1 - u, 3);
    // zoom moves geometrically, so a big zoom doesn't rush its first half
    const step = (now) => {
      const u = Math.min(1, (now - t0) / D), e = ease(u);
      const k = from.k * Math.pow(to.k / from.k, e);
      // keep the point under the screen centre moving smoothly between the two views
      const { width, height } = size();
      const cx0 = (width / 2 - from.x) / from.k, cy0 = (height / 2 - from.y) / from.k;
      const cx1 = (width / 2 - to.x) / to.k, cy1 = (height / 2 - to.y) / to.k;
      const cx = cx0 + (cx1 - cx0) * e, cy = cy0 + (cy1 - cy0) * e;
      cur.current = u < 1 ? { k, x: width / 2 - cx * k, y: height / 2 - cy * k } : to;
      paint(u >= 1);
      if (u < 1) tween.current = requestAnimationFrame(step); else { tween.current = 0; setT(to); }
    };
    tween.current = requestAnimationFrame(step);
  };
  useLayoutEffect(() => { paint(); });
  useEffect(() => () => { cancelAnimationFrame(frame.current); cancelAnimationFrame(tween.current); clearTimeout(settle.current); }, []);

  const size = () => {
    if (!rect.current && ref.current) rect.current = ref.current.getBoundingClientRect();
    return rect.current || { width: 1, height: 1, left: 0, top: 0 };
  };
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => { rect.current = null; });
    ro.observe(el);
    const onScroll = () => { rect.current = null; };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { ro.disconnect(); window.removeEventListener('scroll', onScroll); };
  }, []);

  const fit = useCallback((animate = true) => {
    if (!ref.current) return;
    rect.current = null;
    const { width, height } = size();
    const k = Math.min(width / box.w, height / box.h, 1.1);
    if (readable && k < 0.55) {
      // On a narrow screen, don't shrink the field to unreadable size: open on the centre at a readable zoom.
      const k2 = 0.62;
      jump({ k: k2, x: width / 2 - centre.x * k2, y: height / 2 - centre.y * k2 }, animate);
      return;
    }
    jump({ k, x: (width - box.w * k) / 2 - box.x * k, y: (height - box.h * k) / 2 - box.y * k }, animate);
  }, [box, centre, readable]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => fit(false), [fit]);

  const zoomBy = (p, factor, cx, cy) => {
    const k = Math.max(minK, Math.min(maxK, p.k * factor));
    const f = k / p.k;
    return { k, x: cx - (cx - p.x) * f, y: cy - (cy - p.y) * f };
  };
  const mid = () => { const r = size(); return [r.width / 2, r.height / 2]; };
  const focusOn = useCallback((n) => {
    if (!n || !ref.current) return;
    const { width } = size(), { height } = size();
    // On a phone the preview sheet covers the lower part of the screen, so bring the reading up above it.
    const fy = width < 700 ? 0.3 : 0.5;
    jump((p) => { const k = Math.max(p.k, 0.85); return { k, x: width / 2 - n.x * k, y: height * fy - n.y * k }; }, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!e.ctrlKey && Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      const r = size();
      move((p) => zoomBy(p, Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const handlers = {
    onPointerDown: (e) => {
      if (e.target.closest('.rg-controls')) return;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      last.current = null;
      moved.current = 0;
      rect.current = null;
      cancelAnimationFrame(tween.current); tween.current = 0;
    },
    onPointerMove: (e) => {
      if (!pointers.current.has(e.pointerId)) return;
      const prev = pointers.current.get(e.pointerId);
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = [...pointers.current.values()];
      moved.current += Math.abs(e.clientX - prev.x) + Math.abs(e.clientY - prev.y);
      if (moved.current <= 6) return;
      if (!ref.current.hasPointerCapture(e.pointerId)) ref.current.setPointerCapture(e.pointerId);
      if (pts.length === 1) {
        const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
        move((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
      } else if (pts.length === 2) {
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const r = size();
        const cx = (pts[0].x + pts[1].x) / 2 - r.left, cy = (pts[0].y + pts[1].y) / 2 - r.top;
        if (last.current) { const f = d / last.current; move((p) => zoomBy(p, f, cx, cy)); }
        last.current = d;
      }
    },
    onPointerUp: (e) => { pointers.current.delete(e.pointerId); last.current = null; },
    onPointerCancel: (e) => { pointers.current.delete(e.pointerId); last.current = null; },
  };
  // Zoom to show a region of the stage, e.g. one field of the whole network.
  const fitBox = useCallback((b, pad = 0.88) => {
    if (!ref.current) return;
    const { width, height } = size();
    const k = Math.max(minK, Math.min(maxK, Math.min(width / b.w, height / b.h) * pad));
    jump({ k, x: width / 2 - (b.x + b.w / 2) * k, y: height / 2 - (b.y + b.h / 2) * k }, true);
  }, [minK, maxK]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    ref, stageRef, t, glide, fit, fitBox, focusOn, handlers, follow, size,
    dragged: () => moved.current > 6,
    zoomIn: () => { const [x, y] = mid(); jump((p) => zoomBy(p, 1.3, x, y), true); },
    zoomOut: () => { const [x, y] = mid(); jump((p) => zoomBy(p, 1 / 1.3, x, y), true); },
  };
}

export function ProgressOrb({ value }) {
  const r = 52, c = TAU * r;
  return (
    <span className="rg-orb">
      <svg className="rg-orb-ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="rg-orb-track" />
        {value > 0 && <circle cx="60" cy="60" r={r} className="rg-orb-fill" strokeDasharray={`${c * value} ${c}`} transform="rotate(-90 60 60)" />}
      </svg>
      <span className="rg-orb-core">{value >= 1 ? <Check size={30} strokeWidth={3} /> : <Compass size={32} strokeWidth={1.6} />}</span>
    </span>
  );
}

/**
 * One field of the reading map as a radial constellation. The overview sits at the centre; themes, thinkers and
 * works fan out on rings around it, each near what it builds on. Hover or tap a reading to light up its paths.
 */
export default function ReadingGraph({ map, track, read, statusOf, label, foreignColor, selected, onSelect }) {
  const [aspect, setAspect] = useState(1.3);
  const { nodes, links, rel, rings, box, sx, sy, centre } = useLayout(map, track, aspect);
  const { ref, stageRef, glide, fit, focusOn, dragged, zoomIn, zoomOut, handlers } = usePanZoom(box, centre);
  const [hover, setHover] = useState(null);
  const focus = selected || hover;
  const near = useMemo(() => {
    if (!focus) return null;
    const s = new Set([focus]);
    for (const e of map.parents.get(focus) || []) s.add(e.from);
    for (const e of map.children.get(focus) || []) s.add(e.to);
    for (const r of map.related?.get(focus) || []) s.add(r.other);
    return s;
  }, [focus, map]);
  const done = track.ids.filter((x) => read.has(x)).length;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width && height) setAspect((old) => { const v = Math.max(0.6, Math.min(1.6, width / height)); return Math.abs(v - old) > 0.08 ? v : old; });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  useEffect(() => {
    if (selected) focusOn(nodes.find((n) => n.id === selected));
  }, [selected, nodes, focusOn]);

  return (
    <div className={`rg ${focus ? 'focusing' : ''}`} ref={ref} {...handlers} style={{ '--track': track.color }}>
      <div ref={stageRef} className={`rg-stage ${glide ? 'glide' : ''}`}>
        <svg className="rg-edges" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true">
          <defs>
            <radialGradient id={`rg-halo-${track.id}`}>
              <stop offset="0%" stopColor={track.color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={track.color} stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="0" cy="0" rx={(rings[0]?.r || 200) * 1.05 * sx} ry={(rings[0]?.r || 200) * 1.05 * sy} fill={`url(#rg-halo-${track.id})`} />
          {rings.map((g) => (
            <g key={g.level} className="rg-ring">
              <ellipse cx="0" cy="0" rx={g.r * sx} ry={g.r * sy} />
              <text x="0" y={-g.r * sy} dy="0.35em" textAnchor="middle">{(RING_NAME[g.level] || '').toUpperCase()}</text>
            </g>
          ))}
          {links.map(({ e, d }) => {
            const walked = read.has(e.from) && read.has(e.to);
            const open = read.has(e.from) && !read.has(e.to);
            const on = focus && (e.from === focus || e.to === focus);
            const cls = ['rg-edge', walked && 'walked', open && 'open', on && 'on', focus && !on && 'dim'].filter(Boolean).join(' ');
            return <path key={`${e.from}>${e.to}`} d={d} className={cls} />;
          })}
          {focus && rel.filter((r) => r.a === focus || r.b === focus).map((r) => <path key={`${r.a}~${r.b}`} d={r.d} className="rg-rel" />)}
        </svg>
        {nodes.map((n, i) => {
          const st = statusOf(n.id);
          const kind = KIND[n.kind];
          const foreign = [
            ...(map.parents.get(n.id) || []).map((e) => e.from),
            ...(map.children.get(n.id) || []).map((e) => e.to),
            ...(map.related?.get(n.id) || []).map((r) => r.other),
          ].filter((x) => map.trackOf(x) !== track.id);
          const colors = [...new Set(foreign.map(foreignColor))].slice(0, 4);
          const dots = colors.length > 0 && (
            <span className="rg-foreign" title="Also connects to readings in other fields">
              {colors.map((c) => <i key={c} style={{ background: c }} />)}
            </span>
          );
          const cls = [
            'rg-node', kind, st,
            selected === n.id && 'sel',
            near && !near.has(n.id) && 'dim',
            near && near.has(n.id) && focus !== n.id && 'kin',
          ].filter(Boolean).join(' ');
          return (
            <button
              key={n.id}
              className={cls}
              style={{ left: n.x, top: n.y, '--d': `${n.kind * 90 + (i % 12) * 22}ms` }}
              onClick={() => { if (!dragged()) onSelect(n.id); }}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHover(n.id); }}
              onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHover(null); }}
              aria-label={`${label(n.id)}: ${st === 'read' ? 'read' : st === 'next' ? 'ready to read' : 'later on the path'}`}
              aria-pressed={selected === n.id}
            >
              {kind === 'overview' && <ProgressOrb value={track.ids.length ? done / track.ids.length : 0} />}
              {kind === 'thinker' && (
                <span className="rg-avatar">{st === 'read' ? <Check size={20} strokeWidth={3} /> : initials(label(n.id))}{dots}</span>
              )}
              <span className="rg-label">
                {kind === 'overview' && <span className="rg-kicker">Start here · {done}/{track.ids.length} read</span>}
                {kind === 'argument' && <span className="rg-kicker">{st === 'read' ? <><Check size={11} strokeWidth={3} /> Read</> : 'Work'}</span>}
                {kind === 'theme' && st === 'read' && <Check size={13} strokeWidth={3} className="rg-tick" />}
                <span className="rg-text">{label(n.id)}</span>
                {(kind === 'theme' || kind === 'argument') && dots}
              </span>
            </button>
          );
        })}
      </div>
      <div className="rg-controls">
        <button onClick={zoomIn} aria-label="Zoom in"><Plus size={16} /></button>
        <button onClick={zoomOut} aria-label="Zoom out"><Minus size={16} /></button>
        <button onClick={() => fit(true)} aria-label="Fit to view"><Maximize2 size={15} /></button>
      </div>
    </div>
  );
}
