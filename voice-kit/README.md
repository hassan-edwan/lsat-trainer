# Voice-pass kit

This folder lets Claude Code on your own computer rewrite deep readings in the approved voice, paid from your
own API credit, alongside the cloud session.

**Who does what.** The cloud session took over every batch on 24 December 2026, so `done.txt` lists them all and `kit.py next` prints ALL DONE. Nothing is left for this kit to run.
b-52). This kit does only the individual thinker and work readings (batches b-53 to b-83 in `batches.txt`, 122
readings). Finished batches are listed in `done.txt`, so either side can see what is done.

## One-time setup

Install Node.js 20 or later and Python 3, then:

```bash
npm install -g @anthropic-ai/claude-code
git clone https://github.com/hassan-edwan/lsat-trainer.git
cd lsat-trainer && git checkout claude/sweet-lovelace-v9uc40 && npm install
export ANTHROPIC_API_KEY="your key"
claude
```

Then type: **Run the voice kit: follow voice-kit/README.md, section "Instructions for Claude".**

## Cost

One batch (4 readings, about 30,000 words) is roughly 250,000 tokens with Opus, about $4–5. $100 covers about
20 batches. With `claude --model sonnet` it costs about a fifth as much, with slightly less polished prose.

## Instructions for Claude

You coordinate the voice pass for the batches in `voice-kit/batches.txt`. Repeat until `python3 voice-kit/kit.py next`
prints ALL DONE, or the user stops you:

1. `git pull -q origin main` (main is the live site; the cloud session pushes to it too).
2. `python3 voice-kit/kit.py next` gives the next batch: `b-NN id1 id2 id3 id4`. Take up to three batches at a time.
3. `python3 voice-kit/kit.py extract <ids>` for those readings.
4. Give each batch to its own subagent with this brief: "Do the voice pass in voice-kit/BRIEF.md (read it and
   voice-kit/SAMPLE.md first and follow them exactly; smoothness matters most) for readings <ids>. Inputs
   voice-kit/work/in/<id>.json; write voice-kit/work/out/<id>.json; drafts only in voice-kit/work/drafts-b-NN/. Run
   `python3 voice-kit/kit.py check <ids>` until every reading prints ok. Never run apply or ship.sh; never edit
   repo files. Report one line per reading." (No subagents available? Do the batch yourself, following BRIEF.md.)
5. When a batch's editor reports, run `python3 voice-kit/kit.py check <ids>`, read two or three edited paragraphs
   against the originals in work/in/ (smooth, nothing invented, quotations intact), then
   `bash voice-kit/ship.sh b-NN`. It must end with a commit line; if it prints TESTS FAILED or REJECTED, fix
   the output and rerun. If it says "the live reading changed since extract", re-extract and redo that reading.
6. Tell the user in one line which batch went live and the version number.

Rules that never bend: quotations stay character for character; no new facts, names, dates or numbers; no
pronouns for modern scholars unless the reading already used one there; no verdict on disputed questions;
never touch batches outside `batches.txt`.
