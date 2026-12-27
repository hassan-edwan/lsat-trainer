import json,re
D='/home/user/lsat-trainer/work/drafts/deep-mod-press/'
raw=open(D+'draft.md').read()
lines=raw.split('\n')
assert lines[0].startswith('TITLE:')
title=lines[0][6:].strip()
text='\n'.join(lines[1:]).strip()
def q(stem,choices,ans,types,expl,setup_where,analysis,notes):
    return {"stem":stem,"choices":choices,"answer":ans,"types":types,"difficulty":types and (4 if types[0] in('rc-point-at-issue','rc-strengthen','rc-function') else 3),
      "skills":[],"flaws":[],"explanation":expl,
      "breakdown":{"setup":[{"label":"Task","text":setup_where[0]},{"label":"Where to look","text":setup_where[1]}],
      "analysis":analysis,"choices":[{"note":n} for n in notes]}}
Q=[]
Q.append(q("Which one of the following most accurately expresses the main point of the reading?",
 ["Recent scholarship has shown that the Ottoman print ban was a European invention, so print's late arrival needs no further explanation.",
  "The Bulaq press, the Nahda newspapers and the Egyptian University each freed Arabic learning from the control of the state.",
  "Al-Azhar lost its authority in 1961 because Law 103 made its scholars into employees of a military government.",
  "Arabic print, newspapers and universities have been read both as engines of awakening and as tools of rulers.",
  "Satellite channels ended the pattern of state control over Arab media that Muhammad Ali set at Bulaq in 1822."],
 "D",["rc-main-point"],
 "The opening says these institutions \"have each been told as instruments of awakening\" and adds \"Each has also been told as an instrument of rule, built by governors and kept by them.\" Every section stages one form of that dispute, and the last section lists the disputes as open. A, C and E each take one side of a dispute the reading leaves open. B contradicts the reading's evidence of state control.",
 ["Find the claim that covers the whole reading.","The second paragraph of the opening and the section What remains open."],
 "The reading follows print, the press, al-Azhar, the university and modern media, and in each case sets the awakening story against the story of control without choosing.",
 ["Too strong. The reading reports the objection that a missing decree does not show Muslims were free to print, and it lists the delay's causes as open.",
  "The reading's evidence, from the 1822 order to the 1932 transfer, shows the state controlling these institutions.",
  "This is Bano's view, which the reading sets against Zeghal's and Mohamed's.",
  "CORRECT. It states the double reading the opening sets up and the reading's refusal to settle it.",
  "The reading reports that the channels served their patrons and lists this question as the newest open dispute."]))
Q.append(q("The reading's account of the bookseller Lane knew most strongly supports which one of the following?",
 ["Private printing in Cairo in the 1830s was impossible because the government owned the only press.",
  "For some Cairenes the obstacle to printing was religious scruple, not lack of demand or of a press.",
  "Lane believed that Muslim objections to printing were a pretext for protecting the scribes' trade.",
  "The bookseller eventually printed his books once the government press was opened to private customers.",
  "Religious objections to printing in Egypt concerned the content of books rather than the physical process of printing them."],
 "B",["rc-inference"],
 "The bookseller expected \"considerable profit\" and the reading notes that by Lane's time a few private individuals had permission to use the government press. It concludes: \"What stopped him was conscience.\" A is contradicted by that permission, C and D are unsupported, and E reverses the reading's point that the scruple \"attaches to the physical process\"",
 ["Infer what the bookseller case shows.","The second section, the paragraphs on Lane."],
 "The case removes two alternative explanations, market and access, and leaves conscience.",
 ["The reading says a few private individuals had obtained permission to use the government's press.",
  "CORRECT. He had a market and a press within reach, and conscience stopped him.",
  "Lane reports the scruples as sincere, and the scribes' costs come from Yazıcıgil and Izadpanah.",
  "The reading does not say what the bookseller later did.",
  "The reading says the scruple concerned ink, brush and impurity on the sacred name, that is, the process."]))
Q.append(q("The author discusses the daily newspaper in the section on whether print made the Nahda primarily in order to",
 ["show that Schwartz's argument about the manuscript trade of nineteenth-century Cairo rests on faulty or incomplete evidence",
  "explain why Müteferrika's press in Istanbul failed to produce an awakening",
  "illustrate how lithography allowed printers to imitate the hand of a scribe",
  "argue that the great Nahda newspapers were funded mainly by foreign governments and the Ottoman court",
  "present the strongest objection to the view that intellectual life made print last, not the reverse"],
 "E",["rc-function"],
 "The reading introduces it with \"The strongest objection comes from the newspaper\" and explains \"A book can be copied by hand. A daily paper cannot.\" The point is that political journalism needed the machine, which cuts against Schwartz's direction of causation. The reading does not call Schwartz's evidence faulty (A), and B, C and D belong to other paragraphs or sections.",
 ["Identify the role of the newspaper example.","The paragraph beginning The strongest objection."],
 "The example sets the limit of Schwartz's case: it may hold for books and weaken for the periodical press.",
 ["The reading says the objection limits the argument's reach, not that its evidence is wrong.",
  "The Istanbul puzzle is used to support Schwartz, in the paragraph before.",
  "Lithography appears in the summary of Schwartz's case, not in the objection.",
  "Patronage of the papers is discussed in the next section, on Hartmann.",
  "CORRECT. The newspaper is offered as the strongest objection to Schwartz's direction of causation."]))
Q.append(q("Bano and the view the reading attributes to Zeghal would most likely disagree about whether",
 ["state control since 1961 has eroded al-Azhar's influence or preserved it in a divided form",
  "Law 103 of 1961 added faculties of medicine, engineering, agriculture and commerce to al-Azhar's three older faculties",
  "al-Azhar issued rulings supporting the policies of Egyptian governments, from Nasser's socialism to Sadat's peace",
  "scholars within the Azhar system have publicly criticised its official leadership",
  "Azhar graduates are more likely than others to view the Islamists favourably"],
 "A",["rc-point-at-issue"],
 "Bano describes a path on which each blessing of state policy \"has spent some of its moral capital.\" The objection Bano reports from Zeghal is \"that subordination paid\" and \"On this reading the bargain kept al-Azhar's influence alive by dividing it.\" B and C are facts both accept. D is part of Zeghal's argument that Bano reports, not a disagreement. E is Mohamed's finding.",
 ["Find the claim on which the two positions differ.","The section Law 103 of 1961, the paragraphs on Bano and on Zeghal's periphery ulama."],
 "Both accept that the state controlled al-Azhar. They differ on what control did to its influence.",
 ["CORRECT. Bano sees decline along a path. Zeghal sees influence kept by dividing it between the official line and the periphery.",
  "The reading presents the new faculties as fact, not as disputed.",
  "Both accounts include al-Azhar's support for governments, from Nasser's socialism to the 1979 peace.",
  "The periphery ulama are part of Zeghal's case, which Bano reports without denying.",
  "This is Mohamed's survey result, which the reading says cuts against both views."]))
Q.append(q("If Mohamed's survey finding is accurate, it most directly calls into question which one of the following?",
 ["The claim that Law 103 of 1961 brought al-Azhar's degrees and faculties into line with the national university system.",
  "The claim that Taha Husayn was protected by the University in 1926.",
  "The assumption that a state controlling religious schools thereby controls its graduates' politics.",
  "The claim that al-Azhar resisted a ministry plan for a single Friday sermon in 2016.",
  "The assumption that Islamist movements draw most of their members from students at the secular state universities."],
 "C",["rc-inference"],
 "Mohamed finds that Azhar graduates lean toward the Islamists the state used the Azhar to oppose, and the reading concludes: \"Control of the institution did not deliver control of the people it taught.\" The other choices concern facts the finding does not touch.",
 ["Infer what the survey result undermines.","The paragraph on Mohamed's 2024 study at the end of the Law 103 section."],
 "The state's strategy assumed institutional control would shape graduates' politics. The survey finds the opposite tendency.",
 ["The survey is about political attitudes, not the structure of degrees.",
  "The 1926 affair is unrelated to the survey.",
  "CORRECT. The finding shows that state control of the schools did not produce the political loyalty the strategy expected.",
  "That episode comes from Bano and is not tested by the survey.",
  "The reading does not discuss where Islamists mainly recruit, beyond Mohamed's remark on professional profiles."]))
Q.append(q("Which one of the following discoveries, if made, would most strengthen the older account of why Muslims did not print in Arabic before 1727?",
 ["A ledger showing that Müteferrika's books sold for several times the price of manuscript copies.",
  "A sixteenth-century Ottoman court record in which a Muslim was penalised for printing in Arabic type.",
  "A letter by a European traveller repeating the report of a sultan's ban.",
  "Evidence that Jewish and Christian presses in Istanbul printed in Arabic letters in the 1600s.",
  "A nineteenth-century Egyptian history that dates the Arab awakening from the founding of the Bulaq press."],
 "B",["rc-strengthen"],
 "The older account holds that a prohibition, legal or customary, held print back. The reading says that \"Systematic study of Ottoman court and chancery records for the sixteenth and seventeenth centuries, looking for any case of a Muslim printer prosecuted or licensed, would move the question.\" A prosecution would show the restriction was enforced. A supports the economic explanation, C adds to the slight European testimony Schwartz discounted, E is the kind of nationalist history Schwartz said the ban story served, and D bears on minority printing, not on Muslims.",
 ["Find the evidence that best supports a ban or enforced restriction.","The section Did the sultans ban print? and the first item under What remains open."],
 "Schwartz's case rests on the absence of documents. A document showing enforcement against a Muslim printer would answer it directly.",
 ["Price evidence supports the scribes' cost explanation, not a prohibition.",
  "CORRECT. A recorded penalty would show that a restriction existed and was enforced.",
  "Schwartz's point is that such reports trace back to very slight European sources, so another would add little.",
  "Minority printing is already accepted by both sides and says nothing about Muslims.",
  "Such histories are, on Schwartz's account, part of why the ban story lasted, not evidence for it."]))
# check explanation quotes
for x in Q:
    for ph in re.findall(r'"([^"]+)"',x['explanation']):
        assert ph in text, ph
    assert len(x['choices'][ord(x['answer'])-65])<=max(len(c) for c in x['choices'])
passage={"id":"deep-mod-press","title":title,"subject":"humanities","topics":["printing","Bulaq press","Nahda periodicals","al-Azhar","Arab universities","Arab media"],
 "text":text,
 "sources":[
 {"author":"Hsu Cheng-Hsiang","title":"The First Thirty Years of Arabic Printing in Egypt, 1238-1267 (1822-1851): A Bibliographical Study (PhD thesis, University of Edinburgh)","year":1985,"note":"Anchor. https://era.ed.ac.uk/bitstreams/76d7d13b-71c4-41f4-b05f-fae19816f033/download ; thesis in author's institutional repository (Edinburgh ERA) ; read ch. 1-2 and 4 (Ottoman printing, Bulaq, trends, totals) ; quoted words used: about 80"},
 {"author":"Edward William Lane","title":"An Account of the Manners and Customs of the Modern Egyptians","year":1836,"note":"Support. https://www.gutenberg.org/cache/epub/70796/pg70796.txt ; public domain (Project Gutenberg) ; read passages on al-Azhar, scruples about printing, the government press ; quoted words used: about 120"},
 {"author":"Martin Hartmann","title":"The Arabic Press of Egypt","year":1899,"note":"Support. https://archive.org/stream/arabicpressofegy00hartuoft/arabicpressofegy00hartuoft_djvu.txt ; public domain, University of Toronto library scan ; read pp. 1-15 and list ; quoted words used: about 30"},
 {"author":"Ann Blair and Malika Zeghal","title":"Kathryn Schwartz, Book Historian of the Modern Middle East (Review of Middle East Studies 57:2)","year":2025,"note":"Support. https://www.cambridge.org/core/product/332F7012F00F4D7D87C3EB268E451DF6/core-reader ; free on publisher site ; read whole ; quoted words used: 32"},
 {"author":"Onur Fatih Yazıcıgil and Borna Izadpanah","title":"Crafting global typography: origins, dissemination, and adaptation of naskh types from Istanbul (Journal of the Royal Asiatic Society)","year":2026,"note":"Support. https://www.cambridge.org/core/journals/journal-of-the-royal-asiatic-society/article/crafting-global-typography-origins-dissemination-and-adaptation-of-naskh-types-from-istanbul/8B34BD1F60DD72A19497D4A5523D82BF ; open access CC BY ; read historical foundations, Beirut and al-Yaziji sections ; quoted words used: 35"},
 {"author":"Pierre Cachia","title":"Taha Husayn: his place in the Egyptian literary renaissance (PhD thesis, University of Edinburgh)","year":1951,"note":"Support. https://era.ed.ac.uk/bitstreams/cbf7a0f0-4d65-4acf-9e67-baaae71fea85/download ; institutional repository ; read pp. 60-77 ; quoted words used: 17"},
 {"author":"M. S. H. Soliman","title":"Planning for reform of university education in Egypt (PhD thesis, Institute of Education, University of London), vol. 2","year":1980,"note":"Support. https://discovery.ucl.ac.uk/id/eprint/10020110/ ; UCL Discovery repository ; read ch. 7 ; quoted words used: 12"},
 {"author":"Masooda Bano","title":"At the Tipping Point?: al-Azhar's Growing Crisis of Moral Authority (author's accepted manuscript)","year":2018,"note":"Support. https://ora.ox.ac.uk/objects/uuid:4e5a76d6-633c-4b01-aa48-6e2fbe019c10 ; Oxford ORA ; read whole ; quoted words used: 14"},
 {"author":"Ahmed Ezzeldin Mohamed","title":"The relationship between state-provided Islamic education and Islamism (Politics and Religion 17)","year":2024,"note":"Support. https://doi.org/10.1017/S1755048324000129 ; open access CC BY ; read historical overview and conclusion ; quoted words used: 26 (including a Zeghal phrase as quoted there)"},
 {"author":"Fatima el Issawi","title":"Egyptian Media Under Transition: In the Name of the Regime... In the Name of the People? (POLIS, LSE)","year":2014,"note":"Support. https://researchonline.lse.ac.uk/id/eprint/59868/ ; LSE repository ; read ch. 1 ; quoted words used: 28"},
 {"author":"Jessica Watkins","title":"Satellite Sectarianisation or Plain Old Partisanship? (LSE Middle East Centre Report)","year":2019,"note":"Support. https://researchonline.lse.ac.uk/id/eprint/100536/ ; LSE repository ; read introduction and section on satellite channels ; quoted words used: 6"},
 {"author":"Yezid Sayigh","title":"Praetorian Spearhead: The Military Role in the Evolution of Egypt's State Capitalism 3.0 (LSE Middle East Centre Paper 43)","year":2021,"note":"Support. https://eprints.lse.ac.uk/108516/ ; LSE repository ; read passages on media acquisitions ; quoted words used: 16"},
 {"author":"Kathryn A. Schwartz","title":"The Political Economy of Private Printing in Cairo as Told from a Commissioning Deal Turned Sour, 1871 (IJMES), abstract","year":2017,"note":"Support. https://www.cambridge.org/core/journals/international-journal-of-middle-east-studies/article/political-economy-of-private-printing-in-cairo-as-told-from-a-commissioning-deal-turned-sour-1871/44AA3718627CFE80D60D00A706837F18 ; publisher abstract only ; paraphrased ; quoted words used: 0"},
 {"author":"Edward William Lane","title":"An Arabic-English Lexicon","year":1863,"note":"Support. https://www.perseus.tufts.edu/hopper/ (roots TbE, nsx, SHf, jmE) ; public domain, Perseus Digital Library ; word-study glosses only"}],
 "track":"modern","level":2,"short":"Print, press and university",
 "links":[
  {"from":"deep-mod-hub","to":"deep-mod-press","why":"The institutions that carried modern Muslim thought, the press, the newspaper, al-Azhar and the university, and who controlled them.","related":False},
  {"from":"deep-db-nahdaorigins","to":"deep-mod-press","why":"The two stories of where the Nahda came from are tested here against the history of the printing press that both stories credit.","related":True},
  {"from":"deep-mod-press","to":"deep-now-platforms","why":"This reading ends with Arab media owned by a few states; the platforms that now carry Arab speech are taken up there.","related":True},
  {"from":"deep-mod-press","to":"deep-th-tahtawi","why":"Tahtawi ran the School of Languages whose translations Bulaq printed, and his own work is read there.","related":True},
  {"from":"deep-mod-press","to":"deep-db-jahili","why":"The 1926 affair over Taha Husayn's book is told here as a test of the university; the book's argument is read there.","related":True}],
 "notes":"New: His Personal Approval, on the Ottoman print-ban debate, Bulaq, the Nahda press, al-Azhar's 1961 law, the Egyptian University and who owns Arab media now."}
out={"passages":[passage],"questions":Q}
json.dump(out,open('/home/user/lsat-trainer/work/out/deep-mod-press.json','w'),ensure_ascii=False,indent=1)
print('words',len(text.split()),'answers',[x['answer'] for x in Q])
