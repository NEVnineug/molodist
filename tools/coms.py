import json,re,sys,time,subprocess
from bs4 import BeautifulSoup
def txt(e): return re.sub(r'\s+',' ',e.get_text(' ',strip=True)).strip() if e else ''
urls=[u.strip() for u in open(sys.argv[1]) if u.strip()]
out=[]
for i,u in enumerate(urls):
    try:
        h=subprocess.run(['curl','-sS','-L','--max-time','30','-w','\n%{http_code}',u],capture_output=True,text=True).stdout
        code=h.rsplit('\n',1)[-1]
        s=BeautifulSoup(h,'html.parser')
        d={'url':u,'code':code,'slug':u.rstrip('/').split('/')[-1]}
        d['title']=txt(s.select_one('.comercial-viewer__title'))
        d['project']=txt(s.select_one('.comercial-viewer__town')).strip(' “”"')
        d['info']={txt(li.select_one('.comercial-viewer__prop-name')).rstrip(':'):txt(li.select_one('.comercial-viewer__prop-value')) for li in s.select('.comercial-viewer__prop')}
        d['imgs']=[(i.get('data-srcfull') or i.get('src')) for i in s.select('.comercial-viewer img, .flour__plan-wrap img') if (i.get('src') or '').startswith('http')]
        out.append(d)
    except Exception as e: print('ERR',u,e,flush=True)
    if i%20==0: print(i,flush=True)
    time.sleep(0.4)
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=1); print('done',len(out))
