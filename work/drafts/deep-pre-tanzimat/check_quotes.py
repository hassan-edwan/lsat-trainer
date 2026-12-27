import re,sys,unicodedata
SRC='/home/user/lsat-trainer/work/src/deep-pre-tanzimat/'
files={'arsan':'arsan.txt','hert':'hertslet.txt','const':'const1876.txt','jessup':'jessup.txt','nur':'nur.txt',
 'karl':'dp389859.txt','midhat':'midhat.txt','ueno':'millet.txt','toprak':'dp4340.txt','kiz':'dp77224.txt','kilic':'kilic.txt',
 'rEy':'lane-rEy.txt','swy':'lane-swy.txt','wTn':'lane-wTn.txt','ml':'lane-ml.txt'}
def norm(x):
    x=x.replace('İ','I').replace('ı','i').replace('\ufffd','')
    x=unicodedata.normalize('NFKD',x)
    x=''.join(c for c in x if not unicodedata.combining(c))
    for a,b in [('’',"'"),('‘',"'"),('“','"'),('”','"'),('—','-'),('–','-'),('ʾ',"'"),('ʿ',"'"),('‘',"'")]: x=x.replace(a,b)
    x=re.sub(r'-\s+','-',x)
    x=re.sub(r'\s+',' ',x).lower()
    return x
texts={k:norm(open(SRC+v,encoding='utf-8',errors='ignore').read()) for k,v in files.items()}
d=open(sys.argv[1]).read()
# Lane translit check for wTn/ml are Buckwalter: compare gloss text only
qs=[(q,'"') for q in re.findall(r'"([^"]+)"',d)]
qs+=[(q,'«') for q in re.findall(r'«([^»]+)»',d)]
qs+=[(q,'lane') for q in re.findall(r"\| '([^|]+)' \(Lane\)",d)]
bad=0;n=0;per={}
for q,kind in qs:
    nq=norm(q).strip(' .,')
    parts=[p.strip(' .,') for p in re.split(r'\.\.\.|…|\[[^\]]*\]',nq) if p.strip(' .,')]
    hit=[k for k,t in texts.items() if all(p in t for p in parts)]
    w=len(q.split())
    if w>3 and kind!='lane': n+=1
    for k in hit[:1]: per[k]=per.get(k,0)+w
    print(('OK  ' if hit else 'FAIL'),w,hit,q[:80])
    if not hit: bad+=1
print('quotes',len(qs),'substantive(>3w, excl lane)',n,'fails',bad)
print('words per source',per)
