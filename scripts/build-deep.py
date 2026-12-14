"""Assemble verified deep readings into public/samples/deep-readings.json.

Usage: python3 scripts/build-deep.py <dir with deep-pN.json files>
Each deep reading becomes its own untimed section of one test with purpose "deep". Its passage carries
`followsUp`, the id of the Reading passage it goes deeper on; the app shows it on that passage's card.
Deep readings never count toward the score, stats, drills or the mistake journal.
"""
import glob, json, re, sys

src = sys.argv[1]
out = 'public/samples/deep-readings.json'
try:
    sections = {s['id']: s for t in json.load(open(out))['tests'] for s in t['sections']}
except FileNotFoundError:
    sections = {}

for f in sorted(glob.glob(f'{src}/deep-p*.json')):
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
        'title': f"Deep reading: {p['title']}", 'passages': [keep], 'questions': qs,
    }

num = lambda sid: int(re.sub(r'\D', '', sid))
test = {
    'format': 'lsat-trainer/v1', 'id': 'deep-readings', 'name': 'Deep readings', 'purpose': 'deep',
    'source': 'Longer readings attached to the Reading passages, assembled from the scholarship on each subject '
              'with every paragraph attributed to its sources. Untimed; not part of the score. Not LSAC material. MIT licensed.',
    'sections': [sections[k] for k in sorted(sections, key=num)],
}
json.dump({'tests': [test]}, open(out, 'w'), ensure_ascii=False)
print(f"{out}: {len(test['sections'])} deep readings")
