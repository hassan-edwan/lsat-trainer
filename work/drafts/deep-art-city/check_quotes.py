import re,glob,unicodedata,sys
SRC='/home/user/lsat-trainer/work/src/deep-art-city/'
files=[f for f in glob.glob(SRC+'*.txt')]
def norm(s):
    s=re.sub(r'[\u202a-\u202e\u200e\u200f]','',s); s=s.replace('Ɨ','a').replace('ǌ','u').replace('Ư','i').replace('ޏ','').replace('‫','')
    s=unicodedata.normalize('NFKD',s)
    s=''.join(c for c in s if not unicodedata.combining(c))
    s=re.sub(r'[‘’ʼʻ`´ʿʾ]',"'",s); s=re.sub(r'[“”«»]','"',s)
    s=s.replace('ﬁ','fi').replace('ﬂ','fl')
    s=re.sub(r'-\s*\n\s*','-',s)
    s=s.replace("[","").replace("]",""); s=re.sub(r"[\s\u00ad]+"," ",s).lower()
    s=s.replace("'",'').replace('"','')
    return s
texts={f:norm(open(f,encoding='utf-8',errors='ignore').read()) for f in files}
# also hyphen-joined variant (line-break hyphenation)
texts2={f:re.sub(r'(\w)- (\w)',r'\1\2',v) for f,v in texts.items()}
d=open(sys.argv[1] if len(sys.argv)>1 else 'draft.md').read()
qs=re.findall(r'"([^"]+)"',d)+re.findall(r"\(Lane\)",'')
lane=re.findall(r"\| '(.+?)' \(Lane\)",d)
bad=0; n=0
for q in qs+lane:
    words=len(q.split())
    nq=norm(q).strip(' .,;:')
    nq=re.sub(r'\s*\.\.\.\s*|\s*…\s*','|',nq)
    parts=[p.strip(' .,;:') for p in nq.split('|') if p.strip()]
    hit=[]
    for f in files:
        if all(p in texts[f] or p in texts2[f] for p in parts): hit.append(f.split('/')[-1])
    tag='OK ' if hit else 'BAD'
    if not hit: bad+=1
    if words>3 and q not in lane: n+=1
    print(tag, words, q[:90], hit[:2])
print('substantive quotes (>3 words, excl. Lane):',n,' bad:',bad)
