/**
 * Reads a list of spoken segments aloud, one after another.
 *
 * Two engines:
 *  - 'kokoro': the natural neural voice, generated in a worker (tts.worker.js) a few segments ahead of playback and
 *    played through one <audio> element, which keeps playing with the screen locked where the platform allows and
 *    shows on the lock screen through MediaSession;
 *  - 'system': the device's own best voice through speechSynthesis, for when the model can't load or is too slow.
 *
 * A Narrator is plain JS with a tiny subscribe() for React. State: see `this.s`.
 */
const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
const PREFS = 'tts-prefs';
// Male voices first. Kokoro's voices trained on other languages read English in their own light accent.
export const VOICES = [
  { id: 'nabra:im_nicola', name: 'Nicola, Arabic', note: 'Male, an Arabic speaker; says Arabic names natively (164 MB)' },
  { id: 'hm_omega', name: 'Omega', note: 'Male, light South Asian accent' },
  { id: 'em_alex', name: 'Alex', note: 'Male, light Spanish accent' },
  { id: 'im_nicola', name: 'Nicola', note: 'Male, light Italian accent' },
  { id: 'pm_alex', name: 'Alex (pt)', note: 'Male, light Portuguese accent' },
  { id: 'am_michael', name: 'Michael', note: 'Male, American' },
  { id: 'bm_george', name: 'George', note: 'Male, British' },
  { id: 'af_heart', name: 'Heart', note: 'Female, American, warm' },
  { id: 'bf_emma', name: 'Emma', note: 'Female, British' },
];
export const RATES = [0.9, 1, 1.15, 1.3];
/** The one-time download: the GPU model is larger. */
export const modelMB = (voice) => (String(voice).startsWith('nabra:') ? 165 : hasWebGPU() ? 190 : 106);

const getJSON = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return d; } };
const putJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
export const DEFAULT_VOICE = 'nabra:im_nicola';
export const voiceById = (id) => VOICES.find((v) => v.id === id) || VOICES[0];
export const loadPrefs = () => {
  const p = getJSON(PREFS, { voice: DEFAULT_VOICE, rate: 1, follow: true, engine: 'kokoro', downloaded: false, arabic: true });
  // Once, when the accented male voices arrived: make the default the voice, whatever was chosen before.
  if (!p.v5) { p.voice = DEFAULT_VOICE; p.v5 = true; p.names = false; p.downloaded = false; p.arabic = true; putJSON(PREFS, p); }
  if (!VOICES.some((v) => v.id === p.voice)) p.voice = DEFAULT_VOICE;
  return p;
};
export const savePrefs = (patch) => { const v = { ...loadPrefs(), ...patch }; putJSON(PREFS, v); return v; };

// Silence after a segment, in seconds, set by what ends it: a long beat after a heading, a breath between
// paragraphs, a short pause between sentences, less at a clause; a little more where the language changes.
const GAP = { head: 0.85, para: 0.6, sentence: 0.3, 'clause+': 0.14, clause: 0.05, word: 0.02 };
const gapAfter = (seg, next) => (GAP[seg.end] ?? (seg.head ? GAP.head : seg.last ? GAP.para : GAP.sentence))
  + (seg.end !== 'word' && next && (next.lang || 'en') !== (seg.lang || 'en') ? 0.15 : 0);
// Spoken by the device's own voice for its language. A name split out of an English sentence falls back to the
// English voice when the device has no Arabic voice.
const isNative = (seg) => seg && seg.lang && seg.lang !== 'en' && !(seg.name && !nativeVoice(seg.lang));
const spoken = (seg, voice) => (seg.name ? seg.fb : (String(voice).startsWith('nabra:') && seg.sayN) || seg.say || seg.text);
export const isArabicVoice = (voice) => String(voice).startsWith('nabra:');

function wavURL(samples, rate, padSec) {
  // Trim the quiet the model leaves at each end (the gap after a piece is ours to set), then fade 6 ms in and
  // 20 ms out so pieces join without a click.
  let a = 0, b = samples.length;
  while (a < b && Math.abs(samples[a]) < 0.004) a += 1;
  while (b > a && Math.abs(samples[b - 1]) < 0.004) b -= 1;
  a = Math.max(0, a - Math.round(rate * 0.012)); b = Math.min(samples.length, b + Math.round(rate * 0.04));
  if (b - a > rate * 0.1) samples = samples.slice(a, b); else samples = samples.slice();
  const fi = Math.min(samples.length, Math.round(rate * 0.006)), fo = Math.min(samples.length, Math.round(rate * 0.02));
  for (let i = 0; i < fi; i++) samples[i] *= i / fi;
  for (let i = 0; i < fo; i++) samples[samples.length - 1 - i] *= i / fo;
  const pad = Math.round(padSec * rate);
  const n = samples.length + pad;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  const pcm = new Int16Array(buf, 44, n);
  for (let i = 0; i < samples.length; i++) { const x = Math.max(-1, Math.min(1, samples[i])); pcm[i] = x < 0 ? x * 0x8000 : x * 0x7fff; }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
// 0.1 s of silence, played inside the tap that starts listening, so iOS lets the element play later on its own.
const SILENCE = (() => { try { return wavURL(new Float32Array(2400), 24000, 0); } catch { return ''; } })();

/* ---- one <audio> element for the page; iOS lets it play on its own once a tap has played it ---- */
let sharedAudio = null;
function audioEl() {
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
    sharedAudio.setAttribute('playsinline', '');
  }
  return sharedAudio;
}
let unlocked = false;
/** Call inside a tap: lets later audio (and the device voice) start without one. */
export function unlockAudio({ speech = true } = {}) {
  if (unlocked) return;
  unlocked = true;
  const a = audioEl();
  if (SILENCE && !a.src) { a.src = SILENCE; a.play().catch(() => { unlocked = false; }); }
  // An empty utterance inside the tap lets the device voice speak later on its own. Not when real speech follows
  // at once: an empty one still queued then makes iOS drop the real one.
  if (speech) { try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch { /* none */ } }
}

/* ---- the voice workers, shared by every reading for the life of the page ----
 * Without cross-origin isolation (GitHub Pages) each worker runs the model on one core, so on phones with spare
 * cores a second worker, with its own copy of the model, roughly doubles how fast speech is made. The second one
 * loads from the browser's cache after the first has downloaded the model. */
let nextId = 1;
const pending = new Map();
const pool = []; // { w, jobs, ready }
const listeners = new Set();
const ortFile = (f) => `${new URL(`${BASE}ort/${f}`, location.href)}`;
const wasmPaths = () => ({
  cpu: { mjs: ortFile('ort-wasm-simd-threaded.mjs'), wasm: ortFile('ort-wasm-simd-threaded.wasm') },
  gpu: { mjs: ortFile('ort-wasm-simd-threaded.asyncify.mjs'), wasm: ortFile('ort-wasm-simd-threaded.asyncify.wasm') },
});
// 'cpu' forces the CPU (set from the voice menu if the GPU misbehaves); otherwise the worker picks.
const MOBILE = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
// If loading the voice ever took the page down (the flag below is still set when the page comes back), load it
// the lighter way from then on: on the CPU, one copy.
const CRASHED = (() => { try { return localStorage.getItem('tts-loading') === '1'; } catch { return false; } })();
if (CRASHED) { try { localStorage.setItem('tts-device', 'cpu'); localStorage.removeItem('tts-loading'); } catch { /* none */ } }
const PREFER = (() => { try { return localStorage.getItem('tts-device') || 'auto'; } catch { return 'auto'; } })();
export const hasWebGPU = () => typeof navigator !== 'undefined' && !!navigator.gpu && PREFER !== 'cpu';
let onGPU = false;
export const POOL_SIZE = (() => {
  try { const v = +localStorage.getItem('tts-workers'); if (v >= 1 && v <= 4) return v; } catch { /* none */ }
  // A phone holds one copy of the model: two can run it out of memory.
  if (MOBILE || CRASHED) return 1;
  return (navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1;
})();
function spawn() {
  const slot = { w: new Worker(new URL('./tts.worker.js', import.meta.url), { type: 'module' }), jobs: 0, ready: false };
  slot.w.onmessage = ({ data }) => {
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      slot.jobs -= 1;
      if (data.type === 'audio') resolve(data); else reject(new Error(data.message));
      return;
    }
    if (data.type === 'ready') { slot.ready = true; if (pool.indexOf(slot) === 0) onGPU = data.device === 'webgpu'; }
    if (data.type === 'error' && !slot.ready && pool.indexOf(slot) > 0) { slot.dead = true; return; } // an extra worker that failed: carry on with one
    if (pool.indexOf(slot) === 0) for (const fn of listeners) fn(data);
  };
  slot.w.onerror = (e) => { if (pool.indexOf(slot) === 0) for (const fn of listeners) fn({ type: 'error', message: e.message || 'The voice worker failed to start' }); else slot.dead = true; };
  slot.w.postMessage({ type: 'load', voice: voiceById(loadPrefs().voice).model || loadPrefs().voice, wasmPaths: wasmPaths(), prefer: PREFER });
  pool.push(slot);
  return slot;
}
let modelReady = false;
function loadModel(onProgress) {
  return new Promise((resolve, reject) => {
    if (modelReady) { resolve(); return; }
    const fn = (d) => {
      if (d.type === 'progress') onProgress?.(d);
      else if (d.type === 'ready') {
        try { localStorage.removeItem('tts-loading'); } catch { /* none */ }
        listeners.delete(fn); modelReady = true; resolve();
        // One GPU does one thing at a time: a second worker only helps on the CPU.
        if (!onGPU) while (pool.length < POOL_SIZE) spawn();
      } else if (d.type === 'error') { try { localStorage.removeItem('tts-loading'); } catch { /* none */ } listeners.delete(fn); pool.shift()?.w.terminate(); reject(new Error(d.message)); }
    };
    listeners.add(fn);
    try { localStorage.setItem('tts-loading', '1'); } catch { /* none */ }
    if (!pool.length) spawn(); else pool[0].w.postMessage({ type: 'load', voice: voiceById(loadPrefs().voice).model || loadPrefs().voice, wasmPaths: wasmPaths(), prefer: PREFER });
  });
}
/** How many segments can be made at once right now. */
const capacity = () => pool.filter((x) => x.ready && !x.dead).length || 1;
function generate(text, voiceId) {
  const v = voiceById(voiceId);
  const id = nextId++;
  const live = pool.filter((x) => x.ready && !x.dead);
  const slot = (live.length ? live : pool).reduce((a, b) => (b.jobs < a.jobs ? b : a));
  slot.jobs += 1;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    slot.w.postMessage({ type: 'gen', id, text, voice: v.model || v.id, wasmPaths: wasmPaths(), prefer: PREFER });
  });
}

/* ---- speech already made is kept on the device (Cache Storage), so going back, resuming or listening again
 * starts at once instead of being made again. Raw 16-bit samples per (voice, text); trimmed to the newest few
 * thousand pieces. ---- */
const AUDIO_CACHE = 'tts-audio-v1';
const MAX_CACHED = 4000;
function hashText(t) {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < t.length; i += 1) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + t.length.toString(36);
}
const audioKey = (voice, text) => `${location.origin}/__tts/${encodeURIComponent(voice)}/${hashText(text)}`;
let cacheP = null;
const audioStore = () => {
  if (!cacheP) cacheP = (typeof caches !== 'undefined' ? caches.open(AUDIO_CACHE) : Promise.reject(new Error('no cache'))).catch(() => null);
  return cacheP;
};
async function cachedAudio(voice, text) {
  try {
    const c = await audioStore();
    const r = c && await c.match(audioKey(voice, text));
    if (!r) return null;
    const rate = +r.headers.get('x-rate') || 24000;
    const pcm = new Int16Array(await r.arrayBuffer());
    const samples = new Float32Array(pcm.length);
    for (let i = 0; i < pcm.length; i += 1) samples[i] = pcm[i] / 0x8000;
    return { samples, rate };
  } catch { return null; }
}
let puts = 0;
async function storeAudio(voice, text, samples, rate) {
  try {
    const c = await audioStore();
    if (!c) return;
    const pcm = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i += 1) { const x = Math.max(-1, Math.min(1, samples[i])); pcm[i] = x < 0 ? x * 0x8000 : x * 0x7fff; }
    await c.put(audioKey(voice, text), new Response(pcm.buffer, { headers: { 'content-type': 'application/octet-stream', 'x-rate': String(rate) } }));
    if ((puts += 1) % 200 === 0) {
      const keys = await c.keys();
      for (const k of keys.slice(0, Math.max(0, keys.length - MAX_CACHED))) await c.delete(k);
    }
  } catch { /* storage full or unavailable: just don't keep it */ }
}

/** Speech for a segment: from the device's store if it was made before, else made now (and stored). */
async function speech(text, voiceId) {
  const hit = await cachedAudio(voiceId, text);
  if (hit) return { ...hit, cached: true };
  const r = await generate(text, voiceId);
  storeAudio(voiceId, text, r.samples, r.rate);
  return r;
}

/**
 * Get ready to read before the play button is pressed: load the voice in the background (only once it has been
 * downloaded, so nothing large is fetched unasked) and make the first few pieces from where the reader is.
 */
export async function prewarm(segs) {
  const p = loadPrefs();
  if (p.engine === 'system' || !p.downloaded) return;
  try {
    await loadModel();
    for (const t of segs.map((x) => spoken(x, p.voice))) if (!(await cachedAudio(p.voice, t))) await speech(t, p.voice);
  } catch { /* the player will report it if it matters */ }
}

/** The device's best English voice for speechSynthesis, or null. */
export function bestSystemVoice() {
  const ss = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  if (!ss) return null;
  const vs = ss.getVoices().filter((v) => /^en[-_]/i.test(v.lang) || v.lang === 'en');
  const score = (v) => (/premium/i.test(v.name) ? 50 : 0) + (/enhanced/i.test(v.name) ? 40 : 0) + (/natural/i.test(v.name) ? 40 : 0)
    + (/siri/i.test(v.name) ? 35 : 0) + (/google (uk|us) english/i.test(v.name) ? 30 : 0)
    + (/en[-_](us|gb)/i.test(v.lang) ? 5 : 0) + (v.localService ? 1 : 0)
    // A man's voice, as with the neural voice; one with an accent from outside the US and UK first.
    + (/\b(rishi|aaron|arthur|daniel|fred|gordon|oliver|tom|evan|nathan|alex|lee|google uk english male|male)\b/i.test(v.name) ? 30 : 0)
    + (/\brishi\b/i.test(v.name) ? 15 : 0)
    - (/compact|eloquence|novelty|whisper|bad news|bells|bubbles|jester|organ|trinoids|zarvox|albert|boing|cellos|wobble|superstar|grandma|grandpa|rocko|shelley|flo|reed|sandy/i.test(v.name) ? 60 : 0);
  return vs.sort((a, b) => score(b) - score(a))[0] || null;
}

/** The device's best voice for another language (Arabic first of all), preferring a male voice, or null. */
export function nativeVoice(lang = 'ar') {
  const ss = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  if (!ss) return null;
  const vs = ss.getVoices().filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === lang);
  const score = (v) => (/premium/i.test(v.name) ? 50 : 0) + (/enhanced/i.test(v.name) ? 40 : 0) + (/natural|neural|online/i.test(v.name) ? 30 : 0)
    + (/maged|majed|tarik|naayf|hamed|shakir|omar|hamdan|fahed|bassel/i.test(v.name) ? 20 : 0)
    + (/ar[-_](sa|001)/i.test(v.lang) ? 3 : 0) + (v.localService ? 1 : 0);
  return vs.sort((a, b) => score(b) - score(a))[0] || null;
}

export class Narrator {
  constructor(segs, { title = '' } = {}) {
    this.segs = segs;
    this.title = title;
    const p = loadPrefs();
    this.s = { status: 'idle', i: 0, engine: p.engine, voice: p.voice, arabic: p.arabic !== false, rate: p.rate, follow: p.follow, downloaded: p.downloaded, loaded: 0, total: 0, error: '', slow: false, rtf: 0, sysVoice: '' };
    this.subs = new Set();
    this.cache = new Map(); // seg index -> {url, dur} | Promise
    this.gen = 0; // bumped when the voice changes: older results are dropped
    this.busy = 0;
    this.stats = { audio: 0, wall: 0, n: 0 };
    this.audio = audioEl();
    this.on = {
      ended: () => this.onEnded(),
      pause: () => { if (this.s.status === 'playing' && !this.switching && !this.audio.ended) this.set({ status: 'paused' }); },
      play: () => { if (this.s.status === 'paused' && this.audio.src !== SILENCE) this.set({ status: 'playing' }); },
    };
    for (const [k, fn] of Object.entries(this.on)) this.audio.addEventListener(k, fn);
  }

  subscribe(fn) { this.subs.add(fn); return () => this.subs.delete(fn); }
  set(patch) { this.s = { ...this.s, ...patch }; for (const fn of this.subs) fn(this.s); }
  get seg() { return this.segs[this.s.i]; }
  /** Swap in a new list of segments (Arabic names split out or not), keeping the place. */
  setSegs(segs) {
    if (segs === this.segs) return;
    const b = this.seg?.b, was = this.s.status;
    const playing = was === 'playing' || was === 'buffering';
    if (playing) this.pause();
    for (const v of this.cache.values()) if (v && v.url) URL.revokeObjectURL(v.url);
    this.cache.clear();
    this.gen += 1;
    this.segs = segs;
    let i = segs.findIndex((x) => x.b === b);
    if (i < 0) i = 0;
    this.set({ i });
    if (playing) this.start(i);
  }

  /** Begin (or restart) reading at segment i. Call from a tap. */
  start(i = this.s.i) {
    unlockAudio({ speech: this.s.engine !== 'system' });
    this.stopOutput();
    this.set({ i: Math.max(0, Math.min(i, this.segs.length - 1)) });
    if (this.s.engine === 'system') { this.set({ status: 'playing' }); this.speakSystem(); return; }
    if (!modelReady) { this.download(); return; }
    this.set({ status: 'buffering' });
    this.pump();
    this.playCurrent();
  }

  unlock() { unlockAudio(); }

  async download() {
    if (this.s.status === 'loading') return;
    this.set({ status: 'loading', error: '' });
    try {
      await loadModel((d) => this.set({ loaded: d.loaded, total: d.total }));
      if (this.dead) return;
      this.set({ downloaded: true });
      savePrefs({ downloaded: true });
      this.set({ status: 'buffering' });
      this.pump();
      this.playCurrent();
    } catch (e) {
      if (!this.dead) this.set({ status: 'error', error: String(e.message || e) });
    }
  }

  /** Generate ahead of playback, one segment at a time, keeping about two minutes of audio ready. */
  pump() {
    if (this.dead || this.s.engine !== 'kokoro' || !modelReady) return;
    while (this.busy < capacity()) {
      let ahead = 0, k = this.s.i;
      while (k < this.segs.length && k < this.s.i + 24) {
        if (isNative(this.segs[k])) { ahead += this.segs[k].text.length / 12; k += 1; continue; }
        const c = this.cache.get(k);
        if (!c) break;
        if (c.dur) ahead += c.dur;
        k += 1;
      }
      // Keep about three minutes ready (two on a device that can't keep up, where it would only grow the wait).
      if (k >= this.segs.length || ahead > (this.s.slow ? 120 : 180) || k >= this.s.i + 24) return;
      this.request(k);
    }
  }

  request(idx) {
    const g = this.gen, seg = this.segs[idx];
    if (!this.busy) this.busySince = performance.now();
    this.busy += 1;
    const next = this.segs[idx + 1];
    const p = speech(spoken(seg, this.s.voice), this.s.voice).then((r) => {
      if (g !== this.gen || this.dead) return null;
      const dur = r.samples.length / r.rate;
      if (r.cached) {
        const v = { url: wavURL(r.samples, r.rate, gapAfter(seg, next)), dur: dur + gapAfter(seg, next) };
        this.cache.set(idx, v);
        return v;
      }
      // Real-time factor: seconds of speech made per second of wall-clock time spent making it.
      this.stats.audio += dur; this.stats.n += 1;
      const rtf = this.stats.audio / ((this.stats.wall + performance.now() - this.busySince) / 1000);
      // Slower than real time at the chosen speed (after a couple of samples): offer the system voice.
      this.set({ rtf, slow: this.stats.n >= 2 && rtf < this.s.rate * 1.05 });
      const v = { url: wavURL(r.samples, r.rate, gapAfter(seg, next)), dur: dur + gapAfter(seg, next) };
      this.cache.set(idx, v);
      return v;
    }, (e) => {
      if (g === this.gen) { this.cache.delete(idx); this.set({ status: 'error', error: String(e.message || e) }); }
      return null;
    }).finally(() => {
      if (g === this.gen) { this.busy -= 1; if (!this.busy) this.stats.wall += performance.now() - this.busySince; }
      if (!this.dead) { this.prune(); this.pump(); if (this.s.status === 'buffering') this.playCurrent(); } });
    this.cache.set(idx, p);
  }

  prune() {
    for (const [k, v] of this.cache) {
      if ((k < this.s.i - 2 || k > this.s.i + 26) && v.url) { URL.revokeObjectURL(v.url); this.cache.delete(k); }
    }
  }

  playCurrent() {
    if (this.dead || this.s.engine !== 'kokoro') return;
    if (isNative(this.seg)) { this.speakNative(); this.pump(); return; }
    const c = this.cache.get(this.s.i);
    if (!c || !c.url) { this.stalled = this.s.status === 'playing'; this.set({ status: 'buffering' }); this.pump(); return; }
    // On a device that makes speech slower than it plays, a stall waits for half a minute of speech to be ready,
    // so playback runs on for a while instead of stopping after every sentence.
    if (this.stalled && this.s.slow && this.s.status === 'buffering') {
      let ahead = 0;
      for (let k = this.s.i; k < this.segs.length && (isNative(this.segs[k]) || this.cache.get(k)?.url); k += 1) ahead += this.cache.get(k)?.dur || 0;
      const lastReady = this.cache.get(this.segs.length - 1)?.url;
      if (ahead < 30 * this.s.rate && !lastReady) { this.pump(); return; }
    }
    this.stalled = false;
    this.switching = true;
    this.audio.src = c.url;
    this.audio.playbackRate = this.s.rate;
    this.audio.defaultPlaybackRate = this.s.rate;
    this.audio.preservesPitch = true;
    this.audio.play().then(() => { this.switching = false; this.set({ status: 'playing' }); }, (e) => {
      this.switching = false;
      // Autoplay refused (no tap yet): wait for the play button.
      this.set({ status: 'paused', error: e?.name === 'NotAllowedError' ? '' : String(e?.message || e) });
    });
    this.media();
    this.pump();
  }

  /**
   * Arabic (or another script) in the device's own voice for that language, then on to the next segment. With no
   * such voice on the device, or with Arabic switched off, it is skipped.
   */
  speakNative() {
    const seg = this.seg, ss = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
    const v = this.s.arabic !== false || seg.name ? nativeVoice(seg.lang) : null;
    const token = (this.sysToken = (this.sysToken || 0) + 1);
    const after = () => { if (token === this.sysToken && (this.s.status === 'playing' || this.s.status === 'buffering')) this.advance(1); };
    if (!ss || !v) { this.set({ status: 'playing' }); setTimeout(after, 0); return; }
    this.switching = true;
    try { this.audio.pause(); } catch { /* none */ }
    this.switching = false;
    try { if (this.utt && (ss.speaking || ss.pending)) ss.cancel(); } catch { /* none */ }
    const u = new SpeechSynthesisUtterance(seg.text);
    u.voice = v; u.lang = v.lang;
    u.rate = Math.max(0.5, Math.min(2, this.s.rate * 0.95));
    u.onend = () => setTimeout(after, gapAfter(seg, this.segs[this.s.i + 1]) * 1000);
    u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') setTimeout(after, 0); };
    this.utt = u;
    ss.speak(u);
    this.set({ status: 'playing' });
    this.media();
  }

  setArabic(arabic) { savePrefs({ arabic }); this.set({ arabic }); }

  onEnded() {
    if (this.switching || this.audio.src === SILENCE || this.s.status !== 'playing') return;
    this.advance(1);
  }

  advance(step) {
    const i = this.s.i + step;
    if (i >= this.segs.length) { this.set({ status: 'done', i: this.segs.length - 1 }); this.media(); return; }
    this.set({ i });
    this.prune();
    if (this.s.engine === 'system') this.speakSystem(); else this.playCurrent();
  }

  /** First segment of the next (or previous) paragraph. */
  blockStart(dir) {
    const segs = this.segs, cur = segs[this.s.i]?.b;
    let i = this.s.i;
    if (dir > 0) { while (i < segs.length && segs[i].b === cur) i += 1; return Math.min(i, segs.length - 1); }
    // Back: to the start of this paragraph, or of the one before if already near its start.
    while (i > 0 && segs[i - 1].b === cur) i -= 1;
    const atStart = i === this.s.i && (this.s.engine === 'system' || this.audio.currentTime < 2);
    if (atStart && i > 0) { const prev = segs[i - 1].b; i -= 1; while (i > 0 && segs[i - 1].b === prev) i -= 1; }
    return i;
  }
  next() { this.jump(this.blockStart(1)); }
  prev() { this.jump(this.blockStart(-1)); }
  /** Jump to segment i, playing if we were playing. */
  jump(i) {
    const playing = this.s.status === 'playing' || this.s.status === 'buffering';
    if (!playing) { this.stopOutput(); this.set({ i, status: this.s.status === 'done' ? 'paused' : this.s.status }); this.prune(); this.pump(); return; }
    this.start(i);
  }

  toggle() {
    const st = this.s.status;
    if (st === 'playing' || st === 'buffering') this.pause();
    else if (st === 'loading') return;
    else this.start(st === 'done' ? 0 : this.s.i);
  }

  pause() {
    if (this.s.engine === 'system' || isNative(this.seg)) { this.sysToken = (this.sysToken || 0) + 1; try { speechSynthesis.cancel(); } catch { /* none */ } }
    if (this.s.engine !== 'system') this.audio.pause();
    this.set({ status: 'paused' });
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  }

  stopOutput() {
    this.switching = true;
    try { this.audio.pause(); } catch { /* none */ }
    this.switching = false;
    // Only cancel speech that is actually going: on iOS a cancel() just before speak() leaves it silent.
    if (typeof speechSynthesis !== 'undefined') { this.sysToken = (this.sysToken || 0) + 1; try { if (this.utt && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); this.utt = null; } catch { /* none */ } }
  }

  setRate(rate) {
    savePrefs({ rate });
    this.set({ rate, slow: this.stats.n >= 2 && this.s.rtf < rate * 1.05 });
    this.audio.playbackRate = rate;
    if (this.s.engine === 'system' && this.s.status === 'playing') this.speakSystem();
  }

  setVoice(voice) {
    savePrefs({ voice, engine: 'kokoro' });
    const was = this.s.status;
    const wasSystem = this.s.engine === 'system';
    this.gen += 1;
    for (const v of this.cache.values()) if (v.url) URL.revokeObjectURL(v.url);
    this.cache.clear();
    this.busy = 0; // running requests still finish in the workers; their results are dropped
    this.stats = { audio: 0, wall: 0, n: 0 };
    this.set({ voice, engine: 'kokoro', slow: false, rtf: 0 });
    if (wasSystem) this.stopOutput();
    if (was === 'playing' || was === 'buffering') this.start(this.blockStart(-1) === this.s.i ? this.s.i : this.segStartOfBlock());
    else if (modelReady) this.pump();
  }
  segStartOfBlock() { let i = this.s.i; const b = this.segs[i]?.b; while (i > 0 && this.segs[i - 1].b === b) i -= 1; return i; }

  useSystem() {
    savePrefs({ engine: 'system' });
    const was = this.s.status;
    this.stopOutput();
    const v = bestSystemVoice();
    this.set({ engine: 'system', sysVoice: v?.name || '', error: '' });
    if (was !== 'idle' && was !== 'paused' && was !== 'done') this.start(this.segStartOfBlock());
    else this.set({ status: was === 'idle' ? 'paused' : was });
  }

  setFollow(follow) { savePrefs({ follow }); this.set({ follow }); }

  speakSystem() {
    const ss = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
    if (!ss) { this.set({ status: 'error', error: 'This browser has no built-in voice.' }); return; }
    const token = (this.sysToken = (this.sysToken || 0) + 1);
    // iOS: cancel() right before speak() can make it silently say nothing, so only cancel what is still going.
    try { if (this.utt && (ss.speaking || ss.pending)) ss.cancel(); } catch { /* none */ }
    const seg = this.seg;
    const native = isNative(seg);
    const v = native ? (this.s.arabic !== false || seg.name ? nativeVoice(seg.lang) : null) : bestSystemVoice();
    if (native && !v) { setTimeout(() => { if (token === this.sysToken) this.advance(1); }, 0); return; }
    const u = new SpeechSynthesisUtterance(seg.name && !native ? seg.plain : seg.text);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = this.s.rate;
    u.onend = () => { if (token !== this.sysToken || this.s.status !== 'playing') return; setTimeout(() => { if (token === this.sysToken) this.advance(1); }, gapAfter(seg, this.segs[this.s.i + 1]) * 1000); };
    u.onerror = (e) => { if (token === this.sysToken && e.error !== 'interrupted' && e.error !== 'canceled') this.set({ status: 'error', error: `The device voice stopped (${e.error}).` }); };
    // Safari drops an utterance nobody holds on to, and then never says it ended: keep it.
    this.utt = u;
    if (ss.paused) ss.resume();
    ss.speak(u);
    if (!native) this.set({ sysVoice: v?.name || '' });
    this.media();
  }

  media() {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.metadata = new MediaMetadata({ title: this.title, artist: this.sectionLabel || 'Deep reading', album: 'Deep reading' });
      ms.playbackState = this.s.status === 'playing' || this.s.status === 'buffering' ? 'playing' : 'paused';
      if (!this.handlers) {
        this.handlers = true;
        ms.setActionHandler('play', () => this.start(this.s.i));
        ms.setActionHandler('pause', () => this.pause());
        ms.setActionHandler('previoustrack', () => this.prev());
        ms.setActionHandler('nexttrack', () => this.next());
        try { ms.setActionHandler('seekbackward', null); ms.setActionHandler('seekforward', null); } catch { /* unsupported */ }
      }
    } catch { /* unsupported */ }
  }

  destroy() {
    this.dead = true;
    this.stopOutput();
    this.gen += 1;
    for (const [k, fn] of Object.entries(this.on)) this.audio.removeEventListener(k, fn);
    for (const v of this.cache.values()) if (v.url) URL.revokeObjectURL(v.url);
    this.cache.clear();
    if ('mediaSession' in navigator) {
      try { for (const a of ['play', 'pause', 'previoustrack', 'nexttrack']) navigator.mediaSession.setActionHandler(a, null); navigator.mediaSession.metadata = null; } catch { /* none */ }
    }
    this.subs.clear();
  }
}
