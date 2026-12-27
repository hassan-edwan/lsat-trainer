#!/bin/bash
# Ship every tightened reading in work/tighten/out/ not yet listed in work/tighten/SHIPPED.txt.
set -euo pipefail
cd "$(dirname "$0")/../.."
exec 9>work/.lock; flock 9
touch work/tighten/SHIPPED.txt
ids=$(python3 - <<'PY'
import json, os
f = 'public/samples/deep-readings.json'; d = json.load(open(f))
done = set(open('work/tighten/SHIPPED.txt').read().split())
new = []
for s in d['tests'][0]['sections']:
    p = s['passages'][0]
    o = f"work/tighten/out/{p['id']}.json"
    if not os.path.exists(o): continue
    x = json.load(open(o))
    if x['text'] == p['text'] and x['questions'] == s['questions']: continue
    p['text'] = x['text']; s['questions'] = x['questions']; new.append(p['id'])
json.dump(d, open(f, 'w'), ensure_ascii=False)
open('work/tighten/SHIPPED.txt', 'a').write(''.join(i + '\n' for i in new if i not in done))
print(' '.join(new))
PY
)
[ -z "$ids" ] && { echo "nothing new"; exit 0; }
n=$(echo $ids | wc -w)
node scripts/build-pron.mjs >/dev/null
v=$(python3 - "$n" <<'PY'
import json, sys
f = 'public/samples/index.json'; d = json.load(open(f)); d['version'] += 1
d['notes'] = f"Tightened {sys.argv[1]} readings: repeats, side stories and duplicate citations cut"
json.dump(d, open(f, 'w'), ensure_ascii=False, indent=2); open(f, 'a').write('\n'); print(d['version'])
PY
)
npm test >/dev/null 2>&1 || { echo TESTS FAILED; exit 1; }
npm run build 2>&1 | grep -E "built in|error" || true
git add public/samples src/data work
git commit -q -m "Bank v$v: tightened $n readings

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Ko2Mrg7mnbwL8e3aWLn8at"
for b in main claude/sweet-lovelace-v9uc40; do for i in 1 2 3; do git push -q origin HEAD:$b && break; sleep 5; done; done
git log --oneline -1
