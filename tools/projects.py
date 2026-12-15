import json,glob,re,sys
from bs4 import BeautifulSoup
def txt(e): return re.sub(r'\s+',' ',e.get_text(' ',strip=True)).strip() if e else ''
def lines(e):
    if not e: return []
    for br in e.find_all('br'): br.replace_with('\n')
    return [re.sub(r'\s+',' ',l).strip() for l in e.get_text().split('\n') if l.strip()]
out=[]
for f in sorted(glob.glob(sys.argv[1]+'/p_*.html')):
    slug=f.split('p_')[1][:-5]
    s=BeautifulSoup(open(f,encoding='utf-8').read(),'html.parser')
    d={'slug':slug}
    d['title']=txt(s.select_one('.project-first-screen__info-title'))
    d['status']={x.get('data-build'):lines(x) for x in s.select('.project-first-screen__info-build-status')}
    d['place']=lines(s.select_one('.project-first-screen__info-place'))
    d['conditions']=lines(s.select_one('.project-first-screen__info-conditions'))
    b=s.select_one('.project-first-screen__info a.button'); d['cta']=[b.get('href'),txt(b)] if b else None
    im=s.select_one('.project-first-screen__bg-right img'); d['hero']=im.get('src') if im else None
    d['gallery']=list(dict.fromkeys([(i.get('data-src') or i.get('src')) for i in s.select('.project-slider img')]))
    d['props']=[[txt(p.select_one('.properties__name')),txt(p.select_one('.properties__values'))] for p in s.select('.properties__item')]
    im=s.select_one('.project-info__img-wrap img'); d['infoimg']=im.get('src') if im else None
    d['desc_title']=txt(s.select_one('.project-description__title'))
    dt=s.select_one('.project-description__top .block-text') or s.select_one('.project-description__top')
    d['desc']=[txt(p) for p in dt.find_all('p')] if dt else []
    if dt and not d['desc']: d['desc']=[txt(dt)]
    feats=[]
    for li in s.select('.project-description__bottom-list-item'):
        im=li.find('img'); 
        feats.append({'title':txt(li.find(['h3','h4'])),'text':txt(li.find('p')) or '', 'img':im.get('src') if im else None,'raw':txt(li)[:400]})
    d['features']=feats
    d['types']=[]
    for it in s.select('.project-apart-type__item'):
        im=it.find('img')
        d['types'].append({'name':txt(it.select_one('.apart-type__title')),'sizes':[txt(x) for x in it.select('.apart-type__size-item')],'img':im.get('src') if im else None,'type':(it.find('input',{'name':'type'}) or {}).get('value')})
    d['videos']=[[i.get('src') or i.get('data-src'),txt(sl.select_one('.video-block__slide-title'))] for sl in s.select('.swiper-slide') for i in sl.select('iframe')][:60]
    c=s.select_one('.comercial__content'); d['commercial']=txt(c) if c else ''
    d['meta_title']=txt(s.find('title')); m=s.find('meta',{'name':'description'}); d['meta_desc']=m.get('content') if m else ''
    # misc: any other sections headings
    d['h2']=[txt(h) for h in s.find_all('h2')]
    out.append(d)
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
