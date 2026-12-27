import re,glob,unicodedata,difflib
def norm(t):
    t=unicodedata.normalize('NFKC',t)
    t=re.sub(r'<ref[^>]*/>|<ref[^>]*>.*?</ref>','',t,flags=re.S)
    t=t.replace('\u00ad','').replace("''","")
    for a,b in [('“','"'),('”','"'),('‘',"'"),('’',"'"),('–','-'),('—','-'),('&nbsp;',' ')]: t=t.replace(a,b)
    t=re.sub(r'-\s*\n\s*','',t)
    t=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',t)
    t=re.sub(r'\s+',' ',t)
    t=t.replace('"','').replace("'",'')
    return t.lower()
src={}
for f in glob.glob('/home/user/lsat-trainer/work/src/deep-now-gerd/*.txt'):
    src[f.split('/')[-1]]=norm(open(f,errors='replace').read())
d=open('/home/user/lsat-trainer/work/drafts/deep-now-gerd/draft.md').read()
d=re.sub(r':::words.*?:::','',d,flags=re.S)
qs=re.findall(r'"([^"]*)"',d)
n=0
for q in qs:
    if len(q.split())<4: continue
    n+=1
    nq=norm(q).strip().rstrip('.,;:').strip()
    parts=[p.strip(' .,') for p in re.split(r'\[[^\]]*\]|\.\.\.',nq) if p.strip(' .,')]
    hit=[k for k,t in src.items() if all(p in t for p in parts)]
    best=''
    if not hit:
        # fuzzy (OCR) check: best ratio per part
        sc=[]
        for k,t in src.items():
            r=1
            for p in parts:
                sm=difflib.SequenceMatcher(None,p,t,autojunk=False)
                m=sm.find_longest_match(0,len(p),0,len(t))
                if m.size<min(12,len(p)): r=0;break
                st=max(0,m.b-m.a); seg=t[st:st+len(p)+5]
                r=min(r,difflib.SequenceMatcher(None,p,seg).ratio())
            sc.append((r,k))
        sc.sort(reverse=True); best='%.2f %s'%sc[0]
    print(('OK  ' if hit else 'MISS'), len(q.split()), hit[:1] or best, '|', q[:80])
print('substantive quotes:',n)
