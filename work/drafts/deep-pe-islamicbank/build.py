import json,re
D='/home/user/lsat-trainer/work/drafts/deep-pe-islamicbank/'
raw=open(D+'draft.md').read()
lines=raw.split('\n')
assert lines[0].startswith('# ')
title=lines[0][2:].strip()
text='\n'.join(lines[1:]).strip()+'\n'
ID='deep-pe-islamicbank'
sources=[
 {"author":"Jibril Latif","title":"Just Money and Interest: Moving Beyond Islamic Banking by Reframing Discourses (PhD thesis, Theology and Religion, University of Birmingham)","year":2016,
  "note":"Anchor. https://etheses.bham.ac.uk/id/eprint/6480/ (PDF /6480/1/Latif16PhD.pdf) ; author's institutional repository (UBIRA eTheses), copyright of the author, use acknowledged ; read pp. 197-200 (IDB, Dubai Islamic Bank, Mit Ghamr n. 239), pp. 268-278 (6.1.1-6.1.6: Kuran 1995, Saeed on oil funding, Hamoud and the murabaha, OCC 1999 letter, al-Masri, hiyal, Ibn al-Qayyim via Auda, binding promise via Hegazy, Laldin, Ayinde, sukuk, Shariah boards, Ullah, Rethel, Chong and Liu, Dar and Presley), p. 199 (Asutay) ; quoted words used: about 150"},
 {"author":"Ketut Ariadi Kusuma and Anderson Caputo Silva","title":"Sukuk Markets: A Proposed Approach for Development (World Bank Policy Research Working Paper 7133)","year":2014,
  "note":"Support. https://openknowledge.worldbank.org/handle/10986/20702 ; World Bank Open Knowledge Repository, free from the publisher (CC BY 3.0 IGO) ; read sections II-IV (definition, trends, Usmani's 2007 opinion, standardisation, asset-based and asset-backed structures, notes 6-21) ; quoted words used: about 70"},
 {"author":"World Bank Group and Islamic Development Bank Group","title":"Islamic Finance: A Catalyst for Shared Prosperity? Global Report on Islamic Finance","year":2016,
  "note":"Support. https://openknowledge.worldbank.org/handle/10986/25738 ; free from the publisher (IDB Group, some rights reserved, CC BY 3.0 IGO) ; read glossary (tawarruq), ch. 3 (theory and practice, Box 3.3 on Imam and Kpodar), ch. 4 (sukuk maturity and structures, IDB sukuk case, notes 8-9), infrastructure and shari'ah governance sections ; quoted words used: about 95"},
 {"author":"Haris Lloyd","title":"Ribā as asymmetry: Reconstructing the ethics of Islamic political economy (PhD thesis, University of Leeds)","year":2025,
  "note":"Support. https://etheses.whiterose.ac.uk/id/eprint/37928/ ; White Rose eTheses, the author's institutional repository, quoted with acknowledgement ; read introduction pp. 13-14 (n. 6, Ibn Taymiyya via El-Gamal) and pp. 181-185 (bay' al-'ina and tawarruq, sadd al-dhara'i, Kahf 2018) ; quoted words used: about 57"},
 {"author":"Mai Mohamed Awad Hamed","title":"Constructing Justice: A Practice-Dependence Approach to Islamic Finance (PhD thesis, University of Birmingham)","year":2017,
  "note":"Support. https://etheses.bham.ac.uk/id/eprint/7414/ ; UBIRA eTheses, author's institutional repository ; read abstract, ch. IV history (Mit Ghamr, Nasser Social Bank, Warde's phases, Arab and Malaysian models), contracts (murabaha, ijara), purification (Dubai Islamic Bank 1998), ch. VI evaluation of murabaha ; quoted words used: about 45"},
 {"author":"World Bank","title":"Malaysia: Islamic Finance and Financial Inclusion","year":2020,
  "note":"Support. https://openknowledge.worldbank.org/handle/10986/34519 ; free from the publisher (CC BY 3.0 IGO) ; read ch. 1 (sukuk share, Shari'ah Advisory Council 1997, 2009 law, 2019 Federal Court ruling, scholars), ch. 2.2 (IFSA 2013), ch. 3.5 and 3.8 (Bank Islam 1983, Tabung Haji, Ungku Aziz, n. 126 rescue) ; quoted words used: about 40"},
 {"author":"World Bank","title":"Islamic Finance and the Development of Malaysia's Halal Economy","year":2022,
  "note":"Support. https://openknowledge.worldbank.org/handle/10986/38043 ; free from the publisher (CC BY 3.0 IGO) ; read glossary (murabaha, tawarruq), Islamic banks' services table, section 3.3.5 ; quoted words used: about 34"},
 {"author":"Emre Balibek","title":"Establishing a Legal Framework for Sovereign Sukuk Issuance: A Public Debt Management Perspective (World Bank MFM Discussion Paper 18)","year":2017,
  "note":"Support. https://openknowledge.worldbank.org/handle/10986/27536 ; free from the publisher (CC BY 3.0 IGO) ; read sections 2-3 (AAOIFI 2008 definition, history of issuance) and conclusion (Nakheel) ; quoted words used: about 29, all AAOIFI's definition as printed there"},
 {"author":"Sitara Akram","title":"Riba Reconstructed (PhD thesis, University of Leeds)","year":2022,
  "note":"Support. https://etheses.whiterose.ac.uk/id/eprint/31945/ ; White Rose eTheses, quoted with acknowledgement ; read pp. 36-38 and p. 62 (Usmani's 2007-8 fatwa, AAOIFI review, Kahf's 'new power alliance') ; quoted words used: 3"},
 {"author":"Edward William Lane","title":"An Arabic-English Lexicon (London, 1863-93)","year":1863,
  "note":"Support. Public domain; Lane's Lexicon project TEI XML, https://github.com/laneslexicon/xml (r0.xml, _S0.xml, w0.xml, _H0.xml) ; entries r-b-h (p. 1009), s-k-k (sakk), w-'-d (p. 2953), h-w-l (hila, p. 676) ; glosses quoted in the word study only, plus three short words in the text"},
]
links=[
 {"from":"deep-pe-riba","to":ID,"why":"How the banks built on the riba debate actually work: the murabaha and its binding promise, tawarruq, Malaysia's state-built system, and sukuk after Usmani's 2007 statement.","related":False},
 {"from":ID,"to":"deep-qh-maqasid","why":"The quarrel over tawarruq and sukuk is a quarrel over whether a contract is judged by its form or by the purposes of the law.","related":True},
 {"from":"deep-pe-oil","to":ID,"why":"The first Islamic banks in Jeddah, Dubai and Kuwait were founded on the oil money of the 1970s.","related":True},
 {"from":ID,"to":"deep-country-uae","why":"The Dubai Islamic Bank of 1975 and the Nakheel sukuk belong to the history of the emirates.","related":True},
 {"from":ID,"to":"deep-country-jordan","why":"The murabaha that carries most Islamic finance was designed by a banker in Jordan in the late 1970s.","related":True},
 {"from":ID,"to":"deep-emp-gulfcapital","why":"Gulf banks and their sukuk issues are one channel through which Gulf capital moves into the world economy.","related":True},
]
def ch(n): return {"note":n}
Q=[]
Q.append({"stem":"Which one of the following most accurately expresses the main point of the reading?",
 "choices":[
  "The Islamic Development Bank's own 2016 report shows that Islamic banking has failed to share profit and loss, and so the industry should give up its claim to be Islamic.",
  "Malaysia's national Shari'ah council has settled the disputes over tawarruq and sukuk that still divide the decentralised banks of the Gulf states.",
  "Sami Hamoud misread al-Shafi'i, and because the murabaha rests on that misreading, every product built on it is unlawful under the classical schools.",
  "The industry's main contracts are defended as lawful sales and attacked as interest by another name, and the reading presents that dispute as unsettled.",
  "Usmani's 2007 statement ended guaranteed returns in sukuk and brought the whole market into line with the standards of AAOIFI."],
 "answer":"D","types":["rc-main-point"],"difficulty":3,"skills":[],"flaws":[],
 "explanation":"The opening says that everything about the industry 'has turned on how to describe what Hamoud did', setting the account of a lawful alternative against the account of a loophole, and the final section lists the murabaha, tawarruq, sukuk and Shari'ah boards as open questions without a verdict.",
 "breakdown":{"setup":[{"label":"Task","text":"Find the claim the whole reading is organised around."},{"label":"Where to look","text":"The third paragraph of the opening and the section 'What remains open'."}],
  "analysis":"The reading sets two descriptions of the industry against each other and follows them through each product. It ends by listing the disputes as open. The right answer must state the dispute and its unresolved status.",
  "choices":[ch("The report concedes that 'less than 6 percent of global Islamic financing is on a profit-sharing basis', but the reading never says the industry should drop its claim."),
   ch("Malaysia's council binds Malaysian courts, but the reading records that Malaysian banks use tawarruq while the majority of jurists reject organised tawarruq, so nothing is settled."),
   ch("The reading reports the critics' view of Hamoud's reading but gives no verdict on it."),
   ch("CORRECT. It names the two accounts the reading stages and the open status the last section gives them."),
   ch("Partnership sukuk fell after the statement, but the reading says AAOIFI's agreement with other bodies was still incomplete and the IDB's own sukuk fall short of the standard.")]}})
Q.append({"stem":"According to the reading, what effect did Kusuma and Caputo Silva attribute to Usmani's 2007 opinion on sukuk?",
 "choices":[
  "Issuance of sukuk based on partnership structures fell sharply in the Gulf.",
  "Malaysia stopped issuing sukuk in ringgit and moved its market to dollars.",
  "AAOIFI's standards became legally binding on the courts of its member states.",
  "The Islamic Development Bank converted its sukuk from asset-based to asset-backed.",
  "Murabaha sukuk became tradable in secondary markets outside Malaysia."],
 "answer":"A","types":["rc-detail"],"difficulty":3,"skills":[],"flaws":[],
 "explanation":"The section on Usmani's statement says that 'Kusuma and Caputo Silva record that issuance of partnership sukuk fell sharply in the Gulf after the statement'.",
 "breakdown":{"setup":[{"label":"Task","text":"Find a stated effect of the 2007 opinion."},{"label":"Where to look","text":"The section 'Usmani's statement of 2007', second paragraph."}],
  "analysis":"The reading states the effect directly. The other choices either reverse facts given elsewhere or attach a claim to the wrong institution.",
  "choices":[ch("CORRECT. This is the effect the paper records."),
   ch("The reading says Malaysian sukuk are 'mostly in ringgit on the domestic market' and gives no such change."),
   ch("Binding force on courts is a feature of Malaysia's own council under the 2009 law, not of AAOIFI, whose membership 'is optional'."),
   ch("The 2016 report says the IDB's sukuk are still asset-based."),
   ch("The reading says murabaha sukuk are not tradable in the secondary market, with Malaysia the exception.")]}})
Q.append({"stem":"Lloyd's argument about tawarruq, as the reading presents it, implies which one of the following?",
 "choices":[
  "A tawarruq becomes lawful whenever the commodity is sold on to any third party instead of back to the original seller.",
  "Any credit sale made at a price above the cash price amounts to a riba loan and is therefore forbidden.",
  "A bank may lawfully offer tawarruq to its customers if its own Shari'ah board has certified the product.",
  "Bay' al-'ina is lawful, because the same item and the same two parties appear in both of its contracts.",
  "If neither party knew the price was inflated and the buyer later had to sell unexpectedly, tawarruq could be lawful."],
 "answer":"E","types":["rc-inference"],"difficulty":4,"skills":[],"flaws":[],
 "explanation":"The reading says that for Lloyd 'Classical tawarruq is lawful only if neither party knew the price was inflated and the need to sell arose unplanned', and that 'A bank that advertises the product cannot claim that ignorance.' The case in the correct choice meets those conditions.",
 "breakdown":{"setup":[{"label":"Task","text":"Draw out what must follow from Lloyd's conditions."},{"label":"Where to look","text":"The tawarruq section, the paragraph on Lloyd."}],
  "analysis":"Lloyd allows tawarruq only where ignorance of the inflated price and an unplanned need are both present. A private case with both features is the one his argument leaves lawful.",
  "choices":[ch("This is the formal improvement Lloyd grants and then rejects: 'in consideration of the ends achieved' tawarruq is no different from a riba loan."),
   ch("The reading says the Fiqh Academy accepted higher credit prices, and Lloyd's objection is to the combination of sales, not to every credit sale."),
   ch("Lloyd's argument turns on knowledge and premeditation, which certification does not remove."),
   ch("The reading reports that for Lloyd the two contracts of that older device 'are plainly one' with a loan as their only end."),
   ch("CORRECT. Both of Lloyd's conditions are met, so his argument permits the case.")]}})
Q.append({"stem":"The author mentions the 1999 letter of the Office of the Comptroller of the Currency primarily in order to",
 "choices":[
  "show that by 1999 American bank regulators had come to accept the Islamic prohibition of interest.",
  "show that one claim of equivalence served a regulator as permission and critics as an admission.",
  "explain why Islamic banks benchmark their murabaha markups to the London Interbank Offered Rate.",
  "argue that the murabaha is unlawful because a secular authority treated it as a form of lending.",
  "contrast the American approach to murabaha with the binding rulings of the Malaysian council."],
 "answer":"B","types":["rc-function"],"difficulty":3,"skills":[],"flaws":[],
 "explanation":"The reading quotes the letter calling murabaha 'functionally equivalent' to secured lending and comments: 'For the regulator the equivalence was the reason to permit the product. For critics the same sentence was an admission.'",
 "breakdown":{"setup":[{"label":"Task","text":"Identify why the author brings in the letter."},{"label":"Where to look","text":"The section 'A price set against LIBOR', second paragraph."}],
  "analysis":"The paragraph opens by saying the regulator reached a similar conclusion 'for the opposite purpose' and ends by contrasting the two uses of one sentence.",
  "choices":[ch("The letter permitted murabaha as banking business. Nothing in it accepts the prohibition."),
   ch("CORRECT. The paragraph is built on the two readings of the same equivalence."),
   ch("The LIBOR point comes from Latif in the previous paragraph and is not explained by the letter."),
   ch("The author gives no verdict, and the letter permitted the product."),
   ch("Malaysia's council is not discussed in this paragraph.")]}})
Q.append({"stem":"On the evidence of the reading, the purist and pragmatic positions on sukuk most clearly disagree over whether",
 "choices":[
  "sukuk may properly be issued by states whose populations are not mostly Muslim.",
  "AAOIFI's 2008 definition of sukuk refers to ownership of tangible assets and usufruct.",
  "a sukuk is acceptable when its holders have no claim on the assets after a default.",
  "Malaysia has issued more sukuk, by value and by number, than any other country.",
  "rating agencies are able to rate sukuk in the way they rate conventional bonds."],
 "answer":"C","types":["rc-point-at-issue"],"difficulty":4,"skills":[],"flaws":[],
 "explanation":"The reading says that in an asset-based sukuk 'only recourse is to the originator', that purists such as Usmani hold that 'only genuine ownership and shared risk make a sukuk lawful', and that the pragmatic position 'keeps the market' at the cost of doubts over acceptance.",
 "breakdown":{"setup":[{"label":"Task","text":"Find the question on which the two positions take opposite sides."},{"label":"Where to look","text":"The last paragraphs of the two sukuk sections and the open questions."}],
  "analysis":"Asset-backed sukuk give holders recourse to the assets. Asset-based sukuk do not. The purists reject the second kind and the pragmatists accept it for the sake of sovereign issuance.",
  "choices":[ch("The reading records such issues (Britain, South Africa, Hong Kong, Luxembourg) without any dispute over them."),
   ch("The definition is quoted and neither side disputes its wording."),
   ch("CORRECT. Recourse to the assets is exactly what separates asset-backed from asset-based sukuk."),
   ch("This is a market fact the reading reports, not a point of dispute."),
   ch("The reading says an obligor 'stands behind' the payments in practically every structure, which is what lets agencies rate them. Neither side disputes this.")]}})
Q.append({"stem":"Which one of the following, if true, would most weaken the explanation offered by Dar and Presley and the Global Report for the gap between the theory and practice of Islamic banking?",
 "choices":[
  "Savers in several Muslim-majority countries report in surveys that they prefer guaranteed returns to shared risk.",
  "Profit-sharing contracts are taxed less favourably than interest-bearing loans in most of the countries that have Islamic banks.",
  "Malaysia's Shari'ah Advisory Council has approved the use of tawarruq in the interbank money market.",
  "Where property rights grew stronger and profit-sharing was taxed like interest, profit-sharing finance stayed negligible.",
  "Conventional banks in several Gulf states have opened Islamic windows that offer murabaha home finance."],
 "answer":"D","types":["rc-weaken"],"difficulty":4,"skills":[],"flaws":[],
 "explanation":"The defenders' first answer is that 'the gap has causes outside the banks', including weak property rights and the unfavourable taxation of profit-sharing, and the Global Report urges governments to remove those barriers 'beginning with clearer property rights and fairer tax treatment'. If removing them changed nothing, the explanation would lose force.",
 "breakdown":{"setup":[{"label":"Task","text":"Find the fact that would most damage the claim that outside conditions cause the gap."},{"label":"Where to look","text":"The section 'Kuran, El-Gamal and the defenders', paragraph on the three levels."}],
  "analysis":"The explanation predicts that profit-sharing would rise once the barriers were gone. A case in which the barriers were removed and profit-sharing stayed negligible cuts directly against it.",
  "choices":[ch("Risk-averse savers are one of Dar and Presley's seven reasons, so this supports the explanation."),
   ch("Unfavourable taxation is another of the seven reasons, so this supports it as well."),
   ch("This concerns tawarruq and the money market and does not test the explanation."),
   ch("CORRECT. The explanation's own remedy was tried and failed, which is the strongest evidence against it."),
   ch("Islamic windows at conventional banks are consistent with either view of the gap.")]}})
out={"passages":[{"id":ID,"title":title,"subject":"social-science","topics":["islamic-thought","economics","arab-world","law"],"text":text,"sources":sources,
  "track":"states","level":2,"short":"Islamic banking in practice","links":links,
  "notes":"New: how Islamic banks actually work: the murabaha and its binding promise, tawarruq, Malaysia's state-built system, sukuk and Usmani's 2007 statement."}],
 "questions":Q}
# checks
for q in Q:
    assert len(q['choices'])==5
    L=[len(c) for c in q['choices']]; i='ABCDE'.index(q['answer'])
    if L[i]>max(L[:i]+L[i+1:]): print('WARN correct longest', q['answer'], L)
    blob=q['explanation']+' '+' '.join(c['note'] for c in q['breakdown']['choices'])+' '+q['breakdown']['analysis']
    for ph in re.findall(r"(?<![A-Za-z])'(.{6,}?)'(?![A-Za-z])",blob):
        if ph not in text: print('MISSING in text:',ph)
json.dump(out,open('/home/user/lsat-trainer/work/out/'+ID+'.json','w'),ensure_ascii=False,indent=1)
print('words',len(text.split()),'answers',[q['answer'] for q in Q])
