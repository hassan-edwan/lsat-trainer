import re,sys,html
# usage: lane_extract.py file.xml ROOT out.txt
f,root,out=sys.argv[1:4]
t=open(f,encoding='utf-8').read()
i=t.find('<div2 n="%s" type="root"'%root)
j=t.find('<div2 ',i+10)
seg=t[i:j]
pbs=re.findall(r'<pb n="([^"]+)"',t[:i])
page=pbs[-1] if pbs else '?'
s=re.sub(r'<pb n="([^"]+)"[^>]*>',r' [p. \1] ',seg)
s=re.sub(r'<[^>]+>','',s); s=html.unescape(s); s=re.sub(r'[ \t]+',' ',s); s=re.sub(r'\n\s*\n+','\n',s)
open(out,'w').write('Lane root %s, starts after page %s\n'%(root,page)+s)
print(len(s.split()))
