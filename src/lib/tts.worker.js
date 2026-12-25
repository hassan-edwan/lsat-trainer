/**
 * The read-aloud voice: Kokoro-82M (an open neural text-to-speech model) running in this worker, so generating
 * speech never blocks the page. It runs on the GPU (WebGPU, 163 MB fp16 model) where the device allows, else on the
 * CPU (92 MB 8-bit model). The model comes from Hugging Face once, then the browser keeps it in its cache.
 *
 * Text may carry ready-made pronunciations as ⟪phonemes⟫ (Arabic words, from pronounce.js): those go to the model
 * as they are, and the rest is turned into phonemes the way kokoro-js does it. Speech is always made from
 * phonemes, which also lets voices trained on other languages (Hindi, Spanish, Italian, Portuguese) read English,
 * in their own accent.
 *
 * Messages in:  {type: 'load', wasmPaths: {cpu, gpu}, prefer?}   {type: 'gen', id, text, voice}
 * Messages out: {type: 'progress', loaded, total}  {type: 'ready', device, dtype}  {type: 'audio', id, samples, rate, ms}
 *               {type: 'error', id?, message}
 */
import { KokoroTTS, env } from 'kokoro-js';
import { phonemize as espeak } from 'phonemizer';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let ttsP = null;
let chain = Promise.resolve();

/**
 * Where the model runs: the GPU through WebGPU when the device has it (with 16-bit float shaders, so the 163 MB
 * fp16 model fits), else the CPU with the 92 MB 8-bit model. `prefer: 'cpu'` forces the CPU.
 */
async function pickDevice(prefer) {
  if (prefer !== 'cpu' && typeof navigator !== 'undefined' && navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter && adapter.features.has('shader-f16')) return { device: 'webgpu', dtype: 'fp16' };
    } catch { /* no usable GPU */ }
  }
  return { device: 'wasm', dtype: 'q8' };
}
let picked = null;

function load(wasmPaths, prefer) {
  if (!ttsP) {
    ttsP = (async () => {
      picked = await pickDevice(prefer);
      // The GPU build needs the asyncify runtime; the CPU uses the smaller plain one.
      env.wasmPaths = picked.device === 'webgpu' ? wasmPaths.gpu : wasmPaths.cpu;
      const tts = await loadModel(picked);
      if (picked.device !== 'webgpu') return tts;
      // Some GPUs give 16-bit models trouble (silence or noise). Check one short sentence; if it isn't clean
      // speech, use the CPU instead.
      try {
        const { input_ids } = tts.tokenizer(await phonemes('Hello, this is a test of the voice.', 'am_michael'), { truncation: true });
        const a = (await tts.generate_from_ids(input_ids, { voice: 'am_michael' })).audio;
        let sq = 0, bad = 0, peak = 0;
        for (const x of a) { if (!Number.isFinite(x)) bad += 1; else { sq += x * x; peak = Math.max(peak, Math.abs(x)); } }
        const rms = Math.sqrt(sq / Math.max(1, a.length));
        const dur = a.length / 24000;
        if (!bad && rms > 0.01 && rms < 0.4 && peak < 1.5 && dur > 1 && dur < 6) return tts;
      } catch { /* fall through to the CPU */ }
      picked = { device: 'wasm', dtype: 'q8' };
      env.wasmPaths = wasmPaths.cpu;
      return loadModel(picked);
    })().catch((e) => { ttsP = null; throw e; });
  }
  return ttsP;
}

function loadModel({ device, dtype }) {
  const files = new Map();
  const progress = (p) => {
    if (p.status !== 'progress' && p.status !== 'done') return;
    const f = files.get(p.file) || { loaded: 0, total: 0 };
    if (p.total) f.total = p.total;
    f.loaded = p.status === 'done' ? f.total : (p.loaded || 0);
    files.set(p.file, f);
    let loaded = 0, total = 0;
    for (const v of files.values()) { loaded += v.loaded; total += v.total; }
    self.postMessage({ type: 'progress', loaded, total });
  };
  return KokoroTTS.from_pretrained(MODEL, { dtype, device, progress_callback: progress });
}

/* ---- English text → phonemes, as kokoro-js does it (its phonemize step, Apache-2.0), so marked words can be
 * spliced in. Kept to the parts the readings need: punctuation, quotes, years and number ranges. ---- */
const PUNCT = ';:,.!?¡¿—…"«»“”(){}[]';
const PUNCT_RE = new RegExp(`(\\s*[${PUNCT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}]+\\s*)+`, 'g');
function year(e) {
  if (e.includes('.')) return e;
  const a = parseInt(e.slice(0, 4), 10);
  if (a < 1100 || a % 1000 < 10) return e;
  const t = e.slice(0, 2), r = parseInt(e.slice(2, 4), 10), s = e.endsWith('s') ? 's' : '';
  if (a % 1000 >= 100 && a % 1000 <= 999) { if (r === 0) return `${t} hundred${s}`; if (r < 10) return `${t} oh ${r}${s}`; }
  return `${t} ${r}${s}`;
}
function normalize(e) {
  return e.replace(/[‘’]/g, "'").replace(/«/g, '“').replace(/»/g, '”').replace(/[“”]/g, '"').replace(/\(/g, '«').replace(/\)/g, '»')
    .replace(/[^\S \n]/g, ' ').replace(/ {2,}/g, ' ')
    .replace(/\bD[Rr]\.(?= [A-Z])/g, 'Doctor').replace(/\b(?:Mr\.|MR\.(?= [A-Z]))/g, 'Mister').replace(/\b(?:Ms\.|MS\.(?= [A-Z]))/g, 'Miss')
    .replace(/\b(?:Mrs\.|MRS\.(?= [A-Z]))/g, 'Mrs').replace(/\betc\.(?! [A-Z])/gi, 'etc')
    .replace(/\b\d{4}s?\b/g, year).replace(/(?<=\d),(?=\d)/g, '').replace(/(?<=\d)-(?=\d)/g, ' to ')
    .replace(/(?:[A-Za-z]\.){2,} [a-z]/g, (m) => m.replace(/\./g, '-')).replace(/(?<=[A-Z])\.(?=[A-Z])/gi, '-')
    .trim();
}
async function englishPhonemes(text, lang) {
  const t = normalize(text);
  const parts = [];
  let last = 0;
  for (const m of t.matchAll(PUNCT_RE)) {
    if (last < m.index) parts.push({ p: false, s: t.slice(last, m.index) });
    if (m[0].length) parts.push({ p: true, s: m[0] });
    last = m.index + m[0].length;
  }
  if (last < t.length) parts.push({ p: false, s: t.slice(last) });
  const out = await Promise.all(parts.map(async ({ p, s }) => (p ? s : (await espeak(s, lang)).join(' '))));
  return out.join('')
    .replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l')
    .replace(/(?<=[a-zɹː])(?=hˈʌndɹɪd)/g, ' ').replace(/ z(?=[;:,.!?¡¿—…"«»“” ]|$)/g, 'z')
    .replace(lang === 'en-us' ? /(?<=nˈaɪn)ti(?!ː)/g : /$^/, 'di');
}
/** Phonemes for a text that may contain ⟪ready-made phonemes⟫. */
async function phonemes(text, voice) {
  // British voices take British English; every other voice reads American English.
  const lang = voice.startsWith('b') ? 'en' : 'en-us';
  const pieces = text.split(/⟪([^⟫]*)⟫/);
  const out = [];
  for (let i = 0; i < pieces.length; i += 1) {
    if (i % 2) { out.push(pieces[i]); continue; }
    const s = pieces[i];
    if (!s.trim()) { if (s && out.length) out.push(' '); continue; }
    // Keep a space where the English meets a marked word, and keep its punctuation.
    const lead = /^\s/.test(s) ? ' ' : '', trail = /\s$/.test(s) ? ' ' : '';
    out.push(lead + (await englishPhonemes(s, lang)) + trail);
  }
  return out.join('').replace(/ {2,}/g, ' ').trim();
}

self.onmessage = ({ data }) => {
  if (data.type === 'load') {
    load(data.wasmPaths, data.prefer).then(
      () => self.postMessage({ type: 'ready', device: picked.device, dtype: picked.dtype }),
      (e) => self.postMessage({ type: 'error', message: String(e?.message || e) }),
    );
  } else if (data.type === 'gen') {
    // One at a time: the model session runs a single request.
    chain = chain.then(async () => {
      try {
        const tts = await load(data.wasmPaths, data.prefer);
        const t0 = performance.now();
        const ph = await phonemes(data.text, data.voice);
        const { input_ids } = tts.tokenizer(ph, { truncation: true });
        const out = await tts.generate_from_ids(input_ids, { voice: data.voice });
        const samples = out.audio;
        self.postMessage({ type: 'audio', id: data.id, samples, rate: out.sampling_rate, ms: performance.now() - t0 }, [samples.buffer]);
      } catch (e) {
        self.postMessage({ type: 'error', id: data.id, message: String(e?.message || e) });
      }
    });
  }
};
