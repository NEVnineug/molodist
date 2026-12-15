// MOLODIST static site generator.  Usage: node src/build.mjs   (output: ./docs)
import fs from 'node:fs';
import path from 'node:path';
import { rootPrefix, ROOT_MARK, esc, u, asset, pic, icon, fmt, area, plural, date, imgUrl, setPage, markSvg, absImg } from './lib.mjs';
import { socials, layout, crumbs, crumbsSchema, projectCard, projectCta, aptCard, newsCard, leadSection, leadForm, nameField, phoneField, yt, statusChip,
  TYPE_LABEL, TYPE_SHORT, TYPE_PLURAL, TYPE_SLUG, CITY_SLUG, CITY_IN, STATUS, CFG } from './components.mjs';
import * as C from './content.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'docs');
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/site.json'), 'utf8'));
D.P = Object.fromEntries(D.projects.map((p) => [p.slug, p]));
D.version = Date.now().toString(36);
const S = D.static;
const TYPES = ['smart', '1', '2', '3', '4'];

// ------------------------------------------------------------------ io
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
let pages = 0; const sitemap = [];
function write(p, html, { index = true } = {}) {
  const file = p.endsWith('.html') ? path.join(OUT, p) : path.join(OUT, p, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html.replaceAll(ROOT_MARK, rootPrefix(p)).replace(/\n\s*\n+/g, '\n'));
  pages++; if (index) sitemap.push(p);
}
function page(p, opts) { setPage(p); write(p, layout({ D, path: p, ...opts(), }), { index: !opts().noindex }); }
function copyDir(src, dst) { fs.cpSync(src, dst, { recursive: true }); }

// ------------------------------------------------------------------ helpers
const aptsOf = (slug) => D.apartments.filter((a) => a.project === slug);
const range = (arr) => { const v = arr.filter((x) => x != null); return v.length ? [Math.min(...v), Math.max(...v)] : null; };
const rangeTxt = (r) => !r ? '' : (r[0] === r[1] ? `${fmt(r[0])} м²` : `${fmt(r[0])}–${fmt(r[1])} м²`);
const projName = (p) => `ЖК «${p.name}»`;
const lead = (ctx, label = 'Дізнатися ціну', cls = 'btn', extra = '') => `<a class="${cls}" href="#lead" data-modal="lead" data-ctx="${esc(ctx)}" ${extra}>${label} ${icon('arrow', 'i i--arrow')}</a>`;
const maxTerm = (k) => Math.max(...D.projects.map((p) => p.terms[k] || 0));
const anyTerm = (k) => D.projects.filter((p) => p.terms[k]);

function rewriteLinks(html) {
  const newsSlugs = new Set(D.news.map((n) => n.slug));
  return html
    .replace(/href="https?:\/\/(?:www\.)?molodist\.life\/([^"]*)"/g, (m, rest) => {
      let r = rest.replace(/&amp;/g, '&').replace(/\?.*$/, '').replace(/#.*$/, '');
      r = r.replace('projects/zhk-chehov-park-kvartal/', 'projects/zhk-lyteraturnyi/');
      if (r === '' ) return `href="${u('')}"`;
      if (/^projects\/[\w-]+\/?$/.test(r) && D.P[r.split('/')[1]]) return `href="${u(r.replace(/\/?$/, '/'))}"`;
      if (/^(projects|apartments|commercial|news|about|contacts|social|career)\/?$/.test(r)) return `href="${u(r.replace(/\/?$/, '/'))}"`;
      const m2 = r.match(/^news\/([^/]+)\/?$/); if (m2 && newsSlugs.has(m2[1])) return `href="${u('news/' + m2[1] + '/')}"`;
      return `href="https://molodist.life/${rest}" target="_blank" rel="noopener"`;
    })
    .replace(/href="(https?:\/\/(?!molodist)[^"]+)"/g, 'href="$1" target="_blank" rel="noopener"')
    .replace(/<iframe src="([^"]+)"><\/iframe>/g, (m, src) => `<iframe src="${src}" loading="lazy" title="Відео" allowfullscreen></iframe>`)
    .replace(/<img src="([^"]+)" alt="([^"]*)"\/?>/g, '<img src="$1" alt="$2" loading="lazy">');
}

// Compact data for client-side catalog
const aptJson = () => JSON.stringify(D.apartments.map((a) => {
  const p = D.P[a.project];
  return { s: a.slug, p: a.project, c: p.city, st: p.status, t: a.type, a: a.area, l: a.living, tr: a.terrace ? 1 : 0, code: a.code || '',
    img: a.plan ? a.plan.srcset.split(', ').map((x) => x.split(' ')[0]).slice(0, 1)[0] : '' };
}));
const projJson = () => JSON.stringify(Object.fromEntries(D.projects.map((p) => [p.slug, { n: p.name, c: p.cityName, st: p.status }])));

// ------------------------------------------------------------------ HOME
function home() {
  const p0 = D.P['zhk-molodist'];
  const typeStats = TYPES.map((t) => { const as = D.apartments.filter((a) => a.type === t); return { t, n: as.length, r: range(as.map((a) => a.area)) }; });
  const featuredApts = ['zhk-irpin-city-5-8', 'zhk-atmosfera-premium', 'zhk-olimp', 'zhk-molodist', 'zhk-atmosfera-life', 'zhk-d25']
    .map((s) => aptsOf(s).sort((a, b) => b.area - a.area)[Math.floor(aptsOf(s).length / 2)]).filter(Boolean);
  const order = ['zhk-molodist', 'zhk-irpin-city-5-8', 'zhk-atmosfera-premium', 'zhk-burgundia-3', 'zhk-d25', 'zhk-olimp', 'zhk-favorit-premium', 'zhk-irpin-city', 'zhk-atmosfera', 'zhk-atmosfera-life', 'zhk-lyteraturnyi'];
  const buildVideo = p0.videos[0];
  const buildNews = D.news.filter((n) => n.cat === 'build').slice(0, 4);
  const cityCount = (c) => D.projects.filter((p) => p.city === c).length;
  const body = `
<script type="application/json" id="finder-data">${JSON.stringify(D.apartments.map((a) => [D.P[a.project].city, a.type, D.P[a.project].status]))}</script>
<section class="hero" aria-labelledby="hero-t">
  <div class="hero__media">${pic(S.homeHero, { alt: 'ЖК «Молодість» в Ірпені з висоти пташиного польоту', eager: true, sizes: '100vw' })}</div>
  ${markSvg('hero__mark')}
  <div class="container hero__in">
    <div class="hero__head">
      <span class="eyebrow on-dark rv">Інвестиційна група MOLODIST · забудовник Київщини</span>
      <h1 class="hero__title rv rv-d1" id="hero-t">Будуємо житло, <em>як для себе</em></h1>
      <p class="hero__sub rv rv-d2">${D.projects.length} житлових комплексів в Ірпені, Вишневому та Софіївській Борщагівці. Закриті двори, власна інфраструктура та розтермінування до ${maxTerm('installment')} місяців.</p>
    </div>
    <form class="finder rv rv-d3" action="${u('apartments/')}" method="get" data-finder aria-label="Швидкий підбір квартири">
      <div class="finder__f"><label for="ff-city">Локація</label><select id="ff-city" name="city"><option value="">Усі локації</option>${Object.entries(D.cities).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div class="finder__f"><label for="ff-type">Кімнатність</label><select id="ff-type" name="type"><option value="">Будь-яка</option>${TYPES.map((t) => `<option value="${t}">${TYPE_PLURAL[t]}</option>`).join('')}</select></div>
      <div class="finder__f"><label for="ff-status">Готовність</label><select id="ff-status" name="status"><option value="">Усі</option><option value="built">Збудовані будинки</option><option value="building">На етапі будівництва</option></select></div>
      <button class="btn btn--lg" type="submit"><span data-finder-label>Показати ${D.apartments.length} планувань</span> ${icon('arrow', 'i i--arrow')}</button>
    </form>
    <div class="hero__bottom">
      <div class="stats">${C.STATS.map((s) => `<div class="stat"><span class="stat__n"><span data-count="${s.n}">${s.n}</span>${s.suf ? `<sup>${s.suf}</sup>` : ''}</span><span class="stat__l">${s.label}</span></div>`).join('')}</div>
      <p class="hero__programs">Доступні програми <a href="${u('umovy-kupivli/')}#programs">єОселя</a> та <a href="${u('umovy-kupivli/')}#programs">єВідновлення</a></p>
    </div>
  </div>
</section>

<section class="section" id="projects" aria-labelledby="pr-t">
  <div class="container">
    <div class="sec-head sec-head--row">
      <div><span class="eyebrow">Проєкти</span><h2 class="h2" id="pr-t">Житлові комплекси MOLODIST</h2><p class="lead">Від камерних будинків на 100 квартир до кварталів «місто в місті» з власною набережною, школою та ТЦ поруч.</p></div>
      <div class="filters" role="group" aria-label="Фільтр за локацією" data-pfilter>
        <button class="fbtn" type="button" aria-pressed="true" data-v="">Усі <sup>${D.projects.length}</sup></button>
        ${Object.entries(D.cities).map(([k, v]) => `<button class="fbtn" type="button" aria-pressed="false" data-v="${k}">${v} <sup>${cityCount(k)}</sup></button>`).join('')}
      </div>
    </div>
    <div class="pgrid" data-pgrid>
      ${order.map((s, i) => projectCard(D.P[s], D, { cls: (i === 0 ? 'pcard--feature ' : '') + 'rv', sizes: i === 0 ? '(max-width:1080px) 100vw, 66vw' : undefined })).join('')}
      ${projectCta({ cls: 'pcta--even rv' })}
    </div>
  </div>
</section>

<section class="section section--soft" aria-labelledby="ty-t">
  <div class="container">
    <div class="sec-head sec-head--row"><div><span class="eyebrow">Каталог квартир</span><h2 class="h2" id="ty-t">Оберіть свій формат</h2><p class="lead">${D.apartments.length} планувань у каталозі — від компактних Smart до чотирикімнатних квартир для великої родини.</p></div>
    <a class="link" href="${u('apartments/')}">Відкрити весь каталог ${icon('arrow')}</a></div>
    <div class="types">
      ${typeStats.map((s) => `<a class="type rv" href="${u('apartments/' + TYPE_SLUG[s.t] + '/')}"><span class="type__k">${s.t === 'smart' ? 'S' : s.t}<small>${s.t === 'smart' ? 'mart' : 'кімн.'}</small></span><span class="type__n">${TYPE_PLURAL[s.t]}${s.t !== 'smart' ? ' квартири' : ''}</span><span class="type__r">${rangeTxt(s.r)}</span><span class="type__c">${s.n} ${plural(s.n, 'планування', 'планування', 'планувань')} ${icon('arrow')}</span></a>`).join('')}
    </div>
  </div>
</section>

<section class="section section--dark" aria-labelledby="tm-t">
  <div class="container terms">
    <div class="stack" style="--s:24px">
      <span class="eyebrow">Умови купівлі</span>
      <h2 class="h2" id="tm-t">Купуйте так, як зручно вам</h2>
      <p class="lead">Розтермінування від забудовника, державні програми та кредитування. Менеджер підбере варіант і зробить розрахунок під ваш бюджет.</p>
      <div class="hero__cta">${lead('Умови купівлі (головна)', 'Отримати розрахунок', 'btn btn--lg', 'data-title="Отримати розрахунок" data-btn="Отримати розрахунок"')}<a class="btn btn--ghost btn--lg" href="${u('umovy-kupivli/')}">Умови в кожному ЖК</a></div>
    </div>
    <div class="terms__list">
      <div class="term term--red rv"><span class="term__v">${maxTerm('installment')}<small>міс.</small></span><span class="term__t">розтермінування від забудовника — до ${maxTerm('installment')} місяців</span></div>
      <div class="term rv rv-d1"><span class="term__v">30%</span><span class="term__t">перший внесок при розтермінуванні</span></div>
      <div class="term rv rv-d1"><span class="term__v">єОселя</span><span class="term__t">доступно в ${anyTerm('eoselia').length} ЖК за державною програмою</span></div>
      <div class="term rv rv-d2"><span class="term__v">єВідновлення</span><span class="term__t">купівля за сертифікатом у ${anyTerm('evidnovlennia').length} ЖК</span></div>
      <div class="term rv rv-d2"><span class="term__v">${maxTerm('credit')}<small>років</small></span><span class="term__t">кредитування — до ${maxTerm('credit')} років</span></div>
      <div class="term rv rv-d3"><span class="term__v">Ваучери</span><span class="term__t">приймаємо житлові ваучери в ЖК «Молодість»</span></div>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="fa-t">
  <div class="container">
    <div class="sec-head sec-head--row"><div><span class="eyebrow">Зараз у продажу</span><h2 class="h2" id="fa-t">Квартири, які обирають</h2></div><a class="link" href="${u('apartments/')}">Усі ${D.apartments.length} планувань ${icon('arrow')}</a></div>
    <div class="agrid">${featuredApts.map((a) => aptCard(a, D)).join('')}</div>
  </div>
</section>

<section class="section section--soft" aria-labelledby="ph-t">
  <div class="container">
    <div class="split split--top">
      <div class="stack" style="--s:28px">
        <span class="eyebrow">Філософія MOLODIST</span>
        <p class="big-quote" id="ph-t">${esc(C.PHILOSOPHY.quote).replace('як для себе', '<span class="accent">як для себе</span>')}</p>
        ${C.PHILOSOPHY.text.map((t) => `<p class="lead">${esc(t)}</p>`).join('')}
        <a class="link" href="${u('about/')}">Детальніше про компанію ${icon('arrow')}</a>
      </div>
      <div class="split__media">${pic(S.about, { alt: 'Команда та об’єкти MOLODIST', sizes: '(max-width:1080px) 100vw, 50vw', cls: 'cut' })}</div>
    </div>
    <div class="principles" style="margin-top:clamp(56px,7vw,96px)">
      ${C.PRINCIPLES.slice(0, 4).map((p, i) => `<div class="principle rv rv-d${i}"><span class="principle__n">0${i + 1}</span><h3 class="h4">${esc(p.t)}</h3><p>${esc(p.d)}</p></div>`).join('')}
    </div>
  </div>
</section>

<section class="section section--dark" aria-labelledby="tr-t">
  <div class="container">
    <div class="sec-head"><span class="eyebrow">Чому нам довіряють</span><h2 class="h2" id="tr-t">Повний цикл — від ділянки до ключів</h2><p class="lead">Проєктуємо, будуємо власною технікою, контролюємо якість, продаємо та обслуговуємо будинки після заселення. Тому дотримуємося термінів.</p></div>
    <ol class="process">${C.PROCESS.map((s) => `<li class="rv">${esc(s)}</li>`).join('')}</ol>
    <div class="principles" style="margin-top:clamp(56px,6vw,88px);grid-template-columns:repeat(3,1fr)">
      ${C.TRUST.map((t) => `<a class="principle rv" href="${u(t.link)}"><span class="stat__n">${t.v}</span><p>${esc(t.t)}</p></a>`).join('')}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="bd-t">
  <div class="container">
    <div class="sec-head sec-head--row"><div><span class="eyebrow">Хід будівництва</span><h2 class="h2" id="bd-t">Будуємо відкрито</h2><p class="lead">Щомісяця публікуємо відео- та фотозвіти з кожного майданчика — слідкуйте за своїм будинком онлайн.</p></div><a class="link" href="${u('news/')}?cat=build">Усі звіти ${icon('arrow')}</a></div>
    <div class="videos">
      ${yt(buildVideo, { poster: p0.hero })}
      <div class="stack" style="--s:20px">${buildNews.map((n) => `<a class="ncard" href="${u('news/' + n.slug + '/')}" style="grid-template-columns:120px 1fr;align-items:center;gap:18px"><span class="ncard__img" style="aspect-ratio:4/3">${pic(n.cover, { alt: '', sizes: '120px' })}</span><span class="stack" style="--s:6px"><span class="ncard__meta"><time datetime="${n.date}">${date(n.date)}</time></span><span class="ncard__t" style="font-size:16px">${esc(n.title)}</span></span></a>`).join('')}</div>
    </div>
  </div>
</section>

<section class="section section--tight" aria-label="Комерційна нерухомість">
  <div class="container">
    <div class="callout rv">${markSvg('mark-bg')}
      <div><span class="eyebrow on-dark">Для бізнесу</span><h2 class="h2" style="margin-top:14px">Комерційні приміщення від 13 до 1200 м²</h2><p>${esc(C.COMMERCIAL.lead)} Магазин, салон краси, кав’ярня, дитячий центр чи офіс — у ${D.commercial.length} приміщеннях на перших поверхах наших ЖК.</p></div>
      <a class="btn btn--white btn--lg" href="${u('commercial/')}">Обрати приміщення ${icon('arrow', 'i i--arrow')}</a>
    </div>
  </div>
</section>

<section class="section section--soft" aria-labelledby="nw-t">
  <div class="container">
    <div class="sec-head sec-head--row"><div><span class="eyebrow">Новини</span><h2 class="h2" id="nw-t">Що нового в MOLODIST</h2></div><a class="link" href="${u('news/')}">Усі новини ${icon('arrow')}</a></div>
    <div class="ngrid">${D.news.filter((n) => n.cat !== 'build').slice(0, 1).map((n) => newsCard(n, D, { lg: true })).join('')}${D.news.filter((n) => n.cat !== 'build').slice(1, 2).map((n) => newsCard(n, D)).join('')}${D.news.filter((n) => n.cat !== 'build').slice(2, 5).map((n) => newsCard(n, D)).join('')}</div>
  </div>
</section>

<section class="section section--tight" aria-labelledby="pt-t">
  <div class="container"><div class="sec-head" style="margin-bottom:32px"><span class="eyebrow" id="pt-t">Партнери</span></div></div>
  <div class="marquee"><div class="marquee__track">${[...S.partners, ...S.partners].map(([n, im], i) => `<div class="partner"${i >= S.partners.length ? ' aria-hidden="true"' : ''}>${pic(im, { alt: i >= S.partners.length ? '' : n, sizes: '160px' })}</div>`).join('')}</div></div>
</section>

${leadSection(D)}

<section class="section section--tight" aria-labelledby="seo-t">
  <div class="container"><h2 class="h3" id="seo-t" style="margin-bottom:20px">Забудовник MOLODIST: житлові комплекси Київщини</h2>
  <div class="acc">${C.HOME_SEO.map(([t, d]) => `<details><summary>${esc(t)}<span class="pm"></span></summary><div class="acc__b prose"><p>${esc(d)}</p></div></details>`).join('')}</div></div>
</section>`;
  page('', () => ({
    title: 'Забудовник MOLODIST — квартири в новобудовах Ірпеня, Вишневого та Софіївської Борщагівки',
    desc: 'Інвестиційна група MOLODIST — забудовник Київщини. Житлові комплекси в Ірпені, Вишневому та Софіївській Борщагівці: Smart, 1–4-кімнатні квартири, розтермінування, єОселя та єВідновлення.',
    body, ogImage: absImg(S.homeHero),
    schema: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'MOLODIST', url: C.SITE.url }],
  }));
}

// ------------------------------------------------------------------ PROJECTS
function projectsIndex() {
  const body = `
<section class="phero"><div class="container phero__in">${markSvg('phero__mark')}
  ${crumbs([['Головна', ''], ['Проєкти']])}
  <h1 class="h1">Житлові комплекси MOLODIST</h1>
  <p class="lead">${D.projects.length} проєктів у трьох локаціях Київщини: Ірпінь, Вишневе та Софіївська Борщагівка. Оберіть комплекс за розташуванням і стадією будівництва.</p>
</div></section>
<section class="section" style="padding-top:48px"><div class="container">
  <div class="row-between" style="margin-bottom:32px">
    <div class="filters" role="group" aria-label="Локація" data-pfilter>
      <button class="fbtn" type="button" aria-pressed="true" data-v="">Усі локації</button>
      ${Object.entries(D.cities).map(([k, v]) => `<button class="fbtn" type="button" aria-pressed="false" data-v="${k}">${v}</button>`).join('')}
    </div>
    <div class="filters" role="group" aria-label="Стадія" data-sfilter>
      <button class="fbtn" type="button" aria-pressed="true" data-v="">Усі</button><button class="fbtn" type="button" aria-pressed="false" data-v="built">Збудовано</button><button class="fbtn" type="button" aria-pressed="false" data-v="building">Будується</button>
    </div>
  </div>
  <h2 class="sr-only">Список житлових комплексів</h2><div class="pgrid" data-pgrid>${D.projects.map((p) => projectCard(p, D, { cls: 'rv' })).join('')}${projectCta({ cls: 'rv' })}</div>
</div></section>
<section class="section section--soft section--tight"><div class="container">
  <div class="callout callout--dark">${markSvg('mark-bg')}<div><h2 class="h3">Не знаєте, який ЖК обрати?</h2><p>Розкажіть, що для вас важливо — локація, бюджет, термін здачі чи формат квартири. Менеджер порівняє проєкти та підбере варіанти.</p></div>${lead('Сторінка проєктів — підбір ЖК', 'Отримати підбірку', 'btn btn--lg')}</div>
</div></section>
${leadSection(D)}`;
  page('projects/', () => ({ title: 'Проєкти MOLODIST — житлові комплекси в Ірпені, Вишневому та Софіївській Борщагівці', desc: 'Усі житлові комплекси Інвестиційної групи MOLODIST: Молодість, Фаворит Premium, Irpin City, Олімп, Burgundia 3, D25, Атмосфера, Atmosfera Life, Atmosfera Premium, Літературний.', body, schema: [crumbsSchema([['Головна', ''], ['Проєкти', 'projects/']])] }));
}

function projectPage(p) {
  const apts = aptsOf(p.slug);
  const coms = D.commercial.filter((c) => c.project === p.slug);
  const news = D.news.filter((n) => n.projects.includes(p.slug)).slice(0, 3);
  const others = D.projects.filter((x) => x.slug !== p.slug).sort((a, b) => (b.city === p.city) - (a.city === p.city)).slice(0, 3);
  const t = p.terms;
  const termsList = [t.installment && `Розтермінування до ${t.installment} місяців`, t.first && `Перший внесок від ${t.first}%`, t.eoselia && 'Купівля за програмою єОселя', t.evidnovlennia && 'Купівля за сертифікатом єВідновлення', t.credit && `Кредитування до ${t.credit} років`, t.vouchers && 'Житлові ваучери'].filter(Boolean);
  const nav = [['about', 'Про проєкт'], p.features.length && ['features', 'Переваги'], ['types', 'Квартири'], p.gallery.length && ['gallery', 'Галерея'], p.videos.length && ['build', 'Хід будівництва'], ['buy', 'Умови купівлі'], coms.length && ['commercial', 'Комерція'], ['contacts', 'Контакти']].filter(Boolean);
  const ctx = projName(p);
  const tel = C.SITE.phones.find((x) => x.tel === p.phone) || C.SITE.phones[0];
  const descr = p.desc.map((d) => `<p>${esc(d)}</p>`).join('');
  const crumbItems = [['Головна', ''], ['Проєкти', 'projects/'], [projName(p)]];
  const body = `
<section class="phero phero--img">
  <div class="phero__bg">${pic(p.hero, { alt: `${projName(p)} — ${p.cityName}`, eager: true, sizes: '100vw' })}</div>
  <div class="container phero__in phero__in--wide on-dark">
    ${crumbs(crumbItems)}
    <div class="pfacts">${statusChip(p, true)}${p.cls ? `<span class="chip chip--glass">${esc(p.cls[0].toUpperCase() + p.cls.slice(1))}-клас</span>` : ''}${p.statusNote && p.statusNote.toLowerCase() !== STATUS[p.status][0].toLowerCase() ? `<span class="chip chip--glass">${esc(p.statusNote)}</span>` : ''}</div>
    <div class="phead">
      <div class="stack" style="--s:16px"><h1 class="display">${projName(p)}</h1><p class="lead" style="display:flex;gap:8px;align-items:center">${icon('pin')} ${esc([p.district, p.address].filter(Boolean).join(' · '))}</p></div>
      <div class="phead__cta">${lead(ctx + ' — перший екран', 'Дізнатися ціни', 'btn btn--lg', `data-title="Ціни в ${esc(projName(p))}" data-btn="Дізнатися ціни"`)}${p.has3d ? `<a class="btn btn--ghost btn--lg" href="https://molodist.life/zhk-molodist-3d/" target="_blank" rel="noopener">${icon('cube')} Обрати на 3D-моделі</a>` : `<a class="btn btn--ghost btn--lg" href="#types">Квартири та планування</a>`}</div>
    </div>
  </div>
</section>
<nav class="subnav" aria-label="Розділи сторінки"><div class="container subnav__in">${nav.map(([id, tt]) => `<a href="#${id}">${tt}</a>`).join('')}${lead(ctx + ' — меню розділів', 'Дізнатися ціни', 'btn btn--sm')}</div></nav>

<section class="section" id="about"><div class="container ptop">
  <div class="stack" style="--s:36px">
    <div class="stack" style="--s:18px"><span class="eyebrow">Опис проєкту</span><h2 class="h2">${esc(p.desc[0] ? p.desc[0].split('—')[0].trim() : p.name)} — ${p.cls ? esc(p.cls) + '-клас, ' : ''}${esc(p.cityName)}</h2></div>
    <div class="prose">${descr}</div>
    <dl class="specs">${p.props.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  </div>
  <aside class="aside-card" aria-label="Умови купівлі">${markSvg('mark-bg')}
    <span class="eyebrow on-dark">Умови купівлі</span>
    ${termsList.length ? `<ul>${termsList.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p>Актуальні умови купівлі уточнюйте у відділі продажів.</p>'}
    ${lead(ctx + ' — блок умов', 'Отримати розрахунок', 'btn btn--lg btn--block', `data-title="Розрахунок у ${esc(projName(p))}" data-btn="Отримати розрахунок"`)}
    <a class="link" href="tel:${tel.tel}" style="justify-self:start">${icon('phone')} ${tel.text}</a>
  </aside>
</div></section>

${p.features.length ? `<section class="section section--soft" id="features"><div class="container">
  <div class="sec-head"><span class="eyebrow">Переваги</span><h2 class="h2">Чому обирають ${projName(p)}</h2></div>
  <div>${p.features.map((f, i) => `<div class="feature rv"><div class="feature__media">${pic(f.img || p.gallery[i], { alt: f.title, sizes: '(max-width:1080px) 100vw, 55vw' })}</div><div class="feature__body"><span class="feature__n">0${i + 1}</span><h3 class="h3">${esc(f.title)}</h3><p>${esc(f.text)}</p>${i === 1 ? `<a class="link" href="#lead" data-modal="lead" data-ctx="${esc(ctx)} — переваги">Записатися на перегляд ${icon('arrow')}</a>` : ''}</div></div>`).join('')}</div>
</div></section>` : ''}

<section class="section" id="types"><div class="container">
  <div class="sec-head sec-head--row"><div><span class="eyebrow">Квартири</span><h2 class="h2">Планування в ${projName(p)}</h2>${apts.length ? `<p class="lead">У каталозі — ${apts.length} ${plural(apts.length, 'планування', 'планування', 'планувань')} з площами та експлікацією кімнат.</p>` : ''}</div>
  ${apts.length ? `<a class="link" href="${u('apartments/')}?project=${p.slug}">Усі квартири ЖК ${icon('arrow')}</a>` : ''}</div>
  <div class="ptypes">${p.types.map((ty) => {
    const as = apts.filter((a) => a.type === ty.key); const r = range(as.map((a) => a.area)) || (ty.min ? [ty.min, ty.max] : null);
    return `<div class="ptype"><div class="ptype__img">${pic(ty.plan || (as[0] && as[0].plan), { alt: `${ty.label} у ${projName(p)}`, sizes: '240px' })}</div><h3>${esc(ty.label)}${ty.key === 'smart' ? '' : ' квартири'}</h3><p>${r ? rangeTxt(r) : 'Площі уточнюйте'}${as.length ? ` · ${as.length} ${plural(as.length, 'варіант', 'варіанти', 'варіантів')}` : ''}</p>${as.length ? `<a class="link" href="${u('apartments/')}?project=${p.slug}&type=${ty.key}">Переглянути ${icon('arrow')}</a>` : `<a class="link" href="#lead" data-modal="lead" data-ctx="${esc(ctx)} — ${esc(ty.label)}">Дізнатися наявність ${icon('arrow')}</a>`}</div>`;
  }).join('')}</div>
  ${apts.length ? `<h3 class="h3" style="margin:56px 0 24px">Квартири в продажу</h3><div class="agrid">${apts.slice(0, 6).map((a) => aptCard(a, D)).join('')}</div>
  ${apts.length > 6 ? `<div class="more-wrap"><a class="btn btn--outline btn--lg" href="${u('apartments/')}?project=${p.slug}">Показати всі ${apts.length} ${plural(apts.length, 'планування', 'планування', 'планувань')}</a></div>` : ''}` : ''}
</div></section>

${p.gallery.length ? `<section class="section section--soft" id="gallery"><div class="container">
  <div class="sec-head sec-head--row"><div><span class="eyebrow">Галерея</span><h2 class="h2">${projName(p)} у деталях</h2></div><span class="muted">${p.gallery.length} фото</span></div>
  <div class="gallery" data-gallery>${p.gallery.map((g, i) => `<a href="${imgUrl(g)}" data-lb="g-${p.slug}" data-cap="${esc(projName(p))} — фото ${i + 1}" aria-label="Відкрити фото ${i + 1}">${pic(g, { alt: `${projName(p)} — фото ${i + 1}`, sizes: i % 6 === 0 ? '(max-width:720px) 100vw, 50vw' : '(max-width:720px) 50vw, 25vw' })}</a>`).join('')}</div>
</div></section>` : ''}

${p.videos.length ? `<section class="section" id="build"><div class="container">
  <div class="sec-head sec-head--row"><div><span class="eyebrow">Хід будівництва</span><h2 class="h2">Відеозвіти з майданчика</h2><p class="lead">${p.videoCount} ${plural(p.videoCount, 'відеозвіт', 'відеозвіти', 'відеозвітів')} на офіційному YouTube-каналі MOLODIST.</p></div><a class="link" href="${C.SITE.socials.youtube}" target="_blank" rel="noopener">YouTube-канал ${icon('arrow-ur')}</a></div>
  <div class="videos" data-videos>${yt(p.videos[0], { poster: p.hero })}
    <div class="vlist">${p.videos.map((v, i) => `<button type="button" data-v="${v.id}" data-t="${esc(v.title)}" ${i === 0 ? 'aria-current="true"' : ''}><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" loading="lazy" width="96" height="54"><span>${esc(v.title)}</span></button>`).join('')}</div>
  </div>
  ${news.length ? `<div class="ngrid" style="margin-top:64px">${news.map((n) => newsCard(n, D)).join('')}</div>` : ''}
</div></section>` : ''}

<section class="section section--dark" id="buy"><div class="container terms">
  <div class="stack" style="--s:24px"><span class="eyebrow">Умови купівлі</span><h2 class="h2">Як придбати квартиру в ${projName(p)}</h2><p class="lead">Розрахуємо щомісячний платіж та підкажемо, яка програма вигідніша саме для вас.</p>
  <div class="hero__cta">${lead(ctx + ' — умови купівлі', 'Отримати розрахунок', 'btn btn--lg', `data-title="Розрахунок у ${esc(projName(p))}" data-btn="Отримати розрахунок"`)}<a class="btn btn--ghost btn--lg" href="${u('umovy-kupivli/')}">Порівняти з іншими ЖК</a></div></div>
  <div class="terms__list">
    ${t.installment ? `<div class="term term--red"><span class="term__v">${t.installment}<small>міс.</small></span><span class="term__t">розтермінування від забудовника</span></div>` : ''}
    ${t.first ? `<div class="term"><span class="term__v">${t.first}%</span><span class="term__t">перший внесок</span></div>` : ''}
    ${t.eoselia ? `<div class="term"><span class="term__v">єОселя</span><span class="term__t">державна програма доступної іпотеки</span></div>` : ''}
    ${t.evidnovlennia ? `<div class="term"><span class="term__v">єВідновлення</span><span class="term__t">купівля за житловим сертифікатом</span></div>` : ''}
    ${t.credit ? `<div class="term"><span class="term__v">${t.credit}<small>років</small></span><span class="term__t">кредитування</span></div>` : ''}
    ${t.vouchers ? `<div class="term"><span class="term__v">Ваучери</span><span class="term__t">приймаємо житлові ваучери</span></div>` : ''}
    ${!termsList.length ? `<div class="term term--red" style="grid-column:span 2"><span class="term__v">100%</span><span class="term__t">Актуальні умови оплати уточнюйте у відділі продажів</span></div>` : ''}
  </div>
</div></section>

${coms.length || p.commercial ? `<section class="section section--tight" id="commercial"><div class="container">
  <div class="callout callout--soft">${markSvg('mark-bg')}<div><span class="eyebrow">Комерційна нерухомість</span><h2 class="h3" style="margin-top:12px">Приміщення для бізнесу в ${projName(p)}</h2><p>${esc(p.commercial || 'Комерційні приміщення на перших поверхах комплексу.')}</p></div>
  ${coms.length ? `<a class="btn btn--dark btn--lg" href="${u('commercial/')}?project=${p.slug}">${coms.length} ${plural(coms.length, 'приміщення', 'приміщення', 'приміщень')} ${icon('arrow', 'i i--arrow')}</a>` : lead(ctx + ' — комерція', 'Дізнатися наявність', 'btn btn--dark btn--lg')}</div>
</div></section>` : ''}

<section class="section section--soft"><div class="container">
  <div class="sec-head sec-head--row"><div><span class="eyebrow">Інші проєкти</span><h2 class="h2">Також може сподобатися</h2></div><a class="link" href="${u('projects/')}">Усі проєкти ${icon('arrow')}</a></div>
  <div class="pgrid">${others.map((o) => projectCard(o, D)).join('')}</div>
</div></section>

<div id="contacts">${leadSection(D, { title: `Запишіться на перегляд ${projName(p)}`, text: `Покажемо квартири, територію та інфраструктуру комплексу. Телефон відділу продажів: ${tel.text}.`, ctx: ctx + ' — запис на перегляд' })}</div>`;
  const schema = [crumbsSchema([['Головна', ''], ['Проєкти', 'projects/'], [projName(p), `projects/${p.slug}/`]]),
    { '@context': 'https://schema.org', '@type': 'ApartmentComplex', name: projName(p), description: p.desc[0] || '', address: { '@type': 'PostalAddress', addressLocality: p.cityName, streetAddress: p.address, addressRegion: 'Київська область', addressCountry: 'UA' }, image: C.SITE.url + '/' + absImg(p.hero), url: `${C.SITE.url}/projects/${p.slug}/` }];
  page(`projects/${p.slug}/`, () => ({ title: p.metaTitle || `${projName(p)} — ${p.cityName} | MOLODIST`, desc: p.metaDesc || (p.desc[0] || '').slice(0, 160), body, ogImage: absImg(p.hero), schema }));
}

// ------------------------------------------------------------------ APARTMENTS
function filterPanel(preset, { kind = 'apt' } = {}) {
  const projects = kind === 'apt' ? D.projects.filter((p) => aptsOf(p.slug).length) : D.projects.filter((p) => D.commercial.some((c) => c.project === p.slug));
  return `<aside class="fpanel" id="fpanel" aria-label="Фільтри">
  <div class="fpanel__head"><h2>Фільтри</h2><button class="link small" type="button" data-freset style="border:0">Скинути</button><button class="fpanel__close mnav__close" type="button" aria-label="Закрити фільтри" data-fclose>${icon('close')}</button></div>
  ${kind === 'apt' ? `<fieldset class="fgroup"><legend>Кімнатність</legend><div class="seg seg--rooms">${TYPES.map((t) => `<input type="checkbox" id="ft-${t}" name="type" value="${t}"${preset.type === t ? ' checked' : ''}><label for="ft-${t}">${t === 'smart' ? 'Smart' : t}</label>`).join('')}</div></fieldset>
  <fieldset class="fgroup"><legend>Локація</legend><div class="select"><select name="city" aria-label="Локація"><option value="">Усі локації</option>${Object.entries(D.cities).map(([k, v]) => `<option value="${k}"${preset.city === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div></fieldset>` : ''}
  <fieldset class="fgroup"><legend>Житловий комплекс</legend><div class="select"><select name="project" aria-label="Житловий комплекс"><option value="">Усі ЖК</option>${projects.map((p) => `<option value="${p.slug}"${preset.project === p.slug ? ' selected' : ''}>ЖК «${esc(p.name)}»</option>`).join('')}</select></div></fieldset>
  <fieldset class="fgroup"><legend>Площа, м²</legend><div class="range2"><input type="number" name="min" inputmode="decimal" placeholder="від" aria-label="Площа від" min="0"><input type="number" name="max" inputmode="decimal" placeholder="до" aria-label="Площа до" min="0"></div></fieldset>
  ${kind === 'apt' ? `<fieldset class="fgroup"><legend>Готовність будинку</legend><div class="seg"><input type="radio" id="fs-a" name="status" value=""${!preset.status ? ' checked' : ''}><label for="fs-a">Усі</label><input type="radio" id="fs-b" name="status" value="built"><label for="fs-b">Збудовано</label><input type="radio" id="fs-c" name="status" value="building"><label for="fs-c">Будується</label></div></fieldset>
  <label class="check"><input type="checkbox" name="terrace" value="1"> З терасою</label>` : ''}
  <div class="fpanel__apply"><button class="btn btn--block" type="button" data-fclose>Показати <span data-count-btn></span></button></div>
</aside>`;
}

function aptCatalog({ p: pth, h1, desc, title, preset = {}, intro = '', crumbItems }) {
  const items = D.apartments.filter((a) => (!preset.type || a.type === preset.type) && (!preset.city || D.P[a.project].city === preset.city));
  const body = `
<section class="phero"><div class="container phero__in">${markSvg('phero__mark')}
  ${crumbs(crumbItems)}
  <h1 class="h1">${esc(h1)}</h1>
  <p class="lead">${intro || `Планування з площами кімнат від забудовника MOLODIST. Відфільтруйте за кімнатністю, локацією, ЖК чи площею — і дізнайтеся актуальну ціну за один дзвінок.`}</p>
  <div class="tags" style="margin-top:6px">${TYPES.map((t) => `<a class="chip chip--link" href="${u('apartments/' + (preset.city ? CITY_SLUG[preset.city] + '/' : '') + TYPE_SLUG[t] + '/')}">${TYPE_PLURAL[t]}</a>`).join('')}${Object.keys(D.cities).filter((c) => c !== preset.city).map((c) => `<a class="chip chip--link" href="${u('apartments/' + CITY_SLUG[c] + '/' + (preset.type ? TYPE_SLUG[preset.type] + '/' : ''))}">${D.cities[c]}</a>`).join('')}</div>
</div></section>
<section class="section" style="padding-top:40px"><div class="container catalog" data-catalog="apt" data-preset='${JSON.stringify(preset)}'>
  ${filterPanel(preset)}
  <div>
    <div class="ctoolbar"><p class="ctoolbar__count" aria-live="polite"><b data-total>${items.length}</b> <span data-count-word>${plural(items.length, 'планування', 'планування', 'планувань')}</span></p>
      <div style="display:flex;gap:10px"><button class="btn btn--outline btn--sm fopen" type="button" data-fopen aria-controls="fpanel">${icon('filter')} Фільтри</button>
      <div class="select"><select data-sort aria-label="Сортування"><option value="">Спочатку популярні ЖК</option><option value="area-asc">Площа: від меншої</option><option value="area-desc">Площа: від більшої</option></select></div></div></div>
    <div class="agrid" data-list>${items.slice(0, 24).map((a) => aptCard(a, D)).join('')}</div>
    <div class="empty" data-empty hidden><p class="h4">За цими параметрами квартир не знайдено</p><p class="muted">Змініть фільтри або залиште заявку — менеджер підбере схожі варіанти, зокрема ті, що ще не опубліковані на сайті.</p>${lead('Каталог — нічого не знайдено', 'Підібрати з менеджером', 'btn')}</div>
    <div class="more-wrap"><button class="btn btn--outline btn--lg" type="button" data-more ${items.length <= 24 ? 'hidden' : ''}>Показати ще</button></div>
    <div class="callout callout--dark" style="margin-top:48px">${markSvg('mark-bg')}<div><h2 class="h3">Ціна залежить від поверху, черги та умов оплати</h2><p>Залиште номер — надішлемо актуальні ціни на обрані планування та розрахунок розтермінування.</p></div>${lead('Каталог — ціни', 'Дізнатися ціни', 'btn btn--lg')}</div>
  </div>
  <script type="application/json" id="apt-data">${aptJson()}</script>
  <script type="application/json" id="proj-data">${projJson()}</script>
</div></section>
${leadSection(D)}`;
  page(pth, () => ({ title, desc, body, schema: [crumbsSchema(crumbItems.map(([t, h], i) => [t, h ?? pth]))] }));
}

function apartmentsPages() {
  const base = [['Головна', ''], ['Квартири', 'apartments/']];
  aptCatalog({ p: 'apartments/', h1: 'Квартири від забудовника', title: 'Квартири від забудовника MOLODIST — каталог планувань у новобудовах Київщини', desc: `Каталог квартир MOLODIST: ${D.apartments.length} планувань у ЖК Ірпеня, Вишневого та Софіївської Борщагівки. Smart, 1, 2, 3 і 4-кімнатні квартири, розтермінування, єОселя, єВідновлення.`, crumbItems: [['Головна', ''], ['Квартири']] });
  for (const t of TYPES) {
    aptCatalog({ p: `apartments/${TYPE_SLUG[t]}/`, h1: `${TYPE_PLURAL[t]}${t === 'smart' ? '' : ' квартири'} від забудовника`, preset: { type: t },
      title: `${TYPE_PLURAL[t]}${t === 'smart' ? '' : ' квартири'} в новобудовах Київщини від забудовника MOLODIST`, desc: `${TYPE_PLURAL[t]}${t === 'smart' ? '' : ' квартири'} в ЖК MOLODIST: Ірпінь, Вишневе, Софіївська Борщагівка. Планування, площі, розтермінування до 36 місяців.`,
      crumbItems: [...base, [TYPE_PLURAL[t]]] });
  }
  for (const [c, name] of Object.entries(D.cities)) {
    aptCatalog({ p: `apartments/${CITY_SLUG[c]}/`, h1: `Квартири ${CITY_IN[c]}`, preset: { city: c }, title: `Квартири ${CITY_IN[c]} від забудовника MOLODIST — новобудови`, desc: `Купити квартиру ${CITY_IN[c]} від забудовника MOLODIST: планування, площі, умови купівлі, розтермінування та державні програми.`, crumbItems: [...base, [name]] });
    for (const t of TYPES) {
      aptCatalog({ p: `apartments/${CITY_SLUG[c]}/${TYPE_SLUG[t]}/`, h1: `${TYPE_PLURAL[t]}${t === 'smart' ? '' : ' квартири'} ${CITY_IN[c]}`, preset: { city: c, type: t },
        title: `${TYPE_PLURAL[t]}${t === 'smart' ? '' : ' квартири'} ${CITY_IN[c]} від забудовника MOLODIST`, desc: `${TYPE_PLURAL[t]}${t === 'smart' ? '' : ' квартири'} ${CITY_IN[c]} в новобудовах MOLODIST. Планування та площі, ціни за запитом, розтермінування.`,
        crumbItems: [...base, [name, `apartments/${CITY_SLUG[c]}/`], [TYPE_PLURAL[t]]] });
    }
  }
  for (const a of D.apartments) aptPage(a);
}

function aptPage(a) {
  const p = D.P[a.project];
  const title = `${TYPE_LABEL[a.type]} ${fmt(a.area, 2)} м²${a.terrace ? ' з терасою' : ''} у ЖК «${p.name}»`;
  const similar = D.apartments.filter((x) => x.slug !== a.slug && x.type === a.type && x.project === a.project).slice(0, 3);
  const sim = similar.length >= 3 ? similar : [...similar, ...D.apartments.filter((x) => x.slug !== a.slug && x.type === a.type && x.project !== a.project && D.P[x.project].city === p.city)].slice(0, 3);
  const ctxImg = a.plan ? imgUrl(a.plan, 480) : '';
  const t = p.terms;
  const ci = [['Головна', ''], ['Квартири', 'apartments/'], [`ЖК «${p.name}»`, `projects/${p.slug}/`], [`${TYPE_SHORT[a.type]} ${fmt(a.area, 2)} м²`]];
  const dataCtx = `data-ctx="${esc(title)}" data-img="${ctxImg}" data-sub="${esc(`ЖК «${p.name}» · ${p.cityName}`)}"`;
  const body = `
<section class="phero" style="padding-bottom:40px"><div class="container phero__in phero__in--wide">${crumbs(ci)}
  <div class="pfacts">${statusChip(p)}${p.cls ? `<span class="chip">${esc(p.cls)}-клас</span>` : ''}${a.terrace ? '<span class="chip">З терасою</span>' : ''}${a.code ? `<span class="chip">Планування ${esc(a.code)}</span>` : ''}</div>
  <h1 class="h1" style="max-width:980px">${esc(title)}</h1>
</div></section>
<section class="section" style="padding-top:48px"><div class="container adetail">
  <div class="stack" style="--s:24px">
    <div class="aplan">${a.plan ? `<a href="${imgUrl(a.plan)}" data-lb="plan" data-cap="${esc(title)}" data-plan aria-label="Збільшити планування">${pic(a.plan, { alt: `Планування: ${title}`, sizes: '(max-width:1080px) 100vw, 60vw', eager: true })}</a><span class="aplan__zoom chip">${icon('zoom')} Збільшити</span>` : '<p class="muted">Планування уточнюйте у відділі продажів</p>'}</div>
    ${a.floor ? `<div class="stack" style="--s:14px"><h2 class="h3">План поверху</h2><a class="aplan" style="min-height:0" href="${imgUrl(a.floor)}" data-lb="floor" data-cap="План поверху — ${esc(title)}" data-plan>${pic(a.floor, { alt: `План поверху з квартирою ${fmt(a.area, 2)} м², ЖК «${p.name}»`, sizes: '(max-width:1080px) 100vw, 60vw' })}</a></div>` : ''}
  </div>
  <div class="ainfo">
    <div class="bignums"><div><b>${fmt(a.area, 2)}</b><span>м² загальна площа</span></div>${a.living ? `<div><b>${fmt(a.living, 2)}</b><span>м² житлова площа</span></div>` : `<div><b>${a.type === 'smart' ? 'Smart' : a.type}</b><span>${a.type === 'smart' ? 'формат квартири' : plural(+a.type, 'кімната', 'кімнати', 'кімнат')}</span></div>`}</div>
    <div class="ainfo__card">
      ${a.rooms.length ? `<dl class="kv">${a.rooms.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${fmt(v, 2)} м²</dd></div>`).join('')}</dl>` : ''}
      <dl class="kv"><div><dt>Житловий комплекс</dt><dd><a class="accent" href="${u('projects/' + p.slug + '/')}">ЖК «${esc(p.name)}»</a></dd></div><div><dt>Адреса</dt><dd>${esc(a.address || p.address)}</dd></div><div><dt>Будинок</dt><dd>${STATUS[p.status][0]}</dd></div>${(p.props.find(([k]) => k === 'Стан квартири') || [])[1] ? `<div><dt>Стан квартири</dt><dd>${esc(p.props.find(([k]) => k === 'Стан квартири')[1])}</dd></div>` : ''}</dl>
      <a class="btn btn--lg btn--block" href="#lead" data-modal="lead" ${dataCtx} data-title="Дізнатися вартість квартири" data-btn="Дізнатися вартість">Дізнатися вартість ${icon('arrow', 'i i--arrow')}</a>
      <a class="btn btn--outline btn--lg btn--block" href="#lead" data-modal="lead" ${dataCtx} data-title="Записатися на перегляд" data-btn="Записатися">Записатися на перегляд</a>
      <p class="form__alt">або за телефоном <a href="tel:${p.phone}">${(C.SITE.phones.find((x) => x.tel === p.phone) || C.SITE.phones[0]).text}</a></p>
    </div>
    ${t.installment || t.eoselia || t.evidnovlennia ? `<div class="ainfo__card" style="background:var(--soft);border-color:var(--soft)"><span class="eyebrow">Умови купівлі в ЖК</span><ul class="stack" style="--s:8px;padding-left:18px;margin:0">${[t.installment && `Розтермінування до ${t.installment} міс.`, t.first && `Перший внесок від ${t.first}%`, t.eoselia && 'єОселя', t.evidnovlennia && 'єВідновлення', t.credit && `Кредитування до ${t.credit} років`].filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul></div>` : ''}
  </div>
</div></section>
${sim.length ? `<section class="section section--soft"><div class="container"><div class="sec-head sec-head--row"><div><span class="eyebrow">Схожі планування</span><h2 class="h2">Можливо, вас зацікавить</h2></div><a class="link" href="${u('apartments/' + TYPE_SLUG[a.type] + '/')}">Усі ${TYPE_PLURAL[a.type].toLowerCase()} ${icon('arrow')}</a></div><div class="agrid">${sim.map((x) => aptCard(x, D)).join('')}</div></div></section>` : ''}
${leadSection(D, { title: 'Приїжджайте на перегляд', ctx: title + ' — запис на перегляд' })}`;
  page(`apartments/${a.slug}/`, () => ({ title: `${title} — ${p.cityName} | MOLODIST`, desc: `${title}, ${p.cityName}. Загальна площа ${fmt(a.area, 2)} м²${a.living ? `, житлова ${fmt(a.living, 2)} м²` : ''}. Планування, експлікація кімнат, умови купівлі від забудовника MOLODIST.`, body, ogImage: absImg(a.plan),
    schema: [crumbsSchema(ci.map(([tt, h]) => [tt, h ?? `apartments/${a.slug}/`])), { '@context': 'https://schema.org', '@type': 'Apartment', name: title, floorSize: { '@type': 'QuantitativeValue', value: a.area, unitCode: 'MTK' }, address: { '@type': 'PostalAddress', streetAddress: a.address || p.address, addressLocality: p.cityName, addressCountry: 'UA' } }] }));
}

// ------------------------------------------------------------------ COMMERCIAL
function comCard(c) {
  const p = D.P[c.project];
  return `<article class="acard"><div class="acard__plan">${pic(c.plan, { alt: `Комерційне приміщення ${fmt(c.area, 2)} м², ЖК «${p.name}»`, sizes: '(max-width:720px) 90vw, 30vw' })}<div class="acard__badges">${statusChip(p)}</div></div>
  <div class="acard__body"><h3 class="acard__title"><a href="${u('comercial/' + c.slug + '/')}">Комерційне приміщення</a></h3><p class="acard__proj">ЖК «${esc(p.name)}» · ${esc(c.address || p.address)}</p><div class="acard__nums"><span><b>${fmt(c.area, 2)}</b>м² площа</span></div></div></article>`;
}
function commercialPages() {
  const json = JSON.stringify(D.commercial.map((c) => ({ s: c.slug, p: c.project, a: c.area, ad: c.address, img: c.plan ? c.plan.srcset.split(', ')[0].split(' ')[0] : '' })));
  const body = `
<section class="phero phero--dark"><div class="container phero__in">${markSvg('phero__mark')}
  ${crumbs([['Головна', ''], ['Комерційна нерухомість']])}
  <h1 class="h1">Комерційна нерухомість у ЖК MOLODIST</h1>
  <p class="lead">${esc(C.COMMERCIAL.lead)}</p>
  <div class="tags">${C.COMMERCIAL.uses.map((x) => `<span class="chip" style="background:rgba(255,255,255,.1);color:#fff">${esc(x)}</span>`).join('')}</div>
</div></section>
<section class="section section--tight"><div class="container split split--top">
  <div class="prose">${C.COMMERCIAL.text.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
  <div class="terms__list" style="background:var(--line);border-color:var(--line)">
    <div class="term term--red"><span class="term__v">${D.commercial.length}</span><span class="term__t">приміщень у каталозі</span></div>
    <div class="term" style="background:var(--ink)"><span class="term__v">13–1200<small>м²</small></span><span class="term__t">площі приміщень із можливістю об’єднання</span></div>
  </div>
</div></section>
<section class="section" style="padding-top:0"><div class="container catalog" data-catalog="com" data-preset='{}'>
  ${filterPanel({}, { kind: 'com' })}
  <div>
    <div class="ctoolbar"><p class="ctoolbar__count" aria-live="polite"><b data-total>${D.commercial.length}</b> <span data-count-word>${plural(D.commercial.length, 'приміщення', 'приміщення', 'приміщень')}</span></p>
    <div style="display:flex;gap:10px"><button class="btn btn--outline btn--sm fopen" type="button" data-fopen aria-controls="fpanel">${icon('filter')} Фільтри</button><div class="select"><select data-sort aria-label="Сортування"><option value="">За ЖК</option><option value="area-asc">Площа: від меншої</option><option value="area-desc">Площа: від більшої</option></select></div></div></div>
    <div class="agrid" data-list>${D.commercial.slice(0, 24).map(comCard).join('')}</div>
    <div class="empty" data-empty hidden><p class="h4">Приміщень за цими параметрами не знайдено</p><p class="muted">Залиште заявку — підберемо варіант під ваш бізнес.</p>${lead('Комерція — нічого не знайдено', 'Підібрати приміщення', 'btn')}</div>
    <div class="more-wrap"><button class="btn btn--outline btn--lg" type="button" data-more>Показати ще</button></div>
  </div>
  <script type="application/json" id="com-data">${json}</script>
  <script type="application/json" id="proj-data">${projJson()}</script>
</div></section>
${leadSection(D, { title: 'Підберемо приміщення під ваш бізнес', text: 'Розкажіть, що плануєте відкрити, — запропонуємо приміщення з відповідною площею та розташуванням і розповімо про умови оплати.', ctx: 'Комерційна нерухомість' })}`;
  page('commercial/', () => ({ title: 'Комерційна нерухомість від забудовника MOLODIST — приміщення в Ірпені', desc: 'Комерційні приміщення в ЖК MOLODIST площею від 13 до 1200 м²: під магазин, офіс, салон краси, кав’ярню чи дитячий центр. 100% оплата, акційні пропозиції, розтермінування.', body, schema: [crumbsSchema([['Головна', ''], ['Комерційна нерухомість', 'commercial/']])] }));

  for (const c of D.commercial) {
    const p = D.P[c.project];
    const title = `Комерційне приміщення ${fmt(c.area, 2)} м² у ЖК «${p.name}»`;
    const ci = [['Головна', ''], ['Комерційна нерухомість', 'commercial/'], [`${fmt(c.area, 2)} м², ЖК «${p.name}»`]];
    const sim = D.commercial.filter((x) => x.project === c.project && x.slug !== c.slug).sort((a, b) => Math.abs(a.area - c.area) - Math.abs(b.area - c.area)).slice(0, 3);
    const dataCtx = `data-ctx="${esc(title)}" data-img="${c.plan ? imgUrl(c.plan, 480) : ''}" data-sub="${esc(c.address || p.address)}"`;
    const body2 = `
<section class="phero" style="padding-bottom:40px"><div class="container phero__in phero__in--wide">${crumbs(ci)}<div class="pfacts">${statusChip(p)}<span class="chip">${esc(c.district || p.cityName)}</span></div><h1 class="h1" style="max-width:980px">${esc(title)}</h1></div></section>
<section class="section" style="padding-top:48px"><div class="container adetail">
  <div class="stack" style="--s:24px">
    <div class="aplan">${c.plan ? `<a href="${imgUrl(c.plan)}" data-lb="plan" data-cap="${esc(title)}" data-plan>${pic(c.plan, { alt: title, sizes: '(max-width:1080px) 100vw, 60vw', eager: true })}</a><span class="aplan__zoom chip">${icon('zoom')} Збільшити</span>` : ''}</div>
    ${c.floor ? `<div class="stack" style="--s:14px"><h2 class="h3">Розташування на плані</h2><a class="aplan" style="min-height:0" href="${imgUrl(c.floor)}" data-lb="floor" data-cap="Розташування — ${esc(title)}" data-plan>${pic(c.floor, { alt: `Розташування приміщення, ЖК «${p.name}»`, sizes: '(max-width:1080px) 100vw, 60vw' })}</a></div>` : ''}
  </div>
  <div class="ainfo">
    <div class="bignums"><div><b>${fmt(c.area, 2)}</b><span>м² площа</span></div><div><b>${esc(p.cityName.split(' ')[0])}</b><span>${esc(c.district || '')}</span></div></div>
    <div class="ainfo__card"><dl class="kv"><div><dt>Житловий комплекс</dt><dd><a class="accent" href="${u('projects/' + p.slug + '/')}">ЖК «${esc(p.name)}»</a></dd></div><div><dt>Адреса</dt><dd>${esc(c.address || p.address)}</dd></div><div><dt>Будинок</dt><dd>${STATUS[p.status][0]}</dd></div></dl>
      <p class="muted small">${esc(p.commercial || 'Доступні 100% оплата, акційні пропозиції та розтермінування.')}</p>
      <a class="btn btn--lg btn--block" href="#lead" data-modal="lead" ${dataCtx} data-title="Дізнатися вартість приміщення" data-btn="Дізнатися вартість">Дізнатися вартість ${icon('arrow', 'i i--arrow')}</a>
      <a class="btn btn--outline btn--lg btn--block" href="#lead" data-modal="lead" ${dataCtx} data-title="Записатися на перегляд" data-btn="Записатися">Записатися на перегляд</a>
      <p class="form__alt">або за телефоном <a href="tel:${C.SITE.phones[0].tel}">${C.SITE.phones[0].text}</a></p></div>
  </div>
</div></section>
${sim.length ? `<section class="section section--soft"><div class="container"><div class="sec-head sec-head--row"><div><span class="eyebrow">Схожі приміщення</span><h2 class="h2">В цьому ж ЖК</h2></div><a class="link" href="${u('commercial/')}?project=${p.slug}">Усі приміщення ЖК ${icon('arrow')}</a></div><div class="agrid">${sim.map(comCard).join('')}</div></div></section>` : ''}
${leadSection(D, { title: 'Підберемо приміщення під ваш бізнес', ctx: title })}`;
    page(`comercial/${c.slug}/`, () => ({ title: `${title} — ${p.cityName} | MOLODIST`, desc: `${title}: ${c.address || p.address}. Планування, розташування та умови купівлі від забудовника MOLODIST.`, body: body2, ogImage: absImg(c.plan), schema: [crumbsSchema(ci.map(([tt, h]) => [tt, h ?? `comercial/${c.slug}/`]))] }));
  }
}

// ------------------------------------------------------------------ PURCHASE TERMS (new page)
function purchase() {
  const sale = D.projects.filter((p) => p.conditions.length);
  const yes = (v, txt) => v ? `<span class="yes">${txt || '✓'}</span>` : '<span class="no" aria-label="ні">—</span>';
  const body = `
<section class="phero phero--dark"><div class="container phero__in">${markSvg('phero__mark')}
  ${crumbs([['Головна', ''], ['Умови купівлі']])}
  <h1 class="h1">Умови купівлі квартир MOLODIST</h1>
  <p class="lead">Розтермінування від забудовника до ${maxTerm('installment')} місяців, державні програми єОселя та єВідновлення, кредитування та житлові ваучери. Порівняйте умови в усіх ЖК на одній сторінці.</p>
  <div class="hero__cta">${lead('Умови купівлі — перший екран', 'Отримати розрахунок', 'btn btn--lg', 'data-title="Отримати розрахунок" data-btn="Отримати розрахунок"')}<a class="btn btn--ghost btn--lg" href="#compare">Порівняти ЖК</a></div>
</div></section>
<section class="section"><div class="container">
  <div class="sec-head"><span class="eyebrow">Способи оплати</span><h2 class="h2">Оберіть зручний варіант</h2></div>
  <div class="pcards">
    <div class="pcard2" style="background:var(--soft)"><div class="pcard2__b"><span class="term__v accent">до ${maxTerm('installment')} міс.</span><h3 class="h4">Розтермінування від забудовника</h3><p>Перший внесок від 30%, решта — рівними платежами. Термін залежить від ЖК: від 6 до ${maxTerm('installment')} місяців.</p></div></div>
    <div class="pcard2" style="background:var(--soft)"><div class="pcard2__b"><span class="term__v accent">100%</span><h3 class="h4">Повна оплата</h3><p>Одноразова оплата повної вартості квартири. Про актуальні акційні пропозиції запитуйте у відділі продажів.</p></div></div>
    <div class="pcard2" style="background:var(--soft)"><div class="pcard2__b"><span class="term__v accent">до ${maxTerm('credit')} років</span><h3 class="h4">Кредитування</h3><p>Кредитування до ${maxTerm('credit')} років доступне в ${anyTerm('credit').length} ЖК — див. таблицю порівняння нижче.</p></div></div>
  </div>
</div></section>
<section class="section section--soft" id="programs"><div class="container">
  <div class="sec-head"><span class="eyebrow">Державні програми</span><h2 class="h2">єОселя, єВідновлення та житлові ваучери</h2></div>
  <div class="principles">${C.PROGRAMS.map((x, i) => `<div class="principle"><span class="principle__n">0${i + 1}</span><h3 class="h3">${x.t}</h3><p>${esc(x.d)}</p><p class="small">${x.k === 'eoselia' ? 'Доступно: ' + anyTerm('eoselia').map((p) => p.name).join(', ') : x.k === 'evidnovlennia' ? 'Доступно: ' + anyTerm('evidnovlennia').map((p) => p.name).join(', ') : x.k === 'credit' ? 'Доступно: ' + anyTerm('credit').map((p) => p.name).join(', ') : 'Доступно: ' + anyTerm('vouchers').map((p) => p.name).join(', ')}</p></div>`).join('')}</div>
</div></section>
<section class="section" id="compare"><div class="container">
  <div class="sec-head"><span class="eyebrow">Порівняння</span><h2 class="h2">Умови в кожному ЖК</h2><p class="lead">Дані відділу продажів. Точний розрахунок для конкретної квартири — за запитом.</p></div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">Житловий комплекс</th><th scope="col">Стадія</th><th scope="col">Розтермінування</th><th scope="col">Перший внесок</th><th scope="col">єОселя</th><th scope="col">єВідновлення</th><th scope="col">Кредит</th><th scope="col"><span class="sr-only">Дія</span></th></tr></thead>
  <tbody>${sale.map((p) => { const t = p.terms; return `<tr><td><a href="${u('projects/' + p.slug + '/')}">ЖК «${esc(p.name)}»</a><br><span class="muted small">${esc(p.cityName)}</span></td><td>${statusChip(p)}</td><td>${t.installment ? `до ${t.installment} міс.` : '—'}</td><td>${t.first ? `від ${t.first}%` : '—'}</td><td>${yes(t.eoselia)}</td><td>${yes(t.evidnovlennia)}</td><td>${t.credit ? `<span class="yes">до ${t.credit} р.</span>` : yes(false)}</td><td><a class="btn btn--sm btn--outline" href="#lead" data-modal="lead" data-ctx="Розрахунок — ЖК «${esc(p.name)}»" data-title="Розрахунок у ЖК «${esc(p.name)}»" data-btn="Отримати розрахунок">Розрахунок</a></td></tr>`; }).join('')}</tbody></table></div>
</div></section>
<section class="section section--soft"><div class="container">
  <div class="sec-head"><span class="eyebrow">Як це працює</span><h2 class="h2">Від заявки до ключів</h2></div>
  <ol class="process" style="grid-template-columns:repeat(4,1fr);border-color:var(--line-2)">
    <li>Залиште заявку або зателефонуйте у відділ продажів</li><li>Отримайте добірку квартир і розрахунок платежів</li><li>Приїдьте на перегляд квартири та території</li><li>Оберіть спосіб оплати та укладіть договір</li>
  </ol>
</div></section>
${leadSection(D, { title: 'Розрахуємо вартість і платежі', text: 'Підкажемо, які програми доступні саме для вас, та порахуємо щомісячний платіж за розтермінуванням.', ctx: 'Умови купівлі — розрахунок' })}`;
  page('umovy-kupivli/', () => ({ title: 'Умови купівлі квартир MOLODIST — розтермінування, єОселя, єВідновлення', desc: `Розтермінування від забудовника до ${maxTerm('installment')} місяців, перший внесок від 30%, єОселя, єВідновлення, кредитування до ${maxTerm('credit')} років. Порівняння умов у всіх ЖК MOLODIST.`, body, schema: [crumbsSchema([['Головна', ''], ['Умови купівлі', 'umovy-kupivli/']])] }));
}

// ------------------------------------------------------------------ ABOUT & company pages
function about() {
  const body = `
<section class="phero phero--img"><div class="phero__bg">${pic(S.about, { alt: 'MOLODIST', eager: true, sizes: '100vw' })}</div>
<div class="container phero__in on-dark">${crumbs([['Головна', ''], ['Про компанію']])}<span class="eyebrow">Інвестиційна група MOLODIST</span><h1 class="display">Будуємо життя,<br>а не квадратні метри</h1><p class="lead">${esc(C.ABOUT.lead)}</p></div></section>
<section class="section"><div class="container">
  <div class="stats" style="justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:48px;margin-bottom:clamp(56px,7vw,96px)">${C.STATS.map((s) => `<div class="stat"><span class="stat__n" style="font-size:clamp(48px,6vw,88px)"><span data-count="${s.n}">${s.n}</span>${s.suf ? `<sup>${s.suf}</sup>` : ''}</span><span class="stat__l" style="color:var(--muted);font-size:16px;max-width:220px">${s.label}</span></div>`).join('')}</div>
  <div class="split split--top"><div class="stack" style="--s:20px"><span class="eyebrow">Хто ми</span><h2 class="h2">Девелопер повного циклу</h2><p class="lead">Засновники компанії Володимир Карплюк та Антон Мирончук мають багаторічний досвід у сфері нерухомості й особисто занурюються в народження кожного комплексу — від вибору земельної ділянки до вручення ключів.</p></div>
  <div class="acc">${C.ABOUT.blocks.map(([t, d], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(t)}<span class="pm"></span></summary><div class="acc__b"><p class="muted">${esc(d)}</p></div></details>`).join('')}</div></div>
</div></section>
<section class="section section--dark"><div class="container"><div class="sec-head"><span class="eyebrow">Як ми працюємо</span><h2 class="h2">Контролюємо кожен етап</h2></div><ol class="process">${C.PROCESS.map((s) => `<li class="rv">${esc(s)}</li>`).join('')}</ol></div></section>
<section class="section"><div class="container"><div class="sec-head"><span class="eyebrow">Принципи</span><h2 class="h2">У що ми віримо</h2></div>
  <div class="pcards">${C.PRINCIPLES.map((p, i) => `<article class="pcard2 rv" style="border:1px solid var(--line)">${pic(S.principles[i], { alt: p.t, sizes: '(max-width:720px) 100vw, 33vw' })}<div class="pcard2__b"><span class="principle__n">0${i + 1}</span><h3 class="h4">${esc(p.t)}</h3><p>${esc(p.d)}</p></div></article>`).join('')}</div>
</div></section>
<section class="section section--soft"><div class="container"><div class="sec-head"><span class="eyebrow">Засновники</span><h2 class="h2">Люди за брендом</h2></div>
  <div class="founders">${C.ABOUT.founders.map((f, i) => `<article class="founder">${pic(S.founders[i], { alt: f.name, sizes: '200px' })}<div><h3 class="founder__name">${esc(f.name)}</h3><p class="founder__role">${esc(f.role)}</p><blockquote>${f.quote.map((q) => `<p>${esc(q)}</p>`).join('')}</blockquote></div></article>`).join('')}</div>
</div></section>
<section class="section"><div class="container"><div class="sec-head sec-head--row"><div><span class="eyebrow">Портфель</span><h2 class="h2">Наші проєкти</h2></div><a class="link" href="${u('projects/')}">Усі проєкти ${icon('arrow')}</a></div><div class="pgrid">${D.projects.slice(0, 6).map((p) => projectCard(p, D)).join('')}</div></div></section>
<section class="section section--tight section--soft"><div class="container"><div class="sec-head" style="margin-bottom:28px"><span class="eyebrow">Партнери</span></div></div><div class="marquee"><div class="marquee__track">${[...S.partners, ...S.partners].map(([n, im], i) => `<div class="partner"${i >= S.partners.length ? ' aria-hidden="true"' : ''}>${pic(im, { alt: i >= S.partners.length ? '' : n, sizes: '160px' })}</div>`).join('')}</div></div></section>
${leadSection(D)}`;
  page('about/', () => ({ title: 'Про компанію MOLODIST — забудовник та інвестиційна група', desc: 'Інвестиційна група MOLODIST: девелопер повного циклу з власною будівельною технікою. Принципи, засновники Володимир Карплюк та Антон Мирончук, проєкти в Ірпені, Вишневому та Софіївській Борщагівці.', body, ogImage: absImg(S.about), schema: [crumbsSchema([['Головна', ''], ['Про компанію', 'about/']])] }));
}

function social() {
  const sn = D.news.filter((n) => n.cat === 'social').slice(0, 3);
  const body = `
<section class="phero"><div class="container phero__in">${markSvg('phero__mark')}${crumbs([['Головна', ''], ['Про компанію', 'about/'], ['Соціальна відповідальність']])}<h1 class="h1">Соціальна відповідальність</h1><p class="lead">${esc(C.SOCIAL.lead)}</p></div></section>
<section class="section"><div class="container split split--top"><div class="split__media">${pic(S.social, { alt: 'Соціальні ініціативи MOLODIST', sizes: '(max-width:1080px) 100vw, 50vw', cls: 'cut-tl' })}</div>
  <div class="stack" style="--s:32px"><p class="lead">${esc(C.SOCIAL.text)}</p>${C.SOCIAL.items.map(([t, d], i) => `<div class="principle"><span class="principle__n">0${i + 1}</span><h2 class="h3">${esc(t)}</h2><p>${esc(d)}</p></div>`).join('')}</div></div></section>
<section class="section section--soft"><div class="container"><div class="sec-head"><span class="eyebrow">Відзнаки</span><h2 class="h2">Сертифікати та грамоти</h2></div>
  <div class="certs" data-gallery>${S.certs.map((c, i) => i === 3 ? `<a href="https://molodist.life/wp-content/uploads/2023/02/2022.pdf" target="_blank" rel="noopener" aria-label="Відкрити грамоту (PDF)">${pic(c, { alt: 'Грамота MOLODIST (PDF)', sizes: '(max-width:1080px) 50vw, 25vw' })}</a>` : `<a href="${imgUrl(c)}" data-lb="certs" data-cap="Сертифікат ${i + 1}" data-plan>${pic(c, { alt: `Сертифікат MOLODIST ${i + 1}`, sizes: '(max-width:1080px) 50vw, 25vw' })}</a>`).join('')}</div></div></section>
${sn.length ? `<section class="section"><div class="container"><div class="sec-head sec-head--row"><div><span class="eyebrow">Останні події</span><h2 class="h2">Підтримуємо громаду</h2></div><a class="link" href="${u('news/')}?cat=social">Усі події ${icon('arrow')}</a></div><div class="ngrid">${sn.map((n) => newsCard(n, D)).join('')}</div></div></section>` : ''}
${leadSection(D)}`;
  page('social/', () => ({ title: 'Соціальна відповідальність — MOLODIST', desc: 'Соціальні ініціативи Інвестиційної групи MOLODIST: підтримка спорту й культури Ірпеня, 65 квартир передано учасникам АТО та родинам загиблих.', body, schema: [crumbsSchema([['Головна', ''], ['Соціальна відповідальність', 'social/']])] }));
}

function land() {
  const body = `
<section class="phero phero--img"><div class="phero__bg">${pic(S.owner, { alt: '', eager: true, sizes: '100vw' })}</div><div class="container phero__in on-dark">${crumbs([['Головна', ''], ['Власникам земельних ділянок']])}<span class="eyebrow">Інвестиційна діяльність</span><h1 class="h1">Власникам земельних ділянок</h1><p class="lead">${esc(C.LAND.lead)}</p><div class="hero__cta"><a class="btn btn--lg" href="#land-form">Запропонувати ділянку ${icon('arrow', 'i i--arrow')}</a></div></div></section>
<section class="section"><div class="container"><div class="principles" style="grid-template-columns:repeat(3,1fr)">${C.LAND.items.map(([t, d], i) => `<div class="principle"><span class="principle__n">0${i + 1}</span><h2 class="h3">${esc(t)}</h2><p>${esc(d)}</p></div>`).join('')}</div></div></section>
<section class="section section--soft" id="land-form"><div class="container split split--top">
  <div class="stack" style="--s:20px"><span class="eyebrow">Форма зв’язку</span><h2 class="h2">Розкажіть про вашу ділянку</h2><p class="lead">Вкажіть координати або кадастровий номер і додайте документи — ми розглянемо пропозицію та зв’яжемося з вами.</p><p class="muted">Також можна написати на <a class="accent" href="mailto:${C.SITE.email}">${C.SITE.email}</a></p></div>
  <form class="form" data-form novalidate data-ctx="Власникам земельних ділянок">
    <p class="form__title">Пропозиція ділянки</p>
    <fieldset class="fgroup"><legend>Призначення</legend><div class="seg"><input type="radio" id="lt-1" name="area_type" value="Житлова" checked><label for="lt-1">Житлова</label><input type="radio" id="lt-2" name="area_type" value="Комерційна"><label for="lt-2">Комерційна</label></div></fieldset>
    ${nameField('lnd', 'ПІБ')}${phoneField('lnd')}
    <div class="field"><input id="lnd-email" name="email" type="email" autocomplete="email" placeholder=" "><label for="lnd-email">Email</label></div>
    <div class="field"><input id="lnd-coord" name="coordinates" type="text" placeholder=" "><label for="lnd-coord">Координати або кадастровий номер</label></div>
    <div class="field"><textarea id="lnd-msg" name="message" placeholder=" "></textarea><label for="lnd-msg">Коментар</label></div>
    <label class="filefield">${icon('file')} <span data-file-label>Додати файл (документи, фото)</span><input type="file" name="file" multiple></label>
    <div class="hp" aria-hidden="true"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>
    <button class="btn btn--lg btn--block" type="submit">Надіслати пропозицію ${icon('arrow', 'i i--arrow')}</button>
    <p class="form__note">Натискаючи кнопку, ви погоджуєтесь з <a href="${u('privacy-policy/')}">політикою конфіденційності</a>.</p>
    <div class="form__ok" role="status"><div class="ok-ico">${icon('check')}</div><p class="form__title">Дякуємо за пропозицію!</p><p class="muted">Ми розглянемо інформацію про ділянку та зв’яжемося з вами.</p></div>
  </form>
</div></section>`;
  page('vlasnikam-zemelnih-diljanok/', () => ({ title: 'Власникам земельних ділянок — MOLODIST купує ділянки під забудову', desc: 'MOLODIST інвестує в земельні ділянки в Києві та передмісті: ділянки довгобудів, складів, адміністративних будівель, заводів. Надішліть пропозицію онлайн.', body, schema: [crumbsSchema([['Головна', ''], ['Власникам земельних ділянок', 'vlasnikam-zemelnih-diljanok/']])] }));
}

function career() {
  const body = `
<section class="phero phero--dark"><div class="container phero__in">${markSvg('phero__mark')}${crumbs([['Головна', ''], ['Кар’єра']])}<span class="eyebrow">Кар’єра в MOLODIST</span><h1 class="h1">Будуйте з нами житло мрії</h1><p class="lead">${esc(C.CAREER.lead)}</p><div class="hero__cta"><a class="btn btn--lg" href="#cv">Надіслати резюме ${icon('arrow', 'i i--arrow')}</a></div></div></section>
<section class="section"><div class="container"><div class="sec-head"><span class="eyebrow">Переваги</span><h2 class="h2">Чому у нас добре працювати</h2></div><div class="principles">${C.CAREER.perks.map(([t, d], i) => `<div class="principle rv"><span class="principle__n">0${i + 1}</span><h3 class="h4">${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div></div></section>
<section class="section section--soft"><div class="container split"><div class="split__media">${pic(S.career, { alt: 'Команда MOLODIST', sizes: '(max-width:1080px) 100vw, 50vw', cls: 'cut' })}</div><div class="stack" style="--s:20px"><span class="eyebrow">Про компанію</span>${C.CAREER.about.map((t, i) => `<p class="${i ? 'muted' : 'lead'}">${esc(t)}</p>`).join('')}</div></div></section>
<section class="section" id="cv"><div class="container split split--top">
  <div class="stack" style="--s:20px"><span class="eyebrow">Відкриті до знайомства</span><h2 class="h2">Розкажіть про себе</h2><p class="lead">Залиште контакти та коротко опишіть досвід — ми зв’яжемося, щойно з’явиться відповідна вакансія.</p></div>
  <form class="form" data-form novalidate data-ctx="Кар’єра — резюме"><p class="form__title">Анкета кандидата</p>${nameField('cv')}${phoneField('cv')}
    <div class="field"><input id="cv-email" name="email" type="email" placeholder=" " autocomplete="email"><label for="cv-email">Email</label></div>
    <div class="field"><input id="cv-pos" name="position" type="text" placeholder=" "><label for="cv-pos">Бажана посада</label></div>
    <div class="field"><textarea id="cv-msg" name="message" placeholder=" "></textarea><label for="cv-msg">Досвід або посилання на резюме</label></div>
    <div class="hp" aria-hidden="true"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>
    <button class="btn btn--lg btn--block" type="submit">Надіслати ${icon('arrow', 'i i--arrow')}</button><p class="form__note">Натискаючи кнопку, ви погоджуєтесь з <a href="${u('privacy-policy/')}">політикою конфіденційності</a>.</p>
    <div class="form__ok" role="status"><div class="ok-ico">${icon('check')}</div><p class="form__title">Дякуємо!</p><p class="muted">Ми отримали вашу анкету та зв’яжемося з вами.</p></div></form>
</div></section>`;
  page('career/', () => ({ title: 'Кар’єра в MOLODIST — робота в будівельній компанії в Ірпені', desc: 'Робота в Інвестиційній групі MOLODIST: можливість розвитку, лояльне керівництво, цікава робота та позитивна команда. Надішліть резюме онлайн.', body, schema: [crumbsSchema([['Головна', ''], ['Кар’єра', 'career/']])] }));
}

function irpin() {
  const ip = D.projects.filter((p) => p.city === 'irpin' && p.status === 'building').slice(0, 3);
  const body = `
<section class="phero phero--img"><div class="phero__bg">${pic(S.irpin, { alt: 'Ірпінь', eager: true, sizes: '100vw' })}</div><div class="container phero__in on-dark">${crumbs([['Головна', ''], ['Наше місто']])}<span class="eyebrow">Наше місто</span><h1 class="display">Ласкаво просимо в Ірпінь</h1><p class="lead">${esc(C.IRPIN.lead)}</p></div></section>
<section class="section"><div class="container"><div class="principles" style="grid-template-columns:repeat(3,1fr)">${C.IRPIN.facts.map(([v, t]) => `<div class="principle"><span class="stat__n">${v}</span><p>${esc(t)}</p></div>`).join('')}</div></div></section>
<section class="section section--soft"><div class="container">${C.IRPIN.blocks.map(([t, d], i) => `<div class="feature rv"><div class="feature__media">${pic(S.irpinGallery[i * 5], { alt: t, sizes: '(max-width:1080px) 100vw, 55vw' })}</div><div class="feature__body"><span class="feature__n">0${i + 1}</span><h2 class="h3">${esc(t)}</h2><p>${esc(d)}</p></div></div>`).join('')}</div></section>
<section class="section"><div class="container"><div class="sec-head"><span class="eyebrow">Галерея</span><h2 class="h2">Ірпінь у фотографіях</h2></div><div class="irpin-gal" data-gallery>${S.irpinGallery.map((g, i) => `<a href="${imgUrl(g)}" data-lb="irpin" data-cap="Ірпінь — фото ${i + 1}">${pic(g, { alt: `Ірпінь — фото ${i + 1}`, sizes: '(max-width:720px) 100vw, 33vw' })}</a>`).join('')}</div></div></section>
<section class="section section--soft"><div class="container"><div class="sec-head sec-head--row"><div><span class="eyebrow">Житло в Ірпені</span><h2 class="h2">Оберіть квартиру в Ірпені</h2></div><a class="link" href="${u('apartments/irpin/')}">Усі квартири в Ірпені ${icon('arrow')}</a></div><div class="pgrid">${ip.map((p) => projectCard(p, D)).join('')}</div></div></section>
${leadSection(D)}`;
  page('about-irpin/', () => ({ title: 'Ірпінь — місто для життя | MOLODIST', desc: 'Чому варто жити в Ірпені: доглянуті вулиці та парки, 6-кілометрова набережна, літературні традиції. Житлові комплекси MOLODIST в Ірпені.', body, ogImage: absImg(S.irpin), schema: [crumbsSchema([['Головна', ''], ['Наше місто', 'about-irpin/']])] }));
}

function contacts() {
  const body = `
<section class="phero"><div class="container phero__in">${markSvg('phero__mark')}${crumbs([['Головна', ''], ['Контакти']])}<h1 class="h1">Контакти</h1><p class="lead">Відділ продажів працює щодня. Зателефонуйте, напишіть або приїжджайте в один з наших офісів.</p>
<div class="contact-line" style="margin-top:8px">${C.SITE.phones.map((p) => `<a href="tel:${p.tel}"><small>Відділ продажів · ${p.label}</small><span>${p.text}</span></a>`).join('')}</div></div></section>
<section class="section"><div class="container">
  <div class="sec-head"><span class="eyebrow">Офіси продажу</span><h2 class="h2">Приїжджайте на зустріч</h2></div>
  <div class="pcards">${C.SITE.offices.map((o) => `<div class="pcard2" style="border:1px solid var(--line)"><div class="pcard2__b"><span class="chip">${esc(o.city)}</span><h3 class="h4">${esc(o.title)}</h3><p>${esc(o.addr)}</p><p class="small muted">${C.SITE.hours.map(([d, h]) => `${d} ${h}`).join('<br>')}</p><a class="link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.addr)}" target="_blank" rel="noopener">${icon('pin')} Прокласти маршрут</a></div></div>`).join('')}</div>
</div></section>
<section class="section section--soft"><div class="container"><div class="sec-head"><span class="eyebrow">Структурні підрозділи</span><h2 class="h2">Куди звернутися</h2></div>
  <div class="dept">${C.SITE.departments.map((d) => `<div><h3>${esc(d.title)}</h3>${d.items.map(([l, k, v, t]) => `<div><small>${esc(l)}</small><a href="${k === 'tel' ? 'tel:' : 'mailto:'}${v}">${esc(t)}</a></div>`).join('')}</div>`).join('')}</div>
  <div class="row-between" style="margin-top:40px;align-items:center"><p class="muted">Ми в соцмережах — фото- та відеозвіти з будівництва щомісяця</p><div class="socials--light">${socials()}</div></div>
</div></section>
${leadSection(D, { title: 'Залишились питання?', text: 'Залиште номер — менеджер відділу продажів передзвонить і відповість на всі запитання.', ctx: 'Контакти' })}`;
  page('contacts/', () => ({ title: 'Контакти MOLODIST — відділ продажів в Ірпені та Вишневому', desc: 'Контакти Інвестиційної групи MOLODIST: відділ продажів +380 (67) 787 94 34 (Ірпінь), +380 (98) 487 20 20 (Вишневе), адреси офісів, графік роботи, постпродажний сервіс.', body,
    schema: [crumbsSchema([['Головна', ''], ['Контакти', 'contacts/']]), { '@context': 'https://schema.org', '@type': 'RealEstateAgent', name: 'MOLODIST — відділ продажів', telephone: C.SITE.phones.map((p) => p.tel), email: C.SITE.email, address: C.SITE.offices.map((o) => ({ '@type': 'PostalAddress', streetAddress: o.addr, addressCountry: 'UA' })), openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '19:00' }, { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '09:00', closes: '18:00' }, { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Sunday', opens: '09:00', closes: '17:00' }] }] }));
}

// ------------------------------------------------------------------ NEWS
function newsPages() {
  const cats = [['', 'Усі'], ['company', 'Новини компанії'], ['build', 'Хід будівництва'], ['social', 'Соцвідповідальність'], ['media', 'ЗМІ про нас']];
  const body = `
<section class="phero"><div class="container phero__in">${markSvg('phero__mark')}${crumbs([['Головна', ''], ['Новини']])}<h1 class="h1">Новини MOLODIST</h1><p class="lead">Хід будівництва, події компанії та публікації у ЗМІ.</p></div></section>
<section class="section" style="padding-top:40px"><div class="container" data-news>
  <div class="filters" role="group" aria-label="Категорія" data-nfilter style="margin-bottom:40px">${cats.map(([k, t], i) => `<button class="fbtn" type="button" aria-pressed="${i === 0}" data-v="${k}">${t} <sup>${k ? D.news.filter((n) => n.cat === k).length : D.news.length}</sup></button>`).join('')}</div>
  <div class="ngrid" data-nlist>${D.news.map((n, i) => newsCard(n, D, { lg: i === 0, h: 2 })).join('')}</div>
  <div class="more-wrap"><button class="btn btn--outline btn--lg" type="button" data-nmore>Показати ще</button></div>
  <p class="muted small" style="text-align:center;margin-top:24px">Архів попередніх публікацій — на <a class="accent" href="${C.SITE.socials.facebook}" target="_blank" rel="noopener">Facebook</a> та <a class="accent" href="${C.SITE.socials.youtube}" target="_blank" rel="noopener">YouTube</a> MOLODIST.</p>
</div></section>
${leadSection(D)}`;
  page('news/', () => ({ title: 'Новини MOLODIST — хід будівництва, події компанії', desc: 'Новини Інвестиційної групи MOLODIST: фото- та відеозвіти з будівництва ЖК, події компанії, соціальні ініціативи та публікації у ЗМІ.', body, schema: [crumbsSchema([['Головна', ''], ['Новини', 'news/']])] }));

  for (const n of D.news) {
    const rel = D.news.filter((x) => x.slug !== n.slug && (x.cat === n.cat || x.projects.some((p) => n.projects.includes(p)))).slice(0, 3);
    const pj = n.projects.map((s) => D.P[s]).filter(Boolean);
    const ci = [['Головна', ''], ['Новини', 'news/'], [n.title.length > 60 ? n.title.slice(0, 57) + '…' : n.title]];
    const body2 = `
<section class="phero" style="padding-bottom:40px"><div class="container phero__in">${crumbs(ci)}<div class="ncard__meta"><span class="cat">${{ build: 'Хід будівництва', social: 'Соцвідповідальність', media: 'ЗМІ про нас', company: 'Новини компанії' }[n.cat]}</span><time datetime="${n.date}">${date(n.date)}</time></div><h1 class="h2">${esc(n.title)}</h1>${n.tags.length ? `<div class="tags">${n.tags.map((t) => `<span class="chip">#${esc(t)}</span>`).join('')}</div>` : ''}</div></section>
<section class="section" style="padding-top:48px"><div class="container article">
  <article>
    ${n.cover ? `<div class="article__cover">${pic(n.cover, { alt: n.title, eager: true, sizes: '(max-width:1080px) 100vw, 70vw' })}</div>` : ''}
    <div class="prose">${rewriteLinks(n.html).replace(/<!--img:(\d+)-->/g, (m, i) => n.inline[+i] ? `<span class="prose__img">${pic(n.inline[+i], { alt: n.title, sizes: "(max-width:720px) 100vw, 680px" })}</span>` : "")}</div>
    ${n.gallery.length ? `<div class="mini-gal" data-gallery>${n.gallery.map((g, i) => `<a href="${imgUrl(g)}" data-lb="n" data-cap="${esc(n.title)} — фото ${i + 2}" aria-label="Відкрити фото ${i + 2}">${pic(g, { alt: `Фото ${i + 2}`, sizes: '200px' })}</a>`).join('')}</div>` : ''}
    <div style="margin-top:48px"><a class="link" href="${u('news/')}">${icon('left')} Усі новини</a></div>
  </article>
  <aside class="article__aside">
    ${pj.slice(0, 2).map((p) => projectCard(p, D, { sizes: '320px' })).join('')}
    <div class="aside-card" style="position:relative;top:auto">${markSvg('mark-bg')}<p class="h4">Цікавить квартира${pj[0] ? ` у ЖК «${esc(pj[0].name)}»` : ''}?</p><p style="color:rgba(255,255,255,.7)">Розповімо про актуальні ціни та умови купівлі.</p>${lead('Новина — ' + n.title.slice(0, 60), 'Дізнатися ціни', 'btn btn--block')}</div>
  </aside>
</div></section>
${rel.length ? `<section class="section section--soft"><div class="container"><div class="sec-head"><h2 class="eyebrow">Читайте також</h2></div><div class="ngrid">${rel.map((x) => newsCard(x, D)).join('')}</div></div></section>` : ''}`;
    page(`news/${n.slug}/`, () => ({ title: `${n.title} | MOLODIST`, desc: n.meta || n.title, body: body2, ogImage: absImg(n.cover),
      schema: [crumbsSchema(ci.map(([t, h]) => [t, h ?? `news/${n.slug}/`])), { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: n.title, datePublished: n.date, image: n.cover ? [C.SITE.url + '/' + absImg(n.cover)] : undefined, publisher: { '@type': 'Organization', name: 'MOLODIST' } }] }));
  }
}

// ------------------------------------------------------------------ misc pages
function privacy() {
  const raw = fs.readFileSync(path.join(ROOT, 'src/privacy.html'), 'utf8');
  const body = `<section class="phero"><div class="container phero__in">${crumbs([['Головна', ''], ['Політика конфіденційності']])}<h1 class="h1">Політика конфіденційності</h1></div></section><section class="section"><div class="container"><div class="prose">${raw}</div></div></section>`;
  page('privacy-policy/', () => ({ title: 'Політика конфіденційності — MOLODIST', desc: 'Політика конфіденційності сайту molodist.life: збір, використання та захист персональних даних.', body }));
}
function thanks() {
  const body = `<section class="ty"><div class="ty__in"><div class="ok-ico" style="width:84px;height:84px">${icon('check')}</div><h1 class="h1">Дякуємо, ваш запит надіслано!</h1><p class="lead">Очікуйте на дзвінок нашого менеджера. Поки чекаєте — перегляньте наші проєкти.</p><div class="hero__cta" style="justify-content:center"><a class="btn btn--lg" href="${u('projects/')}">Наші проєкти</a><a class="btn btn--outline btn--lg" href="${u('')}">На головну</a></div></div></section>`;
  page('thank-you/', () => ({ title: 'Дякуємо! — MOLODIST', desc: 'Ваш запит надіслано.', body, light: true, noindex: true }));
}
function notFound() {
  setPage('');
  const body = `<section class="ty"><div class="ty__in">${markSvg('')}<p class="display accent">404</p><h1 class="h2">Сторінку не знайдено</h1><p class="lead">Можливо, її перемістили. Перейдіть на головну або в каталог квартир.</p><div class="hero__cta" style="justify-content:center"><a class="btn btn--lg" href="${u('apartments/')}">Каталог квартир</a><a class="btn btn--outline btn--lg" href="${u('')}">На головну</a></div></div></section>`;
  let html = layout({ D, path: '404.html', title: 'Сторінку не знайдено — MOLODIST', desc: 'Сторінку не знайдено', body, light: true, noindex: true });
  html = html.replace('<head>', `<head>\n<base href="${CFG.base}">`);
  write('404.html', html, { index: false });
}

// ------------------------------------------------------------------ run
home(); projectsIndex(); D.projects.forEach(projectPage); apartmentsPages(); commercialPages(); purchase();
about(); social(); land(); career(); irpin(); contacts(); newsPages(); privacy(); thanks(); notFound();

// assets
copyDir(path.join(ROOT, 'src/assets'), path.join(OUT, 'assets'));
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((p) => `<url><loc>${C.SITE.url}/${p}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /thank-you/\nSitemap: ${C.SITE.url}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`Built ${pages} pages → docs/`);
