import re,sys,unicodedata,glob,os
SRC='/home/user/lsat-trainer/work/src/deep-mod-press/'
files={
 'hsu':'era1flat.txt','lane':'lane-egyptians.txt','hart':'hartmann-flat.txt','bz':'cam332.txt',
 'jras':'jras.txt','bano':'ora-tipping-flat.txt','moh':'polrel-flat.txt','cachia':'cachia-flat.txt',
 'sol':'soliman2-flat.txt','wat':'watkins2019-flat.txt','iss':'elissawi2014-flat.txt','say':'praetorian-flat.txt',
 'TbE':'lane-TbE.txt','SHf':'lane-SHf.txt','jmE':'lane-jmE.txt','nsx':'lane-nsx.txt'}
def norm(x):
    x=unicodedata.normalize('NFKD',x)
    x=''.join(c for c in x if not unicodedata.combining(c))
    x=x.replace('’',"'").replace('‘',"'").replace('“','"').replace('”','"').replace('—','-').replace('–','-')
    x=re.sub(r'-\s+','-',x)
    x=re.sub(r'\s+',' ',x).lower()
    return x
texts={k:norm(open(SRC+v,encoding='utf-8',errors='ignore').read()) for k,v in files.items()}
d=open(sys.argv[1]).read()
qs=re.findall(r'"([^"]+)"',d)
qs+= [m for m in re.findall(r"'([^']{12,}?)' \(Lane\)",d)]
bad=0; n=0
for q in qs:
    nq=norm(q).strip(' .,')
    hit=[k for k,t in texts.items() if nq in t]
    w=len(q.split())
    if w>3: n+=1
    print(('OK  ' if hit else 'FAIL'),w,hit,q[:90])
    if not hit: bad+=1
print('quotes',len(qs),'substantive(>3w)',n,'fails',bad)
