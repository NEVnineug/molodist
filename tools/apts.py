import json,re,sys,time,subprocess
from bs4 import BeautifulSoup
def txt(e): return re.sub(r'\s+',' ',e.get_text(' ',strip=True)).strip() if e else ''
urls=[u.strip() for u in open(sys.argv[1]) if u.strip()]
out=[]
for i,u in enumerate(urls):
    try:
        h=subprocess.run(['curl','-sS','-L','--max-time','30',u],capture_output=True,text=True).stdout
        s=BeautifulSoup(h,'html.parser')
        d={'url':u,'slug':u.rstrip('/').split('/')[-1]}
        d['h1']=txt(s.select_one('.apart-view__commons-info-title'))
        d['project']=txt(s.select_one('.apart-view__commons-info-town')).strip(' “”"')
        d['info']={txt(li.select_one('.apart-view__commons-info-prop')).rstrip(':'):txt(li.select_one('.apart-view__commons-info-value')) for li in s.select('.apart-view__commons-info-prop-list-item')}
        d['rooms']=[[txt(li.select_one('.apart-view__prop')),txt(li.select_one('.apart-view__value'))] for li in s.select('.apart-view__props-list-item')]
        im=s.select_one('.apart-view__commons-img img'); d['plan']=(im.get('data-srcfull') or im.get('src')) if im else None
        bg=s.select_one('.apart-view__bg-wrap img'); d['bg']=bg.get('src') if bg else None
        fl=[i.get('src') or i.get('data-src') for i in s.find_all('img') if 'План поверху' in (i.get('alt') or '')]
        d['floorplan']=[x for x in fl if x and x!='#']
        d['title']=txt(s.find('title'))
        out.append(d)
    except Exception as e:
        print('ERR',u,e,flush=True)
    if i%20==0: print(i,flush=True)
    time.sleep(0.4)
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
print('done',len(out))
