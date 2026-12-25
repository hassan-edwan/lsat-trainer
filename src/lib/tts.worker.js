/**
 * The read-aloud voice: Kokoro-82M (an open neural text-to-speech model) running in this worker, so generating
 * speech never blocks the page. The model (about 92 MB, 8-bit) comes from Hugging Face once, then the browser
 * keeps it in its cache.
 *
 * Text may carry ready-made pronunciations as ⟪phonemes⟫ (Arabic words, from pronounce.js): those go to the model
 * as they are, and the rest is turned into phonemes the way kokoro-js does it. With `accent: 'ar'` the English
 * phonemes get a light Arabic accent: a tapped r in place of the English one, and r sounded after vowels.
 *
 * Messages in:  {type: 'load', wasmPaths}   {type: 'gen', id, text, voice, accent?}
 * Messages out: {type: 'progress', loaded, total}  {type: 'ready'}  {type: 'audio', id, samples, rate, ms}
 *               {type: 'error', id?, message}
 */
import { KokoroTTS, env } from 'kokoro-js';
import { phonemize as espeak } from 'phonemizer';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let ttsP = null;
let chain = Promise.resolve();

function load(wasmPaths, dtype = 'q8') {
  if (!ttsP) {
    env.wasmPaths = wasmPaths;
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
    ttsP = KokoroTTS.from_pretrained(MODEL, { dtype, device: 'wasm', progress_callback: progress })
      .catch((e) => { ttsP = null; throw e; });
  }
  return ttsP;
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
/** A light Arabic accent on English phonemes: the tapped r, and r kept after vowels. */
const arabicAccent = (ph) => ph.replace(/ɚ/g, 'əɾ').replace(/ɝ/g, 'ɜɾ').replace(/ɹ/g, 'ɾ');

/** Phonemes for a text that may contain ⟪ready-made phonemes⟫. */
async function phonemes(text, voice, accent) {
  const lang = voice.startsWith('a') ? 'en-us' : 'en';
  const pieces = text.split(/⟪([^⟫]*)⟫/);
  const out = [];
  for (let i = 0; i < pieces.length; i += 1) {
    if (i % 2) { out.push(pieces[i]); continue; }
    const s = pieces[i];
    if (!s.trim()) { if (s && out.length) out.push(' '); continue; }
    // Keep a space where the English meets a marked word, and keep its punctuation.
    const lead = /^\s/.test(s) ? ' ' : '', trail = /\s$/.test(s) ? ' ' : '';
    let ph = await englishPhonemes(s, lang);
    if (accent === 'ar') ph = arabicAccent(ph);
    out.push(lead + ph + trail);
  }
  return out.join('').replace(/ {2,}/g, ' ').trim();
}

self.onmessage = ({ data }) => {
  if (data.type === 'load') {
    load(data.wasmPaths, data.dtype).then(
      () => self.postMessage({ type: 'ready' }),
      (e) => self.postMessage({ type: 'error', message: String(e?.message || e) }),
    );
  } else if (data.type === 'gen') {
    // One at a time: the model session runs a single request.
    chain = chain.then(async () => {
      try {
        const tts = await load(data.wasmPaths, data.dtype);
        const t0 = performance.now();
        let out;
        if (data.text.includes('⟪') || data.accent) {
          const ph = await phonemes(data.text, data.voice, data.accent);
          const { input_ids } = tts.tokenizer(ph, { truncation: true });
          out = await tts.generate_from_ids(input_ids, { voice: data.voice });
        } else out = await tts.generate(data.text, { voice: data.voice });
        const samples = out.audio;
        self.postMessage({ type: 'audio', id: data.id, samples, rate: out.sampling_rate, ms: performance.now() - t0 }, [samples.buffer]);
      } catch (e) {
        self.postMessage({ type: 'error', id: data.id, message: String(e?.message || e) });
      }
    });
  }
};
