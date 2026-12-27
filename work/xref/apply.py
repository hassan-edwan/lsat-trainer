"""Apply work/xref/fix-*.json to public/samples/deep-readings.json in place.
Each fix replaces one exact sentence (old) with new ('' deletes it, along with one adjoining space).
Refuses a fix whose old text is not found exactly once in its reading, or that would remove a phrase a
question explanation quotes. Prints a summary."""
import json, re, glob, sys
f = 'public/samples/deep-readings.json'
d = json.load(open(f))
by = {p['id']: (s, p) for s in d['tests'][0]['sections'] for p in s['passages']}
done = skip = 0
for fx in (sys.argv[1:] or sorted(glob.glob('work/xref/fix-*.json'))):
    for x in json.load(open(fx)):
        s, p = by[x['id']]
        t, old, new = p['text'], x['old'], (x['new'] if x['new'].strip() else '')
        if t.count(old) != 1:
            print('SKIP not unique/found', x['id'], old[:70]); skip += 1; continue
        if new:
            t2 = t.replace(old, new)
        else:
            t2 = t.replace(old + ' ', '', 1) if (old + ' ') in t else t.replace(' ' + old, '', 1) if (' ' + old) in t else t.replace(old, '', 1)
        quotes = [q for qq in s['questions'] for q in re.findall(r"['\"\u2018\u201c]([^'\"\u2019\u201d]{12,}?)['\"\u2019\u201d]", qq.get('explanation', '') + json.dumps(qq.get('breakdown', {}), ensure_ascii=False))]
        lost = [q for q in quotes if q in t and q not in t2]
        if lost:
            print('SKIP breaks question quote', x['id'], lost[0][:60]); skip += 1; continue
        p['text'] = re.sub(r'\n{3,}', '\n\n', t2); done += 1
json.dump(d, open(f, 'w'), ensure_ascii=False)
print('applied', done, 'skipped', skip)
