import { forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY } from 'd3-force';
import { TRACKS, NODES, LINKS as HAND_LINKS, GROUPS } from '../data/deepMap.js';
import { buildMap } from './deepMap.js';
import { SEMANTIC_LINKS } from '../data/semanticLinks.js';

const LINKS = [...HAND_LINKS, ...SEMANTIC_LINKS];

/** The map for the whole network, or for one shelf of it. */
export function networkMap(ids, shelf) {
  if (!shelf) return buildMap({ tracks: TRACKS, nodes: NODES, links: LINKS }, ids);
  const tracks = TRACKS.filter((t) => t.group === shelf);
  const keep = new Set(tracks.map((t) => t.id));
  const nodes = Object.fromEntries(Object.entries(NODES).filter(([, v]) => keep.has(Array.isArray(v) ? v[0] : v)));
  return buildMap({ tracks, nodes, links: LINKS }, ids.filter((id) => nodes[id]));
}

const FOUND = new Set(SEMANTIC_LINKS.map(([a, b]) => `${a}|${b}`));
// a fixed jitter per reading, so the map comes out the same every time
const jit = (id, k) => { let h = 2166136261 ^ k; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) / 4294967296 - 0.5) * 50; };

const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
// The force layout takes seconds on a phone, so keep the result: one saved layout per view, redone only when
// the readings or their links change.
const LS = 'net-layout-v1:';
function savedPositions(view, key) {
  try { if (typeof localStorage === 'undefined') return null; const v = JSON.parse(localStorage.getItem(LS + view) || 'null'); return v && (key === null || v.key === key) ? v.pos : null; } catch { return null; }
}
function savePositions(view, key, nodes) {
  try { if (typeof localStorage === 'undefined') return; localStorage.setItem(LS + view, JSON.stringify({ key, pos: Object.fromEntries(nodes.map((n) => [n.id, [Math.round(n.x), Math.round(n.y)]])) })); } catch { /* storage full or private mode: lay it out again next time */ }
}
/** Which saved layout fits this map: changes whenever the readings, their fields, levels or links change. */
export function layoutKey(map, single) {
  const view = single || 'all';
  // order-free, so readings loaded in a different order still find their layout
  const ids = map.ids.map((id) => `${id}:${map.trackOf(id)}:${map.level.get(id)}`).sort();
  const edges = map.edges.map((e) => e.from + '>' + e.to).sort();
  const rel = [...map.related].flatMap(([a, r]) => r.map((x) => (a < x.other ? a + '~' + x.other : x.other + '~' + a))).sort();
  return hash(ids.join(',') + '|' + edges.join(',') + '|' + [...new Set(rel)].join(',')) + view;
}

/**
 * Lay the whole network out: a force layout, each field pulled gently toward its own region. `pre` holds layouts
 * worked out at build time; failing that, one saved on this device; failing that, it runs the simulation.
 */
let layoutCache = null;
export function layoutNetwork(map, single, pre = {}, { store = true } = {}) {
  {
    const view = single || 'all';
    const key = layoutKey(map, single);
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
    const saved = pre[view]?.key === key ? pre[view].pos : store ? savedPositions(view, key) : null;
    if (saved && nodes.every((n) => saved[n.id])) {
      for (const n of nodes) { n.x = saved[n.id][0]; n.y = saved[n.id][1]; }
    } else {
    // a layout made for a slightly different bank (before or after an update) is still a good starting point:
    // readings it knows start where they were, and the simulation only has to settle the newcomers
    const near = pre[view]?.pos || (store ? savedPositions(view, null) : null);
    let known = 0;
    if (near) for (const n of nodes) if (near[n.id]) { n.x = near[n.id][0]; n.y = near[n.id][1]; known++; }
    const warm = known > nodes.length * 0.6;
    const sim = forceSimulation(nodes)
      .force('link', forceLink(links.map((l) => ({ ...l }))).id((d) => d.id).distance((l) => (l.kind === 'path' ? 150 : 260)).strength((l) => (l.kind === 'path' ? 0.3 : 0.04)))
      .force('charge', forceManyBody().strength(-300).distanceMax(900))
      .force('collide', forceCollide((d) => d.r + 6).iterations(2))
      .force('x', forceX((d) => anchor[d.f].x).strength((d) => (d.lv === 1 ? 0.9 : 0.2)))
      .force('y', forceY((d) => anchor[d.f].y).strength((d) => (d.lv === 1 ? 0.9 : 0.2)))
      .stop();
    if (warm) sim.alpha(0.25);
    for (let i = 0, n = warm ? 90 : 360; i < n; i++) sim.tick();
    if (store) savePositions(view, key, nodes);
    }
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
  }
}

