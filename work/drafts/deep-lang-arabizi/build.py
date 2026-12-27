import json,re
D='/home/user/lsat-trainer/work/drafts/deep-lang-arabizi/'
text=open(D+'draft.md').read().strip()
def Q(stem,choices,ans,types,diff,expl,setup_where,analysis,notes):
    return {"stem":stem,"choices":choices,"answer":ans,"types":types,"difficulty":diff,"skills":[],"flaws":[],
      "explanation":expl,"breakdown":{"setup":[{"label":"Task","text":setup_where[0]},{"label":"Where to look","text":setup_where[1]}],
      "analysis":analysis,"choices":[{"note":n} for n in notes]}}
qs=[]
qs.append(Q("Which one of the following most accurately expresses the main point of the reading?",
 ["Arabizi arose because early phones and browsers could not display Arabic script, and it is now fading steadily as Arabic keyboards and input improve.",
  "Online writing in Arabizi and dialect has raised disputes about the standard that current evidence, including work on language models, leaves open.",
  "Computational linguists have shown that the Arabic dialects are separate languages, refuting the view that they are corrupted forms of fuṣḥā.",
  "Language models that answer in the standard by default are protecting fuṣḥā from the damage that social media writing has done to it.",
  "Ferguson's model of diglossia has been replaced in both linguistics and computing by a continuous scale of dialectness that all sides accept."],
 "B",["rc-main-point"],3,
 "The reading sets out the rival views of online Arabic writing (threat, ordinary adaptation, data for machines), follows them through keyboards, diglossia, spelling, datasets and language models, and ends by listing the disputes as open. B states that. The other choices each assert a verdict the reading withholds.",
 ("Find the statement that covers the whole reading rather than one section.","The third paragraph of the opening, which states the dispute, and the final section, which lists what remains open."),
 "The reading never declares a winner. Its last section says of the widest question that it is 'the least measured'. A correct answer must therefore describe an unresolved dispute across all the sections.",
 ["Too narrow and too confident. The reading treats keyboards as one disputed explanation and says 'None of the sources measures this directly.'",
  "CORRECT. It covers Arabizi, dialect writing and the machines, and matches the reading's refusal to settle the disputes.",
  "The reading reports that Zaidan and Callison-Burch hold this view and that most speakers reject it. It does not say the speakers' view was refuted.",
  "This is one possible reading raised in the last full section, alongside the AL-QASIDA authors' view that the default is a fault. The reading endorses neither.",
  "The reading presents Keleg's scale as contested, noting that defenders of fixed categories reply that many applications need a single answer."]))
qs.append(Q("The reading suggests that the AL-QASIDA finding that a few dialect examples improve a model's dialect output is relevant to the dispute over language models because it",
 ["proves that post-training data contains no dialect at all",
  "shows that Arabic-specialised models outperform the general-purpose ones",
  "establishes that users prefer replies in their own dialect",
  "fits the view that the default to the standard is easily overridden",
  "demonstrates that tokenizers treat the dialects unfairly"],
 "D",["rc-inference"],4,
 "In the section on language models the reading gives the strongest case for the default and adds that the authors' 'finding that a few examples suffice to switch the model is consistent with it.' That view holds that 'the remedy is a better prompt.' D captures this.",
 ("Work out why the reading brings up the few-shot result in the argument.","The last paragraph of the section 'Fourteen turns to get Egyptian'."),
 "The defender of the default argues that answering in the standard is sensible and easy to change. A finding that a handful of examples switch the model supports the second half of that argument.",
 ["The reading says pre-training data 'likely includes many dialects' and says only that post-training data is mostly formal. It never claims there is no dialect.",
  "The reading reports the reverse: AceGPT performed worse than the stronger general models and SILMA worst of all.",
  "No user-preference study is reported. The reading lists user studies among the evidence that would bear on the question.",
  "CORRECT. The reading ties the few-shot result to the view that the default is sensible and can be changed by a prompt.",
  "Tokenization is discussed separately, and the reading reports ArabicBERT close to parity across dialects."]))
qs.append(Q("The author mentions that the hamza is 'the letter that Arabizi writes simply as 2' primarily in order to",
 ["link a keyboard problem to Arabizi's appeal in a way that fits two rival explanations",
  "show that Bouhajra's proposed keyboard was modelled on Arabizi conventions",
  "argue that Arabic spelling rules should be simplified to match Arabizi",
  "prove that Arabizi spread mainly among writers who did not know English",
  "illustrate how the numerals in Arabizi were chosen for their visual resemblance to letters"],
 "A",["rc-function"],4,
 "Right after the remark the reading says 'Read one way' this shows Arabizi spreads because Arabic input is awkward, and 'Read the other way, it supports Kessas'. The detail serves to connect Bouhajra's hamza problem with both explanations. A says this.",
 ("Identify the role of a detail in the argument of its paragraph.","The paragraph beginning 'The coincidence is suggestive' in 'Keyboards, or a habit?'"),
 "Function questions ask why the detail is there. Here the paragraph turns the detail into a test that would separate two hypotheses, and then notes that the sources do not run that test.",
 ["CORRECT. The paragraph uses the hamza to bring the keyboard explanation and Kessas's escape-from-rules explanation into contact.",
  "The reading says nothing about Bouhajra borrowing from Arabizi.",
  "The author recommends no reform of Arabic spelling.",
  "The claim about writers who did not know English is Kessas's, made in a different paragraph about early phones.",
  "Shape-based choice of digits is described in the first section, about 3 and 7. The hamza remark is about spelling choices, not shape."]))
qs.append(Q("Which one of the following, if true, would most seriously weaken the explanation that Arabizi spreads because typing Arabic remains awkward?",
 ["Arabizi use fell sharply in the years after Arabic-script support reached Android phones.",
  "Writers who use Arabizi often switch into English or French in the same message.",
  "Bouhajra's keyboard was adopted by few users outside Algeria.",
  "Arabizi is more common in the Maghreb than in Egypt or Lebanon, according to earlier studies.",
  "Arabizi use stayed level among writers who had Arabic keyboards with predictive text."],
 "E",["rc-weaken"],3,
 "The reading states the prediction directly: 'If keyboards are the cause, Arabizi should decline as predictive text and voice input improve.' If Arabizi stayed level among writers with good Arabic input, that prediction fails. E is the result that undercuts the keyboard explanation.",
 ("Find the fact that cuts against one causal explanation.","The end of 'Keyboards, or a habit?', where the reading sets out what each explanation predicts."),
 "The reading pairs each explanation with a prediction. Evidence that matches the rival prediction, persistence among writers with perfect keyboards, weakens the keyboard account.",
 ["This would strengthen the keyboard explanation, since use fell as input improved.",
  "Code-switching is a separate social reason the Philadelphia team gave. It does not show that better keyboards fail to reduce Arabizi.",
  "Low uptake of one proposed layout says little about whether good Arabic input reduces Arabizi.",
  "Regional differences may reflect French influence or other causes and do not test the keyboard explanation.",
  "CORRECT. Persistence despite good Arabic input is what the rival explanation predicts and the keyboard explanation does not."]))
qs.append(Q("Which one of the following best illustrates the assumption that Keleg calls Disjointedness?",
 ["A dataset that scores each sentence from 0 to 1 by how far it departs from the standard",
  "An annotator who rates a sentence as more colloquial than a speaker of another dialect does",
  "A system that labels a tweet only as Jordanian though Syrian readers accept it as their own",
  "A spelling convention that writes a Cairene word with the letter qāf to match its standard cousin",
  "A model that replies in the standard language to a question posed in Egyptian dialect"],
 "C",["rc-application"],3,
 "The reading defines Disjointedness as the assumption 'that each sentence belongs to exactly one variety', and notes Keleg's view that 'a sentence can be Syrian and Jordanian at once.' Giving a tweet a single country label when it is valid in two applies that assumption. C fits.",
 ("Apply a defined term to a new case.","The first and third paragraphs of 'Which dialect is this tweet?'"),
 "Disjointedness is about exclusive labels for varieties. The right case must show a single variety label hiding a sentence's validity in another variety.",
 ["This describes ALDi, the continuous score Keleg proposes against the Binarization assumption.",
  "This is the finding that speakers of different dialects score dialectness differently, a point about the scale, not about exclusive labels.",
  "CORRECT. One label for a sentence valid in two dialects is exactly the assumption Keleg criticises.",
  "This is CODA's spelling principle, unrelated to dialect labels.",
  "This is AL-QASIDA's finding about models defaulting to the standard."]))
qs.append(Q("The reading attributes each of the following to Keleg's thesis EXCEPT:",
 ["a proposed continuous score of dialectness for sentences",
  "the conclusion that language models are not diglossic",
  "the finding that most tested tweets could come from two or more countries",
  "the observation that its dataset contained no Latin-script Arabic",
  "the remark that Sa'idi Arabic is poorly represented online"],
 "B",["rc-except"],3,
 "The conclusion that the models 'are not truly diglossic' belongs to the AL-QASIDA authors, who reached it after finding that models 'translated poorly between standard and dialect'. Every other choice is credited to Keleg: ALDi, the result that '75% of the tweets could have originated from two countries or more', the dataset that 'does not have Arabic sentences written in Latin script', and the note on Sa'idi Arabic.",
 ("Find the one claim not credited to Keleg.","The sections on Ben Ali, dialect identification and language models, checking who is named for each claim."),
 "EXCEPT questions reward checking attribution. Four choices come from Keleg's thesis. One comes from the 2025 study of language models.",
 ["Keleg's thesis proposes ALDi, which 'places each sentence on a scale from 0, pure standard, to 1, highly colloquial.'",
  "CORRECT. This conclusion is drawn by the AL-QASIDA authors, not by Keleg.",
  "The lay summary of Keleg's thesis reports this result.",
  "The reading quotes the thesis noting that its multi-dialect dataset lacked Latin-script sentences.",
  "The reading says 'Keleg notes that Sa'idi Arabic, the speech of Upper Egypt, is poorly represented online.'"]))
for q in qs:
    L=[len(c) for c in q['choices']]; i='ABCDE'.index(q['answer'])
    assert L[i]<=max(L[:i]+L[i+1:]), (q['stem'][:40],L)
sources=[
 {"author":"Amr Keleg","title":"Improving the Modeling of Arabic Varieties in NLP (PhD thesis, University of Edinburgh)","year":2026,"note":"Anchor. https://era.ed.ac.uk/items/b979d671-d59a-4c7e-9762-edab9b7ac492/full ; Edinburgh Research Archive, the university's open repository, free download (thesis terms: no extensive quotation) ; read: abstract, lay summary, ch. 1, ch. 2 (varieties, orthography, diglossia, code-switching, dialect levels, resourcedness, ADI and NADI), ch. 4.1 (presidential speeches), ch. 7.3-7.4, limitations appendix ; Ferguson, Holes and Badawi quoted second-hand from it ; quoted words used: about 135"},
 {"author":"Kareem Darwish","title":"Arabizi Detection and Conversion to Arabic (EMNLP 2014 Workshop on Arabic Natural Language Processing)","year":2014,"note":"Support. https://aclanthology.org/W14-3629.pdf ; ACL Anthology open access ; read: abstract, introduction, challenges ; quoted words used: 62"},
 {"author":"Ann Bies, Zhiyi Song, Mohamed Maamouri, Stephen Grimes, Haejoong Lee, Jonathan Wright, Stephanie Strassel, Nizar Habash, Ramy Eskander and Owen Rambow","title":"Transliteration of Arabizi into Arabic Orthography: Developing a Parallel Annotated Arabizi-Arabic Script SMS/Chat Corpus (EMNLP 2014 ANLP workshop)","year":2014,"note":"Support. https://aclanthology.org/W14-3612.pdf ; ACL Anthology open access ; read: abstract, sections 1, 2.1-2.2, 4 ; quoted words used: 47"},
 {"author":"Omar F. Zaidan and Chris Callison-Burch","title":"Arabic Dialect Identification (Computational Linguistics 40:1)","year":2014,"note":"Support. https://aclanthology.org/J14-1006.pdf ; open access via the ACL Anthology ; read: abstract, sections 1-2 with footnotes, 2.3, 4 ; quoted words used: 45"},
 {"author":"Nizar Habash, Mona Diab and Owen Rambow","title":"Conventional Orthography for Dialectal Arabic (LREC 2012)","year":2012,"note":"Support. https://aclanthology.org/L12-1328.pdf ; ACL Anthology open access ; read: abstract, sections 1-2, 4-5 ; quoted words used: 33"},
 {"author":"Nathaniel R. Robinson, Shahd Abdelmoneim, Kelly Marchisio and Sebastian Ruder","title":"AL-QASIDA: Analyzing LLM Quality and Accuracy Systematically in Dialectal Arabic (Findings of ACL 2025)","year":2025,"note":"Support. https://aclanthology.org/2025.findings-acl.1137.pdf ; ACL Anthology open access ; read: abstract, section 1, 4.1, appendix note to Table 5 ; quoted words used: 36"},
 {"author":"Aleksandar Petrov, Emanuele La Malfa, Philip H. S. Torr and Adel Bibi","title":"Language Model Tokenizers Introduce Unfairness Between Languages (NeurIPS 2023)","year":2023,"note":"Support. https://ora.ox.ac.uk/objects/uuid:e15809fa-febd-4b98-aa77-966ec4838851 ; Oxford University Research Archive ; read: section 1, section 4 paragraph on dialects ; quoted words used: 0"},
 {"author":"Safia Kessas (صافية كساس)","title":"الاستعمال اللغوي في وسائل التواصل الاجتماعي عند الشباب العربي: الواقع والأسباب والآثار [Language usage in social media among Arab youth: reality, causes and effects] (Kesit Akademi Dergisi 5:18, 29-38)","year":2019,"note":"Support. https://dergipark.org.tr/en/download/article-file/1518314 ; DergiPark, the journal's own open-access platform ; whole article read ; al-Shuwayrikh's view known only through it ; quoted words used: 29 (English abstract), Arabic paraphrased and marked"},
 {"author":"Abd al-Malik Bouhajra (عبد المالك بوحجرة)","title":"اللوحة المثالية [The Perfect Keyboard] (Majallat al-Majma' al-Jaza'iri li-l-Lugha al-'Arabiyya 19:2, 125-142)","year":2023,"note":"Support. https://asjp.cerist.dz/en/article/240608 ; ASJP, the Algerian open-access journal platform ; read: abstracts and introduction ; quoted words used: 18 (English abstract), Arabic paraphrased and marked"},
 {"author":"Wikipedia contributors","title":"Arabizi; Egyptian Arabic Wikipedia (English Wikipedia)","year":2026,"note":"Support. https://en.wikipedia.org/wiki/Arabizi ; https://en.wikipedia.org/wiki/Egyptian_Arabic_Wikipedia ; encyclopedia, used as support only ; read: whole articles ; Panović and Al Sharani known only through the second ; quoted words used: 6"},
 {"author":"Edward William Lane","title":"An Arabic-English Lexicon (London, 1863-93)","year":1863,"note":"Support. Public domain, Perseus Digital Library, roots rqm, fSH, lhj, Em ; https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A2002.02.0024%3Aroot%3Drqm (and docs 0034, 0037, 0032) ; glosses quoted in the word study"},
]
links=[
 {"from":"deep-lang-hub","to":"deep-lang-arabizi","why":"How Arabic is written online: Arabizi's 3s and 7s, dialects in comment boxes, and language models that answer in fuṣḥā.","related":False},
 {"from":"deep-lang-script","to":"deep-lang-arabizi","why":"From the dotted letters of the scribes to Latin letters and digits typed on phones.","related":True},
 {"from":"deep-lang-arabizi","to":"deep-lang-token","why":"How tokenizers cut Arabic words, and why the same sentence costs more in Arabic than in English.","related":True},
 {"from":"deep-lang-modern","to":"deep-lang-arabizi","why":"The computing of standard Arabic words, and what happens when the dialects arrive as data.","related":True},
 {"from":"deep-lang-arabizi","to":"deep-now-platforms","why":"The platforms where Arabizi and dialect are written, and how their moderation reads Arabic.","related":True},
 {"from":"deep-lang-arabizi","to":"deep-db-language","why":"The older quarrel over fuṣḥā, the dialects and the letters, which online writing reopens.","related":True},
]
out={"passages":[{"id":"deep-lang-arabizi","title":"Ta7rir, t7rir, tahrir: Arabizi, dialect writing and Arabic online","subject":"humanities",
 "topics":["Arabizi","diglossia","dialect writing","Arabic NLP","large language models","fusha"],"text":text,"sources":sources,
 "track":"lang","level":2,"short":"Arabizi and Arabic online","links":links,
 "notes":"New: Arabizi, dialect writing and Arabic online, from the 3 for 'ayn to language models that will not speak Egyptian."}],
 "questions":qs}
json.dump(out,open('/home/user/lsat-trainer/work/out/deep-lang-arabizi.json','w'),ensure_ascii=False,indent=1)
# check explanation quotes
norm=lambda s:re.sub(r'\s+',' ',s.replace('’',"'").replace('‘',"'"))
T=norm(text)
for q in qs:
    blob=q['explanation']+' '+q['breakdown']['analysis']+' '+' '.join(n['note'] for n in q['breakdown']['choices'])
    for m in re.findall(r"'([^']{6,}?)'(?=[\s.,:;)]|$)",blob):
        if norm(m) not in T: print('MISSING:',m)
print('words',len(text.split()))
