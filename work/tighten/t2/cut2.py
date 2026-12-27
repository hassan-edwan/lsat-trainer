import sys
d='/home/user/lsat-trainer/work/tighten/t2/'
exec(open(d+'cut.py').read().split("open(d+'new.txt'")[0])
paras=t.split('\n\n')
drop_prefix=["The 1980s brought openings","Sboul-keating's thesis supplies the arithmetic"]
for p in drop_prefix:
    m=[x for x in paras if x.startswith(p)]
    assert len(m)==1,p
    paras.remove(m[0])
t='\n\n'.join(paras)
R2=[
(" It worked for slow change within the system, and the thesis insists it should not be confused with the jihadists of Syria and Iraq.",""),
(" The years 1955 to 1957 were the closest the monarchy came to losing the argument, and the theses read them in different ways.",""),
(" Barari traces the road through the decade before.",""),
(" When Hussein met Begin's foreign minister, Moshe Dayan, secretly in London on 22 August 1977, Dayan refused to give up an inch and floated a division of the West Bank.",""),
(" The king was unmoved, Barari writes, لأنه لا يمكن أن يقبل بالغدر بالفلسطينيين وتوسيع حدود مملكته على حسابهم, \"because he could not accept betraying the Palestinians and enlarging the borders of his kingdom at their expense\". He met no Likud leader for the next ten years.",""),
(" Barari describes a kingdom that came to the Madrid conference of 1991 isolated by its stance on Iraq's occupation of Kuwait, and Hussein hinted at the stakes in words Barari gives in Arabic: الأردن فعليًّا تحت الحصار.. الأردن يفتقر للموارد.. هنا بطالة وجوع, \"Jordan is effectively under siege.. Jordan lacks resources.. here there is unemployment and hunger.\"",""),
(" In 1922 the population was about 225,000, almost half of it nomadic.",""),
]
for o,n in R2:
    assert t.count(o)==1,o[:50]
    t=t.replace(o,n)
open(d+'new.txt','w').write(t)
a=len(open(d+'orig.txt').read().split()); b=len(t.split()); print(a,b,round(1-b/a,3))
