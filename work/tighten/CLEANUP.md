# Clean-up pass: research notes left in tightened readings

The readings listed in your batch file were tightened before the rule on research notes. Remove those notes now.

1. For each id, run `python3 work/tighten/tool.py show <id>` and search the text for: saved for this reading, saved sources, sources saved, "the saved", not saved, on disk, be paraphrased, may not be quoted, could (not) consult, not among the sources, not among this reading's sources, anchor (meaning the main source), could not be opened/consulted/obtained, not on hand / not available for this reading, the sources this reading could open / has opened / has seen.
   A ship's anchor or other ordinary uses stay.
2. Fix each one in work/tighten/cuts/<id>.json. Add the sentence to "cut" if it is only such a note. Otherwise add an entry to "edits" ({"old","new"}) that drops the clause or says it plainly: "the sources used here", "the main source here is X", "No English translation is quoted here". Keep any real content: who said what, which edition is quoted, a translator credit.
   Existing edits apply in order to the ORIGINAL text, so write "old" against the original wording as `show` prints it. If an earlier edit already changed that sentence, change that edit's "new" instead of adding another.
3. The same phrases may sit in the questions (stems, choices, notes, explanations). Fix those with "qedits", following work/tighten/TASK.md's rules. A wrong answer must stay wrong and a right one right.
4. Run `python3 work/tighten/tool.py apply <id>` until it prints OK.
5. Do not cut anything else, do not edit deep-readings.json, qpatch.json or run git.

Report per reading: how many notes were fixed, and anything you were unsure about.
