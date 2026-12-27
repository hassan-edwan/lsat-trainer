import json,re
D='/home/user/lsat-trainer/work/drafts/deep-pre-tanzimat/'
raw=open(D+'draft.md').read()
title=raw.split('\n',1)[0].replace('TITLE: ','').strip()
text=raw.split('\n',1)[1].strip()
def ch(stem,choices,ans,types,diff,expl,task,where,analysis,notes):
    i='ABCDE'.index(ans)
    notes=[('CORRECT. '+n if k==i else n) for k,n in enumerate(notes)]
    return {"stem":stem,"choices":choices,"answer":ans,"types":types,"difficulty":diff,"skills":[],"flaws":[],
      "explanation":expl,"breakdown":{"setup":[{"label":"Task","text":task},{"label":"Where to look","text":where}],"analysis":analysis,"choices":[{"note":n} for n in notes]}}
Q=[]
Q.append(ch("Which one of the following most accurately expresses the main point of the reading?",
 ["The Tanzimat decrees were diplomatic gestures to Europe, and their promises of equality were never meant to bind the state.",
  "Historians still dispute whether the Tanzimat's promise of equality dissolved, rebuilt or left untouched the empire's communal order.",
  "The violence of 1860 showed that equality between Muslims and non-Muslims could not be achieved inside an Islamic empire.",
  "Al-Bustani and Namık Kemal together created the idea of Ottoman citizenship that the constitution of 1876 put into law.",
  "Abdülhamid II's suspension of the constitution ended an experiment in equality that the millet system had already doomed."],
 "B",["rc-main-point"],3,
 "The opening states the central question: \"Did equal citizenship, the policy later called Ottomanism, dissolve the old order of separate religious communities, or did it remake that order and harden it?\" Each section stages one form of that dispute, and the last section calls it \"the central dispute\". A, C and E each take one side of a dispute the reading leaves open, and D credits two writers with an outcome the reading never claims.",
 "Find the claim that covers the whole reading.","The second paragraph of the opening and the section What remains open.",
 "The reading moves through the two decrees, 1860, al-Bustani, the Young Ottomans and the constitution, and in each case sets rival readings of equality and the communities against each other without choosing.",
 ["The diplomacy reading is one of two the reading stages, and it adds that a text written to impress London could still bind the government.",
  "It states the question the opening poses and the reading's refusal to settle it.",
  "This is Jessup's conclusion, which the reading sets against Arsan's and Makdisi's account and answers with an objection.",
  "The reading presents the two writers separately and disputes how each should be read; it never says they created the 1876 text.",
  "The reading gives three competing explanations for 1878 and treats the existence of a millet system as disputed."]))
Q.append(ch("According to the reading, Cevdet reported that some Greeks objected to the 1856 edict on which one of the following grounds?",
 ["It removed the authority of their patriarch over their community.",
  "It sent their civil suits to mixed tribunals instead of church councils.",
  "It made Christians liable to conscription alongside Muslims.",
  "It placed them on the same level as the empire's Jews.",
  "It gave the European powers a right to interfere in their affairs."],
 "D",["rc-detail"],3,
 "The reading quotes the Greeks' complaint in translation: 'The state has put us level with the Jews. We were content with the superiority of Islam'. It adds that \"Equality flattened the hierarchy below the Muslims as well as above them.\" The other choices mention provisions of the edict or the treaty, but none is the objection Cevdet attributed to the Greeks.",
 "Find what the reading says Cevdet reported about the Greeks.","The last paragraph of the section on the edict of 1856.",
 "The Greeks had ranked next after the Muslims, so equality cost them their place above other non-Muslims.",
 ["The edict reformed the patriarchates, but the Greeks' recorded complaint was about rank, not their patriarch's loss of power.",
  "The edict did create mixed tribunals, but the reading does not tie the Greeks' objection to them.",
  "Conscription of non-Muslims is in the edict, but it is Cevdet's own point about political rights, not the Greeks' complaint.",
  "The reading quotes this complaint directly.",
  "The treaty's Article IX in fact denied the powers a right to interfere, and no objection of this kind is attributed to the Greeks."]))
Q.append(ch("Which one of the following can most reasonably be inferred from the reading's account of the conscription Fuad Pasha imposed on Damascus?",
 ["It laid on Muslims a burden that, under the 1856 edict, Christians could buy their way out of.",
  "It was demanded by the European powers as their price for withdrawing the French force.",
  "It was the first time that any Ottoman subjects had been made to serve as conscripts.",
  "It was the measure al-Bustani singled out as retribution in the state's uniform.",
  "It was cancelled when the 1861 statute for Mount Lebanon came into force."],
 "A",["rc-inference"],4,
 "The reading says that \"Damascus, as a holy city, had been exempt from conscription\" and that \"The Tanzimat state was enforcing on Muslims the duty from which the 1856 edict let Christians buy exemption.\" The section on 1856 notes that a conscript \"could send a substitute or buy exemption\". The other choices assert causes or consequences the reading never mentions.",
 "Combine two parts of the reading to draw a conclusion.","The section Fuad Pasha's justice, with the paragraph on conscription in the section on the edict of 1856.",
 "The reading links Fuad's measure to the edict's principle that equal rights entail equal burdens and to the clause allowing exemption to be bought.",
 ["Follows from the two passages read together.",
  "The reading says the state acted partly to keep the French force from acting on its own, not that the powers demanded conscription.",
  "The 1839 rescript already dealt with raising troops, so conscription was not new.",
  "The reading's phrase about retribution refers to tribunals that took one community's accusations as proof; al-Bustani's criticism is not tied to conscription.",
  "The reading says nothing about the conscription ending."]))
Q.append(ch("The author quotes Jessup's complaint that \"not a single Druse was executed\" primarily in order to",
 ["show that Fuad Pasha's tribunals treated every community with equal leniency",
  "support Arsan's claim that Fuad's tribunals were organised score-settling",
  "give a complaint that can be read as justice thwarted or as sovereignty guarded",
  "prove that the Druze bore no responsibility for the fighting in the mountain",
  "explain why the 1861 statute gave the mountain a Christian governor"],
 "C",["rc-function"],4,
 "Right after the quotation the reading says: \"To Jessup this was justice thwarted. To a defender of the Porte it was a state refusing to let foreign consuls choose whom it hanged.\" The quotation is used to stage two readings of the same fact. It does not show general leniency, since Damascus saw shootings and hangings, and it cuts against rather than supports the charge of score-settling.",
 "Identify why the quotation appears where it does.","The third paragraph of the section Fuad Pasha's justice.",
 "The quotation sits between the case for the reform state's severity and al-Bustani's objection, and the reading immediately gives it two opposed interpretations.",
 ["The same section reports executions of officials and notables in Damascus.",
  "Arsan's charge is that Christian accusations were taken as proof against Druze; the absence of Druze executions does not support it.",
  "The reading immediately offers both of these interpretations.",
  "The reading says many Druze were tried and condemned; nothing suggests the author denies their responsibility.",
  "The statute is discussed in the next paragraph and is not explained by Jessup's complaint."]))
Q.append(ch("As the reading presents them, Şerif Mardin and Abdurrahman Nur disagree most directly about whether",
 ["Kemal published the newspaper Hürriyet while he was living in London",
  "Kemal's main target was the bureaucrats who ran the Sublime Porte",
  "Kemal's essays used the word vatan to mean the political homeland",
  "Kemal counted non-Muslims among his brothers in the homeland",
  "Kemal's thought was a contradictory blend of European and Islamic ideas"],
 "E",["rc-point-at-issue"],3,
 "The reading says that for Mardin Kemal \"attempted a synthesis of European and Islamic thought\", \"entangling himself in contradictions by grounding it in the sacred law\", and that \"Nur calls this reading Eurocentric\" and sees an Islamic constitutionalism instead. The other choices concern facts neither scholar is said to dispute.",
 "Find the claim one scholar affirms and the other denies.","The third and fourth paragraphs of the section on Şinasi, Kemal and the Young Ottomans.",
 "Mardin reads Kemal as a synthesiser caught in contradictions; Nur reads the same writings as a consistent Islamic constitutionalism.",
 ["Hürriyet's London publication is given as plain fact from Kılıç.",
  "The reading attributes this grievance to Kemal without any dispute between the two scholars.",
  "Nothing in the reading suggests either scholar disputes Kemal's use of the word.",
  "Both readings accept the passage; they differ on what it shows.",
  "This is exactly where Mardin's and Nur's readings part."]))
Q.append(ch("Which one of the following, if true, would most seriously weaken Ueno's conclusion as the reading describes it?",
 ["Armenian clergy used the word millet more often than Orthodox clergy did in the same decades.",
  "Laws of the 1860s defined millet as a legal status and used the term consistently to assign communal rights.",
  "The constitution of 1876 called the empire's non-Muslim communities cemaat rather than millet.",
  "Nineteenth-century European observers regularly used the word millet in describing the empire.",
  "Seventeenth-century dictionaries gave millet the meanings of both religion and people."],
 "B",["rc-weaken"],4,
 "Ueno concludes \"that millet was a vague word with no institutional meaning at all\", resting on the finding that documents used taife and later cemaat. Evidence that the state's own laws defined millet as a legal status and used it consistently would undercut that conclusion directly. A, C and E repeat Ueno's own evidence, and D concerns outsiders' usage, which Ueno does not treat as evidence of state intention.",
 "Find the new evidence that would most undercut the conclusion.","The section Did equality dissolve the millets or make them?",
 "Ueno's claim is about how the state's documents used the word; the strongest weakener is state legal usage of exactly the kind Ueno says is missing.",
 ["The reading reports this difference as part of Ueno's own argument.",
  "Consistent legal use by the state is precisely what Ueno says the documents lack.",
  "The reading cites this as support for Ueno.",
  "Usage by foreigners does not show what the Ottoman state meant by the word.",
  "This is consistent with Ueno's picture of a vague, many-sided term."]))
# verify quoted phrases in explanations exist in text
def norm(s): return re.sub(r'\s+',' ',s.replace('’',"'").replace('‘',"'"))
nt=norm(text)
for q in Q:
    for ph in re.findall(r'"([^"]+)"',q['explanation'])+re.findall(r"'([^']{12,})'",q['explanation']):
        if norm(ph).strip(' .,') not in nt: print('EXPL MISSING:',ph)
    L=[len(c) for c in q['choices']]; i='ABCDE'.index(q['answer'])
    if L[i]>max(L[:i]+L[i+1:]): print('CORRECT LONGEST',q['stem'][:40],L)
src=[
 {"author":"Andrew Arsan","title":"An Ottoman Arab Man of Letters and the Meanings of Empire, c. 1860 (Transactions of the Royal Historical Society 31)","year":2021,"note":"Anchor. https://www.cambridge.org/core/product/31DB40B9AF412DF1DAC50158F48E9A7D/core-reader ; CC-BY open access, Cambridge University Press ; whole article read ; quoted words used: about 115"},
 {"author":"Edward Hertslet (ed.)","title":"The Map of Europe by Treaty, vol. 2 (Gülhane rescript 1839, Reform Edict 1856, Treaty of Paris 1856)","year":1875,"note":"Support. https://archive.org/stream/mapeuropebytrea04hertgoog/mapeuropebytrea04hertgoog_djvu.txt ; public domain ; Nos. 188, 263, 264 read ; quoted words used: about 105"},
 {"author":"American Journal of International Law (translation from US State Department dispatch, 1876)","title":"The Ottoman Constitution, promulgated 11/23 December 1876","year":1908,"note":"Support. https://archive.org/stream/jstor-2212668/2212668_djvu.txt ; public domain (JSTOR Early Journal Content) ; arts 1-21, 36-38, 113 read ; quoted words used: about 25"},
 {"author":"Henry Harris Jessup","title":"Fifty-Three Years in Syria","year":1910,"note":"Support. https://archive.org/stream/fiftythreeyears00unkngoog/fiftythreeyears00unkngoog_djvu.txt ; public domain ; chapter on the massacre summer of 1860 read ; quoted words used: about 16"},
 {"author":"Ali Haydar Midhat","title":"The Life of Midhat Pasha","year":1903,"note":"Support. https://www.gutenberg.org/cache/epub/51243/pg51243.txt ; public domain (Project Gutenberg) ; Article 113, banishment and parliament chapters read ; quoted words used: about 24"},
 {"author":"Masayuki Ueno","title":"Millet in Ottoman Documents: Religious, Confessional, or Ethnic/National Collectives of Non-Muslims? (Nationalities Papers 54:6)","year":2026,"note":"Support. https://www.cambridge.org/core/product/0D85ED642595B3726C1883E37A613220/core-reader ; CC-BY open access, Cambridge University Press ; whole article read ; quoted words used: 7"},
 {"author":"Abdurrahman Nur","title":"Envisioning a Consultative Umma: An Introduction to Namık Kemal's Constitutional Imaginary (İslam Tetkikleri Dergisi 14:1)","year":2024,"note":"Support. https://dergipark.org.tr/en/download/article-file/3544048 ; CC BY-NC open access on the journal's platform ; whole article read ; quoted words used: about 50"},
 {"author":"Osman Karlangıç","title":"Ahmet Cevdet Paşa'ya Göre Tanzimat Dönemi Osmanlı Devlet Ricali (Tarih ve Gelecek Dergisi 3:3)","year":2017,"note":"Support. https://dergipark.org.tr/en/download/article-file/389859 ; open access on the journal's platform ; introduction, 1856 edict and Mustafa Reşid sections read ; quoted words used: about 37 (Cevdet's Tezâkir, quoted second-hand)"},
 {"author":"Seydi Vakkas Toprak","title":"İlk Osmanlı Seçimleri ve Parlamentosu (Sosyoloji Dergisi 26)","year":2013,"note":"Support. https://dergipark.org.tr/en/download/article-file/4340 ; open access on the journal's platform ; whole article read ; quoted words used: 0"},
 {"author":"Yılmaz Kızıltan","title":"I. Meşrutiyetin İlânı ve İlk Osmanlı Meclis-i Mebusan'ı (Gazi Eğitim Fakültesi Dergisi 26:1)","year":2006,"note":"Support. https://dergipark.org.tr/en/download/article-file/77224 ; open access on the journal's platform ; abstract and second-term sections read ; quoted words used: 8 (Abdülhamid's remark, second-hand)"},
 {"author":"Mehmet Kılıç","title":"Political Thought in Namık Kemal (Namık Kemal Üniversitesi SBMYO Dergisi 7:2)","year":2025,"note":"Support. https://dergipark.org.tr/tr/download/article-file/5200299 ; open access on the journal's platform ; biographical sections read ; quoted words used: 0"},
 {"author":"Edward William Lane","title":"An Arabic-English Lexicon (roots m-l-l, r-'-y, w-t-n, s-w-y)","year":1863,"note":"Support. https://www.perseus.tufts.edu/hopper/ (r-'-y, s-w-y) and https://raw.githubusercontent.com/laneslexicon/xml/master/ (w1.xml, m1.xml) ; public domain ; word-study glosses only ; quoted words used: about 44"}]
P={"id":"deep-pre-tanzimat","title":title,"subject":"humanities","topics":["Tanzimat","Ottoman Empire","Ottomanism","millet system","Gülhane rescript","1856 Reform Edict","1860 Damascus and Mount Lebanon","Butrus al-Bustani","Young Ottomans","Namık Kemal","1876 constitution","Abdülhamid II"],
 "text":text,"sources":src,"track":"states","level":2,"short":"The Tanzimat, 1839-1878",
 "links":[
  {"from":"deep-pre-hub","to":"deep-pre-tanzimat","why":"The empire's reform decrees of 1839 and 1856, the 1860 massacres and the 1876 constitution, read as a dispute over equal citizenship and the millets.","related":False},
  {"from":"deep-mw-ottoman","to":"deep-pre-tanzimat","why":"The communities under the sultan and the decline debate lead into the nineteenth-century reforms that tried to make every subject an equal Ottoman.","related":True},
  {"from":"deep-pre-tanzimat","to":"deep-law-codes","why":"The Tanzimat's promise of new laws continued in the codification of Hanafi law in the Mecelle.","related":True},
  {"from":"deep-pre-tanzimat","to":"deep-pre-sham","why":"The 1860 crisis read here as a test of equality sits inside the longer history of Damascus, the mountain and its notables.","related":True},
  {"from":"deep-pre-tanzimat","to":"deep-country-lebanon","why":"The 1861 statute that made sect the basis of the mountain's government is where Lebanon's confessional system begins.","related":True},
  {"from":"deep-db-nahdaorigins","to":"deep-pre-tanzimat","why":"Butrus al-Bustani's Clarion of Syria, a founding text of the Nahda, is read here as a work of Ottoman imperial reform.","related":True}],
 "notes":"New: the Tanzimat, 1839-1878. Did Ottoman equality dissolve the millets or build them? Gülhane, 1856, Damascus 1860, al-Bustani, Namık Kemal and the 1876 constitution."}
out={"passages":[P],"questions":Q}
json.dump(out,open('/home/user/lsat-trainer/work/out/deep-pre-tanzimat.json','w'),ensure_ascii=False,indent=1)
print('words',len(text.split()),'sections',len(re.findall(r'^## ',text,re.M)))
