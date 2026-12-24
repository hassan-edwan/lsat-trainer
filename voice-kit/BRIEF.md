# Voice pass: smooth, readable academic prose, every paragraph

You rewrite the prose of deep readings so they read like the best readable academic writers. The reader's first
requirement: it must be SMOOTH and must never read like forced or AI prose. All paths are relative to the repo root.

Read voice-kit/SAMPLE.md first: it is the approved target, on the Zhuangzi reading.

Input: voice-kit/work/in/<id>.json — every paragraph (`i`, `role`: opening / body / ending / fixed, `text`) and every
question with its answer. Output: voice-kit/work/out/<id>.json:
{"id": "<id>", "edits": [{"i": <index>, "text": "<new paragraph>"}, ...], "questions": [{"n": <index>, "stem"?: "...", "stimulus"?: "...", "choices"?: [...]}]}
Rewrite every opening, body and ending paragraph that can be improved (most can). Never touch role "fixed"
(headings and ::: blocks). Leave a paragraph out of `edits` only if it already reads perfectly.

## The voice: eleven principles, applied lightly and naturally
1. People doing things: subjects are people (or institutions acting), verbs are actions. Turn nominalisations
   ("the codification of", "the implementation of") into verbs ("jurists codified").
2. Familiar first, new last: begin sentences with what the reader already has, end on the new point. Flow should come
   from this, not from connecting phrases.
3. End sentences on the strong word.
4. Example before abstraction: give the case, then the principle it shows.
5. No assumed knowledge: the first time a person, term, work or event appears, say in a clause who or what it is
   (only from what the reading or its sources already say; never invent).
6. One point per paragraph, stated near its start.
7. Tension and consequence ("but", "so", "yet"), not "and then".
8. Each section (each paragraph right after a ## heading) opens on a real puzzle or tension the section works through,
   stated plainly (e.g. "Al-Jahiz admired eloquence more than almost anyone, yet he held that the ideas in a poem were
   common property."). Not a rhetorical question, not "Here is where".
9. Say why it matters: what was at stake for the people involved, and why it is still argued over, briefly.
10. Each side in its strongest form, in its own best terms, before the objection.
11. Hedge only where the sources are uncertain, and say so once.

## Smoothness and no AI tells (most important)
- Vary sentence length naturally. Prefer clear, flowing sentences; at most two semicolons in a paragraph.
- No forced wit, no clever flourishes, no aphorisms, no direct address to the reader ("you").
- Banned: "not X but Y" / "It is not X. It is Y." reveals; reflexive lists of three; chains of rhetorical questions;
  "delve", "tapestry", "testament to", "underscores", "nuanced", "landscape of", "realm", "vibrant", "a rich",
  "in essence", "ultimately", "crucially", "it's important to", "navigate the"; and the earlier stock phrases
  ("Notice", "Here is the", "Hold on to", "It is worth", "turns out", "in other words", "This is where", "The point is",
  "Note that", "Let us", "Remember", "when we reach", "not just/merely/simply"). Avoid em-dash chains.
- Read each paragraph back as a whole: if any sentence sounds written-for-effect, plain it down.
- Keep the earlier structure: opening = 2-3 sentences of scene, then the plain point; ending = plain statement of what
  remains open, no callback to the opening, no closing aphorism.

## Fidelity (the apply script enforces most of this)
- Quotations in any language stay character for character; never edit inside them or add quotation marks. Body and
  ending paragraphs must keep every quotation; only opening paragraphs may drop one.
- No new facts, names, dates or numbers. Clauses explaining who someone is must come from the reading itself.
- Keep attributions ("as Wikipedia reports", "in this reading's translation", translator names) and the "this
  reading's translation" note at the first Arabic/Persian quotation.
- Pronoun rule: no pronouns for modern scholars unless the original already used one there.
- Named sides, no verdict on disputed questions.
- Keep the same paragraphs in the same order (you may delete an opening paragraph by "text": ""). The reading may
  grow by at most ~250 words in total (explaining terms costs a little); usually it should shrink.

## Questions
You get every question. If your edits make any stem, stimulus or choice inaccurate, revise it so it is correct, with
the SAME correct letter and the same number of choices. Never change "answer".

## Check before you finish
python3 voice-kit/kit.py check <ids...> — fix every REJECTED line and rerun until all are "ok". Never run "apply" or ship.sh yourself (the coordinator does);
never edit the repo files. Write drafts and helper scripts only inside your own folder
voice-kit/work/drafts-<batch>/ (other editors share voice-kit/work). Report one line per reading.
