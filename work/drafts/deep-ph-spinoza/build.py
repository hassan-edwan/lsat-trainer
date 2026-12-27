import json,re
D='/home/user/lsat-trainer/work/drafts/deep-ph-spinoza/'
raw=open(D+'draft.md').read().strip()
title=raw.split('\n',1)[0].replace('TITLE: ','').strip()
text=raw.split('\n',1)[1].strip()
def bd(task,where,analysis,notes):
    return {"setup":[{"label":"Task","text":task},{"label":"Where to look","text":where}],"analysis":analysis,"choices":[{"note":n} for n in notes]}
Q=[]
Q.append({"stem":"Which one of the following most accurately expresses the main point of the reading?",
"choices":[
"Malebranche, Leibniz and Spinoza each took their central doctrines from Arabic sources, which reached them through Maimonides' Guide and the travellers' reports.",
"The kalam's occasionalism was a Buddhist doctrine in Arabic dress, as Macdonald showed, and its later European versions were independent rediscoveries of it.",
"Iqbal's defence of Muslim originality against Macdonald settled the question of influence in favour of the Arabic theologians and the Sufis.",
"Claims that European doctrines echo Arabic ones are tested by documented routes of transmission, which exist in some cases and are missing in others.",
"The resemblance between Spinoza and Ibn 'Arabi is closer than any other in the story, because both were named for their doctrines by their opponents."],
"answer":"D","types":["rc-main-point"],"difficulty":3,"skills":[],"flaws":[],
"explanation":"The opening sets the test: 'A likeness of doctrine is cheap. A chain of texts that a reader could actually have held is not.' The sections then apply it case by case, finding a documented route for Spinoza's debt to Maimonides and none for the Ibn 'Arabi comparison, and the last section leaves the disputes open. D states that structure.",
"breakdown":bd("Find the statement that covers the whole reading rather than one case.","The third paragraph of the opening and the shape of 'What remains open'.","The reading stages each claim of borrowing against the evidence of a route and gives no verdict on most of them.",
["Too strong. The reading says the sources do not show that Malebranche took the doctrine from the Arabic shelf.",
"The reading reports Macdonald's Buddhist thesis and the objections to it, and never says he showed it.",
"Iqbal's reply is given with its own objection, and the reading says the question of origin is still open.",
"CORRECT. It names the test the opening sets and the mixed results the sections reach.",
"The reading finds the Maimonides route the best documented and says the Ibn 'Arabi comparison has no chain of texts at all."])})
Q.append({"stem":"According to the reading, which one of the following is true of the two clocks Leibniz used to illustrate pre-established harmony?",
"choices":[
"Leibniz was accused of taking it from Geulincx, but Latta judged that he did not know of that use.",
"Leibniz took the simile from Maimonides' account of the theologians, who compared God's custom to a clock.",
"Malebranche used the same simile in his seventh dialogue to show Aristes that he cannot move his own arm.",
"Latta argued that the simile proves pre-established harmony to be only a variety of occasionalism after all.",
"Bayle's article on Spinoza attacked the simile as a disguised version of the doctrine of one substance."],
"answer":"A","types":["rc-detail"],"difficulty":3,"skills":[],"flaws":[],
"explanation":"The section on Leibniz says Latta 'records that Leibniz was accused of borrowing them, without acknowledgement, from the occasionalist Geulincx', and that Latta 'judged that Leibniz, who never mentions Geulincx, knew nothing of it.'",
"breakdown":bd("Locate a stated fact about the clocks.","The second paragraph of 'Two clocks and no windows'.","The paragraph gives three explanations of the resemblance: theft, independent invention and common stock.",
["CORRECT. Both halves are stated in the paragraph.",
"Maimonides' image is a king on horseback, and the reading does not link it to the clocks.",
"The seventh dialogue is about the arm. The reading gives no clocks to Malebranche.",
"The reading says nothing of Latta treating the harmony as occasionalism.",
"Bayle's article on Spinoza is about the one-substance doctrine and its predecessors, not the clocks."])})
Q.append({"stem":"The author's mention of Lane's gloss of 'arad as \"what modern logicians call a mode\" serves primarily to",
"choices":[
"prove that the theologians of Basra had read the scholastic logicians of Europe",
"show that Lane believed Ibn 'Arabi had anticipated Spinoza's doctrine of substance",
"correct Nicholson's translation of a key term in Sufi metaphysics",
"establish that Spinoza learned the word mode from an Arabic source",
"suggest that some of the likeness between the traditions was made in translation"],
"answer":"E","types":["rc-function"],"difficulty":4,"skills":[],"flaws":[],
"explanation":"The paragraph says the lexicographer 'reached for European vocabulary to make the Arabic intelligible', and concludes that 'Part of the resemblance that later scholars examine was built by the translators who made the Arabic readable in English.'",
"breakdown":bd("Ask why the detail is there, not what it says.","The fifth paragraph of 'A phrase Ibn 'Arabi never used'.","The gloss is offered as an example of how a likeness can be made in translation, which the paragraph then states as a general point.",
["The reading draws no conclusion about what the Basran theologians read.",
"The reading does not attribute any view about Ibn 'Arabi to Lane.",
"Nicholson is cited as doing the same thing as Lane, not as being corrected.",
"Lane wrote in the nineteenth century, long after Spinoza, so his gloss could not be Spinoza's source.",
"CORRECT. The paragraph says some of the resemblance 'lives in the English'."])})
Q.append({"stem":"Which one of the following, if true, would most seriously weaken Macdonald's argument for a Buddhist origin of the theologians' atoms of time?",
"choices":[
"Jacobi turns out to have read Macdonald's 1909 lecture before writing his 1910 article.",
"A Greek or Syriac text older than the kalam joins atoms of matter and of time in one theory.",
"Al-Ghazali is shown to have held only the second of the two causal theories that Griffel describes.",
"Maimonides is shown to have written the Guide's chapters on the theologians before he reached Egypt.",
"Iqbal is shown to have admired Whitehead's physics more than the work of any Muslim theologian."],
"answer":"B","types":["rc-weaken"],"difficulty":4,"skills":[],"flaws":[],
"explanation":"Macdonald's structural premise is that 'it is only here and in the Buddhist scheme that the two are combined into a consistent theory of the origin and working of the world.' A Greek or Syriac theory that already combined them would remove the uniqueness on which the Buddhist link rests, and would fit Maimonides' claim that the theologians drew on 'those Greek and Syrian scholars'.",
"breakdown":bd("Identify the premises of Macdonald's argument, then find the choice that removes one.","The second and third paragraphs of 'A cinematograph in Baghdad'.","Macdonald relies on a claim of uniqueness and on the coincidence of the cinematograph image.",
["This would weaken his secondary evidence, the independent use of one metaphor, but leaves the structural claim standing. It is less serious than B.",
"CORRECT. It defeats the claim that only Buddhism offered the combined theory.",
"Al-Ghazali's view of causes does not bear on where the earlier atomism came from.",
"Where Maimonides wrote does not affect the origin of the doctrine he reported.",
"Iqbal's tastes do not touch Macdonald's evidence."])})
Q.append({"stem":"Nadler and Mander, as the reading presents them, would most likely disagree about whether",
"choices":[
"Spinoza identified God with Nature in the Ethics",
"Ibn 'Arabi used the expression wahdat al-wujud",
"Spinoza is properly classed as a pantheist",
"Spinoza drew on Maimonides in a note to the Ethics",
"Ibn 'Arabi's works were known in seventeenth-century Europe"],
"answer":"C","types":["rc-point-at-issue"],"difficulty":3,"skills":[],"flaws":[],
"explanation":"The reading says 'Nadler's entry doubts the label', arguing that pantheism is still a form of religious theism, while Mander's entry 'treats Spinoza's formulation as the one that has come close to defining the position'. The last section restates the dispute: 'Whether Spinoza was a pantheist at all.'",
"breakdown":bd("Find the claim one source affirms and the other denies.","'Whatsoever is, is in God' and the fifth paragraph of 'What remains open'.","Both accept that Spinoza speaks of God or Nature. They differ on what to call the result.",
["Both accept this. Nadler's argument starts from it.",
"That is Chittick's point. Neither Nadler nor Mander is said to address it.",
"CORRECT. One doubts the label and the other treats Spinoza as its model.",
"The reading reports this from the Ethics itself and attributes no view on it to either.",
"Chittick, not Nadler or Mander, is cited on this."])})
Q.append({"stem":"The reading most strongly supports which one of the following about the route from Arabic thought into Spinoza's Ethics?",
"choices":[
"It ran through the travellers' reports that Bayle collected, which Spinoza read before writing the Ethics.",
"It ran through Leibniz, who passed Bernier's account of the Persian scholars to Spinoza.",
"It carried the theologians' occasionalism, which Spinoza adopted in his account of divine freedom.",
"It carried the philosophers' doctrine that God, His intellect and what He understands are one.",
"It carried Ibn 'Arabi's doctrine of the oneness of being, which reached Amsterdam in Latin."],
"answer":"D","types":["rc-inference"],"difficulty":4,"skills":[],"flaws":[],
"explanation":"The reading calls Spinoza's note on 'those Jews who maintained that God, God's intellect, and the things understood by God are identical' the 'clearest case in the whole story of a resemblance with a documented route', and notes that 'Maimonides calls it a principle of the philosophers'. It adds that Spinoza did not take the theologians' freedom.",
"breakdown":bd("Combine the statements about Spinoza, Maimonides and the theologians.","'Those Jews who maintained', fourth and sixth paragraphs.","The reading separates two roads through the Guide and says only the philosophers' road leads to Spinoza.",
["Bayle wrote about Spinoza. The reading never says Spinoza read Bayle's sources.",
"The reading reports Leibniz's paragraph on Bernier and Spinoza but no transmission from Leibniz to Spinoza.",
"The reading says that the God of the Ethics acts by necessity, the opposite of the free creator of the theologians.",
"CORRECT. This is the documented route the reading describes.",
"The reading says there is no Latin Bezels of Wisdom on any shelf Spinoza could have reached."])})
P={"id":"deep-ph-spinoza","title":title,"subject":"humanities",
"topics":["occasionalism","kalam","al-Ghazali","Maimonides","Malebranche","Leibniz","Spinoza","Ibn Arabi","wahdat al-wujud","influence and transmission"],
"text":text,
"sources":[
{"author":"Moses Maimonides, tr. M. Friedländer","title":"The Guide for the Perplexed (2nd ed.)","year":1910,"note":"Anchor, primary. https://www.gutenberg.org/cache/epub/73584/pg73584.txt ; public domain, Project Gutenberg ; I.68, I.71, I.73 (propositions on accidents, the pen, the dyed cloth, the king on horseback) ; quoted words used: about 160"},
{"author":"Baruch Spinoza, tr. R. H. M. Elwes","title":"Ethics","year":1883,"note":"Support, primary. https://www.gutenberg.org/cache/epub/3800/pg3800.txt ; public domain ; I P15, II P7 and note, IV preface ; quoted words used: about 40"},
{"author":"Baruch Spinoza, tr. R. H. M. Elwes","title":"A Theologico-Political Treatise","year":1883,"note":"Support, primary. https://www.gutenberg.org/cache/epub/990/pg990.txt and /989/pg989.txt ; public domain ; chs. 5 and 7 on Maimonides ; quoted words used: 9"},
{"author":"G. W. Leibniz, tr. E. M. Huggard","title":"Theodicy","year":1951,"note":"Support, primary. https://www.gutenberg.org/cache/epub/17147/pg17147.txt ; Project Gutenberg, public domain in the USA ; Preface (Fatum Mahometanum), Prelim. Diss. 8-9 (Bernier, Spinoza), 262, 382-386 ; quoted words used: about 70"},
{"author":"G. W. Leibniz, tr. Robert Latta","title":"The Monadology and Other Philosophical Writings","year":1898,"note":"Support, primary and editor's introduction. https://archive.org/stream/themonadology00leibuoft/themonadology00leibuoft_djvu.txt ; public domain ; Monadology 7, introduction pp. 43-46 on the two clocks, Geulincx and Foucher ; quoted words used: 26 (OCR, checked fuzzily)"},
{"author":"Nicolas Malebranche, tr. Morris Ginsberg","title":"Dialogues on Metaphysics and on Religion (with translator's introduction)","year":1923,"note":"Support, primary. https://archive.org/stream/in.ernet.dli.2015.187770/2015.187770.Dialogues-On-Metaphysics-And-On-Religion_djvu.txt ; public domain in the US, Digital Library of India scan ; Seventh Dialogue XII-XIII, introduction on Descartes ; quoted words used: 51"},
{"author":"D. B. Macdonald","title":"Continuous Re-Creation and Atomic Time in Moslem Scholastic Theology (The Moslem World 18:1, reprinted from Isis)","year":1928,"note":"Support. https://archive.org/stream/muslim-world_1928-01_18_1/muslim-world_1928-01_18_1_djvu.txt ; public domain in the US (1928) ; whole article ; quoted words used: about 80"},
{"author":"Muhammad Iqbal","title":"The Reconstruction of Religious Thought in Islam, Lecture III","year":1930,"note":"Support. https://www.allamaiqbal.com/works/prose/english/reconstruction/03.htm ; Iqbal Academy Pakistan's free text, treated as in copyright for quotation ; Ash'arite atomism and the reply to Macdonald ; quoted words used: 67"},
{"author":"Muhammad Iqbal","title":"The Development of Metaphysics in Persia","year":1908,"note":"Support. https://www.gutenberg.org/cache/epub/41707/pg41707.txt ; public domain ; Ash'arite chapter (Berkeley, Hume, Lewes on al-Ghazali), Nuqtavi section ; quoted words used: 31 (Lewes as quoted by Iqbal)"},
{"author":"Pierre Bayle","title":"An Historical and Critical Dictionary, selected and abridged, vol. 3 (article Spinoza)","year":1826,"note":"Support, primary. https://archive.org/stream/vol3historicalcr00bayl/vol3historicalcr00bayl_djvu.txt ; public domain ; pp. 271-275 ; quoted words used: 33"},
{"author":"R. A. Nicholson","title":"The Mystics of Islam","year":1914,"note":"Support. https://www.gutenberg.org/cache/epub/67388/pg67388.txt ; public domain ; chapter on unity ; quoted words used: 21"},
{"author":"Frank Griffel","title":"al-Ghazali (Stanford Encyclopedia of Philosophy)","year":2026,"note":"Support. https://plato.stanford.edu/entries/al-ghazali/ ; encyclopedia ; sections 7.1 and 7.4 ; quoted words used: 0 (paraphrased)"},
{"author":"Tad Schmaltz","title":"Nicolas Malebranche (Stanford Encyclopedia of Philosophy)","year":2026,"note":"Support. https://plato.stanford.edu/entries/malebranche/ ; encyclopedia ; life, occasionalism ; quoted words used: 21"},
{"author":"Marc Bobro and Tobias Flattery","title":"Leibniz on Causation (Stanford Encyclopedia of Philosophy)","year":2026,"note":"Support. https://plato.stanford.edu/entries/leibniz-causation/ ; encyclopedia ; sections 1 and 3 ; quoted words used: 0 (paraphrased)"},
{"author":"Steven Nadler","title":"Baruch Spinoza (Stanford Encyclopedia of Philosophy)","year":2023,"note":"Support. https://plato.stanford.edu/entries/spinoza/ ; encyclopedia ; life, God or Nature, pantheism ; quoted words used: 15"},
{"author":"William Mander","title":"Pantheism (Stanford Encyclopedia of Philosophy)","year":2023,"note":"Support. https://plato.stanford.edu/entries/pantheism/ ; encyclopedia ; Ibn Arabi and Spinoza passages ; quoted words used: 0 (paraphrased)"},
{"author":"William Chittick","title":"Ibn Arabi (Stanford Encyclopedia of Philosophy)","year":2025,"note":"Support. https://plato.stanford.edu/entries/ibn-arabi/ ; encyclopedia ; introduction, methodology (tahqiq), 3.1 wahdat al-wujud ; quoted words used: 33"},
{"author":"Kenneth Seeskin; Sarah Pessin","title":"Maimonides; The Influence of Islamic Thought on Maimonides (Stanford Encyclopedia of Philosophy)","year":2024,"note":"Support. https://plato.stanford.edu/entries/maimonides/ and https://plato.stanford.edu/entries/maimonides-islamic/ ; encyclopedia ; quoted words used: 0 (paraphrased)"},
{"author":"Edward William Lane","title":"An Arabic-English Lexicon","year":1863,"note":"Word study. Perseus Digital Library, roots ErD, Ewd, Hq, and TEI w0.xml for wjd ; public domain"}],
"track":"modern","level":2,"short":"Spinoza, Leibniz and kalam",
"links":[
{"from":"deep-ph-hub","to":"deep-ph-spinoza","why":"Before Kant and Hegel had Arab readers, Malebranche, Leibniz and Spinoza were compared with the Muslim theologians and the Sufis, and the comparison is still argued.","related":False},
{"from":"deep-arg-tahafut","to":"deep-ph-spinoza","why":"The fire and the cotton in al-Ghazali's seventeenth discussion, and the European occasionalists said to have echoed it.","related":True},
{"from":"deep-wt-maimonides","to":"deep-ph-spinoza","why":"The Guide's report on the mutakallimun and its doctrine of God as intellect were read by Leibniz and Spinoza.","related":True},
{"from":"deep-ph-spinoza","to":"deep-th-ibnarabi","why":"The Andalusian master whose supposed oneness of being was compared with Spinoza's single substance, and his own account of existence.","related":True},
{"from":"deep-ph-descartes","to":"deep-ph-spinoza","why":"Descartes's discrete time and inert matter, the Cartesian road to occasionalism that rivals the route through the kalam.","related":True},
{"from":"deep-th-ashari","to":"deep-ph-spinoza","why":"The founder of the school whose atoms, instants and doctrine of acquisition became the occasionalism Europe later met.","related":True}],
"notes":"New: the pen and the four accidents. Al-Ash'ari's occasionalism, Maimonides' report of it, Malebranche, Leibniz and Spinoza, and the long argument over who borrowed from whom."}
out={"passages":[P],"questions":Q}
json.dump(out,open('/home/user/lsat-trainer/work/out/deep-ph-spinoza.json','w'),ensure_ascii=False,indent=1)
# checks
def n(s): return re.sub(r'\s+',' ',s.replace('\u2019',"'"))
T=n(text)
bad=0
for q in Q:
    for s in [q['explanation'],q['breakdown']['analysis']]+[c['note'] for c in q['breakdown']['choices']]:
        for m in re.findall(r"'([^']{12,}?)'(?=[\s.,;:)]|$)",s):
            if n(m) not in T: print('MISSING:',m); bad+=1
    lens=[len(c) for c in q['choices']]; a='ABCDE'.index(q['answer'])
    if lens[a]>max(lens[:a]+lens[a+1:]): print('LONGEST correct in',q['stem'][:40],lens)
print('answers',[q['answer'] for q in Q],'bad',bad,'words',len(text.split()))
