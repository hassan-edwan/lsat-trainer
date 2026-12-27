import json
text=open('/home/user/lsat-trainer/work/drafts/deep-sa-mughals/draft.md').read().strip()
def bd(task,where,analysis,notes):
    return {"setup":[{"label":"Task","text":task},{"label":"Where to look","text":where}],"analysis":analysis,"choices":[{"note":n} for n in notes]}
Q=[]
Q.append({"stem":"Which one of the following most accurately expresses the main point of the reading?",
"choices":[
"The Mughal emperors moved steadily away from Babur's holy-war rhetoric, so that Aurangzeb's religious policies were a brief exception that modern politics has exaggerated.",
"Badauni's hostile history is the only reliable witness to Akbar's reign, and once it is accepted the disputes over Aurangzeb's reign largely disappear.",
"The Mughals' religious policies, from Babur's victory to Aurangzeb's law book, are recorded by sources that support opposed readings, and those unresolved readings now feed rival Indian and Pakistani politics of memory.",
"Sarkar's History of Aurangzib has been refuted by Truschke, whose count of temples shows that Mughal rule was never shaped by religion.",
"Indian and Pakistani nationalists disagree about the Mughals because Pakistani writers rely on Persian poetry while Indian writers rely on court documents."],
"answer":"C","types":["rc-main-point"],"difficulty":3,"skills":[],"flaws":[],
"explanation":"The reading moves through Babur, Akbar's sulh-i kull, the two witnesses, Aurangzeb's two reputations and the Fatawa, staging each dispute without a verdict, and ends with the Indian and Pakistani uses of the same evidence. C states that structure. The others give verdicts the reading withholds or invent causes.",
"breakdown":bd("Find the statement that covers the whole reading, not one section.","The opening paragraph's list of questions and the last two sections.","The opening asks which portraits of Akbar and Aurangzeb to believe and 'why do politicians in India and Pakistan, three centuries after the empire's peak, still fight over the answers?' Every later section stages both sides.",
["Too strong and one-sided. The reading never calls Aurangzeb's policies a brief exception, and Sarkar's view is given at full strength.",
"The reading treats Badauni as one of two compromised witnesses and never calls him the only reliable one.",
"CORRECT. It names the range of cases, the competing readings and the modern politics built on them.",
"The reading gives objections to Truschke's count and never says Sarkar was refuted.",
"The reading draws no contrast between the evidence types used by the two nationalisms. It says both read the past as a contest between religions."])})
Q.append({"stem":"According to the reading, which one of the following is true of the list of members of the Divine Faith that Blochmann compiled?",
"choices":["It was drawn entirely from Abu'l-Fazl's A'in-i Akbari.","It showed that thousands of men of all classes had joined.","It contained no courtiers, only provincial officials.","It was compiled by Max Müller for his 1870 lectures.","It named eighteen people, only one of whom was a Hindu."],
"answer":"E","types":["rc-detail"],"difficulty":3,"skills":[],"flaws":[],
"explanation":"The section on the Divine Faith says Blochmann 'compiled a list of eighteen members named in the sources' and that 'Only one, Raja Birbal, was a Hindu.'",
"breakdown":bd("Locate a stated fact about Blochmann's list.","'The Divine Faith and its eighteen names'.","The list was compiled 'working through Badauni's text', it has eighteen names, and Birbal is the only Hindu.",
["The reading says Blochmann worked through Badauni's text.","That is Abu'l-Fazl's claim, set against the list, not what the list shows.","The reading describes the members as 'nearly all of them already at court'.","Max Müller used Badauni's account. He did not compile the list.","CORRECT. Both facts are stated directly."])})
Q.append({"stem":"The author mentions that the Mir'at-i 'Alam says the emperor gave repentant musicians an allowance or land primarily in order to",
"choices":["show that the court historians of Aurangzeb's reign were secretly critical of him",
"indicate that a source celebrating Aurangzeb's piety also complicates the claim that he banned music for everyone",
"prove that Khafi Khan's story of Music's funeral was invented by British translators",
"explain why the Fatawa-yi 'Alamgiri contains no rulings on music",
"illustrate Sarkar's theory that an Islamic state must persecute its non-Muslim subjects"],
"answer":"B","types":["rc-function"],"difficulty":4,"skills":[],"flaws":[],
"explanation":"The detail appears among the weaknesses of the older view: 'The same Mir'at-i 'Alam that celebrates the demolitions also says that when a musician repented of his calling, the emperor gave him an allowance or land to live on.' The reading then separates a king who gave up music himself from one who banned it for everyone.",
"breakdown":bd("Ask why the detail is there, not what it says.","The last paragraph of 'Sarkar's Aurangzib'.","It follows 'Its weakness, critics argue, lies in what it does with them' and leads into Brown's question, so it complicates a reading of the evidence.",
["The Mir'at-i 'Alam is quoted as a eulogy, not as hidden criticism.","CORRECT. The detail sits between the music ban story and Brown's question.","The reading never says British translators invented Khafi Khan's story.","The reading says nothing about rulings on music in the Fatawa.","The detail cuts against the older view rather than illustrating Sarkar's theory."])})
Q.append({"stem":"Sood's finding about the four histories written around 1700 would most directly be used to challenge which one of the following claims?",
"choices":["Akbar abolished the jizya in 1579.","Babur took the title ghazi after his victory at Kanwa.","Abu'l-Fazl was killed in 1602 at the instigation of Prince Salim.","The Mughal past was understood by the empire's own officials chiefly as a contest between Islam and Hinduism.","Aurangzeb commissioned a compilation of Hanafi law."],
"answer":"D","types":["rc-inference"],"difficulty":3,"skills":[],"flaws":[],
"explanation":"Sood finds that 'Islam or Hindu-Muslim distinctions are not fundamental to the interpretations of the Mughal past found in the four histories.' The last section uses this against the premise shared by both nationalisms: 'Sood's officials of 1700, three of them Hindu, did not tell the story that way.'",
"breakdown":bd("Match the finding to the claim it undercuts.","'Two witnesses' and the last paragraph of 'The last arrow in the quiver'.","The finding is about how officials framed the past, so it bears on a claim about framing, not on dated events.",
["The histories themselves discuss the abolition, so the finding does not challenge it.","Nothing in Sood's finding concerns Babur's title.","Abu'l-Fazl's death comes from Blochmann and is not touched by Sood.","CORRECT. The finding is used against exactly this premise.","Sood notes the regime's formal Hanafi adherence, which fits the compilation."])})
Q.append({"stem":"Which one of the following, if true, would most seriously weaken the explanation the Aeon essay gives for Aurangzeb's destruction of temples?",
"choices":["Provincial records showed that most temples pulled down after 1669 had patrons with no known link to rebels and were destroyed under the general order alone.",
"Hindu kings before the seventh century had never attacked one another's temples.",
"The Mir'at-i 'Alam was in fact written by Muhammad Baqa rather than Bakhtawar Khan.",
"Aurangzeb issued more orders protecting Jain temples than the essay records.",
"The proportion of Hindus in the nobility rose even faster under Shah Jahan than under Aurangzeb."],
"answer":"A","types":["rc-weaken"],"difficulty":4,"skills":[],"flaws":[],
"explanation":"The essay argues temples were destroyed 'mainly when their patrons supported rebels or otherwise undermined the state'. Evidence that most destroyed temples had no such link, and fell to the general order, attacks that explanation directly.",
"breakdown":bd("Identify the essay's causal claim, then find the choice that cuts the cause from the effect.","The second paragraph of 'A few dozen temples'.","The claim is a motive: political punishment. A weakener shows destruction without that motive.",
["CORRECT. It removes the political motive from most cases.","The essay says Hindu kings began the practice 'by the seventh century'. Earlier restraint does not touch the motive claim.","Authorship of the eulogy does not affect why temples were destroyed.","More protective orders would strengthen the essay, not weaken it.","A faster rise under Shah Jahan bears on the nobility argument, not on the temple explanation."])})
Q.append({"stem":"The reading suggests that Iqbal's poem of 1918 and the Hindu nationalist campaigns described by Dadawala would most likely agree that",
"choices":["Akbar's tolerance was a model that Aurangzeb should have followed",
"the Mughal past was a contest between Islam and Hinduism",
"Aurangzeb destroyed only a few dozen temples",
"the Babri Mosque was built on the site of an older temple",
"the Fatawa-yi 'Alamgiri was the emperor's greatest achievement"],
"answer":"B","types":["rc-comparative"],"difficulty":3,"skills":[],"flaws":[],
"explanation":"The reading says the two nationalisms 'disagree about which emperor was good. They agree that the Mughal past was a contest between Islam and Hinduism, and that one side won it.'",
"breakdown":bd("Find the common ground the reading assigns to two opposed views.","The third paragraph of 'The last arrow in the quiver'.","The poem and the campaigns reverse heroes and villains but share a premise.",
["Iqbal calls Akbar's legacy a 'seed of heresy', so he rejects this.","CORRECT. This is the stated shared premise.","That is Truschke's estimate, which neither side is said to accept.","Iqbal's poem says nothing about the Babri Mosque.","Neither the poem nor the campaigns are said to discuss the Fatawa."])})
P={"id":"deep-sa-mughals","title":"A Country of Few Charms: the Mughal emperors and the quarrel over their religion",
"subject":"humanities","topics":["Mughal empire","Akbar","Aurangzeb","sulh-i kull","historiography","Hindu nationalism"],
"text":text,
"sources":[
{"author":"Audrey Truschke","title":"A much-maligned Mughal (Aeon essay)","year":2017,"note":"Anchor. https://aeon.co/essays/the-great-aurangzeb-is-everybodys-least-favourite-mughal ; published free online by Aeon ; whole essay read ; quoted words used: about 75"},
{"author":"Babur, tr. Annette S. Beveridge","title":"The Babur-nama in English","year":1922,"note":"Support, primary. https://www.gutenberg.org/cache/epub/44608/pg44608.txt ; public domain, Project Gutenberg ; defects of Hindustan, renunciation of wine, Kanwa, Appendix U and its footnotes ; quoted words used: about 65"},
{"author":"'Abd al-Qadir Badauni, tr. W. H. Lowe","title":"Muntakhab al-Tawarikh, vol. 2","year":1884,"note":"Support, primary. https://archive.org/stream/in.ernet.dli.2015.196191/2015.196191.Muntakhab---Ut---Tawarikh--Vol-2_djvu.txt ; public domain, Digital Library of India scan ; pp. 262-264 and the decree of 1579 ; quoted words used: about 35"},
{"author":"Abu'l-Fazl, tr. H. Blochmann","title":"The A'in-i Akbari, vol. 1 (with Blochmann's notes and Badauni extracts)","year":1873,"note":"Support, primary. https://archive.org/stream/india.history.resource.117529/117529_djvu.txt ; public domain ; preface, Ain 77, biography of Abu'l-Fazl, note on Akbar's religious views ; quoted words used: about 60"},
{"author":"Gagan D. S. Sood","title":"A political sociology of empire: Mughal historians on the making of Mughal paramountcy (Modern Asian Studies 56:4)","year":2022,"note":"Support. https://eprints.lse.ac.uk/112488/ ; open access CC BY-NC-ND, LSE Research Online ; sources, regnal policies, sulh-i kull ; quoted words used: about 55"},
{"author":"Phiroze Vasunia","title":"Akbar's Dream (author's version)","year":2016,"note":"Support. https://discovery.ucl.ac.uk/10039543/ ; author's repository copy, UCL Discovery ; Akbar in the sixteenth century, Hastings, Smith, Max Muller, Tennyson ; quoted words used: about 30"},
{"author":"Jadunath Sarkar","title":"History of Aurangzib, vol. 3","year":1916,"note":"Support, the older view. https://archive.org/stream/india.history.resource.88776/88776_djvu.txt ; public domain in the US ; ch. 34 ; quoted words used: about 40"},
{"author":"H. M. Elliot and J. Dowson (eds)","title":"The History of India as Told by Its Own Historians, vol. 7 (Mir'at-i 'Alam; Khafi Khan)","year":1877,"note":"Support, primary in translation. https://archive.org/stream/in.ernet.dli.2015.501804/2015.501804.The-History_djvu.txt ; public domain ; pp. 157-161, 281-283, 296 ; quoted words used: about 45"},
{"author":"N. B. E. Baillie","title":"The Moohummudan Law of Sale (1850) and A Digest of Moohummudan Law (2nd ed. 1875), prefaces","year":1875,"note":"Support, primary. https://archive.org/stream/moohummudanlaws00bailgoog ; https://archive.org/stream/digestmoohummud00bailgoog ; public domain ; prefaces ; quoted words used: about 12"},
{"author":"Vikrant Dadawala","title":"Ruins upon Ruins (The Point)","year":2023,"note":"Support. https://thepointmag.com/politics/ruins-upon-ruins/ ; free online from the publisher ; Goel, 1992, 2019, 2023 riots ; quoted words used: 0 (paraphrased)"},
{"author":"Kusha Anand and Marie Lall","title":"The debate between secularism and Hindu nationalism (India Review 21:1)","year":2022,"note":"Support. https://discovery.ucl.ac.uk/id/eprint/10148572/ ; open access CC BY-NC-ND ; textbook sections ; quoted words used: 9"},
{"author":"Munis D. Faruqui","title":"Aurangzeb 'Alamgir and the Mughal Empire: A History Retold (publisher's chapter summary)","year":2026,"note":"Support. https://www.cambridge.org/core/books/abs/aurangzeb-alamgir-and-the-mughal-empire/introduction/C6DC96E555483174C1B4979A1D1A8DE1 ; free summary page from Cambridge UP ; summary only ; quoted words used: 22"},
{"author":"Muhammad Iqbal","title":"Rumuz-i Bekhudi, section 8","year":1918,"note":"Support, primary. https://ganjoor.net/iqbal/romooz-bikhodi/sh8 ; public domain ; four half-lines quoted in Persian with this reading's translation"},
{"author":"Edward William Lane","title":"An Arabic-English Lexicon","year":1863,"note":"Word study. Perseus, roots SlH, jzy, lHd, gzw ; public domain"}],
"track":"southasia","level":2,"short":"The Mughals",
"links":[
{"from":"deep-sa-hub-partition","to":"deep-sa-mughals","why":"The empire before the Raj whose memory both nations of 1947 still fight over: Akbar's universal peace and Aurangzeb's two reputations.","related":False},
{"from":"deep-sa-mughals","to":"deep-sa-darashikoh","why":"The prince Iqbal blamed for reviving Akbar's heresy, and his treatise on Sufism and the Upanishads.","related":True},
{"from":"deep-sa-mughals","to":"deep-law-codes","why":"Was the Fatawa-yi 'Alamgiri a code? The later codifications of Islamic law, from the Mecelle on.","related":True},
{"from":"deep-ir-safavid","to":"deep-sa-mughals","why":"The neighbouring empire of the same centuries, which made Iran Shi'i while the Mughals tried universal peace.","related":True},
{"from":"deep-sa-mughals","to":"deep-essay-iqbal","why":"The poet who called Aurangzeb the last arrow in the quiver, and his philosophy of the self.","related":True}],
"notes":"New: the Mughals, from Babur's broken wine cups to Akbar's universal peace, Aurangzeb's two reputations, the Fatawa-yi 'Alamgiri and the modern fight over their memory."}
out={"passages":[P],"questions":Q}
json.dump(out,open('/home/user/lsat-trainer/work/out/deep-sa-mughals.json','w'),ensure_ascii=False,indent=1)
print('ok',len(text.split()))
