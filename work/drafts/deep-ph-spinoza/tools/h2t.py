import sys,html,re
from html.parser import HTMLParser
class P(HTMLParser):
    def __init__(s): super().__init__(); s.o=[]; s.skip=0
    def handle_starttag(s,t,a):
        if t in('script','style'): s.skip+=1
        if t in('p','br','li','h1','h2','h3','h4','div','tr','blockquote'): s.o.append('\n')
    def handle_endtag(s,t):
        if t in('script','style'): s.skip-=1
    def handle_data(s,d):
        if not s.skip: s.o.append(d)
for f in sys.argv[1:]:
    p=P(); p.feed(open(f,encoding='utf-8',errors='replace').read())
    t=re.sub(r'[ \t]+',' ',''.join(p.o)); t=re.sub(r'\n\s*\n+','\n\n',t)
    open(re.sub(r'\.html?$','',f)+'.txt','w').write(t)
