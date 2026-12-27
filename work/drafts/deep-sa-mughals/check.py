# Quote checker: finds each quotation (>3 words) in saved sources; exact after normalisation, else fuzzy (for OCR).
import re,sys,unicodedata,glob,difflib
SRC='/home/user/lsat-trainer/work/src/deep-sa-mughals/'
def norm(t):
    t=unicodedata.normalize('NFKD',t)
    t=''.join(c for c in t if not unicodedata.combining(c))
    t=t.replace('’',"'").replace('‘',"'").replace('“','"').replace('”','"').replace('`',"'")
    t=re.sub(r'-\s*\n\s*','',t)
    t=re.sub(r"[^a-zA-Z0-9\u0600-\u06FF ]+",' ',t)
    return re.sub(r'\s+',' ',t).lower().strip()
files=[f for f in glob.glob(SRC+'*.txt')]
texts={f.split('/')[-1]:norm(open(f,encoding='utf8',errors='ignore').read()) for f in files}
d=open(sys.argv[1]).read()
d=d.split(':::words')[0]+d.split(':::')[-1]
qs=re.findall(r'"([^"]+)"',d)
n=0
for q in qs:
    if len(q.split())<=3: continue
    n+=1
    nq=norm(q)
    hit=[k for k,t in texts.items() if nq in t]
    if hit: print('OK  ',hit[0][:18],'|',q[:70]);continue
    best=(0,None,'')
    L=len(nq)
    for k,t in texts.items():
        # anchor on first 3 words
        w=nq.split()
        for anchor in [' '.join(w[:3]),' '.join(w[-3:]),' '.join(w[len(w)//2:len(w)//2+3])]:
            for m in re.finditer(re.escape(anchor),t):
                for st in (m.start(), m.start()-L+len(anchor)):
                  if st<0: continue
                  seg=t[st:st+L+20]
                  r=difflib.SequenceMatcher(None,nq,seg[:L]).ratio()
                  if r>best[0]: best=(r,k,seg[:L])
    flag='FUZZ' if best[0]>=0.85 else 'FAIL'
    print(flag,round(best[0],2),best[1],'|',q[:70],'\n      SRC:',best[2][:100])
print('substantive quotes:',n)
