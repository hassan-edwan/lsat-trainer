# Tightening pass

The user approved the Jordan sample: it is about 12% shorter, made by cutting whole sentences and paragraphs only, and every kept sentence stays word for word. Apply the same method to each reading in your group file (`work/tighten/groups/gNN.txt`). Read `work/STYLE.md` first, especially the "Concision" and "Numbers" sections.

## For each reading id, in order

1. If `work/tighten/out/<id>.json` already exists, skip the reading. It is done.
2. Run `python3 work/tighten/tool.py show <id>`. It prints the text with every sentence numbered P.S. Lines tagged X are headings and the words block, and cannot be cut. Read the whole reading before deciding anything.
3. Decide the cuts. Cut whole sentences or whole paragraphs that do one of these:
   - repeat a point already made;
   - preview what is coming or recap what came before;
   - cite a second scholar or source for a claim already made;
   - tell a side story or give a minor detail that does not move the argument.
4. Keep these:
   - the opening scene;
   - the main argument, and every real dispute with both of its sides;
   - each named position that the "What remains open" ending mentions;
   - anything the questions rely on.
5. Aim for 8 to 20% shorter. Stop where more cutting would lose substance. Some readings will need under 5%, which is fine.
6. Write `work/tighten/cuts/<id>.json`:
   - `{"cut": ["P.S", "P", ...], "edits": [...], "qedits": [...]}`
   - `edits` are tiny exact replacements in the new text only. Use them to repair a dangling "also", "this", "again" or "the same", to name a person in full at first mention if the earlier mention was cut, or to apply the numbers rule: when sources give slightly different figures or dates, keep only the larger figure. Do not reword or merge sentences.
   - `qedits` are exact replacements in the questions' JSON text. Use them only to repair a question note or "Where to look" that refers to cut material. Prefer keeping the sentence a question needs.
7. Run `python3 work/tighten/tool.py apply <id>`. Fix every PROBLEM line, either by un-cutting or with a qedit, and re-run until it prints OK.
8. Re-read the questions against your cuts. Each correct answer must still be supported by the text, and each wrong answer must still be wrong.

## Rules

- Never change a word inside a sentence you keep, beyond the tiny joins above.
- Never touch quotations, the words block or headings.
- Do not run git, and do not edit `deep-readings.json`. The tool writes `work/tighten/out/<id>.json`, and that file is the deliverable.
- Keep any scratch files in a scratchpad subfolder named after your group, such as `g07/`.

At the end, report one line per reading: `<id>: old -> new words`, plus anything you were unsure about.

## Faults already in the questions

If a question note, explanation or "Where to look" was already wrong before your cuts, fix it with a qedit. Wrong here means it names a heading that does not exist, misstates what the text says, or mentions someone the text never names. Keep the fix minimal and list it in your report.

## Leftover references to other readings

Every reading must stand alone. If you find a leftover reference to another reading, such as "the kalām reading", "told elsewhere" or "the overview of this field", remove it. Use a cut if the whole sentence is a pointer. Otherwise use a minimal edit that deletes just the clause.

## Re-running

`tool.py` always cuts from the bank as it was before this pass, so `apply` is safe to re-run at any time. The ship script picks up any revised out file.

## Dates are not statistics

The "larger figure" rule applies to counts and amounts only: deaths, people, money, area. It does not apply to dates. When sources give two dates for the same event, keep the date of the primary or better source, or the one the reading's main account uses, and drop the aside. Never pick a date because it is later. If you are unsure which date is right, keep the sentence as it is.

Leftover pointers like these were missed by the earlier pass, so search each text for "reading" and check every hit: "belongs to another reading", "The other reading tells", "as the career reading explains", "The theme reading on women", "the life reading", "the readings above". Uses of "reading" that mean an interpretation are fine and stay, as in "the mystical reading of the commentators" or "the nihilist reading".

A range or gap is only "slight" if the figures are within about 10% of each other (800,000 against 750,000). A wide range such as "between eight and twenty-five billion" is real uncertainty: keep it as it is.

## Patched questions

work/tighten/qpatch.json holds fixed repairs to a few original questions, mostly arguments the build had dropped. tool.py applies them before your qedits, so write your qedits against the patched wording, which `show` does not display. Never edit qpatch.json.

A pointer to another reading inside a `:::words` block may be removed too, by a minimal edit that deletes only the pointer clause. Keep every gloss, citation and quotation in the entry.

Obvious typos inside kept sentences (a stray letter, a doubled comma) may be fixed with a minimal edit. When a name is used a sentence or two before it is introduced, move the full name to the first use with a minimal edit.

## Notes about how the reading was researched

Some texts contain notes about the research process that a reader should never see: "the saved sources", "sources saved for this reading", "not saved", "on disk", "may be paraphrased but not quoted", "may not be quoted", "could not consult", "not among the sources", and "the anchor" or "anchor" used to mean the reading's main source (say the source's name instead). Remove each one. Cut the sentence if it is only such a note. Otherwise make a minimal edit: drop the clause, or say the same thing plainly ("the sources used here", "No English translation is quoted here"). Keep any real content, such as who said what or which edition is quoted.

Never change a figure that someone is reported as claiming ("Bukharans put the figure at 365"), and never change a figure inside a quotation. The larger-figure rule is only for two sources estimating the same thing.
