# Writing workspace

This folder is where new deep readings are written before they go into the bank. It is committed and pushed, so a lost container loses at most a few minutes of work. It is not part of the app build.

- `BRIEF.md`: rules every writer follows (sources, quotations, format).
- `STYLE.md`: the house style.
- `QUEUE8.md`: the current queue of readings to write.
- `drafts/<id>/`: one folder per reading, holding:
  - `STATUS.md`, the progress note to resume from;
  - `sources.md`, the URLs and verbatim quoted passages;
  - `draft.md`, the latest draft text.
- `out/<id>.json`: finished readings, ready to ship.
- `src/<id>/`: saved source texts. This folder is git-ignored, because the texts may be copyrighted. Each `sources.md` lists the URLs so they can be fetched again.
- `ship.sh "<notes>" <id>...`: adds finished readings to the map and the bank, tests, builds, commits and pushes to main.
- `autosave.sh`: a background job that commits and pushes `work/` to the working branch every 4 minutes.
- `THIN.md`: one line per shipped or revised reading.

The quarantine rule still applies: never use the El-Kassar 2001 thesis or anything derived from it.
