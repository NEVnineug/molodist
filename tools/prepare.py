#!/usr/bin/env python3
"""Clean scraped data from molodist.life and build optimised responsive images.

Usage: python3 tools/prepare.py
Reads  tools/raw/*.json  (output of the scrapers in tools/)
Writes src/data/site.json and src/assets/img/m/*.webp
Original downloads are cached in tools/.cache (git-ignored).
"""
import json, re, os, hashlib, subprocess, io, datetime
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'tools', 'raw')
CACHE = os.path.join(ROOT, 'tools', '.cache')
OUT_IMG = os.path.join(ROOT, 'src', 'assets', 'img', 'm')
os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT_IMG, exist_ok=True)
load = lambda n: json.load(open(os.path.join(RAW, n), encoding='utf-8'))

# ----------------------------------------------------------------- images
JOBS = {}  # url -> widths

def img(url, widths, q=78):
    """Register an image; return a ref dict filled in after processing."""
    if not url or url == '#':
        return None
    url = url.strip()
    JOBS.setdefault(url, set()).update(widths)
    return {'_u': url}

def key(url):
    base = re.sub(r'[^a-z0-9]+', '-', os.path.splitext(url.rsplit('/', 1)[-1])[0].lower()).strip('-')[:28] or 'img'
    return base + '-' + hashlib.md5(url.encode()).hexdigest()[:6]

RESULTS = {}

def process(url):
    k = key(url); widths = sorted(JOBS[url])
    cp = os.path.join(CACHE, k)
    if not os.path.exists(cp):
        r = subprocess.run(['curl', '-sSL', '--max-time', '60', '-o', cp, url], capture_output=True)
        if r.returncode != 0 or not os.path.exists(cp) or os.path.getsize(cp) < 200:
            print('FAIL', url); return url, None
    try:
        im = Image.open(cp); im = ImageOps.exif_transpose(im)
    except Exception as e:
        print('BAD', url, e); return url, None
    has_alpha = im.mode in ('RGBA', 'LA', 'P')
    im = im.convert('RGBA' if has_alpha else 'RGB')
    W, H = im.size; out = []
    for w in widths:
        tw = min(w, W)
        if out and out[-1][0] == tw:
            continue
        fn = f'{k}-{tw}.webp'; fp = os.path.join(OUT_IMG, fn)
        if not os.path.exists(fp):
            th = round(H * tw / W)
            im.resize((tw, th), Image.LANCZOS).save(fp, 'WEBP', quality=80 if has_alpha else 76, method=5)
        out.append((tw, fn))
    return url, {'w': W, 'h': H, 'set': out}

def fill(o):
    if isinstance(o, dict):
        if '_u' in o:
            r = RESULTS.get(o['_u'])
            if not r: return None
            return {'src': 'm/' + r['set'][-1][1], 'srcset': ', '.join(f'm/{fn} {w}w' for w, fn in r['set']),
                    'w': r['w'], 'h': r['h'], 'orig': o['_u']}
        return {k: fill(v) for k, v in o.items()}
    if isinstance(o, list):
        return [x for x in (fill(v) for v in o) if x is not None]
    return o

# ----------------------------------------------------------------- helpers
num = lambda s: float(s.replace(',', '.').replace(' ', '')) if s and re.search(r'\d', s) else None
UP = 'https://molodist.life/wp-content/uploads/'

PROJECTS_META = {
    # slug: display name, city, status(built|building), status note, phone, district
    'zhk-molodist':          ('Молодість',        'irpin',  'building', 'Збудовано 1–40 будинки · будуються 41–44'),
    'zhk-favorit-premium':   ('Фаворит Premium',   'irpin',  'built',    'Введено в експлуатацію'),
    'zhk-irpin-city':        ('Irpin City 3',      'irpin',  'built',    'Збудовано'),
    'zhk-atmosfera':         ('Атмосфера',         'vyshneve', 'built',  'Збудовано'),
    'zhk-olimp':             ('Олімп',             'irpin',  'building', 'Збудовано 1–2 будинки · будується 3-й'),
    'zhk-burgundia-3':       ('Burgundia 3',       'irpin',  'building', 'Будується'),
    'zhk-atmosfera-life':    ('Atmosfera Life',    'vyshneve', 'built',  'Збудовано'),
    'zhk-d25':               ('D25',               'irpin',  'building', 'Будується'),
    'zhk-atmosfera-premium': ('Atmosfera Premium', 'sofiivska', 'building', 'Будується'),
    'zhk-irpin-city-5-8':    ('Irpin City 5–8',    'irpin',  'building', 'Будується'),
    'zhk-lyteraturnyi':      ('Літературний',      'irpin',  'built',    'Збудовано'),
}
ORDER = list(PROJECTS_META)
CITIES = {'irpin': 'Ірпінь', 'vyshneve': 'Вишневе', 'sofiivska': 'Софіївська Борщагівка'}
PHONES = {'irpin': '+380677879434', 'vyshneve': '+380984872020', 'sofiivska': '+380984872020'}
TYPE_KEYS = [('smart', 'Smart'), ('1', '1-кімнатні'), ('2', '2-кімнатні'), ('3', '3-кімнатні'), ('4', '4-кімнатні')]
MIN_AREA = {'smart': 15, '1': 22, '2': 40, '3': 55, '4': 70}

def type_key(name):
    n = name.lower()
    if 'smart' in n: return 'smart'
    m = re.match(r'(\d)', n)
    return m.group(1) if m else None

def proj_from_label(lbl):
    l = lbl.lower()
    for pat, slug in [('5-8', 'zhk-irpin-city-5-8'), ('irpin city', 'zhk-irpin-city'), ('atmosfera life', 'zhk-atmosfera-life'),
                      ('atmosfera premium', 'zhk-atmosfera-premium'), ('атмосфера', 'zhk-atmosfera'), ('молодість', 'zhk-molodist'),
                      ('фаворит', 'zhk-favorit-premium'), ('олімп', 'zhk-olimp'), ('d25', 'zhk-d25'), ('chehov', 'zhk-lyteraturnyi'),
                      ('літератур', 'zhk-lyteraturnyi'), ('burgundia', 'zhk-burgundia-3'), ('бургунд', 'zhk-burgundia-3')]:
        if pat in l: return slug
    return None

# ----------------------------------------------------------------- projects
raw_projects = {p['slug']: p for p in load('projects.json')}
projects = []
for slug in ORDER:
    p = raw_projects[slug]; name, city, status, note = PROJECTS_META[slug]
    place = [x for x in p['place'] if not x.lower().startswith('тел')]
    district = 'Академмістечко' if any('Академмістечко' in x for x in place) else ''
    address = ' '.join(x.replace('Академмістечко', '').strip() for x in place).strip()
    if slug == 'zhk-irpin-city-5-8': address = 'м. Ірпінь, вул. Університетська'
    props = [[a.rstrip(':'), b] for a, b in p['props']]
    if slug == 'zhk-atmosfera':  # values swapped on the original site
        d = dict(props); d['Стан квартири'], d['Матеріал стін'] = d['Матеріал стін'], d['Стан квартири']; props = [[k, d[k]] for k, _ in props]
    pm = dict(props)
    # apartment types: merge duplicates, sanity-check ranges
    types = {}
    for t in p['types']:
        k = type_key(t['name'])
        if not k: continue
        vals = [num(re.sub(r'[^\d,.]', '', s)) for s in t['sizes']]
        e = types.setdefault(k, {'key': k, 'vals': [], 'plan': t['img']})
        e['vals'] += [v for v in vals if v and v >= MIN_AREA[k]]
    tlist = []
    for k, label in TYPE_KEYS:
        if k in types:
            v = types[k]['vals']
            tlist.append({'key': k, 'label': label, 'min': min(v) if v else None, 'max': max(v) if v else None,
                          'plan': img(types[k]['plan'].replace('-300x126', '').replace('-300x153', ''), [480])})
    cond = [c.replace('30 %', '30%') for c in p['conditions']]
    terms = {}
    for c in cond:
        m = re.search(r'Розтермінування до (\d+)', c);  terms['installment'] = int(m.group(1)) if m else terms.get('installment')
        m = re.search(r'внесок від (\d+)', c);         terms['first'] = int(m.group(1)) if m else terms.get('first')
        if 'єОселя' in c: terms['eoselia'] = True
        if 'єВідновлення' in c: terms['evidnovlennia'] = True
        if re.search(r'[Кк]редитування до (\d+)', c): terms['credit'] = int(re.search(r'[Кк]редитування до (\d+)', c).group(1))
        if 'ваучер' in c: terms['vouchers'] = True
    feats = [{'title': f['title'], 'text': f['text'] or re.sub(r'^' + re.escape(f['title']), '', f['raw']).strip(),
              'img': img(f['img'], [640, 1100])} for f in p['features']]
    gallery = [img(g.replace('-768x512', '').replace('-768x420', ''), [640, 1400]) for g in p['gallery'][:16]]
    videos = []
    for src, title in p['videos']:
        m = re.search(r'embed/([\w-]{11})', src or '')
        if m and m.group(1) not in [v['id'] for v in videos]: videos.append({'id': m.group(1), 'title': title})
    com = re.sub(r'^КОМЕРЦІЙНА НЕРУХОМІСТЬ У ЖК «[^»]+»( \d(-\d)?)?\s*', '', p['commercial']).replace('Перейти до приміщень', '').strip()
    projects.append({
        'slug': slug, 'name': name, 'title': p['title'], 'city': city, 'cityName': CITIES[city], 'district': district,
        'address': address, 'status': status, 'statusNote': note, 'phone': PHONES[city],
        'cls': pm.get('Клас', ''), 'props': props, 'conditions': cond, 'terms': terms,
        'hero': img(p['hero'], [240, 640, 1280, 1920]), 'desc': p['desc'], 'features': feats, 'types': tlist,
        'gallery': gallery, 'videos': videos[:12], 'videoCount': len(videos), 'commercial': com,
        'has3d': slug == 'zhk-molodist', 'metaTitle': p['meta_title'], 'metaDesc': p['meta_desc'],
    })
P = {p['slug']: p for p in projects}

# ----------------------------------------------------------------- apartments
apts = []
for a in load('apartments.json'):
    ps = proj_from_label(a['project'])
    if not ps: print('no project', a['project']); continue
    h1 = a['h1']; s = a['slug']
    # the H1 is authoritative: some slugs on the original are misleading (e.g. /apartments/4939/ is a 2-room flat)
    m = re.search(r'(\d)-кімн', h1)
    k = 'smart' if ('smart' in s or 'smart' in h1.lower()) else (m.group(1) if m else re.match(r'(\d)', s).group(1))
    rooms, living, total = [], None, num(re.sub(r'[^\d,.]', '', a['info'].get('Площа', '')))
    for nm, v in a['rooms']:
        val = num(re.sub(r'[^\d,.]', '', v.replace('м 2', '')))
        if nm.startswith('Житлова площа'): living = val; continue
        if nm.startswith('Загальна площа'): total = total or val; continue
        if val: rooms.append([nm, val])
    code = (re.search(r'планування\s+(\S+)', h1) or [None, None])[1]
    apts.append({'slug': s, 'project': ps, 'type': k, 'area': total, 'living': living, 'rooms': rooms,
                 'terrace': ('терас' in h1.lower()) or any('Тераса' in r[0] for r in rooms),
                 'code': code, 'h1': h1, 'address': a['info'].get('Адреса', ''),
                 'plan': img(a['plan'], [480, 1000]), 'floor': img(a['floorplan'][0], [1400]) if a['floorplan'] else None})
apts.sort(key=lambda x: (ORDER.index(x['project']), ['smart', '1', '2', '3', '4'].index(x['type']), x['area'] or 0))

# ----------------------------------------------------------------- commercial
coms = []
for c in load('commercial_all.json'):
    ps = proj_from_label(c['project'] or c['title'])
    area = num(re.sub(r'[^\d,.]', '', c['info'].get('Площа', '')))
    if not ps or not area: continue
    coms.append({'slug': c['slug'], 'project': ps, 'area': area, 'address': c['info'].get('Адреса', ''),
                 'district': c['info'].get('Район', ''),
                 # 3 images on the original = [project photo, unit plan, floor plan]; 2 = [unit plan, floor plan]
                 'plan': img(c['imgs'][-2], [480, 1100]) if len(c['imgs']) >= 2 else (img(c['imgs'][0], [480, 1100]) if c['imgs'] else None),
                 'floor': img(c['imgs'][-1], [1400]) if len(c['imgs']) >= 2 else None})
coms.sort(key=lambda x: (ORDER.index(x['project']), x['area']))

# ----------------------------------------------------------------- news
MON = {'Січ': 1, 'Лют': 2, 'Бер': 3, 'Кві': 4, 'Тра': 5, 'Чер': 6, 'Лип': 7, 'Сер': 8, 'Вер': 9, 'Жов': 10, 'Лис': 11, 'Гру': 12}
news = []
for n in load('news.json'):
    m = re.match(r'(\d+)\s+(\S+)\s+(\d{4})', n['date'] or '')
    if not m or not n['title']: continue
    d = datetime.date(int(m.group(3)), MON[m.group(2)[:3]], int(m.group(1)))
    t = n['title']; tags = n['tags']
    if re.search(r'Хід будівництва|Фотозвіт|фотозвіт', t): cat = 'build'
    elif 'ЗМІ про нас' in tags: cat = 'media'
    elif re.search(r'ВК «|волейбол|святков|ліцею|125-річчя', t) or any('ВК' in x for x in tags): cat = 'social'
    else: cat = 'company'
    projs = sorted({proj_from_label(x) for x in tags + [t] if proj_from_label(x)}, key=ORDER.index)
    imgs_ = [i for i in n['imgs'] if i]
    # images inside the article body: own ones go through the image pipeline, third-party hotlinks are dropped
    inline = []
    def _inl(m):
        src = re.search(r'src="([^"]+)"', m.group(0))
        if not src or not re.match(r'https?://(www\.)?molodist\.life/', src.group(1)): return ''
        inline.append(img(src.group(1), [640, 1100])); return f'<!--img:{len(inline) - 1}-->'
    n['html'] = re.sub(r'<img\b[^>]*>', _inl, n['html'])
    news.append({'slug': n['slug'], 'title': t, 'date': d.isoformat(), 'tags': [x for x in tags if x], 'cat': cat,
                 'projects': projs, 'meta': n['meta'], 'html': n['html'], 'inline': inline,
                 'cover': img(imgs_[0], [640, 1280]) if imgs_ else None,
                 'gallery': [img(i, [960]) for i in imgs_[1:9]]})
news.sort(key=lambda x: x['date'], reverse=True)

# ----------------------------------------------------------------- static imagery
S = {
    'homeHero': img(UP + '2022/01/dji_0859.jpg', [960, 1600, 2200]),
    'homeBg': img('https://molodist.life/wp-content/uploads/2026/04/bg-1.webp', [960, 1600, 2200]),
    'about': img(UP + '2023/10/CZX08254-scaled.jpg', [640, 1280, 1920]),
    'principles': [img(UP + x, [640, 1100]) for x in ['2022/01/ab-princ-01.jpg', '2022/01/ab-princ-02.jpg',
                   '2023/12/WhatsApp-Image-2022-12-05-at-16.48.50.jpeg', '2022/01/ab-princ-04.jpg', '2022/01/ab-princ-05.jpg', '2023/12/topograf-1-scaled.jpg']],
    'founders': [img(UP + '2022/01/founder-1.jpg', [480, 900]), img(UP + '2022/01/founder-2.jpg', [480, 900])],
    'social': img(UP + '2022/01/career-desc-img.jpg', [640, 1280]),
    'certs': [img(UP + x, [480, 1400]) for x in ['2023/02/изображение_viber_2022-11-25_13-59-50-558.jpg', '2023/02/1669459597709228.jpg', '2023/02/IMG_8916.jpg', '2023/02/2022-pdf.jpg']],
    'owner': img(UP + '2022/01/owner-fs.jpg', [640, 1280, 1920]),
    'career': img(UP + '2022/01/career-desc-img.jpg', [640, 1280]),
    'irpin': img(UP + '2023/10/CZX04800-scaled.jpg', [640, 1280, 1920]),
    'irpinGallery': [img(UP + x, [640, 1400]) for x in dict.fromkeys(['2023/04/H87C2498-1.jpg', '2023/04/H87C2367.jpg', '2023/04/H87C0987a.jpg', '2023/04/H87C0944.jpg', '2023/04/H87C8396.jpg', '2023/04/H87C2699_1.jpg', '2023/04/H87C2804.jpg', '2023/04/H87C3749.jpg', '2023/04/H87C4123.jpg', '2023/04/H87C8706.jpg', '2023/04/H87C0534.jpg', '2023/04/H87C9649.jpg', '2023/04/H87C8836.jpg', '2023/04/H87C0779.jpg', '2023/04/H87C3882.jpg', '2023/04/H87C2820.jpg', '2023/04/H87C0875.jpg', '2023/03/p799_photo_5436180853358183200_y.jpg', '2023/04/H87C9564.jpg', '2023/03/p799_photo_5436180853358183202_y.jpg', '2023/03/H87C6134-scaled.jpg', '2023/03/H87C2686.jpg'])],
    'partners': [[n, img(UP + u, [320], q=90)] for n, u in [
        ('Інтернет твого міста', '2022/01/logo-01.jpg'), ('Antiterror охоронна компанія', '2022/01/logo-02.jpg'),
        ('Smart Universal Group', '2024/06/Logo-13-e1718710120817.png'), ('Caparol', '2026/03/caparol_logo_rgb_positiv-1774878752.webp'),
        ('Інтератлетика', '2026/04/interatletika-1775122865.webp'), ('Урбан манкі', '2026/04/urban-1775123049.webp'),
        ('Міністерство дверей', '2026/04/ministerstvo-dverej-1775122893.webp'), ('Ковальська', '2026/04/kovalska-1775122907.webp'),
        ('Промбудцентр', '2026/04/prombudcentr-1775122925.webp'), ('Метінвест СМЦ', '2026/04/metinvest-1775123100.webp'),
        ('Золотий мандарин', '2026/04/zolotij-mandarin-1775122947.webp')]],
}

# ----------------------------------------------------------------- run
print('images to process:', len(JOBS))
with ThreadPoolExecutor(6) as ex:
    for url, r in ex.map(process, list(JOBS)):
        if r: RESULTS[url] = r
print('processed:', len(RESULTS))
site = fill({'projects': projects, 'apartments': apts, 'commercial': coms, 'news': news, 'static': S, 'cities': CITIES})
os.makedirs(os.path.join(ROOT, 'src', 'data'), exist_ok=True)
json.dump(site, open(os.path.join(ROOT, 'src', 'data', 'site.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('projects', len(projects), 'apartments', len(apts), 'commercial', len(coms), 'news', len(news))
