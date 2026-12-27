import json,re
D='/home/user/lsat-trainer/work/drafts/deep-now-gerd/'
raw=open(D+'draft.md').read()
title=raw.split('\n',1)[0].replace('TITLE: ','').strip()
text=raw.split('\n',1)[1].strip()
Q=json.load(open(D+'questions.json'))
flat=re.sub(r'\s+',' ',text)
for i,q in enumerate(Q):
    L=[len(c) for c in q['choices']]; a='ABCDE'.index(q['answer'])
    if L[a]>max(L[:a]+L[a+1:]): print('Q',i+1,'correct longest',L)
    blobs=[q['explanation'],q['breakdown']['analysis']]+[c['note'] for c in q['breakdown']['choices']]+[s['text'] for s in q['breakdown']['setup']]
    for b in blobs:
        for ph in re.findall(r"(?<![A-Za-z])'([^']{6,}?)'(?![A-Za-z])",b):
            if ph not in flat: print('Q',i+1,'phrase not in text:',ph)
print('answers',[q['answer'] for q in Q])
sources=[
 {"author":"Jutta Brunnée and Stephen J. Toope","title":"The Changing Nile Basin Regime: Does Law Matter? (Harvard International Law Journal 43:1, 105-159)","year":2002,"note":"Anchor. https://utoronto.scholaris.ca/server/api/core/bitstreams/13be9c94-31b1-45a9-a251-bfbb11265596/content ; published version on TSpace, University of Toronto institutional repository; publisher's statement: copyright in the article held by the authors ; read: Parts III (hydrology), IV (colonial treaties, 1959 agreement, Jonglei, Tana Beles), V.B (Nile Basin Initiative), VI (historic treaties, international water law, ILC and 1997 Convention), VII (conclusion) ; quoted words used: about 320 (including the 1902 and 1929 treaty clauses, the 1957 aide-memoire and statements by Ethiopian, Egyptian and Sudanese officials as the article prints them)"},
 {"author":"Adel Desdous","title":"The Grand Ethiopian Renaissance Dam: Legal Challenges and Dimensions in Shared Water Governance (Legal and Political Research 10:2, 703-720)","year":2025,"note":"Support. https://asjp.cerist.dz/en/downArticle/471/10/2/285019 ; ASJP, Algerian open-access journal platform ; read in full ; quoted words used: 11"},
 {"author":"Ana María Daza-Clark","title":"Dispute Settlement Mechanisms applicable to International (Transboundary) Water Resources (PeaceRep report, University of Edinburgh)","year":2022,"note":"Support. https://era.ed.ac.uk/server/api/core/bitstreams/56453391-7915-42eb-be30-5bc5e1b00033/content (record https://era.ed.ac.uk/handle/1842/42452) ; Edinburgh Research Archive, institutional repository ; read: sections 1-3 (GERD, UNWC Articles 5, 7, 11, 12) and section 5 on courts and tribunals ; quoted words used: 15 (UNWC Article 7 as the report prints it)"},
 {"author":"Kristin Fedeler","title":"Reshaped Rivers, Ruins, and Renaissance: The Politics of Hydro-Developmentalism in the Case of Tana-Beles, Ethiopia (PhD thesis, University of Edinburgh)","year":2021,"note":"Support (thesis). https://era.ed.ac.uk/handle/1842/38492 ; Edinburgh Research Archive, institutional repository; thesis terms allow short quotation only ; read: abstract, introduction pp. 11-18, ch. 5 pp. 140-153 ; quoted words used: 14"},
 {"author":"Nima Khorrami","title":"The GERD dispute could set a blueprint for China-US collaboration (Africa at LSE blog)","year":2021,"note":"Support. https://eprints.lse.ac.uk/111241/1/Africa_2021_05_18_the_gerd_dispute.pdf ; LSE Research Online, institutional repository ; read in full ; paraphrased only ; quoted words used: 0"},
 {"author":"Wikipedia contributors","title":"Wikipedia: Grand Ethiopian Renaissance Dam; Nile Basin Initiative; Egypt–Ethiopia relations","year":2026,"note":"Support (encyclopedia). https://en.wikipedia.org/wiki/Grand_Ethiopian_Renaissance_Dam ; https://en.wikipedia.org/wiki/Nile_Basin_Initiative ; https://en.wikipedia.org/wiki/Egypt%E2%80%93Ethiopia_relations ; CC BY-SA ; read: background, financing, design debates, construction and filling, impacts, reactions (GERD); CFA and Article 14(b) (NBI); Nile water dispute (relations) ; quoted words used: about 145, almost all the words of Abiy Ahmed, Gedu Andargachew, Asfaw Beyene, Abdel Fattah el-Sisi, Steven Mnuchin, a Sudanese adviser, upstream representatives and the Article 14(b) drafts as the articles quote them"},
 {"author":"Edward William Lane","title":"An Arabic-English Lexicon (Perseus Digital Library edition)","year":1863,"note":"Word study only. Public domain. https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A2002.02.0039%3Aroot%3DnhD (and roots sd 0026, Hq 0020, Dr 0029) ; glosses quoted in the word block"},
]
links=[
 {"from":"deep-now-water","to":"deep-now-gerd","why":"That reading surveys dams and treaties on three river systems; this one follows the Blue Nile dam alone through the colonial treaties, the law of rivers and the filling.","related":False},
 {"from":"deep-pre-nile","to":"deep-now-gerd","why":"Sudan and Egypt before 1899, the setting from which the British Condominium and its 1902 and 1929 Nile treaties emerged.","related":True},
 {"from":"deep-now-gerd","to":"deep-law-intl","why":"How international law binds states that never consented, the question behind Ethiopia's rejection of the colonial treaties.","related":True},
 {"from":"deep-now-gerd","to":"deep-country-egypt","why":"Egypt's modern state, whose governments have treated the Nile's flow as a matter of national survival.","related":True},
 {"from":"deep-now-gerd","to":"deep-country-sudan","why":"Sudan from independence to the present, the state caught between Egypt and Ethiopia in the dam dispute.","related":True},
 {"from":"deep-now-gerd","to":"deep-thy-commons","why":"Ostrom's theory of shared resources, which bears on whether three states can run one river by agreement.","related":True},
]
out={"passages":[{"id":"deep-now-gerd","title":title,"subject":"law","topics":["Grand Ethiopian Renaissance Dam","Nile","1929 Nile Waters Agreement","1959 Nile Waters Agreement","1902 Anglo-Ethiopian Treaty","UN Watercourses Convention","equitable utilization","no significant harm","Nile Basin Cooperative Framework Agreement","Egypt","Ethiopia","Sudan","hydropolitics"],"text":text,"sources":sources,"track":"now","level":2,"short":"The Nile dam","links":links,"notes":"New: the Grand Ethiopian Renaissance Dam, the colonial Nile treaties and the law of shared rivers, with Egypt, Ethiopia and Sudan."}],"questions":Q}
json.dump(out,open('/home/user/lsat-trainer/work/out/deep-now-gerd.json','w'),ensure_ascii=False,indent=1)
print('words',len(text.split()), 'sections',len(re.findall(r'^## ',text,re.M)))
