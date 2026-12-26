// Works out the reading network's layout ahead of time, for the whole network and for each shelf, so phones
// don't have to run the force simulation when the map opens. Run after the bank changes:
//   node scripts/build-net-layout.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { GROUPS } from '../src/data/deepMap.js';
import { networkMap, layoutNetwork, layoutKey } from '../src/lib/netLayout.js';

const bank = JSON.parse(readFileSync(new URL('../public/samples/deep-readings.json', import.meta.url), 'utf8'));
const ids = [];
for (const t of bank.tests) if (t.purpose === 'deep') for (const s of t.sections) for (const p of s.passages || []) ids.push(p.id);

const out = {};
for (const shelf of [null, ...GROUPS.map((g) => g.id)]) {
  const map = networkMap(ids, shelf || undefined);
  if (!map.ids.length) continue;
  const v = layoutNetwork(map, shelf || undefined, {}, { store: false });
  out[shelf || 'all'] = { key: layoutKey(map, shelf || undefined), pos: Object.fromEntries(v.nodes.map((n) => [n.id, [Math.round(n.x), Math.round(n.y)]])) };
}
writeFileSync(new URL('../src/data/netLayout.json', import.meta.url), JSON.stringify(out));
console.log(`net layout: ${Object.keys(out).length} views, ${Object.values(out).reduce((s, v) => s + Object.keys(v.pos).length, 0)} positions`);
