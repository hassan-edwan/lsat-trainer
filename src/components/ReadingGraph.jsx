import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY } from 'd3-force';
import { Check, Lock, Minus, Plus, Maximize2 } from 'lucide-react';

// Rough footprint of each kind of node, for spacing.
const RADIUS = { 1: 58, 2: 52, 3: 40, 4: 52 };
const KIND = { 1: 'overview', 2: 'theme', 3: 'thinker', 4: 'argument' };

const initials = (label = '') => {
  const words = label.replace(/^(al-|the |ibn )/i, '').split(/[\s-]+/).filter((w) => /^[A-Za-z]/.test(w));
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
};

/** Lay the field out once, deterministically: links pull related readings together, everything else spreads out. */
function useLayout(map, track) {
  return useMemo(() => {
    const ids = track.ids;
    const set = new Set(ids);
    const nodes = ids.map((id, i) => {
      const k = map.level.get(id);
      const a = i * 2.39996; // golden-angle seed, so the layout is the same every time
      return { id, kind: k, x: Math.cos(a) * 60 * k, y: Math.sin(a) * 60 * k };
    });
    const links = map.edges.filter((e) => set.has(e.from) && set.has(e.to)).map((e) => ({ source: e.from, target: e.to, e }));
    const sim = forceSimulation(nodes)
      .force('link', forceLink(links).id((d) => d.id).distance((l) => 95 + 22 * l.target.kind).strength(0.55))
      .force('charge', forceManyBody().strength((d) => -520 + 70 * d.kind))
      .force('collide', forceCollide((d) => RADIUS[d.kind] + 22).iterations(3))
      .force('x', forceX(0).strength(0.035))
      .force('y', forceY((d) => (d.kind - 2) * 120).strength(0.09))
      .stop();
    for (let i = 0; i < 500; i++) sim.tick();
    const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
    const pad = 110;
    const box = { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * 2 };
    return { nodes, links, box, pos: new Map(nodes.map((n) => [n.id, n])) };
  }, [map, track]);
}

/** Pan and pinch-zoom for a stage, with fit-to-view. */
function usePanZoom(box, focus) {
  const ref = useRef(null);
  const [t, setT] = useState({ k: 1, x: 0, y: 0 });
  const pointers = useRef(new Map());
  const last = useRef(null);

  const fit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const k = Math.min(width / box.w, height / box.h, 1.15);
    if (k < 0.72 && focus) {
      // On a narrow screen, don't shrink the whole field to unreadable size: open at a readable zoom on the overview.
      const k2 = 0.8;
      setT({ k: k2, x: width / 2 - focus.x * k2, y: Math.min(height * 0.28, height / 2) - focus.y * k2 });
      return;
    }
    setT({ k, x: (width - box.w * k) / 2 - box.x * k, y: (height - box.h * k) / 2 - box.y * k });
  }, [box, focus]);
  useLayoutEffect(fit, [fit]);

  const zoomAt = (factor, cx, cy) => setT((p) => {
    const k = Math.max(0.3, Math.min(2.5, p.k * factor));
    const f = k / p.k;
    return { k, x: cx - (cx - p.x) * f, y: cy - (cy - p.y) * f };
  });
  const center = () => { const r = ref.current.getBoundingClientRect(); return [r.width / 2, r.height / 2]; };

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!e.ctrlKey && Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handlers = {
    onPointerDown: (e) => {
      if (e.target.closest('.rg-node, .rg-controls')) return;
      ref.current.setPointerCapture(e.pointerId);
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      last.current = null;
    },
    onPointerMove: (e) => {
      if (!pointers.current.has(e.pointerId)) return;
      const prev = pointers.current.get(e.pointerId);
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = [...pointers.current.values()];
      if (pts.length === 1) {
        setT((p) => ({ ...p, x: p.x + e.clientX - prev.x, y: p.y + e.clientY - prev.y }));
      } else if (pts.length === 2) {
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const r = ref.current.getBoundingClientRect();
        if (last.current) zoomAt(d / last.current, (pts[0].x + pts[1].x) / 2 - r.left, (pts[0].y + pts[1].y) / 2 - r.top);
        last.current = d;
      }
    },
    onPointerUp: (e) => { pointers.current.delete(e.pointerId); last.current = null; },
    onPointerCancel: (e) => { pointers.current.delete(e.pointerId); last.current = null; },
  };
  return { ref, t, fit, zoomIn: () => zoomAt(1.25, ...center()), zoomOut: () => zoomAt(0.8, ...center()), handlers };
}

/**
 * One field of the reading map as a free-flowing graph. Overviews sit near the top, themes branch from them,
 * thinkers gather around the themes they speak to, and each thinker's arguments sit beside them.
 */
export default function ReadingGraph({ map, track, read, statusOf, label, foreignColor, selected, onSelect }) {
  const { nodes, links, box } = useLayout(map, track);
  const focus = useMemo(() => nodes.find((n) => n.kind === 1) || nodes[0], [nodes]);
  const { ref, t, fit, zoomIn, zoomOut, handlers } = usePanZoom(box, focus);
  const near = useMemo(() => {
    if (!selected) return null;
    const s = new Set([selected]);
    for (const e of map.parents.get(selected) || []) s.add(e.from);
    for (const e of map.children.get(selected) || []) s.add(e.to);
    return s;
  }, [selected, map]);

  return (
    <div className="rg" ref={ref} {...handlers} style={{ '--track': track.color }}>
      <div className="rg-stage" style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.k})` }}>
        <svg className="rg-edges" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true">
          {links.map(({ source: a, target: b, e }) => {
            const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            const dx = b.x - a.x, dy = b.y - a.y;
            const bend = 0.12;
            const cx = mx - dy * bend, cy = my + dx * bend;
            const lit = read.has(e.from);
            const dim = near && !(near.has(e.from) && near.has(e.to) && (e.from === selected || e.to === selected));
            return <path key={`${e.from}>${e.to}`} d={`M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`} className={`rg-edge ${lit ? 'lit' : ''} ${dim ? 'dim' : ''}`} />;
          })}
        </svg>
        {nodes.map((n) => {
          const st = statusOf(n.id);
          const kind = KIND[n.kind];
          const foreign = (map.parents.get(n.id) || []).filter((e) => map.trackOf(e.from) !== track.id);
          const dim = near && !near.has(n.id);
          return (
            <button
              key={n.id}
              className={`rg-node ${kind} ${st} ${selected === n.id ? 'sel' : ''} ${dim ? 'dim' : ''}`}
              style={{ left: n.x, top: n.y }}
              onClick={() => onSelect(n.id)}
              aria-label={`${label(n.id)}: ${st === 'read' ? 'read' : st === 'next' ? 'ready to read' : 'later'}`}
            >
              {kind === 'thinker' && <span className="rg-avatar">{st === 'read' ? <Check size={20} strokeWidth={3} /> : initials(label(n.id))}</span>}
              {kind === 'overview' && <span className="rg-orb">{st === 'read' ? <Check size={26} strokeWidth={3} /> : <span className="rg-orb-dot" />}</span>}
              <span className="rg-label">
                {kind === 'argument' && <span className="rg-kicker">{st === 'later' ? <Lock size={10} /> : st === 'read' ? <Check size={11} strokeWidth={3} /> : null} Argument</span>}
                {kind === 'theme' && st === 'read' && <Check size={13} strokeWidth={3} className="rg-tick" />}
                {label(n.id)}
              </span>
              {foreign.length > 0 && (
                <span className="rg-foreign" title="Also follows a reading in another field">{foreign.map((e) => <i key={e.from} style={{ background: foreignColor(e.from) }} />)}</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="rg-controls">
        <button onClick={zoomIn} aria-label="Zoom in"><Plus size={16} /></button>
        <button onClick={zoomOut} aria-label="Zoom out"><Minus size={16} /></button>
        <button onClick={fit} aria-label="Fit to view"><Maximize2 size={15} /></button>
      </div>
    </div>
  );
}
