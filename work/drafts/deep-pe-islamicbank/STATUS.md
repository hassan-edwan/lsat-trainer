# STATUS deep-pe-islamicbank
Started 2026-12-27. Fresh start (no earlier STATUS).
Neighbour deep-pe-riba (read): already covers Mit Ghamr basics (Kahf/Latif versions), IDB 1975, Dubai, murabaha share stats (Akram 56-92%), Kuran (Islam and Mammon via Sarif, "mighty deceit"), El-Gamal Shari'a arbitrage, Usmani 85% sukuk (Wikipedia), Warde "semantics", Kahf "axioms of justice", Lloyd "easily shrugged off", Tantawi. AVOID repeating those quotes.

## Hosts
- pubs.aeaweb.org: not on allowlist (403).
- en.wikipedia.org: "too many requests" on first request -> treated as 429, not requested again.
- westminsterresearch.westminster.ac.uk: 429 -> stopped.
- eprints.soas.ac.uk: unreachable (502). core.ac.uk, mdpi, escholarship, link.springer, library.oapen.org REST, github.com HTML: bot checks / 403 / 503, not pursued.
- etheses.durham.ac.uk search: 410. ar.wikipedia: no tawarruq article.
- raw.githubusercontent.com works (Lane XML). openknowledge.worldbank.org REST API works.

## Sources saved (work/src/deep-pe-islamicbank/), all logged in sources.md as S1-S10
Kusuma 2014 WB sukuk; Latif 2016 (ANCHOR); Lloyd 2025; Hamed 2017; WB Malaysia 2020; WB Malaysia 2022; Lane (rbH, Sk, wEd, Hwl); WB/IsDB Global Report 2016; Balibek 2017 WB; Akram 2022.
Use *-raw.txt (pdftotext reading order) for quote checks.

## Plan
Title: "The Murabaha Syndrome: Islamic banks, sukuk and the quarrel over form and substance"
Opening: Sami Hamoud, Jordan, al-Shafi'i's Kitab al-Umm -> murabaha (Latif pp. 269-272).
Sections: 1 Mit Ghamr and the pilgrims' fund (1963); 2 Oil money in Jeddah and Dubai; [words block]; 3 The purchase-orderer's promise (murabaha); 4 Is the markup interest?; 5 Tawarruq; 6 Malaysia's state-built system; 7 Certificates of ownership (sukuk); 8 Usmani's 2007 statement and AAOIFI; 9 Who certifies (shari'a boards); 10 Real economy or relabelled (Kuran/El-Gamal vs defenders); 11 What remains open.
Links: parent deep-pe-riba; related deep-qh-maqasid, deep-pe-oil, deep-country-uae, deep-country-jordan, deep-emp-gulfcapital.

## Done
- sources gathered and logged
## Next
- write sections 6-11 (Malaysia, sukuk, Usmani/AAOIFI, boards, Kuran/El-Gamal, open); then quote check script (check_quotes.py), questions, JSON.
## Latest draft file
- draft.md (FULL DRAFT, quotes checked: 26 substantive, all OK via check_quotes.py). Next: questions + build.py -> out JSON
