import re,glob,unicodedata,sys
def norm(t):
    t=unicodedata.normalize('NFKC',t)
    t=t.replace('\u00ad','')
    for a,b in [('“','"'),('”','"'),('‘',"'"),('’',"'"),('–','-'),('—','-')]: t=t.replace(a,b)
    t=re.sub(r'-\s*\n\s*','-',t)
    t=re.sub(r'\s+',' ',t)
    t=re.sub(r'(\w) (?=[a-z]{1,2}\b)','\\1 ',t)
    t=t.replace('"','').replace("'",'')
    return t.lower()
src={}
for f in glob.glob('/home/user/lsat-trainer/work/src/deep-ch-umayyads/**/*.txt',recursive=True):
    t=norm(open(f,errors='replace').read()); src[f.split('/')[-1]]=(t, t.replace('-',''), re.sub(r'\s','',t).replace('-',''))
d=open('/home/user/lsat-trainer/work/drafts/deep-ch-umayyads/draft.md').read()
d=re.sub(r':::words.*?:::','',d,flags=re.S)
qs=re.findall(r"\"([^\"]*)\"",d)
n=0
for q in qs:
    if len(q.split())<4: continue
    n+=1
    nq=norm(q).strip().rstrip('.,;:').strip(); parts=[p.strip() for p in re.split(r'\[[^\]]*\]|\.\.\.',nq) if p.strip()]
    hit=[]
    for k,(t,t2,t3) in src.items():
        if all((p in t) or (p.replace('-','') in t2) or (re.sub(r'\s','',p).replace('-','') in t3) for p in parts): hit.append(k)
    print(('OK  ' if hit else 'MISS'), len(q.split()), hit[:2], '|', q[:90])
print('substantive quotes:',n)
