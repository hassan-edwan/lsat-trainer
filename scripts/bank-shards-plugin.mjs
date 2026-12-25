// At build time: gives every bank file a content fingerprint in samples/index.json, and splits the large
// deep-readings.json into one small file per reading (samples/deep/<id>.<hash>.json), so the app's "Update now"
// downloads only what changed. public/ is left as it is; this only shapes the built copy in dist/.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);

export default function bankShards() {
  let outDir = 'dist';
  return {
    name: 'bank-shards',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir; },
    writeBundle() {
      const dir = join(outDir, 'samples');
      const ip = join(dir, 'index.json');
      if (!existsSync(ip)) return;
      const index = JSON.parse(readFileSync(ip, 'utf8'));
      const files = Array.isArray(index) ? index : index.files;
      const out = Array.isArray(index) ? { version: 1, files, retired: [] } : { ...index };
      out.hashes = {};
      for (const f of files) out.hashes[f] = hash(readFileSync(join(dir, f)));
      const deepFile = 'deep-readings.json';
      if (files.includes(deepFile)) {
        const raw = JSON.parse(readFileSync(join(dir, deepFile), 'utf8'));
        const test = raw.tests[0];
        const { sections, ...meta } = test;
        mkdirSync(join(dir, 'deep'), { recursive: true });
        const order = [];
        for (const sec of sections) {
          const body = JSON.stringify({ tests: [{ ...meta, sections: [sec] }] });
          const h = hash(body);
          writeFileSync(join(dir, 'deep', `${sec.id}.${h}.json`), body);
          order.push([sec.id, h]);
        }
        out.deep = { file: deepFile, test: meta.id, order };
      }
      writeFileSync(ip, `${JSON.stringify(out)}\n`);
    },
  };
}
