import re,sys,glob,unicodedata
S='/home/user/lsat-trainer/work/src/deep-lang-arabizi/'
files=['keleg.txt','darwish2014.txt','bies2014.txt','zaidan2014.txt','coda2012.txt','alqasida.txt','petrov.txt','dergi1518314.txt','bouhajra.txt','wiki-arabizi.txt','wiki-arz.txt','lane-rqm.txt','lane-fSH.txt','lane-lhj.txt','lane-Em.txt']
def norm(s):
    s=re.sub('[\u200e\u200f\u202a-\u202e]','',s); s=unicodedata.normalize('NFKD',s)
    s=''.join(c for c in s if not unicodedata.combining(c))
    s=s.replace('\u00ad','')
    s=re.sub(r'[“”"«»]','"',s); s=re.sub(r"[‘’`']","'",s)
    s=re.sub(r'-\s*\n\s*','',s)  # hyphen line breaks
    s=re.sub(r'[\u2013\u2014-]',' ',s)
    s=re.sub(r'\s+',' ',s).lower()
    return s
src={f:norm(open(S+f,encoding='utf8',errors='ignore').read()) for f in files}
src_nosp={f:v.replace(' ','') for f,v in src.items()}
t=open('/home/user/lsat-trainer/work/drafts/deep-lang-arabizi/draft.md').read()
parts=t.split(':::words')
body=parts[0]+parts[1].split(':::')[1]
words=parts[1].split(':::')[0]
qs=re.findall(r'"([^"]+)"|“([^”]+)”',body)
qs=[a or b for a,b in qs]
lane=re.findall(r"'([^|]+?)'(?= and | \(Lane\))",words)
n=0
for q in qs+lane:
    nq=norm(q).strip(' .,')
    hit=[f for f in files if nq in src[f]] or [f+'(nosp)' for f in files if nq.replace(' ','') in src_nosp[f]]
    w=len(q.split())
    if w>3: n+=1
    print(('OK ' if hit else 'XX ')+str(w).rjust(3),hit[:2],q[:90])
print('substantive (>3 words):',n)
