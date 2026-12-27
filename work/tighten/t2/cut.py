import json,re,sys
d='/home/user/lsat-trainer/work/tighten/t2/'
t=open(d+'orig.txt').read()
R=[
# (old,new)
(" and Betty Anderson, in its account, describes Faisal's Syrian colleagues flocking to Amman after his fall.", "."),
(" The thesis quotes the Arab historian George Antonius on the frontier the British drew, which \"violated almost every known law of physical and human demarcation\".", ""),
(" When the Arab League set up an All-Palestine Government in Gaza under Abdullah's rival Hajj Amin al-Husseini, the king answered with a congress of his own Palestinian supporters, and in December 1948 a conference at Jericho proclaimed him king of Palestine.", ""),
(" which the thesis dates to 8 January 1952 and English Wikipedia's article to its promulgation on 1 January.", " which the thesis dates to 8 January 1952."),
(" Hasan Abdullah al-Da'ja and Manal al-Hamouri, writing in 2020 in an Algerian journal of legal and political research, reach the same place: the making of Jordan's foreign policy rests first of all with the king as head of state.", ""),
("Anderson, as the thesis reports, sees a real contest", "Betty Anderson, as the thesis reports, sees a real contest"),
(" Curtis Ryan widened this to regime security in all its dimensions.", ""),
(" Barari places that story inside the rivalry between Jordan and the PLO over who spoke for the Palestinians.", ""),
(" The image of the crucible would return thirty-one years later.", ""),
(" Grants to the government averaged about a fifth of gross domestic product from 1974 to 1983, against a world average of a quarter of one per cent.", ""),
(" Women won the vote only in stages. Salih Abd al-Razzaq al-Khawalda, writing in 2016 in an Algerian law journal, concludes that from 1921 until 1974 the constitution and the electoral law denied Jordanian women the right to vote or to stand for the House of Deputies. There was no election until 1989, when twelve women stood and none won, and the first woman entered the House in 1993. Al-Khawalda asks for a constitutional guarantee of equality without distinction of sex, which points to a gap in the text. Article 6 declares الأردنيون أمام القانون سواء, \"Jordanians are equal before the law\", whatever their race, language or religion, and says nothing about sex.", ""),
(" Between 1970 and the mid-1980s the civil service nearly tripled, rivalling the army as an employer of Transjordanians, while Palestinians came to dominate the private sector, a split Ryan called an \"ethnic bifurcation\".", ""),
(" Hussein praised Ronald Reagan's plan of September 1982 for Palestinian self-government in association with Jordan, but the Rabat decision bound him to the PLO. The Amman Accord of February 1985 with Arafat provided for a joint delegation and a confederation with a future Palestinian state, but Washington would not talk to the PLO until it accepted Resolution 242, recognised Israel and renounced terrorism, and the accord collapsed. A five-year plan to build Jordanian support in the occupied territories was costed at $1.25 billion, and Jordan raised no more than $50 million.", ""),
(" Al-Oudat and Alshboul, as the thesis reports, argue that disengagement fixed a Jordanian self and a Palestinian other, so that Jordan was Jordan and Palestine was Palestine.", ""),
(" Rabin, who wanted one treaty at a time and knew that the differences with Jordan were small, reassured him in September 1993.", ""),
(" Barari makes the same point from the Israeli side. The Knesset ratified the treaty by 105 votes to 3, and the Likud had to drop its slogan of turning Jordan into a Palestinian state.", ""),
(" Barari agrees, writing that the government changed the law to secure a برلمان طيّع, a pliant parliament, by weakening the Islamists.", ""),
(" Barari also records a Jordanian school of thought that saw a Palestinian state as a supreme Jordanian interest, and so wanted the peace to be comprehensive.", ""),
(" In March 1997 Hussein sent Netanyahu a letter, later published in al-Ra'i, accusing him of wrecking the effort to make peace.", ""),
(" Schirin Fathi put the question in a book title, Jordan: An Invented Nation?", ""),
(" The king himself was blunter, telling Agence France-Presse in October 2002, as the thesis reports, that every party's programme, members and money should be purely Jordanian.", ""),
(" The Jordan First committee had asked twenty-four years earlier for parties to be kept apart from places of worship.", ""),
]
for o,n in R:
    c=t.count(o)
    if c!=1: sys.exit('count %d: %s'%(c,o[:60]))
    t=t.replace(o,n)
open(d+'new.txt','w').write(t)
a=len(open(d+'orig.txt').read().split()); b=len(t.split())
print(a,b,round(1-b/a,3))
