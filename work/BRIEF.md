# Brief: writing one deep reading

You are writing one long reading for the LSAT-trainer deep-reading bank (an app in this repo). Read this brief and `work/STYLE.md` in full before you start, then your entry in `work/QUEUE8.md`.

## Do not lose work

The container can be replaced at any time, and everything not committed and pushed is lost.

- Work only inside `work/drafts/<id>/` (notes, plan, draft text, quote checker) and `work/src/<id>/` (saved source files). Write the final output to `work/out/<id>.json`.
- `work/src/` is git-ignored because source texts may be copyrighted. So that sources can be fetched again, keep `work/drafts/<id>/sources.md` up to date as you go: one entry per source with author, title, year, exact URL, legitimacy basis, the sections read, and every passage you quote, copied verbatim.
- Keep `work/drafts/<id>/STATUS.md` current: what is done, what is next, and the file holding the latest draft. A writer resuming after a restart must be able to continue from it alone.
- Save the draft text to `work/drafts/<id>/draft.md` after every section or two, not only at the end.
- A background job commits `work/` and pushes it every few minutes. Do not run git yourself.

## Length and shape

- 6,000 to 8,000 words, counted with Python `len(text.split())`, including the word-study block. Level-2 theme readings normally land around 7,000.
- 8 to 12 sections with `## ` headings. The text opens with no heading: a concrete scene, then a plain statement of the question and what is disputed. The last section is `## What remains open`: a plain account of the live disagreements, with no recap and no callback to the opening.
- One word-study block (format below), placed where the words come up, usually after the first or second section.
- Stage disagreements fairly: give each side its strongest case and the strongest objection to it. Give no verdict of your own. "The sources leave it open" is fine where true.

## Sources

Ground every paragraph in saved sources and attribute claims in the text ("Kuran argues", "the 1986 resolution states").

Allowed sources:
- Public-domain texts.
- Theses and papers on the author's own page or the author's institutional repository.
- Material the rights holder or publisher offers free (open-access journals, Liberty Fund/Econlib pages that are Liberty Fund editions, publisher open-access books).
- Encyclopedias (Stanford Encyclopedia of Philosophy, Wikipedia), used as support, not as the anchor.

Never use:
- Unauthorized copies of in-copyright books or articles: archive.org user uploads, shadow libraries, re-hosted scans, pirate PDF sites (noor-book, foulabook, kotobati and the like), a publisher's article re-posted on an unrelated site or a course page, or a file stamped "downloaded by <some other university>".
- Anything in a `quarantine` folder, and the El-Kassar 2001 thesis or anything derived from it.

Network conduct:
- Use curl's default user agent. Never set `-A` or `--user-agent` or add browser headers.
- One request per command. No loops of requests and no retry tricks.
- After one 429 from a host, stop requesting that host for the whole task.
- Never work around bot checks, logins, paywalls, rate limits or the network allowlist. If a host is blocked, note it in `STATUS.md` and use another legitimate source.

## Quotation limits

- About 25 substantive quotations per reading, meaning passages longer than about three words. Titles and labels do not count. An original quoted together with its marked translation counts once. Count before you finish.
- At most about 150 quoted words from any one in-copyright support source, and up to about 800 from the one anchor source.
- Durham University theses: paraphrase only, never quote.
- Check every quotation verbatim against the saved source with a small script (normalise whitespace, quote marks and diacritics). Fix or drop anything that does not match.
- Never write an unmarked translation of your own. Mark your own renderings "(this reading's translation)".
- Qur'an: quote only Pickthall or Rodwell, from a saved copy. Never correct or supply sacred text from memory.
- Hadith: quote only from a named, saved, published translation. Otherwise paraphrase.
- Copyrighted poems and lyrics: a line or two at most, and only as a saved source quotes them.

## Content rules

- No pronouns for modern scholars unless a saved source states them. Use names or constructions such as "the book argues".
- No coverage of the Gaza genocide. Gaza may appear as geography.
- Armed struggle appears only as history and evidence, with no operational, tactical, weapon or targeting detail.
- Surveillance and technology: documented cases only, nothing that works as a how-to.
- Recent events are given as dated reports ("in a 2024 report…").
- No personal information about the app's user.

## Word-study block

Exact format, one word per line, using Lane's Lexicon (public domain) from a saved copy:

```
:::words
حرية | hurriyya | ح ر ر | 'The state, or condition, of freedom; contr. of slavery' (Lane) | one plain sentence on how the word bears on this reading
:::
```

Use 3 to 6 words. Lane glosses are quoted verbatim and count toward the word limit, not the quotation count.

## Questions

Write six LSAT reading-comprehension questions, each with five choices and exactly one best answer that can be defended from the text alone.

- Mix types: one `rc-main-point`, plus several of `rc-detail`, `rc-inference`, `rc-function`, `rc-comparative`, `rc-application`, `rc-strengthen`, `rc-weaken`, `rc-point-at-issue`, `rc-except`, `rc-attitude`.
- Difficulty 3 or 4.
- Spread the answer letters, and keep the correct choice no longer than the others.
- Every phrase an explanation quotes must appear in the text word for word.

## Output

Write `work/out/<id>.json` as below. `track` is a field id from `TRACKS` in `src/data/deepMap.js`. `level` is 2 (theme) unless the queue entry says otherwise. `short` is a 2-6 word label for the map. `links` has 3 to 6 entries:
- one parent link `{from: <a level-1 or level-2 reading in the same track>, to: <id>, why: "...", related: false}`;
- the rest `related: true`, in either direction, to existing ids.
- Every id you link must already exist in `NODES` in `src/data/deepMap.js`.
- Each `why` is a full clause of more than 20 characters.

```json
{"passages":[{"id":"<id>","title":"Evocative main title: plain subtitle naming the subject","subject":"social-science|humanities|natural-science|law","topics":["..",".."],"text":"...","sources":[{"author":"..","title":"..","year":2020,"note":"Anchor|Support. URL ; legitimacy ; sections read ; quoted words used: N"}],
  "track":"..","level":2,"short":"..","links":[{"from":"..","to":"..","why":"..","related":false}],
  "notes":"one line for the app's 'New' banner"}],
 "questions":[{"stem":"..","choices":["..","..","..","..",".."],"answer":"B","types":["rc-main-point"],"difficulty":3,"skills":[],"flaws":[],
  "explanation":"..","breakdown":{"setup":[{"label":"Task","text":".."},{"label":"Where to look","text":".."}],"analysis":"..","choices":[{"note":".."},{"note":".."},{"note":"CORRECT. .."},{"note":".."},{"note":".."}]}}]}
```

Look at an existing reading for the house format, for example with:

```
python3 -c "import json;d=json.load(open('public/samples/deep-readings.json'));s=[s for s in d['tests'][0]['sections'] if s['id']=='deep-thy-liberty'][0];print(s['passages'][0]['text'][:3000])"
```

## Report

When done, report these items:
- word count and quotation count
- a section list
- sources used, with legitimacy notes
- hosts that failed
- anything left second-hand
- a one-line `THIN.md`-style summary: `NEW <id>: ...`

Do not touch anything outside `work/drafts/<id>/`, `work/src/<id>/` and `work/out/<id>.json`.
