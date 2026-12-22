/**
 * The reading map as a graph: parents ("builds on"), children ("leads to"), depth from the starting points, and
 * what to read next given what you have read. Pure functions, so they can be tested without the app.
 */
export function buildMap({ tracks, nodes, links }, available) {
  const have = new Set(available);
  const ids = Object.keys(nodes).filter((id) => have.has(id));
  // Readings in the bundle that the map doesn't place yet go in an "Other" track as starting points.
  for (const id of available) if (!nodes[id]) ids.push(id);
  const field = (id) => (Array.isArray(nodes[id]) ? nodes[id][0] : nodes[id]);
  const trackOf = (id) => field(id) || 'other';
  const level = new Map(ids.map((id) => [id, (Array.isArray(nodes[id]) && nodes[id][1]) || 2]));
  // A link is either a path ("read this, then that": it unlocks and shapes the tree) or, with a fourth element
  // 'related', a see-also between readings that never locks anything.
  const live = links.filter(([a, b]) => have.has(a) && have.has(b));
  const edges = live.filter((l) => l[3] !== 'related').map(([from, to, why]) => ({ from, to, why }));
  const parents = new Map(ids.map((id) => [id, []]));
  const children = new Map(ids.map((id) => [id, []]));
  const related = new Map(ids.map((id) => [id, []]));
  for (const e of edges) { parents.get(e.to).push(e); children.get(e.from).push(e); }
  for (const [a, b, why] of live.filter((l) => l[3] === 'related')) {
    if (!related.get(a).some((r) => r.other === b)) related.get(a).push({ other: b, why });
    if (!related.get(b).some((r) => r.other === a)) related.get(b).push({ other: a, why });
  }

  // Depth: longest path from a starting point (memoised; the map is acyclic).
  const depth = new Map();
  const seen = new Set();
  const d = (id) => {
    if (depth.has(id)) return depth.get(id);
    if (seen.has(id)) throw new Error(`Reading map has a cycle at ${id}`);
    seen.add(id);
    const ps = parents.get(id);
    const v = ps.length ? 1 + Math.max(...ps.map((e) => d(e.from))) : 0;
    depth.set(id, v);
    return v;
  };
  ids.forEach(d);

  const usedTracks = [...tracks];
  if (ids.some((id) => trackOf(id) === 'other')) usedTracks.push({ id: 'other', title: 'Other readings', blurb: '', color: '#8a8a8a' });
  const byTrack = usedTracks
    .map((t) => ({ ...t, ids: ids.filter((id) => trackOf(id) === t.id).sort((a, b) => (level.get(a) - level.get(b)) || (depth.get(a) - depth.get(b))) }))
    .filter((t) => t.ids.length);

  return { ids, edges, parents, children, related, depth, level, trackOf, tracks: byTrack, maxDepth: Math.max(0, ...depth.values()) };
}

/** 'read' | 'next' (a starting point, or something you've read leads to it) | 'later'. */
export function statusOf(map, id, read) {
  if (read.has(id)) return 'read';
  const ps = map.parents.get(id) || [];
  if (!ps.length || ps.some((e) => read.has(e.from))) return 'next';
  return 'later';
}

/**
 * Up to `n` suggestions, each with the reason it comes next. Readings whose every parent you have read come first,
 * then those with some parent read, then the shallowest; with nothing read yet, the starting points.
 */
export function readNext(map, read, n = 3) {
  const out = [];
  for (const id of map.ids) {
    if (read.has(id)) continue;
    const ps = map.parents.get(id);
    const done = ps.filter((e) => read.has(e.from));
    if (ps.length && !done.length) continue;
    const via = done.sort((a, b) => map.depth.get(b.from) - map.depth.get(a.from))[0] || null;
    out.push({ id, via, full: ps.length > 0 && done.length === ps.length, start: !ps.length, depth: map.depth.get(id) });
  }
  out.sort((a, b) => (b.full - a.full) || ((b.via ? 1 : 0) - (a.via ? 1 : 0)) || (a.depth - b.depth));
  // With nothing read, offer one starting point per track rather than three from the first.
  if (!read.size) {
    const seen = new Set();
    return out.filter((x) => { const t = map.trackOf(x.id); if (seen.has(t)) return false; seen.add(t); return true; }).slice(0, n);
  }
  return out.slice(0, n);
}
