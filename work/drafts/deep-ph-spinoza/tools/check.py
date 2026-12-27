import re,sys,unicodedata,glob,difflib
SRC='/home/user/lsat-trainer/work/src/deep-ph-spinoza/'
def norm(s):
    s=re.sub(r'(\w)-\s*\n\s*(\w)',r'\1\2',s)
    s=unicodedata.normalize('NFKD',s)
    s=''.join(c for c in s if not unicodedata.combining(c))
    s=s.replace('\u2019',"'").replace('\u2018',"'").replace('\u201c','"').replace('\u201d','"').replace('ʿ',"'").replace('ʾ',"'").replace('‘',"'")
    s=re.sub(r'[—–-]',' - ',s)
    s=re.sub(r'¬\s*','',s)
    s=re.sub(r'[^\w\s\']',' ',s.lower())
    s=s.replace("'",'')
    return re.sub(r'\s+',' ',s).strip()
srcs={f:norm(open(f,errors='replace').read()) for f in glob.glob(SRC+'*.txt')}
text=open('/home/user/lsat-trainer/work/drafts/deep-ph-spinoza/draft.md').read()
body=re.sub(r':::words.*?:::','',text,flags=re.S)
quotes=re.findall(r'"([^"]+)"',body)
n=0
for q in quotes:
    parts=[x for x in re.split(r'\s*…\s*',q) if x.strip()]
    ok=True; where=set()
    for part in parts:
        nq=norm(part)
        if not nq: continue
        hit=[f for f,s in srcs.items() if nq in s]
        if hit: where.add(hit[0].split('/')[-1]); continue
        # fuzzy for OCR
        best=0;bf=None
        for f,s in srcs.items():
            for key in (' '.join(nq.split()[:3]),' '.join(nq.split()[2:5])):
             for m in re.finditer(re.escape(key),s):
                off=0 if key==' '.join(nq.split()[:3]) else len(' '.join(nq.split()[:2]))+1
                seg=s[max(0,m.start()-off):m.start()-off+len(nq)+40]
                r=difflib.SequenceMatcher(None,nq,seg[:len(nq)]).ratio()
                if r>best: best=r;bf=f
        if best>=0.85: where.add('%s~%.2f'%(bf.split('/')[-1],best))
        else: ok=False
    wc=len(q.split())
    if wc>3: n+=1
    print(('OK ' if ok else 'XX '),wc,'|',q[:70],'|',','.join(where))
print('substantive quotes (>3 words):',n)
