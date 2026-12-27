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
    for ph in re.findall(r'"([^"]{6,}?)"',q['explanation']):
        if ph.rstrip('.') not in text: print('Q',i+1,'phrase not in text:',ph)
print('answers',[q['answer'] for q in Q])
sources=[
 {"author":"Julius Wellhausen, trans. Margaret Graham Weir","title":"The Arab Kingdom and its Fall (University of Calcutta, 1927; German original Das arabische Reich und sein Sturz, 1902)","year":1927,"note":"Anchor. https://archive.org/stream/arabkingdomandit029490mbp/arabkingdomandit029490mbp_djvu.txt ; public domain in the US (published 1927), Universal Library / Digital Library of India scan contributed by Osmania University ; read preface (the sources), ch. I (mawali), ch. III (Syria, Mughira, Ziyad, Mu'awiya), ch. IV (Dome, coinage, diwan), ch. V ('Umar II and the mawali), ch. IX (the Abbasid state) ; quoted words used: about 240, including the Dome inscription as Wellhausen restores it"},
 {"author":"Syed Muhammad Hasan-uz-Zaman","title":"The Economic Functions of the Islamic State (to the end of the Umayyad period) (PhD thesis, University of Edinburgh)","year":1973,"note":"Support. http://hdl.handle.net/1842/17502 ; Edinburgh Research Archive, open, in copyright ; read ch. 12 'A note on coinage' and the introduction to taxation (the diwan) ; quoted words used: 4"},
 {"author":"Z. S. Al-Salihi","title":"Career of 'Abd-Allah Ibn-az-Zubayr with special reference to the period 61-73/680-692 (PhD thesis, University of Edinburgh)","year":1978,"note":"Support. http://hdl.handle.net/1842/17173 ; Edinburgh Research Archive, open, in copyright ; read introduction (the sources), the siege of Mecca and the rebuilding of the Ka'ba ; quoted words used: 9"},
 {"author":"Naji Hasan Hadi","title":"The Role of the Arab Tribes in the East during the Period of the Umayyads (40/660-132/749) (PhD thesis, University of Edinburgh)","year":1973,"note":"Support. http://hdl.handle.net/1842/22280 ; Edinburgh Research Archive, open, in copyright ; read the genealogists and the mawali, the revolt of al-Mukhtar ; paraphrased only ; quoted words used: 0"},
 {"author":"Abdulla Hassan Haidar","title":"Aspects of Marwanid political thought: between religious and tribal modes of legitimation (PhD thesis, University of Edinburgh)","year":2025,"note":"Support, abstract only. https://hdl.handle.net/1842/43945 ; thesis embargoed until 2027, abstract read from the repository record ; paraphrased ; quoted words used: 0"},
 {"author":"Reynold A. Nicholson","title":"A Literary History of the Arabs (Project Gutenberg 37985; London 1907)","year":1907,"note":"Support, public domain. https://www.gutenberg.org/ebooks/37985 ; read ch. V (the Umayyads, 'Umar II, the Abbasid propaganda, al-Saffah) ; quoted words used: 22"},
 {"author":"Stanley Lane-Poole","title":"The Moors in Spain (Story of the Nations; Project Gutenberg 37223; 1886)","year":1886,"note":"Support, public domain. https://www.gutenberg.org/ebooks/37223 ; read the flight of 'Abd al-Rahman I, the palm poem, the caliphal title of 929 ; quoted words used: 27"},
 {"author":"Marmaduke Pickthall (trans.)","title":"The Meaning of the Glorious Koran, in Three translations of the Koran side by side (Project Gutenberg 16955)","year":1930,"note":"Support, public domain. https://www.gutenberg.org/ebooks/16955 ; Q 112:1 and 112:3, Pickthall's text only, quoted as printed ; quoted words used: 13"},
 {"author":"Wikipedia contributors","title":"Wikipedia: Umayyad Caliphate; Mu'awiya I; Abd al-Malik ibn Marwan; Dome of the Rock; Historiography of early Islam; God's Caliph; Patricia Crone; Gerald R. Hawting; Mawla; Abd al-Rahman I","year":2026,"note":"Support (encyclopedia). https://en.wikipedia.org/wiki/<title> ; CC BY-SA ; legacy and assessment sections, coinage, diwan, Dome, revisionist school ; quoted words used: about 190, mostly words of al-Ya'qubi, John bar Penkaye, Crone and Hinds, Hawting, Robinson and Crone as the articles quote them"},
 {"author":"Edward William Lane","title":"An Arabic-English Lexicon (Perseus Digital Library edition)","year":1863,"note":"Word study, public domain. https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A2002.02.0021%3Aroot%3Dxlf (and roots dwn 0022, sk 0026, Erb 0032) ; glosses quoted in the word block, and the entry on khalifat Allah paraphrased"},
]
links=[
 {"from":"deep-ch-hub","to":"deep-ch-umayyads","why":"The overview of classical history sets out the quarrels over the sources, the civil wars and the Abbasid revolution that frame the Umayyad state.","related":False},
 {"from":"deep-ch-fitna","to":"deep-ch-umayyads","why":"Mu'awiya's victory over 'Ali and the killing at Karbala are the founding events whose memory this reading follows into the dynasty's reputation.","related":True},
 {"from":"deep-ch-umayyads","to":"deep-ch-abbasid","why":"The revolution in Khurasan that ended the dynasty in 750 is told there, with the mawali who joined it.","related":True},
 {"from":"deep-ch-umayyads","to":"deep-ch-andalus","why":"The Umayyad emirate and caliphate of Cordoba founded by the prince who swam the Euphrates is followed there as a society.","related":True},
 {"from":"deep-ch-umayyads","to":"deep-art-mosque","why":"The Dome of the Rock and the Great Mosque of Damascus are read there as buildings and as messages to Muslims and Christians.","related":True},
 {"from":"deep-ch-umayyads","to":"deep-db-shuubiyya","why":"The later argument over Arab and non-Arab standing grew from the clientage and the exclusions of the Umayyad mawali.","related":True},
]
out={"passages":[{"id":"deep-ch-umayyads","title":title,"subject":"humanities","topics":["Umayyad caliphate","Mu'awiya","'Abd al-Malik","coinage","diwan","Dome of the Rock","mawali","Abbasid propaganda","revisionist historiography","al-Andalus"],"text":text,"sources":sources,"track":"history","level":2,"short":"The Umayyads","links":links,"notes":"New: the Umayyads, from Mu'awiya's Syria and 'Abd al-Malik's coins to the mawali, the Abbasid black legend and the revisionists."}],"questions":Q}
json.dump(out,open('/home/user/lsat-trainer/work/out/deep-ch-umayyads.json','w'),ensure_ascii=False,indent=1)
print('words',len(text.split()), 'sections',len(re.findall(r'^## ',text,re.M)))
