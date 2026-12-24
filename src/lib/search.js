/**
 * Site-wide search. Two engines over one index (public/search/):
 *  - keywords: exact words in titles, headings, glosses and a rare-term index of the full text, instant;
 *  - meaning: bge-small-en-v1.5 sentence embeddings (BERT-family, 384 dims). Every reading passage, word and
 *    practice passage was embedded at build time; the query is embedded in the browser by the same model.
 * Scores are blended so a search for a name or an Arabic word still finds it, and a search for an idea finds the
 * passages about it even when they use other words.
 */
import { normArabic } from './wordbank.js';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
const QUERY_PREFIX = 'Represent this sentence for searching relevant passages: ';

export const norm = (s = '') => normArabic(String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[ʿʾ‘’'`]/g, ''));
export const tokens = (s) => norm(s).split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 1 && !STOP.has(t));
const STOP = new Set('the of and a an in on to is was for by with as at from that this it its or be are were what who how why when which does did do about into than then there their his her'.split(' '));

let indexP = null;
/** Load meta, vectors and the rare-term index once. */
export function loadIndex() {
  if (!indexP) {
    indexP = Promise.all([
      fetch(`${BASE}search/meta.json`).then((r) => r.json()),
      fetch(`${BASE}search/vectors.bin`).then((r) => r.arrayBuffer()),
      fetch(`${BASE}search/terms.json`).then((r) => r.json()),
    ]).then(([meta, buf, terms]) => {
      const n = meta.items.length, D = meta.dims;
      const scale = new Float32Array(buf, 0, n);
      const q = new Int8Array(buf, n * 4, n * D);
      const items = meta.items.map(([t, g, title, sub, field, href, sec, snip, extra], i) => ({ i, t, g, title, sub, field, href, sec, snip, extra, k: norm(`${title} ${sub} ${extra || ''}`) }));
      // rare-term postings: term -> delta-encoded item indices
      const post = new Map();
      for (const [term, deltas] of Object.entries(terms)) { let x = 0; post.set(term, deltas.map((d) => (x += d))); }
      return { items, scale, q, D, post };
    }).catch((e) => { indexP = null; throw e; });
  }
  return indexP;
}

let modelP = null;
/** The embedding model, loaded on first use (about 34 MB from Hugging Face, then cached by the browser). */
export function loadModel(onProgress) {
  if (!modelP) {
    modelP = import('@huggingface/transformers').then(async ({ pipeline, env }) => {
      env.allowLocalModels = false;
      env.backends.onnx.wasm.wasmPaths = { mjs: `${new URL(`${BASE}ort/ort-wasm-simd-threaded.mjs`, location.href)}`, wasm: `${new URL(`${BASE}ort/ort-wasm-simd-threaded.wasm`, location.href)}` };
      env.backends.onnx.wasm.numThreads = 1;
      return pipeline('feature-extraction', 'Xenova/bge-small-en-v1.5', { dtype: 'q8', device: 'wasm', progress_callback: onProgress });
    }).catch((e) => { modelP = null; throw e; });
  }
  return modelP;
}

export async function embedQuery(model, text) {
  const o = await model(QUERY_PREFIX + text, { pooling: 'cls', normalize: true });
  return o.data;
}

/** Keyword score per item index (0..1, the share of query terms found). */
function keywordScores(idx, qs) {
  const terms = tokens(qs);
  const out = new Map();
  if (!terms.length) return out;
  const hit = (i, w) => out.set(i, (out.get(i) || 0) + w / terms.length);
  for (const term of terms) {
    const seen = new Set();
    for (const it of idx.items) if (it.k.includes(term)) { seen.add(it.i); hit(it.i, 1); }
    for (const i of idx.post.get(term) || []) if (!seen.has(i)) hit(i, 0.8);
  }
  return out;
}

/**
 * Search. Returns results grouped by what they belong to (a reading section, a word, a passage), best first.
 * `vec` is the embedded query, or null to rank by keywords alone (while the model loads, or offline).
 */
export function rank(idx, qs, vec, { limit = 40 } = {}) {
  const kw = keywordScores(idx, qs);
  const { items, scale, q, D } = idx;
  const best = new Map();
  const consider = (i, s) => { const g = items[i].g; const b = best.get(g); if (!b || s > b.s) best.set(g, { s, i }); };
  if (vec) {
    for (let i = 0; i < items.length; i++) {
      let dot = 0; const o = i * D;
      for (let d = 0; d < D; d++) dot += q[o + d] * vec[d];
      const s = dot * scale[i] + 0.12 * (kw.get(i) || 0);
      if (s > 0.45) consider(i, s);
    }
  } else {
    for (const [i, s] of kw) consider(i, s);
  }
  // at most three sections from any one reading, so other readings surface too
  const per = new Map();
  return [...best.values()].sort((a, b) => b.s - a.s)
    .filter(({ i }) => { const it = items[i]; if (it.t !== 'r') return true; const k = it.href; per.set(k, (per.get(k) || 0) + 1); return per.get(k) <= 3; })
    .slice(0, limit).map(({ s, i }) => ({ ...items[i], score: s }));
}
