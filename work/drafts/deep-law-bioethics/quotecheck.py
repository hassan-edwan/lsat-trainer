import re,sys,unicodedata,glob
SRC='/home/user/lsat-trainer/work/src/deep-law-bioethics/'
def norm(s):
    s=unicodedata.normalize('NFKD',s)
    s=''.join(c for c in s if not unicodedata.combining(c))
    s=s.replace('\u2019',"'").replace('\u2018',"'").replace('\u201c','"').replace('\u201d','"').replace('`',"'")
    s=re.sub(r'-\s*\n\s*','',s)  # hyphen line breaks
    s=re.sub(r'(?<=[a-z,;:\.])\d{1,3}(?=\s)','',s)  # footnote numbers
    s=re.sub(r'[^a-z0-9]+',' ',s.lower())
    return ' '.join(s.split())
srcs={}
for f in glob.glob(SRC+'*.txt'):
    srcs[f.split('/')[-1]]=norm(open(f,errors='ignore').read())
t=open(sys.argv[1]).read()
t=re.sub(r':::words.*?:::','',t,flags=re.S)
qs=re.findall(r'"([^"]+)"',t)
n=0
for q in qs:
    w=len(q.split())
    nq=norm(q.replace('[a]','a'))
    hit=[k for k,v in srcs.items() if nq in v]
    if w>3: n+=1
    print('OK ' if hit else 'XX ',w,hit[:2],q[:90])
print('substantive quotes (>3 words):',n)
