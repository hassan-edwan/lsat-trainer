# Follow-up fixes (after the tightening pass)

Work through every item in work/tighten/LATER.md except the "Research-process notes" paragraph, which is done and needs no further work. Make each fix in work/tighten/cuts/<id>.json as "edits" (text) or "qedits" (questions). Edits are written against the ORIGINAL wording that `python3 work/tighten/tool.py show <id>` prints. If an earlier edit already changed that sentence, change that edit's "new" rather than adding a second edit. Then run `python3 work/tighten/tool.py apply <id>` until it prints OK. Read work/tighten/TASK.md for the general rules.

How to fix each kind of fault:
- **A name used before it is introduced, or never introduced:** introduce it at its first use with a short descriptor. Take the descriptor only from what the reading itself, or its "sources" list (the passage's `sources` field in /tmp/tighten-orig.json), says: a full name, a title, a university or a book. If neither gives anything, write "the scholar X" or "a study by X" and add nothing more. Never add a first name, date, post or fact from memory.
- **A thing mentioned once and never covered** (a case study, a survey, an agreement): either delete the clause or sentence that mentions it, if the reading does not need it, or rephrase it so it no longer claims more than the reading shows. Do not invent the missing content.
- **A loose join or garbled sentence:** a minimal rewording of that one sentence, keeping every fact.
- **The money reading's "This reading could not find that sentence…":** reword it plainly, for example "The sentence does not appear in the edition used here", and change Q6 to match. A right answer must stay right and a wrong one wrong.
- **Karbala (abdulwahhab):** do not change the dates. Leave the sentence as it is.
- **Khayyam 82.2:** make 82.2 agree with 29.5 about who gave the count, following 29.5.
- If an item turns out to be already fixed, note that and move on.

Do not cut anything else. Do not edit deep-readings.json or qpatch.json, and do not run git.
Report each item as fixed (with the new wording), already fixed, or left (with the reason).
