#!/bin/bash
# Ship finished readings to the site: bash work/ship.sh "<banner notes>" <id> [<id> ...]
# Adds each work/out/<id>.json to the map and the bank (new or revised), rebuilds, tests, commits and pushes to
# main (which deploys) and to the working branch. Holds work/.lock so the autosave job never commits mid-ship.
set -euo pipefail
cd "$(dirname "$0")/.."
notes="$1"; shift
exec 9>work/.lock; flock 9
rm -rf work/batch; mkdir -p work/batch
for id in "$@"; do python3 work/integrate.py "$id"; done
python3 scripts/build-deep.py work/batch
node scripts/build-pron.mjs >/dev/null
v=$(python3 - "$notes" <<'PY'
import json, sys
f = 'public/samples/index.json'; d = json.load(open(f))
d['version'] += 1; d['notes'] = sys.argv[1]
json.dump(d, open(f, 'w'), ensure_ascii=False, indent=2); open(f, 'a').write('\n')
print(d['version'])
PY
)
npm test 2>&1 | grep -E "^# (pass|fail)"
npm test >/dev/null 2>&1 || { echo "TESTS FAILED"; exit 1; }
npm run build 2>&1 | grep -E "built in|error" || true
git add public/samples src/data work .gitignore
git commit -q -m "Bank v$v: $*

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Ko2Mrg7mnbwL8e3aWLn8at"
for b in main claude/sweet-lovelace-v9uc40; do
  for i in 1 2 3 4; do git push -q origin HEAD:$b && break; sleep $((i*4)); done
done
git log --oneline -1
