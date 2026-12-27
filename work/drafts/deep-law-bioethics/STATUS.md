# STATUS deep-law-bioethics
Started 2026-12-27. Phase: gathering sources.
Saved & usable (see sources.md): Lane (darura, maslaha, ruh); Rodwell Qur'an (23:12-14, 5:32, 2:173, 4:119);
AJIS open-access articles: Grundmann 2005 (brain death, 1986 IFA-OIC + 1987 MWL decisions) ; Padela 2022 (maqasid models, brain-dead pregnant woman case) ; Bouzenita 2011 (critic: darura/maslaha "Procrustes", brain death, IVF, stem cells; quotes 1986 resolution text via Moosa).
Candidate anchor: Padela 2022 or Grundmann 2005 (both AJIS OA).
Still needed: Inhorn IVF Sunni/Shia (Springer 503 'backend unhealthy' twice - service down, not bot check); Iran kidney market; abortion/ensoulment detail; cloning/gene editing; a source naming Amman as venue of 1986 session.
Host notes: ar.wikisource.org 429 too -> avoid ALL wikimedia hosts. link.springer.com 503 x3 (backend down). read.dukeupress 403, elischolar 403, cambridge search works but nothing relevant found. ncbi (PMC) not on allowlist; sacred-texts.com (non-www) not allowed; archive.org download nodes blocked, /stream/ works; core.ac.uk 403; mdpi.com 403; brill.com 403 (CloudFront); en.wikipedia.org 429 -> DO NOT request again; deepblue Cloudflare challenge; oapen & doab 403; escholarship search empty; dergipark search JS-only.
AJIS OJS search works: https://ajis.org/index.php/ajiss/search/search?query=...
Latest draft: draft.md (FULL draft, style+quote pass done, 28 quotes incl. labels; next: questions + json)

## PLAN (decided)
Anchor: Padela 2022. Supports: Grundmann 2005 (<=150 qw), Bouzenita 2011 (<=150 qw), Willoughby forum 2016, Hashmi x2, Rodwell, Lane.
Gaps to report: Sunni-Shi'i donor split (Inhorn) and Iran kidney market not covered (no source); "Amman" venue not in any saved source -> say "third session, October 1986".
Sections: opening (1986 decision, Gulf ICUs) / Two words for a method / The respirator question in 1986 / Mecca academy 1987 / Is a brain-dead patient dead? / The pregnant patient at nineteen weeks / When does the embryo become a person? / The test-tube baby and the third party / Who owns a kidney? / Cloning, CRISPR and "the creation of God" / Maqasid or fiqh at the bedside? / What remains open
Questions: questions.json written (6). Next: build out json.

## DONE 2026-12-27
Output written: work/out/deep-law-bioethics.json (6778 words, 11 sections, ~28 quotes incl. 2 short labels, 6 questions C A E B D A).
Quote check: quotecheck.py draft.md -> all OK except resolution (verified manually: page header splits it) and own marked translation.
Gaps (reported): Inhorn / Sunni-Shi'i donor split not covered; Iran kidney market not covered; Amman venue not stated (no saved source names it).
