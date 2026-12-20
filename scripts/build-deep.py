"""Assemble verified deep readings into public/samples/deep-readings.json.

Usage: python3 scripts/build-deep.py <dir with deep-*.json files>
Each deep reading becomes its own untimed section of one test with purpose "deep". A passage that carries
`followsUp` (the id of a Reading passage) goes deeper on that passage and is linked from its card; one without
it is a standalone essay. All of them are listed in the Deep reading tab.
Deep readings never count toward the score, stats, drills or the mistake journal.
"""
import glob, json, re, sys

src = sys.argv[1]
out = 'public/samples/deep-readings.json'
try:
    sections = {s['id']: s for t in json.load(open(out))['tests'] for s in t['sections']}
except FileNotFoundError:
    sections = {}

for f in sorted(glob.glob(f'{src}/deep-*.json')):
    d = json.load(open(f))
    p = d['passages'][0]
    keep = {k: p[k] for k in ('id', 'followsUp', 'title', 'subject', 'text', 'topics', 'sources') if k in p}
    qs = []
    for i, q in enumerate(d['questions']):
        q = {k: v for k, v in q.items() if k not in ('number', 'id', 'skill')}
        q['passageId'] = p['id']
        q['stimulus'] = ''
        q['number'] = i + 1
        qs.append(q)
    sections[p['id']] = {
        'id': p['id'], 'kind': 'RC', 'timeLimitMinutes': 90,
        'title': p['title'] if 'followsUp' not in p else f"Deep reading: {p['title']}", 'passages': [keep], 'questions': qs,
    }

num = lambda sid: (0, sid) if 'hub' in sid else (1, sid) if not re.fullmatch(r'deep-p\d+', sid) else (2, int(re.sub(r'\D', '', sid)))
test = {
    'format': 'lsat-trainer/v1', 'id': 'deep-readings', 'name': 'Deep readings', 'purpose': 'deep',
    'source': 'Longer readings, some attached to the Reading passages and some standalone essays, assembled from the scholarship on each subject '
              'with every paragraph attributed to its sources. Untimed; not part of the score. Not LSAC material. MIT licensed.',
    'sections': [sections[k] for k in sorted(sections, key=num)],
}
json.dump({'tests': [test]}, open(out, 'w'), ensure_ascii=False)
print(f"{out}: {len(test['sections'])} deep readings")
