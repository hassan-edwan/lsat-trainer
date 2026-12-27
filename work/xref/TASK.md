# Making each reading stand alone

The user's rule: every reading must stand on its own. A reading never refers to other readings: none before it, after it, beside it, or "in this collection". The map in the app does that job.

Each `batch-N.json` lists sentences flagged by a script. Every item has the reading id, the sentence, and the sentence before and after it. For each item, decide and write `fix-N.json`: a JSON list of `{"id": ..., "old": <the sentence exactly as given>, "new": <replacement>}`.

- **False positive** (no cross-reference): leave it out of fix-N.json. Examples:
  - "a reading of Kant", "on that reading", "the feminist readings", "LaRossa builds his reading": an interpretation.
  - "variant readings" or "Companion readings" of the Qur'an.
  - "this reading follows…": a self-reference that only says what this reading itself does. That one is fine.
- **Pure pointer**: the sentence only sends the reader elsewhere, for example "The reading on Heidegger tells why Badawi preferred the German." Set `"new": ""` to delete it. Check that the `before` and `after` sentences still join smoothly. If they don't, you may instead give a short neutral bridging sentence.
- **Mixed**: the sentence also carries content. Keep the content and drop the pointer.
  - "Faysal left by way of Dar'a and Haifa, and a year later the British made him king of Iraq, a story told in the reading on that country." becomes "Faysal left by way of Dar'a and Haifa, and a year later the British made him king of Iraq."
  - "The distinction, and what Kant built on it, are the subject of the reading on Kant." should be deleted, or rewritten as a statement about the distinction only if the surrounding text needs it.
  - "is not retold here" or "this section follows only…" phrasing that exists only because of another reading should go too.

Rules:
- Add no new facts and no new quotations. Only remove or rephrase what is there.
- Keep the house style in `work/STYLE.md`: plain, no "not just X but Y", no semicolons in new prose.
- `old` must be copied exactly, character for character, from `sentence`.
- Write `fix-N.json` to disk every 40 items or so, so that work survives a restart. If `fix-N.json` already exists when you start, resume after its last item.
- Touch nothing else.

## Adjoining sentences

If the `before` or `after` sentence also only makes sense because other readings exist, add a fix for it too, with the full sentence copied exactly from `before`/`after`. Examples: "This one keeps to…", "This reading takes the other side…", "The main source is again…", "What follows concerns…" when it is set against another reading. A plain statement of what this reading covers is fine and should be left alone.
