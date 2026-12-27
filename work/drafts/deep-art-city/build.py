import json,re
D='/home/user/lsat-trainer/work/drafts/deep-art-city/'
raw=open(D+'draft.md').read()
lines=raw.split('\n')
assert lines[0].startswith('# ')
title=lines[0][2:].strip()
text='\n'.join(lines[1:]).strip()+'\n'
ID='deep-art-city'
sources=[
 {"author":"Simon M. O'Meara","title":"An Architectural Investigation of Marinid and Wattasid Fes Medina (674-961/1276-1554), in terms of Gender, Legend, and Law (PhD thesis, University of Leeds)","year":2004,
  "note":"Anchor. https://etheses.whiterose.ac.uk/id/eprint/348/1/uk_bl_ethos_426809.pdf ; White Rose eTheses, the author's institutional repository ; read Introduction pp. 1-14 (Le Tourneau, Hourani's typical city, Abu-Lughod, Eickelman, Raymond, Lewcock, Hakim), ch. 1 pp. 19-31 (foundation, banks, population), ch. 3 pp. 70-87 (Book of Walls, minarets), ch. 6 pp. 130-133 (foundation legend), Conclusion pp. 155-157 ; quoted words used: about 240 (including O'Meara's quotations of Abu-Lughod, Eickelman, Raymond, Lewcock and Wharton)"},
 {"author":"Edward William Lane","title":"An Account of the Manners and Customs of the Modern Egyptians (1836; 1890 edition)","year":1836,
  "note":"Support. Public domain. https://www.gutenberg.org/cache/epub/70796/pg70796.txt (Project Gutenberg #70796) ; read Introduction (streets, by-streets and quarters), ch. on government (police, the Mohtesib, wakf lands), Jews of Cairo, appendix on weights ; quoted words used: about 80"},
 {"author":"G. Le Strange","title":"Baghdad during the Abbasid Caliphate, from Contemporary Arabic and Persian Sources (Oxford: Clarendon Press)","year":1900,
  "note":"Support. Public domain. https://archive.org/stream/in.ernet.dli.2015.85448/2015.85448.Baghdad-Abbasid-Caliphate_djvu.txt (Digital Library of India institutional scan) ; read ch. II (the Round City, pp. 15-27) and ch. V (Karkh, the Greek envoy, pp. 65-66) ; quoted words used: about 36"},
 {"author":"André Raymond","title":"Al-Maqrizi's Khitat and the Urban Structure of Mamluk Cairo (Mamluk Studies Review 7.2, 145-167)","year":2003,
  "note":"Support. https://knowledge.uchicago.edu/records/3mxfj-57812 ; Knowledge@UChicago, publisher's open access, CC BY 4.0 ; read whole article ; quoted words used: about 50"},
 {"author":"Leonor Fernandes","title":"Mamluk Architecture and the Question of Patronage (Mamluk Studies Review 1, 107-120); with W. W. Clifford, Ubi Sumus? Social Theory and Mamluk Studies, same issue, n. 15","year":1997,
  "note":"Support. https://knowledge.uchicago.edu/records/s4x19-5jd47 ; Knowledge@UChicago, publisher's open access, CC BY 4.0 ; read Fernandes whole, Clifford note 15 ; quoted words used: about 25"},
 {"author":"Esra Demirci Akyol","title":"Discussing the Concept of 'Islamic City' Through the Avariz and Cizye Registers of Aleppo in the Seventeenth Century (OTAM 42, 71-95)","year":2017,
  "note":"Support. https://dergipark.org.tr/en/download/article-file/2160297 ; DergiPark, the journal's own open-access platform (Ankara University) ; read pp. 72-82 and 88-90 (Weber, the model, Stern, guilds, Lapidus, Inalcik, mahalles, Sauvaget, houses and climate) ; quoted words used: about 60"},
 {"author":"Sarah El-Kazaz and Kevin Mazur","title":"Introduction to special section: The Un-Exceptional Middle Eastern City (City & Society 29), author version","year":2017,
  "note":"Support. https://ora.ox.ac.uk/objects/uuid:d5dac6dd-71aa-412a-8257-e547a8781240 ; Oxford University Research Archive, institutional repository ; read pp. 1-3 (the Islamic city, colonial preservation, the dual city) ; quoted words used: about 18"},
 {"author":"Fawad Khaleel","title":"Epistemological Crisis in Ethical Governance and Constructing a New Islamic Episteme as an Ethical Theory: A Case of Institution of Hisbah (PhD thesis, Durham University)","year":2016,
  "note":"Support. https://etheses.durham.ac.uk/id/eprint/12123/ ; Durham E-Theses ; paraphrase only, no quotation (Durham rule) ; read 2.2.1-2.2.3 (origins of hisba via Buckley, Glick, Tyan, Goitein), al-Shayzari sections ; quoted words used: 0"},
 {"author":"Edward William Lane","title":"An Arabic-English Lexicon (London, 1863-93)","year":1863,
  "note":"Support. Public domain. Lane's Lexicon project TEI XML (_H0.xml; roots H-s-b, H-w-r) and Perseus Digital Library, https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A2002.02.0021%3Aroot%3DxT and ...2002.02.0026%3Aroot%3Dswq ; glosses quoted in the word study only"},
]
links=[
 {"from":"deep-art-mosque","to":ID,"why":"From the building to the city around it: the claim that the great mosque gave Muslim cities their shape, tested on Baghdad, Cairo and Fez.","related":False},
 {"from":ID,"to":"deep-p41","why":"Abu-Lughod's charge that the Islamic city was built by a chain of Western authorities is one case of the wider Orientalism debate.","related":True},
 {"from":ID,"to":"deep-ch-mamluks","why":"Mamluk Cairo, counted by its mosques and rebuilt by its emirs' endowments, is the main case for the waqf argument here.","related":True},
 {"from":ID,"to":"deep-ch-abbasid","why":"Al-Mansur's Round City of Baghdad was the new Abbasid dynasty's capital, founded in 762.","related":True},
 {"from":ID,"to":"deep-law-liberty","why":"The market inspector's office rests on hisba, the duty to command right and forbid wrong, whose legal history that reading follows.","related":True},
 {"from":ID,"to":"deep-now-cities","why":"The old quarters and dual cities described here are the starting point for the arguments over today's Cairo and Gulf cities.","related":True},
]
def ch(n): return {"note":n}
Q=[]
Q.append({"stem":"Which one of the following most accurately expresses the main point of the reading?",
 "choices":[
  "Abu-Lughod's 1987 article showed that the Islamic city was a colonial invention, and the later scholarship surveyed here confirms it.",
  "Cities in the Muslim world share no real features, since each took its shape from its own climate, trade and politics.",
  "Whether Islam explains the features these cities share is still disputed, and each body of evidence admits rival readings.",
  "Islamic law, through endowments and the law of walls, generated the form of the medina, as both Hakim and O'Meara conclude.",
  "The market inspector, more than the mosque or the endowment, was what made the cities of the Muslim world Islamic."],
 "answer":"C","types":["rc-main-point"],"difficulty":3,"skills":[],"flaws":[],
 "explanation":"The opening states that 'The dispute is about what, if anything, the adjective \"Islamic\" explains', and each case (Baghdad, Cairo, waqf, the Book of Walls, the muhtasib) is given a reading for and against. The last section lists the disputes as open.",
 "breakdown":{"setup":[{"label":"Task","text":"Find the claim the whole reading is built around."},{"label":"Where to look","text":"The third paragraph of the opening and the section 'What remains open'."}],
  "analysis":"The reading stages a dispute over what the adjective explains and follows it through four kinds of evidence without a verdict. The answer must name the dispute and its unsettled state.",
  "choices":[ch("The reading reports that critics replied at once that 'Showing that a concept has a bad pedigree does not show that it is false', so nothing is confirmed."),
   ch("The reading quotes Raymond, a critic of the model, saying these cities 'show an identity of organization', so shared features are not denied."),
   ch("CORRECT. It names the dispute and the reading's practice of giving each case two readings."),
   ch("O'Meara concludes that modification 'is not the same as origination de nova by Islam', which is the opposite of saying the law generated the form."),
   ch("The muhtasib section ends with the case against the inspector as an Islamic institution, and the reading does not rank it above the others.")]}})
Q.append({"stem":"According to the reading, why were the markets moved out of al-Mansur's Round City?",
 "choices":[
  "The noise of trade disturbed worship in the great mosque at the centre.",
  "Abu Hanifa ruled that trade inside the circle broke the law of the city.",
  "The arcades were needed to hold the treasury and the public offices.",
  "A fire in the arcades destroyed the shops a century after the founding.",
  "An envoy warned that foreign merchants inside could spy and open gates."],
 "answer":"E","types":["rc-detail"],"difficulty":3,"skills":[],"flaws":[],
 "explanation":"The reading gives Tabari's account: the envoy said 'thy enemies, O Caliph, are with thee, within thy city', and 'The markets were full of foreign merchants who could spy and could open the gates at night.'",
 "breakdown":{"setup":[{"label":"Task","text":"Find the stated reason for the move."},{"label":"Where to look","text":"The section on Baghdad, the paragraph beginning 'The markets are the problem for that answer.'"}],
  "analysis":"The reason is stated directly. The other choices borrow details from elsewhere in the section and attach them to the wrong event.",
  "choices":[ch("The reading never mentions noise or a complaint from the mosque."),
   ch("Abu Hanifa appears as an overseer who measured stacks of bricks, not as the author of any ruling on markets."),
   ch("The arcades became 'barracks for the police and the horse-guard' after the move, not offices for the treasury."),
   ch("The fire was in Karkh, the new market suburb, after the move."),
   ch("CORRECT. This is the warning the reading quotes and explains.")]}})
Q.append({"stem":"Based on the reading, O'Meara would be most likely to agree with which one of the following statements?",
 "choices":[
  "A body of Islamic law can shape a city's buildings without having created the architecture that it regulates.",
  "The rulings on minarets in Cordoba show that the form of the medina was laid down at the inception of Islam.",
  "The courtyard houses of Christian families in Aleppo prove that the law of walls had no effect at all in Fez.",
  "Hakim's theory of urban form should be accepted in full because it rests on the recorded legal cases themselves.",
  "Fez cannot properly be called Islamic, since the components of its urban fabric are older than Islam itself."],
 "answer":"A","types":["rc-inference"],"difficulty":4,"skills":[],"flaws":[],
 "explanation":"O'Meara finds that the Book of Walls 'perpetuated an older architecture while modifying it', for instance in the placing of doors and windows, and that modification 'is not the same as origination de nova by Islam'.",
 "breakdown":{"setup":[{"label":"Task","text":"Infer a view consistent with O'Meara's conclusion."},{"label":"Where to look","text":"The section 'The Book of Walls in Fez', the paragraph beginning 'O'Meara's own conclusion splits the difference.'"}],
  "analysis":"O'Meara holds both that the law modified and maintained the architecture and that it did not originate it. A statement that the law can shape buildings it did not create fits both halves.",
  "choices":[ch("CORRECT. This restates O'Meara's distinction between modification and origination."),
   ch("O'Meara says the rulings 'came into being many decades after the Prophet's death', so they cannot show a form laid down at the inception of Islam."),
   ch("The Aleppo evidence is Demirci Akyol's, and the reading presents it as pressing against O'Meara, not as O'Meara's own view."),
   ch("O'Meara records that Hakim's book 'tends to oversimplify and has been criticised as partisan'."),
   ch("O'Meara 'refuses the sceptic's last step' and holds that the fabric is 'broadly recognisable as Islamic'.")]}})
Q.append({"stem":"The author discusses Lane's lexicon entry for hara primarily in order to",
 "choices":[
  "show that the medieval Arab lexicographers already described quarters whose gates were closed at night",
  "support Sauvaget's claim that the closed quarter arose as a defence against insecurity after the early caliphate",
  "contrast Lane's picture of Cairo's streets with the colonial idea of the dual city described by El-Kazaz and Mazur",
  "illustrate how features observed in one city could become the general meaning of a word for all cities",
  "show that Lane's earlier description of the gated quarters of Cairo was inaccurate in several respects"],
 "answer":"D","types":["rc-function"],"difficulty":3,"skills":[],"flaws":[],
 "explanation":"The reading notes that the definition 'was written from the streets of nineteenth-century Cairo' and links it to Abu-Lughod's charge: 'Here the process is visible in a single entry.'",
 "breakdown":{"setup":[{"label":"Task","text":"Identify why the entry is brought in."},{"label":"Where to look","text":"The section 'Gates closed at night', second paragraph, and the word-study note on hara."}],
  "analysis":"The paragraph sets Lane's bracketed definition beside the older lexicographers' plainer one and then ties the difference to the claim that a few cities became the type for all.",
  "choices":[ch("The reading says the medieval definitions describe only 'a place of abode whose houses are contiguous'. The gate comes from Lane's own addition."),
   ch("Sauvaget's view is discussed in the next paragraph, and the lexicon entry is not offered as evidence for it."),
   ch("The dual city appears in a later paragraph and is not contrasted with the entry."),
   ch("CORRECT. The entry is presented as one city's features becoming a general definition."),
   ch("The reading treats the description as the source of the definition and never questions its accuracy.")]}})
Q.append({"stem":"Which one of the following, if true, would most seriously weaken Raymond's use of mosques as evidence of where people lived in Mamluk Cairo?",
 "choices":[
  "Most Mamluk mosques in Cairo carry inscriptions that give the year in which they were built.",
  "Patrons often put mosques in empty districts to attract settlers to land they owned.",
  "Al-Maqrizi left out of the Khitat several mosques that other chroniclers of the period recorded.",
  "Public baths in Mamluk Cairo are mentioned in the surviving texts less often than mosques are.",
  "The French survey of 1798 put the inhabited area of Cairo at about 660 hectares in all."],
 "answer":"B","types":["rc-weaken"],"difficulty":4,"skills":[],"flaws":[],
 "explanation":"Raymond's postulate is that 'A new mosque implied a population nearby that needed it.' If mosques were often built ahead of settlement, a mosque would not show that people already lived nearby.",
 "breakdown":{"setup":[{"label":"Task","text":"Find the fact that most undercuts the link between mosques and population."},{"label":"Where to look","text":"The section 'Cairo counted by its mosques', first paragraph."}],
  "analysis":"The method infers population from the dates and places of mosques. Anything that breaks the link between a mosque and an existing population weakens the inference most directly.",
  "choices":[ch("Dated inscriptions are one reason Raymond preferred mosques, so this supports the method."),
   ch("CORRECT. It cuts the link between a new mosque and people already living nearby."),
   ch("Raymond already supplemented the Khitat with other sources, so gaps in al-Maqrizi do not touch the method itself."),
   ch("This is the reason the reading gives for preferring mosques to baths, so it supports the choice."),
   ch("The 1798 figure is used for comparison and says nothing about whether mosques track population.")]}})
Q.append({"stem":"On the evidence of the reading, Buckley and those who proposed that the muhtasib was borrowed from Byzantium would most clearly disagree over whether",
 "choices":[
  "the muhtasib in practice checked weights, measures and prices in the market",
  "the title muhtasib was common in al-Andalus before the eleventh century",
  "the guidance of the hisba manuals was closely followed by inspectors in practice",
  "the Ottomans used the title ihtisab agha in place of the older term muhtasib",
  "the market office arose from the internal needs of the early Muslim state"],
 "answer":"E","types":["rc-point-at-issue"],"difficulty":4,"skills":[],"flaws":[],
 "explanation":"Buckley's position, as the reading reports it, is that because the post existed before the conquest of Byzantine lands 'it arose from internal needs and was not copied from the Byzantine agoranomos'. Those who proposed a borrowing hold the opposite.",
 "breakdown":{"setup":[{"label":"Task","text":"Find the question on which the two views take opposite sides."},{"label":"Where to look","text":"The section 'The muhtasib and his scales', second paragraph, and the open questions."}],
  "analysis":"The reading sets Buckley's internal origin against the proposal of descent from the agoranomos. The point at issue is the origin of the office.",
  "choices":[ch("The reading describes inspectors checking weights and prices, and neither side is said to dispute this."),
   ch("This is Glick's finding about al-Andalus, which the reading does not attach to the dispute over origins."),
   ch("The gap between the manuals and practice is reported from Buckley and Goitein without any opposing view."),
   ch("This is reported as a fact from Khaleel and is not in dispute."),
   ch("CORRECT. Internal origin against borrowing is exactly what divides them.")]}})
out={"passages":[{"id":ID,"title":title,"subject":"social-science","topics":["arts","history","arab-world"],"text":text,"sources":sources,
  "track":"arts","level":2,"short":"The Islamic city","links":links,
  "notes":"New: is there an \"Islamic city\"? The Orientalist model and Abu-Lughod's critique, tested on Baghdad's Round City, Mamluk Cairo's mosques and endowments, Fez's law of walls and the market inspector."}],
 "questions":Q}
for q in Q:
    assert len(q['choices'])==5
    L=[len(c) for c in q['choices']]; i='ABCDE'.index(q['answer'])
    if L[i]>max(L[:i]+L[i+1:]): print('WARN correct longest', q['answer'], L)
    blob=q['explanation']+' '+' '.join(c['note'] for c in q['breakdown']['choices'])+' '+q['breakdown']['analysis']+' '+' '.join(s['text'] for s in q['breakdown']['setup'])
    for ph in re.findall(r"(?<![A-Za-z])'(.{6,}?)'(?![A-Za-z])",blob):
        if ph not in text: print('MISSING in text:',ph)
json.dump(out,open('/home/user/lsat-trainer/work/out/'+ID+'.json','w'),ensure_ascii=False,indent=1)
print('words',len(text.split()),'answers',[q['answer'] for q in Q])
