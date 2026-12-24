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
export const VOICES = [
  { id: 'af_heart', name: 'Heart', note: 'American, warm' },
  { id: 'af_bella', name: 'Bella', note: 'American, bright' },
  { id: 'bf_emma', name: 'Emma', note: 'British' },
  { id: 'bm_george', name: 'George', note: 'British, deeper' },
];
export const RATES = [0.9, 1, 1.15, 1.3];
export const MODEL_MB = 92;

const getJSON = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return d; } };
const putJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
export const loadPrefs = () => getJSON(PREFS, { voice: 'af_heart', rate: 1, follow: true, engine: 'kokoro', downloaded: false });
export const savePrefs = (patch) => { const v = { ...loadPrefs(), ...patch }; putJSON(PREFS, v); return v; };

// Silence after a segment, in seconds: a beat after headings, a breath between paragraphs.
const gapAfter = (seg) => (seg.head ? 0.55 : seg.last ? 0.32 : 0.08);

function wavURL(samples, rate, padSec) {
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
export function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  const a = audioEl();
  if (SILENCE && !a.src) { a.src = SILENCE; a.play().catch(() => { unlocked = false; }); }
  try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { /* none */ }
}

/* ---- the voice workers, shared by every reading for the life of the page ----
 * Without cross-origin isolation (GitHub Pages) each worker runs the model on one core, so on phones with spare
 * cores a second worker, with its own copy of the model, roughly doubles how fast speech is made. The second one
 * loads from the browser's cache after the first has downloaded the model. */
let nextId = 1;
const pending = new Map();
const pool = []; // { w, jobs, ready }
const listeners = new Set();
const wasmPaths = () => ({ mjs: `${new URL(`${BASE}ort/ort-wasm-simd-threaded.mjs`, location.href)}`, wasm: `${new URL(`${BASE}ort/ort-wasm-simd-threaded.wasm`, location.href)}` });
const DTYPE = (() => { try { return localStorage.getItem('tts-dtype') || 'q8'; } catch { return 'q8'; } })();
export const POOL_SIZE = (() => {
  try { const v = +localStorage.getItem('tts-workers'); if (v >= 1 && v <= 4) return v; } catch { /* none */ }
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
    if (data.type === 'ready') slot.ready = true;
    if (data.type === 'error' && !slot.ready && pool.indexOf(slot) > 0) { slot.dead = true; return; } // an extra worker that failed: carry on with one
    if (pool.indexOf(slot) === 0) for (const fn of listeners) fn(data);
  };
  slot.w.onerror = (e) => { if (pool.indexOf(slot) === 0) for (const fn of listeners) fn({ type: 'error', message: e.message || 'The voice worker failed to start' }); else slot.dead = true; };
  slot.w.postMessage({ type: 'load', wasmPaths: wasmPaths(), dtype: DTYPE });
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
        listeners.delete(fn); modelReady = true; resolve();
        while (pool.length < POOL_SIZE) spawn();
      } else if (d.type === 'error') { listeners.delete(fn); pool.shift()?.w.terminate(); reject(new Error(d.message)); }
    };
    listeners.add(fn);
    if (!pool.length) spawn(); else pool[0].w.postMessage({ type: 'load', wasmPaths: wasmPaths(), dtype: DTYPE });
  });
}
/** How many segments can be made at once right now. */
const capacity = () => pool.filter((x) => x.ready && !x.dead).length || 1;
function generate(text, voice) {
  const id = nextId++;
  const live = pool.filter((x) => x.ready && !x.dead);
  const slot = (live.length ? live : pool).reduce((a, b) => (b.jobs < a.jobs ? b : a));
  slot.jobs += 1;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    slot.w.postMessage({ type: 'gen', id, text, voice, wasmPaths: wasmPaths(), dtype: DTYPE });
  });
}

/** The device's best English voice for speechSynthesis, or null. */
export function bestSystemVoice() {
  const ss = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  if (!ss) return null;
  const vs = ss.getVoices().filter((v) => /^en[-_]/i.test(v.lang) || v.lang === 'en');
  const score = (v) => (/premium/i.test(v.name) ? 50 : 0) + (/enhanced/i.test(v.name) ? 40 : 0) + (/natural/i.test(v.name) ? 40 : 0)
    + (/siri/i.test(v.name) ? 35 : 0) + (/google (uk|us) english/i.test(v.name) ? 30 : 0)
    + (/en[-_](us|gb)/i.test(v.lang) ? 5 : 0) + (v.localService ? 1 : 0)
    - (/compact|eloquence|novelty|whisper|bad news|bells|bubbles|jester|organ|trinoids|zarvox|albert|boing|cellos|wobble|superstar|grandma|grandpa|rocko|shelley|flo|reed|sandy/i.test(v.name) ? 60 : 0);
  return vs.sort((a, b) => score(b) - score(a))[0] || null;
}

export class Narrator {
  constructor(segs, { title = '' } = {}) {
    this.segs = segs;
    this.title = title;
    const p = loadPrefs();
    this.s = { status: 'idle', i: 0, engine: p.engine, voice: p.voice, rate: p.rate, follow: p.follow, downloaded: p.downloaded, loaded: 0, total: 0, error: '', slow: false, rtf: 0, sysVoice: '' };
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

  /** Begin (or restart) reading at segment i. Call from a tap. */
  start(i = this.s.i) {
    this.unlock();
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
      while (k < this.segs.length && k < this.s.i + 14) {
        const c = this.cache.get(k);
        if (!c) break;
        if (c.dur) ahead += c.dur;
        k += 1;
      }
      if (k >= this.segs.length || ahead > 120 || k >= this.s.i + 14) return;
      this.request(k);
    }
  }

  request(idx) {
    const g = this.gen, seg = this.segs[idx];
    if (!this.busy) this.busySince = performance.now();
    this.busy += 1;
    const p = generate(seg.text, this.s.voice).then((r) => {
      if (g !== this.gen || this.dead) return null;
      const dur = r.samples.length / r.rate;
      // Real-time factor: seconds of speech made per second of wall-clock time spent making it.
      this.stats.audio += dur; this.stats.n += 1;
      const rtf = this.stats.audio / ((this.stats.wall + performance.now() - this.busySince) / 1000);
      // Slower than real time at the chosen speed (after a couple of samples): offer the system voice.
      this.set({ rtf, slow: this.stats.n >= 2 && rtf < this.s.rate * 1.05 });
      const v = { url: wavURL(r.samples, r.rate, gapAfter(seg)), dur: dur + gapAfter(seg) };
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
      if ((k < this.s.i - 1 || k > this.s.i + 16) && v.url) { URL.revokeObjectURL(v.url); this.cache.delete(k); }
    }
  }

  playCurrent() {
    if (this.dead || this.s.engine !== 'kokoro') return;
    const c = this.cache.get(this.s.i);
    if (!c || !c.url) { this.stalled = this.s.status === 'playing'; this.set({ status: 'buffering' }); this.pump(); return; }
    // On a device that makes speech slower than it plays, a stall waits for half a minute of speech to be ready,
    // so playback runs on for a while instead of stopping after every sentence.
    if (this.stalled && this.s.slow && this.s.status === 'buffering') {
      let ahead = 0;
      for (let k = this.s.i; k < this.segs.length && this.cache.get(k)?.url; k += 1) ahead += this.cache.get(k).dur;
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
    if (this.s.engine === 'system') { try { speechSynthesis.cancel(); } catch { /* none */ } } else this.audio.pause();
    this.set({ status: 'paused' });
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  }

  stopOutput() {
    this.switching = true;
    try { this.audio.pause(); } catch { /* none */ }
    this.switching = false;
    if (typeof speechSynthesis !== 'undefined') { this.sysToken = (this.sysToken || 0) + 1; try { speechSynthesis.cancel(); } catch { /* none */ } }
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
    try { ss.cancel(); } catch { /* none */ }
    const seg = this.seg;
    const u = new SpeechSynthesisUtterance(seg.text);
    const v = bestSystemVoice();
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = this.s.rate;
    u.onend = () => { if (token !== this.sysToken || this.s.status !== 'playing') return; setTimeout(() => { if (token === this.sysToken) this.advance(1); }, gapAfter(seg) * 1000); };
    u.onerror = (e) => { if (token === this.sysToken && e.error !== 'interrupted' && e.error !== 'canceled') this.set({ status: 'error', error: `The device voice stopped (${e.error}).` }); };
    ss.speak(u);
    this.set({ sysVoice: v?.name || '' });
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
