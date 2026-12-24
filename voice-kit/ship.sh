#!/bin/bash
# usage: bash voice-kit/ship.sh b-NN [b-MM ...]
# Applies the checked edits for those batches to the newest site, bumps the version, runs the tests and pushes.
# Safe to run while the cloud session is also shipping: it starts from the latest main each time and retries.
set -e
cd "$(git rev-parse --show-toplevel)"
ids=$(for b in "$@"; do grep "^$b " voice-kit/batches.txt | cut -d' ' -f2-; done)
[ -n "$ids" ] || { echo "no such batch"; exit 1; }
for try in 1 2 3 4 5; do
  git fetch -q origin main
  git checkout -q -B voice-local origin/main
  python3 voice-kit/kit.py apply $ids
  python3 - "$*" <<'PY'
import json,sys
p='public/samples/index.json'; d=json.load(open(p)); d['version']+=1; d['notes']='Smoother, more readable prose ('+sys.argv[1]+')'
json.dump(d,open(p,'w'),ensure_ascii=False,indent=2); open(p,'a').write('\n'); print('version',d['version'])
PY
  npm test 2>&1 | grep -q "^# fail 0" || { echo "TESTS FAILED"; npm test 2>&1 | tail -20; exit 1; }
  for b in "$@"; do echo "$b" >> voice-kit/done.txt; done
  git add public/samples voice-kit/done.txt
  git commit -qm "Voice pass: smoother, more readable prose ($*)"
  if git push -q origin HEAD:main; then git push -q origin HEAD:claude/sweet-lovelace-v9uc40 || true; git log --oneline -1; exit 0; fi
  echo "main moved, retrying ($try)"; sleep $((try * 10))
done
echo "push failed 5 times"; exit 1
