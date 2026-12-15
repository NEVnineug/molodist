import sys,re,html
from html.parser import HTMLParser
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.out=[]; s.skip=0
    def handle_starttag(s,t,a):
        a=dict(a)
        if t in('script','style','noscript','svg'): s.skip+=1
        if t in('h1','h2','h3','h4','h5','h6'): s.out.append('\n['+t.upper()+'] ')
        if t in('p','div','li','br','tr','section','a','button','span'): 
            if t in('p','li','br','tr','section'): s.out.append('\n')
        if t=='img' and not s.skip:
            s.out.append(' {IMG %s alt=%s} '%(a.get('data-src') or a.get('src'),a.get('alt')))
        if t=='a' and a.get('href') and not s.skip: s.out.append(' <%s> '%a.get('href'))
        if t in('input','textarea','select') and not s.skip: s.out.append(' {%s name=%s ph=%s type=%s} '%(t,a.get('name'),a.get('placeholder'),a.get('type')))
        if t=='iframe': s.out.append(' {IFRAME %s} '%a.get('src'))
    def handle_endtag(s,t):
        if t in('script','style','noscript','svg'): s.skip=max(0,s.skip-1)
        if t in('h1','h2','h3','h4','p','li'): s.out.append('\n')
    def handle_data(s,d):
        if not s.skip and d.strip(): s.out.append(d.strip()+' ')
p=P(); p.feed(open(sys.argv[1],encoding='utf-8',errors='ignore').read())
t=''.join(p.out); t=re.sub(r'[ \t]+',' ',t); t=re.sub(r'\n\s*\n+','\n',t)
print(t)
