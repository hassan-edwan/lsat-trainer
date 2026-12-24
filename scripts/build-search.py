"""Turn embedded search items into the site's search index and the meaning-based network.
Usage: python3 scripts/build-search.py <items.json>   (expects <items>.f32 beside it from embed-search.mjs)
Writes public/search/{meta.json,vectors.bin,terms.json,links.json} and src/data/semanticLinks.js."""
import json, re, sys, unicodedata, collections, os, urllib.parse
import numpy as np

src = sys.argv[1]
items = json.load(open(src))
V = np.fromfile(src[:-5] + '.f32', dtype=np.float32).reshape(len(items), 384)
os.makedirs('public/search', exist_ok=True)

def norm(s):
    s = unicodedata.normalize('NFD', (s or '').lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = re.sub(r"[ʿʾ‘’'`]", '', s)
    s = re.sub('[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]', '', s)
    s = re.sub('[أإآٱ]', 'ا', s); s = re.sub('[ىی]', 'ي', s); s = re.sub('[ةۃ]', 'ه', s); s = re.sub('[کك]', 'ك', s)
    return s
def toks(s): return [t for t in re.split(r'[^\w]+|_', norm(s)) if len(t) > 2]

# --- meta + int8 vectors (per-item scale) ---
T = {'reading': 'r', 'passage': 'p', 'word': 'w'}
meta = []
for x in items:
    if x['type'] == 'word':
        meta.append(['w', x['g'], x['title'], x['sub'], x['field'], f"#/words/{x['key']}", None, (x['text'] or '')[:180], x.get('tr') or ''])
    else:
        body = x['text']
        if x['type'] == 'reading' and body.startswith(x['sub'] + '. '): body = body[len(x['sub']) + 2:]
        meta.append([T[x['type']], x['g'], x['title'], x['sub'], x['field'], x['href'] if x['type'] == 'reading' else '#/reading/' + urllib.parse.quote(x['title'], safe=''), x.get('sec'), body[:220], ''])
m = np.abs(V).max(1); scale = (m / 127).astype(np.float32)
q = np.round(V / m[:, None] * 127).astype(np.int8)
open('public/search/vectors.bin', 'wb').write(scale.tobytes() + q.tobytes())
json.dump({'model': 'Xenova/bge-small-en-v1.5', 'dims': 384, 'items': meta}, open('public/search/meta.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# --- rare-term index over the full text (names, places, technical terms) ---
post = collections.defaultdict(list)
for i, x in enumerate(items):
    for t in set(toks(x['text'])): post[t].append(i)
terms = {}
for t, ids in post.items():
    if len(ids) <= 40 and not t.isdigit() or (t.isdigit() and len(t) == 4 and len(ids) <= 40):
        prev = 0; d = []
        for i in ids: d.append(i - prev); prev = i
        terms[t] = d
json.dump(terms, open('public/search/terms.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# --- the network: readings close in meaning, and links across sections ---
R = [i for i, x in enumerate(items) if x['type'] == 'reading']
W = [i for i, x in enumerate(items) if x['type'] == 'word']
P = [i for i, x in enumerate(items) if x['type'] == 'passage']
by = collections.defaultdict(list)
for i in R: by[items[i]['pid']].append(i)
pids = sorted(by)
C = np.stack([V[by[p]].mean(0) for p in pids]); C /= np.linalg.norm(C, axis=1, keepdims=True)
S = C @ C.T; np.fill_diagonal(S, -1)

sys.path.insert(0, '.')
existing = set()
src_links = open('src/data/deepMap.js').read()
for a, b in re.findall(r"\[\s*'([^']+)',\s*'([^']+)'", src_links[src_links.index('export const LINKS'):]):
    existing.add((a, b)); existing.add((b, a))
# pairs reviewed by hand and judged loose: never offered again
for a, b in json.load(open('scripts/link-blocklist.json')): existing.add((a, b)); existing.add((b, a))
field = {p: items[by[p][0]]['field'] for p in pids}
title = {p: items[by[p][0]]['title'] for p in pids}
# headings that recur across many readings ("Opening", "What it adds up to") say nothing about the link
hcount = collections.Counter(h for p in pids for h in {items[i]['sub'] for i in by[p]})
generic = {h for h, c in hcount.items() if c >= 8}
def why(a, b):
    ia = [i for i in by[a] if items[i]['sub'] not in generic]
    ib = [i for i in by[b] if items[i]['sub'] not in generic]
    if not ia or not ib: return 'Close in meaning throughout.'
    s = V[ia] @ V[ib].T; i, j = np.unravel_index(s.argmax(), s.shape)
    return f'Closest sections: “{items[ia[i]]["sub"]}” and “{items[ib[j]]["sub"]}”.'
sem = []; added = collections.Counter()
for ai, a in enumerate(pids):
    order = np.argsort(-S[ai])
    picks = [pids[k] for k in order[:3] if S[ai, k] >= 0.82]
    cross = next((pids[k] for k in order[:12] if field[pids[k]] != field[a] and S[ai, k] >= 0.78), None)
    if cross and cross not in picks: picks.append(cross)
    for b in picks:
        if (a, b) in existing or added[a] >= 6 or added[b] >= 6: continue
        existing.add((a, b)); existing.add((b, a)); added[a] += 1; added[b] += 1
        sem.append([a, b, why(a, b), 'related', round(float(S[ai, pids.index(b)]), 3)])
with open('src/data/semanticLinks.js', 'w') as f:
    f.write('// See-also links between readings found by meaning (bge-small sentence embeddings, scripts/build-search.py).\n')
    f.write('// Pruned by hand: pairs in scripts/link-blocklist.json are skipped. Each: [reading, reading, the closest sections of each, \'related\']. Generated: do not edit by hand.\n')
    f.write('export const SEMANTIC_LINKS = ' + json.dumps([s[:4] for s in sem], ensure_ascii=False, indent=0) + ';\n')

links = {'r': {}, 'w': {}}
studied = collections.defaultdict(set)
for x in items:
    if x['type'] == 'word': pass
WV, PV = V[W], V[P]
for ai, a in enumerate(pids):
    sw = WV @ C[ai]; sp = PV @ C[ai]
    ws = [[items[W[k]]['key'], items[W[k]]['title'], items[W[k]].get('tr') or '', items[W[k]]['sub'], items[W[k]]['lang']] for k in np.argsort(-sw)[:10] if sw[k] > 0.62][:6]
    ps = [items[P[k]]['title'] for k in np.argsort(-sp)[:3] if sp[k] > 0.70]
    links['r'][a] = {'w': ws, 'p': ps}
RV = V[R]
for k in W:
    s = RV @ V[k]; out = []; seen = set()
    for j in np.argsort(-s)[:30]:
        x = items[R[j]]
        if x['pid'] in seen or s[j] < 0.60: continue
        seen.add(x['pid']); out.append([x['pid'], x['sec'], x['title'], x['sub']])
        if len(out) == 3: break
    links['w'][items[k]['key']] = out
json.dump(links, open('public/search/links.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(meta), 'items;', len(terms), 'rare terms;', len(sem), 'new related links; sim pct', np.percentile(S[S > -1], [50, 90, 99]).round(3))
for f in os.listdir('public/search'): print(f, os.path.getsize('public/search/' + f))
