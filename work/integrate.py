"""Put one finished reading on the map and into the batch for build-deep.

Usage: python3 work/integrate.py <id>
Reads work/out/<id>.json, adds the reading to NODES and its links to LINKS in src/data/deepMap.js (skipping any
already there), strips the map-only fields, and writes the bank copy to work/batch/<id>.json.
"""
import json, re, sys, os

rid = sys.argv[1]
d = json.load(open(f'work/out/{rid}.json'))
p = d['passages'][0]
assert p['id'] == rid, (p['id'], rid)
words = len(p['text'].split())
assert 5000 <= words <= 8200, f'{rid}: {words} words'
assert len(d['questions']) == 6, 'need six questions'
for q in d['questions']:
    assert len(q['choices']) == 5 and q['answer'] in 'ABCDE'

path = 'src/data/deepMap.js'
js = open(path).read()
esc = lambda s: s.replace('\\', '\\\\').replace("'", "\\'")
ids = set(re.findall(r"^  '(deep-[^']+)': \[", js, re.M))

if rid not in ids:
    short = p.get('short') or p['title'].split(':')[0]
    line = f"  '{rid}': ['{p['track']}', {int(p.get('level', 2))}, '{esc(short)}'],\n"
    i = js.index('};\n', js.index('export const NODES'))
    js = js[:i] + line + js[i:]
    ids.add(rid)

have = set(re.findall(r"^  \['(deep-[^']+)', '(deep-[^']+)'", js, re.M))
add = []
for l in p.get('links', []):
    a, b, why = l['from'], l['to'], l['why']
    if a not in ids or b not in ids:
        print(f'skip link {a} -> {b}: unknown id'); continue
    if (a, b) in have or len(why) <= 20:
        continue
    add.append(f"  ['{a}', '{b}', '{esc(why)}'" + (", 'related'" if l.get('related') else '') + "],\n")
    have.add((a, b))
i = js.rindex('];')
js = js[:i] + ''.join(add) + js[i:]
open(path, 'w').write(js)

for k in ('track', 'level', 'short', 'links', 'notes'):
    p.pop(k, None)
os.makedirs('work/batch', exist_ok=True)
json.dump(d, open(f'work/batch/{rid}.json', 'w'), ensure_ascii=False)
print(f'{rid}: {words} words, {len(add)} links added')
