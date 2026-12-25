// The built-in question bank shipped in public/samples/.

import { normalizeImport } from './importer.js';
import { db } from './db.js';

const SAMPLES = `${import.meta.env.BASE_URL}samples/`;
// What this device last installed: each file's fingerprint, and each deep reading's.
const STATE = 'bundle-state';

/** public/samples/index.json: { version, files, retired, hashes?, deep? } (a bare array of files is also accepted). */
export async function fetchBundleIndex() {
  const raw = await (await fetch(`${SAMPLES}index.json`, { cache: 'no-cache' })).json();
  return Array.isArray(raw) ? { version: 1, files: raw, retired: [] } : { retired: [], ...raw };
}

const loadState = () => { try { return JSON.parse(localStorage.getItem(STATE) || '{}'); } catch { return {}; } };
const saveState = (s) => { try { localStorage.setItem(STATE, JSON.stringify(s)); } catch { /* private mode */ } };

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Could not load ${url} (${r.status}).`);
  return r.json();
}

/** Runs `fn` over `items`, a few at a time. */
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (k < items.length) { const i = k++; out[i] = await fn(items[i]); }
  }));
  return out;
}

/**
 * Loads the bundled tests and retires the tests they replace. Where the index carries fingerprints, only files that
 * changed since this device's last update are downloaded, and the deep readings come one small file per reading.
 */
export async function loadBundledTests(installBundle, onProgress) {
  const index = await fetchBundleIndex();
  const { version, files, retired, hashes, deep } = index;
  const prev = loadState();
  const fresh = !hashes || !prev.hashes;
  const want = files.filter((f) => !(deep && f === deep.file) && (fresh || prev.hashes[f] !== hashes[f]));
  let done = 0;
  const total = want.length + (deep ? deep.order.length : 0);
  const tick = () => { done += 1; onProgress?.(done, total); };
  const tests = (await pool(want, 4, async (f) => {
    const t = normalizeImport(await getJSON(`${SAMPLES}${f}${hashes ? `?h=${hashes[f]}` : ''}`));
    tick();
    return t;
  })).flat();

  let deepState = prev.deep || {};
  if (deep) {
    // Rebuild the deep-readings test from what this device already has plus the readings that changed.
    // (db.get hands back the request itself when there is no such record, so check for a real test.)
    const got = await db.get('tests', deep.test).catch(() => null);
    const have = got?.id === deep.test ? got : null;
    const bySec = new Map((have?.sections || []).map((s) => [s.id, s]));
    const changed = deep.order.filter(([id, h]) => deepState[id] !== h || !bySec.has(id));
    done += deep.order.length - changed.length;
    let meta = have;
    await pool(changed, 6, async ([id, h]) => {
      const t = normalizeImport(await getJSON(`${SAMPLES}deep/${id}.${h}.json`))[0];
      meta = meta || t;
      for (const s of t.sections) bySec.set(s.id, s);
      tick();
    });
    if (meta) {
      const { sections, ...rest } = meta;
      tests.push({ ...rest, sections: deep.order.map(([id]) => bySec.get(id)).filter(Boolean) });
    }
    deepState = Object.fromEntries(deep.order);
  }
  await installBundle(tests, retired, version);
  if (hashes) saveState({ hashes, deep: deepState });
}
