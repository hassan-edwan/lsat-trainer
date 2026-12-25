import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import localData from './scripts/local-data-plugin.mjs';
import bankShards from './scripts/bank-shards-plugin.mjs';

// The read-aloud voice (kokoro-js) is built on transformers.js v3, while search uses v4. Both run on one copy of
// onnxruntime-web, the app's own (v4's), so a single set of wasm files in public/ort/ serves both.
const sharedOrt = () => ({
  name: 'shared-onnxruntime',
  enforce: 'pre',
  async resolveId(id, importer, opts) {
    // kokoro-js's copy, and the read-aloud worker's own import (which would otherwise get the CPU-only bundle).
    if (!importer || !/kokoro-js[\\/]node_modules|tts\.worker\.js/.test(importer)) return null;
    // The WebGPU + wasm build, loading its wasm from public/ort/ (env.wasmPaths) rather than bundling a copy: the
    // voice runs on the phone's GPU where WebGPU is available, on the CPU otherwise.
    if (id === 'onnxruntime-web') return fileURLToPath(new URL('./node_modules/onnxruntime-web/dist/ort.webgpu.min.mjs', import.meta.url));
    if (id === 'onnxruntime-common') return this.resolve('onnxruntime-common', fileURLToPath(import.meta.url), { ...opts, skipSelf: true });
    return null;
  },
});

// `base: './'` lets the built app run from any subpath (e.g. GitHub Pages).
// Fixed ports (strictPort): your browser data is tied to the address, so the app
// should never quietly move to a new port. Your progress is also saved to data/.
export default defineConfig({
  plugins: [sharedOrt(), react(), bankShards(), localData({ dir: fileURLToPath(new URL('./data', import.meta.url)) })],
  worker: { format: 'es', plugins: () => [sharedOrt()] },
  optimizeDeps: { exclude: ['kokoro-js'] },
  base: './',
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
