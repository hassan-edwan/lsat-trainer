// Embed the search items with bge-small-en-v1.5 (int8 ONNX) and write public/search/.
// Usage: node scripts/embed-search.mjs <items.json> <modelsDir>
import fs from 'node:fs';
import { pipeline, env } from '@huggingface/transformers';
const [items, models] = [JSON.parse(fs.readFileSync(process.argv[2])), process.argv[3]];
env.localModelPath = models; env.allowRemoteModels = false;
const f = await pipeline('feature-extraction', 'Xenova/bge-small-en-v1.5', { dtype: 'q8' });
const D = 384, B = 32, vec = new Float32Array(items.length * D);
const t0 = Date.now();
for (let i = 0; i < items.length; i += B) {
  const batch = items.slice(i, i + B).map((x) => (x.type === 'word' ? `${x.tr || ''}: ${x.sub}. ${x.text}` : `${x.title}. ${x.text}`));
  const o = await f(batch, { pooling: 'cls', normalize: true });
  vec.set(o.data, i * D);
  if (i % 1600 === 0) console.error(i, Math.round((Date.now() - t0) / 1000) + 's');
}
fs.writeFileSync(process.argv[2].replace(/\.json$/, '.f32'), Buffer.from(vec.buffer));
console.error('done', items.length, Math.round((Date.now() - t0) / 1000) + 's');
