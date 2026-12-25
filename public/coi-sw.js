/*
 * Two jobs, both for the site's own files only (other sites' files pass through untouched):
 *
 * 1. Adds the two headers that let the page use several CPU cores for the read-aloud voice (cross-origin
 *    isolation: COOP same-origin + COEP require-corp). GitHub Pages can't send them itself.
 * 2. Keeps a copy of the app so it opens fast and works offline. Built files under assets/ have a content hash
 *    in their names, so a saved copy is always right and is served straight from the cache. The page itself
 *    (index.html) is fetched fresh when there's a connection and taken from the cache when there isn't; when
 *    a new version of the page arrives, the old built files are dropped. The question bank isn't cached here:
 *    the app already keeps it in IndexedDB.
 */
const PAGES = 'pages-v1';
const ASSETS = 'assets-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== PAGES && k !== ASSETS) await caches.delete(k);
  await self.clients.claim();
  precache();
})()));

function isolate(res) {
  if (res.status === 0 || res.type === 'opaqueredirect') return res;
  const h = new Headers(res.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  h.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

async function asset(req) {
  const cache = await caches.open(ASSETS);
  // ignoreVary: a file saved in the background was fetched without the page's Origin header.
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = isolate(await fetch(req));
  if (res.ok) cache.put(req, res.clone());
  return res;
}

// Save every built file in the background, so pages not yet opened also work offline.
async function precache() {
  try {
    const list = await (await fetch('asset-list.json', { cache: 'no-cache' })).json();
    const cache = await caches.open(ASSETS);
    for (const f of list) {
      if (await cache.match(f, { ignoreVary: true })) continue;
      const res = isolate(await fetch(f));
      if (res.ok) await cache.put(f, res);
    }
  } catch { /* offline or no list: files are saved as they're used instead */ }
}

async function page(req) {
  const cache = await caches.open(PAGES);
  try {
    const res = isolate(await fetch(req, { cache: 'no-cache' }));
    if (res.ok) {
      const old = await cache.match('page');
      const text = await res.clone().text();
      const changed = !old || (await old.text()) !== text;
      if (old && changed) await caches.delete(ASSETS); // a new build: old files are stale
      await cache.put('page', res.clone());
      if (changed) precache(); // not awaited: the page shows first
    }
    return res;
  } catch (err) {
    const hit = await cache.match('page');
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;
  const url = new URL(r.url);
  if (url.origin !== self.location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(page(r)); return; }
  if (url.pathname.includes('/assets/')) { e.respondWith(asset(r).catch(() => fetch(r))); return; }
  e.respondWith(fetch(r).then(isolate).catch(() => fetch(r)));
});
