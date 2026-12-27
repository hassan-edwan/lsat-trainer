#!/bin/bash
# Commit and push work/ (briefs, drafts, outputs; never work/src) every few minutes, so a container change loses
# at most a few minutes of writing. Pushes only to the working branch, never to main. Run in the background:
#   bash work/autosave.sh &
cd "$(dirname "$0")/.."
while true; do
  sleep "${AUTOSAVE_EVERY:-240}"
  (
    flock -n 9 || exit 0
    git add work .gitignore 2>/dev/null
    if ! git diff --cached --quiet; then
      git commit -q -m "Autosave reading drafts

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Ko2Mrg7mnbwL8e3aWLn8at" && \
      git push -q origin HEAD:claude/sweet-lovelace-v9uc40 2>/dev/null
    fi
  ) 9>work/.lock
done
