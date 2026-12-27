import json,re
D='/home/user/lsat-trainer/work/drafts/deep-ch-umayyads/'
raw=open(D+'draft.md').read()
title=raw.split('\n',1)[0].replace('TITLE: ','').strip()
text=raw.split('\n',1)[1].strip()
Q=json.load(open(D+'questions.json'))
# checks
for i,q in enumerate(Q):
    L=[len(c) for c in q['choices']]; a='ABCDE'.index(q['answer'])
    if L[a]>max(L[:a]+L[a+1:]): print('Q',i+1,'correct longest',L)
    for ph in re.findall(r"'([^']{6,}?)'",q['explanation']):
        if ph not in text: print('Q',i+1,'phrase not in text:',ph)
print('answers',[q['answer'] for q in Q])
sources=[
 {"author":"Ran Spiegler","title":"The Curious Culture of Economic Theory (MIT Press, open access, CC BY-NC-ND)","year":2024,"note":"Anchor. https://discovery.ucl.ac.uk/id/eprint/10211889/1/book_9780262379038.pdf ; open-access book on UCL Discovery ; read Preface, ch. 1 'Apps and Stories', ch. 2 'The Paradox around the Corner' (coordinated attack, e-mail game, paradox, holdups and ultimatums) ; quoted words used: 79 (including Lucas and the Camerer quip as Spiegler prints them)"},
 {"author":"Ken Binmore","title":"Economic Man - or Straw Man? A Commentary on Henrich et al (Behavioral and Brain Sciences 28, 2005; UCL version)","year":2005,"note":"Support. https://discovery.ucl.ac.uk/id/eprint/14437/1/14437.pdf ; author's institutional repository ; read in full ; quoted words used: 38"},
 {"author":"Ahmad Ibrahim Farhat","title":"Hezbollah and Israel: Norms, Exceptions, and Game Theory (MA thesis, American University of Beirut)","year":2014,"note":"Support. https://scholarworks.aub.edu.lb/server/api/core/bitstreams/a66f83c0-1f83-4d55-b58e-eab750bfac28/content ; AUB ScholarWorks institutional repository ; read abstract, ch. I, ch. III (deterrence and spiral models, chicken, prisoner's dilemma), outline of chs. IV-VIII ; quoted words used: 22 (18 of them Schelling's, Arms and Influence p. 118, as the thesis prints them)"},
 {"author":"Ghaida' al-Biltaji (غيداء البلتاجي)","title":"al-Istratijiyya al-Isra'iliyya fi istikhdam nazariyyat al-lu'ba ma'a Munazzamat al-Tahrir al-Filastiniyya mundhu 'aqd Mu'tamar Madrid hatta tawqi' ittifaq Oslo (1991-1993), Majallat al-'Ulum al-Ijtima'iyya wa-l-Insaniyya 17 (June 2019), pp. 66-83","year":2019,"note":"Support. https://asjp.cerist.dz/en/article/97065 ; ASJP open-access journal platform ; read title page and abstract (the rest of the PDF's text layer is unusable) ; paraphrased only ; quoted words used: 0"},
 {"author":"Natalie Gold","title":"How should we reconcile self-regarding and pro-social motivations? A renaissance of 'Das Adam Smith Problem' (Social Philosophy and Policy 37, accepted version)","year":2020,"note":"Support. https://eprints.lse.ac.uk/109218/1/adam_smith_problem_origins_of_political_economy_final_version.pdf ; LSE Research Online, CC BY-NC-ND ; read pp. 1-8 (Sen's sympathy and commitment, utility as a functional representation) ; quoted words used: 20"},
 {"author":"Steven Kuhn; Don Ross; J. McKenzie Alexander","title":"Stanford Encyclopedia of Philosophy: 'Prisoner's Dilemma'; 'Game Theory'; 'Evolutionary Game Theory'","year":2025,"note":"Support (encyclopedia). https://plato.stanford.edu/entries/prisoner-dilemma/ ; https://plato.stanford.edu/entries/game-theory/ ; https://plato.stanford.edu/entries/game-evolutionary/ ; read history, Nash's remarks, Axelrod and post-Axelrod (PD); motivation, Nash equilibrium, revealed preference, descriptive and normative theorists, Henrich et al. (GT); history, hawk-dove, value-ladenness (EGT) ; quoted words used: about 110 across the three, plus Raiffa (17) and Maynard Smith (27) as quoted there"},
 {"author":"Wikipedia contributors","title":"Wikipedia: Prisoner's dilemma; Nash equilibrium; Focal point (game theory); Thomas Schelling; Ultimatum game; Homo economicus; Robert Aumann; Theory of Games and Economic Behavior; The Evolution of Cooperation","year":2026,"note":"Support (encyclopedia). https://en.wikipedia.org/wiki/<title> ; CC BY-SA ; leads and history sections ; quoted words used: about 150, almost all words of Nash, von Neumann, Schelling, Sen and the Nobel citation as the articles quote them, and one sentence of summary on Aumann"},
 {"author":"Edward William Lane","title":"An Arabic-English Lexicon (Perseus Digital Library edition)","year":1863,"note":"Word study only. Public domain. https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A2002.02.0037%3Aroot%3DlEb (and roots xTr 0021, swm 0026, Ehd 0032) ; glosses quoted in the word block"},
]
links=[
 {"from":"deep-thy-rationality","to":"deep-ch-umayyads","why":"Expected utility met its paradoxes in single choices; here the same idea of rationality is tested where each choice depends on another player's.","related":False},
 {"from":"deep-ch-umayyads","to":"deep-thy-calculation","why":"Hayek and the planners argued over what knowledge prices carry, the same question of dispersed expectations that equilibrium theory raises.","related":True},
 {"from":"deep-ch-umayyads","to":"deep-logic-bayes","why":"Rubinstein's e-mail game turns on a Bayesian calculation of whether the last message failed, worked out with the theorem taught there.","related":True},
 {"from":"deep-ch-umayyads","to":"deep-thy-commons","why":"Hardin's herdsmen play a many-player prisoner's dilemma, and Ostrom's commons show cooperation sustained in repeated play.","related":True},
 {"from":"deep-ch-umayyads","to":"deep-arg-oslo","why":"Al-Biltaji's zero-sum reading of Madrid and Oslo, mentioned here, is set there beside the negotiators' own accounts.","related":True},
 {"from":"deep-cv-melian","to":"deep-ch-umayyads","why":"Von Neumann admired the Melian Dialogue as realist bargaining, and the theory he founded is followed here through its critics.","related":True},
]
out={"passages":[{"id":"deep-ch-umayyads","title":title,"subject":"social-science","topics":["game theory","Nash equilibrium","prisoner's dilemma","Schelling","Axelrod","evolutionary game theory","ultimatum game","homo economicus","Sen","Arab-Israeli negotiations"],"text":text,"sources":sources,"track":"theory","level":2,"short":"Game theory","links":links,"notes":"New: game theory and its critics, with the RAND prisoner's dilemma, Nash, Schelling, Axelrod and the ultimatum game."}],"questions":Q}
json.dump(out,open('/home/user/lsat-trainer/work/out/deep-ch-umayyads.json','w'),ensure_ascii=False,indent=1)
print('words',len(text.split()), 'sections',len(re.findall(r'^## ',text,re.M)))
