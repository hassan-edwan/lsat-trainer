/**
 * The read-aloud voice: Kokoro-82M (an open neural text-to-speech model) running in this worker, so generating
 * speech never blocks the page. The model (about 92 MB, 8-bit) comes from Hugging Face once, then the browser
 * keeps it in its cache.
 *
 * Messages in:  {type: 'load', wasmPaths}   {type: 'gen', id, text, voice}
 * Messages out: {type: 'progress', loaded, total}  {type: 'ready'}  {type: 'audio', id, samples, rate, ms}
 *               {type: 'error', id?, message}
 */
import { KokoroTTS, env } from 'kokoro-js';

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
        const out = await tts.generate(data.text, { voice: data.voice });
        const samples = out.audio;
        self.postMessage({ type: 'audio', id: data.id, samples, rate: out.sampling_rate, ms: performance.now() - t0 }, [samples.buffer]);
      } catch (e) {
        self.postMessage({ type: 'error', id: data.id, message: String(e?.message || e) });
      }
    });
  }
};
