import json,re,sys,time,subprocess
from bs4 import BeautifulSoup
def txt(e): return re.sub(r'\s+',' ',e.get_text(' ',strip=True)).strip() if e else ''
sm=subprocess.run(['curl','-sS','https://molodist.life/news-sitemap.xml'],capture_output=True,text=True).stdout
ents=re.findall(r'<loc>([^<]+)</loc>\s*(?:<image:image>.*?</image:image>\s*)*<lastmod>([^<]+)</lastmod>',sm,re.S)
ents=[e for e in ents if '/news/' in e[0] and e[0].rstrip('/')!='https://molodist.life/news']
ents.sort(key=lambda e:e[1],reverse=True)
N=int(sys.argv[2]); out=[]
ALLOWED={'p','h2','h3','h4','ul','ol','li','a','strong','b','em','i','br','blockquote','iframe','img','figure','figcaption','table','tr','td','th','tbody','thead'}
for i,(u,lm) in enumerate(ents[:N]):
    h=subprocess.run(['curl','-sS','-L','--max-time','30',u],capture_output=True,text=True).stdout
    s=BeautifulSoup(h,'html.parser')
    d={'url':u,'slug':u.rstrip('/').split('/')[-1],'lastmod':lm}
    d['title']=txt(s.select_one('.news-content__title'))
    d['imgs']=list(dict.fromkeys([i.get('src') for i in s.select('.news-slider-top__slide img') if i.get('src')]))
    d['tags']=[txt(x).lstrip('#') for x in s.select('.news-content__hash-tags span')]
    b=s.select_one('.news-content__body')
    ds=b.find('span',style=re.compile('float')) if b else None; d['date']=txt(ds)
    bt=b.select_one('.block-text') if b else None
    if bt:
        for t in bt.find_all(True):
            if t.name not in ALLOWED: t.unwrap(); continue
            keep={'a':['href'],'iframe':['src'],'img':['src','alt']}.get(t.name,[])
            t.attrs={k:v for k,v in t.attrs.items() if k in keep}
        d['html']=re.sub(r'\n\s*\n+','\n',bt.decode_contents()).strip()
    else: d['html']=''
    m=s.find('meta',{'name':'description'}); d['meta']=m.get('content') if m else ''
    out.append(d)
    if i%10==0: print(i,flush=True)
    time.sleep(0.4)
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,indent=1); print('done',len(out))
