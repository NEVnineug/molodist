import { esc, u, asset, pic, icon, sprite, logoSvg, markSvg, fmt, area, plural, date, imgUrl, getPage } from './lib.mjs';
import { SITE } from './content.mjs';

export const CFG = {
  formEndpoint: process.env.FORM_ENDPOINT || '',
  gtm: process.env.GTM_ID || '',
  base: process.env.SITE_BASE || '/',
};

export const TYPE_LABEL = { smart: 'Smart-квартира', 1: '1-кімнатна квартира', 2: '2-кімнатна квартира', 3: '3-кімнатна квартира', 4: '4-кімнатна квартира' };
export const TYPE_SHORT = { smart: 'Smart', 1: '1-кімн.', 2: '2-кімн.', 3: '3-кімн.', 4: '4-кімн.' };
export const TYPE_PLURAL = { smart: 'Smart-квартири', 1: '1-кімнатні', 2: '2-кімнатні', 3: '3-кімнатні', 4: '4-кімнатні' };
export const TYPE_SLUG = { smart: 'smart', 1: '1-kimnatni', 2: '2-kimnatni', 3: '3-kimnatni', 4: '4-kimnatni' };
export const CITY_SLUG = { irpin: 'irpin', vyshneve: 'vyshneve', sofiivska: 'sofiivska-borshchahivka' };
export const CITY_IN = { irpin: 'в Ірпені', vyshneve: 'у Вишневому', sofiivska: 'в Софіївській Борщагівці' };
export const STATUS = { built: ['Збудовано', 'ok'], building: ['Будується', 'wip'] };

export const statusChip = (p, glass = false) => `<span class="chip ${glass ? 'chip--glass ' : ''}chip--dot ${glass ? '' : 'chip--' + STATUS[p.status][1]}" ${glass ? `style="color:var(--${STATUS[p.status][1]})"` : ''}>${STATUS[p.status][0]}</span>`;

const NAV = (D) => [
  { t: 'Проєкти', href: 'projects/', mega: true },
  { t: 'Квартири', href: 'apartments/' },
  { t: 'Комерція', href: 'commercial/' },
  { t: 'Умови купівлі', href: 'umovy-kupivli/' },
  { t: 'Про компанію', href: 'about/', sub: [['about/', 'Про MOLODIST', 'Історія, принципи, засновники'], ['social/', 'Соціальна відповідальність', 'Спорт, культура, підтримка'], ['about-irpin/', 'Наше місто', 'Чому Ірпінь'], ['career/', 'Кар’єра', 'Робота в команді MOLODIST'], ['vlasnikam-zemelnih-diljanok/', 'Власникам земельних ділянок', 'Інвестиційна діяльність']] },
  { t: 'Новини', href: 'news/' },
  { t: 'Контакти', href: 'contacts/' },
];

function isCurrent(href) {
  const p = getPage();
  if (!href) return false;
  return p === href || (href !== '' && p.startsWith(href)) || (href === 'about/' && /^(social|about-irpin|career|vlasnikam)/.test(p)) || (href === 'commercial/' && p.startsWith('comercial/'));
}

function megaMenu(D) {
  const by = (c) => D.projects.filter((p) => p.city === c);
  const col = (c, title) => `<div class="mega__col"><h3>${title}</h3><ul>${by(c).map((p) => `<li><a class="mega__p" href="${u('projects/' + p.slug + '/')}"><img data-src="${imgUrl(p.hero, 240)}" alt="" width="64" height="48"><span><strong>ЖК «${esc(p.name)}»</strong><span>${STATUS[p.status][0]} · ${esc(p.cls)}</span></span></a></li>`).join('')}</ul></div>`;
  return `<div class="drop mega" id="mega-projects"><div class="container mega__in">
    ${col('irpin', 'Ірпінь')}
    <div class="mega__col">${col('vyshneve', 'Вишневе').replace(/^<div class="mega__col">|<\/div>$/g, '')}<div style="height:22px"></div>${col('sofiivska', 'Софіївська Борщагівка').replace(/^<div class="mega__col">|<\/div>$/g, '')}</div>
    <div class="mega__col"><h3>Підбір</h3><ul>
      <li><a href="${u('apartments/')}"><strong>Усі квартири</strong><small>${D.apartments.length} планувань у каталозі</small></a></li>
      <li><a href="${u('apartments/irpin/')}">Квартири в Ірпені</a></li>
      <li><a href="${u('apartments/vyshneve/')}">Квартири у Вишневому</a></li>
      <li><a href="${u('apartments/sofiivska-borshchahivka/')}">Квартири в Софіївській Борщагівці</a></li>
      <li><a href="${u('commercial/')}">Комерційні приміщення</a></li>
      <li><a href="${u('projects/')}"><strong>Усі проєкти →</strong></a></li>
    </ul></div>
    <div class="mega__side"><span class="eyebrow">Консультація</span><p class="h4">Допоможемо обрати ЖК під ваш бюджет і задачі</p><a class="btn btn--sm" href="#lead" data-modal="lead" data-ctx="Підбір ЖК (меню)">Підібрати квартиру</a></div>
  </div></div>`;
}

export function header(D, { light = false } = {}) {
  const nav = NAV(D).map((n) => {
    const cur = isCurrent(n.href) ? ' aria-current="page"' : '';
    if (n.mega) return `<li class="nav__item" data-drop><a class="nav__link" href="${u(n.href)}"${cur} aria-haspopup="true" aria-expanded="false">${n.t}${icon('chev')}</a>${megaMenu(D)}</li>`;
    if (n.sub) return `<li class="nav__item" data-drop><a class="nav__link" href="${u(n.href)}"${cur} aria-haspopup="true" aria-expanded="false">${n.t}${icon('chev')}</a><div class="drop"><ul>${n.sub.map(([h, t, s]) => `<li><a href="${u(h)}">${t}<small>${s}</small></a></li>`).join('')}</ul></div></li>`;
    return `<li class="nav__item"><a class="nav__link" href="${u(n.href)}"${cur}>${n.t}</a></li>`;
  }).join('');
  return `<a class="skip" href="#main">Перейти до змісту</a>
<header class="header${light ? ' header--light' : ''}" id="header">
  <div class="container header__in">
    <a class="logo" href="${u('')}" aria-label="MOLODIST — на головну">${logoSvg()}</a>
    <nav class="nav" aria-label="Головне меню"><ul class="nav__ul">${nav}</ul></nav>
    <div class="header__actions">
      <a class="header__phone" href="tel:${SITE.phones[0].tel}"><small>Відділ продажів</small><span>${SITE.phones[0].text}</span></a>
      <a class="btn btn--sm" href="#lead" data-modal="lead" data-ctx="Шапка сайту">Підібрати квартиру</a>
      <a class="icon-btn" href="tel:${SITE.phones[0].tel}" aria-label="Подзвонити ${SITE.phones[0].text}">${icon('phone')}</a>
      <button class="burger" type="button" aria-label="Відкрити меню" aria-controls="mnav" aria-expanded="false" data-mnav-open><span></span></button>
    </div>
  </div>
</header>
<div class="mnav" id="mnav" role="dialog" aria-modal="true" aria-label="Меню">
  <div class="container mnav__top"><a class="logo" href="${u('')}" aria-label="На головну">${logoSvg()}</a><button class="mnav__close" type="button" aria-label="Закрити меню" data-mnav-close>${icon('close')}</button></div>
  <div class="container mnav__body">
    <ul class="mnav__list">
      <li><details><summary>Проєкти ${icon('chev')}</summary><div class="mnav__sub">${D.projects.map((p) => `<a href="${u('projects/' + p.slug + '/')}">ЖК «${esc(p.name)}» <span>${esc(p.cityName)}</span></a>`).join('')}<a href="${u('projects/')}"><b>Усі проєкти</b></a></div></details></li>
      <li><a href="${u('apartments/')}">Квартири ${icon('arrow')}</a></li>
      <li><a href="${u('commercial/')}">Комерція ${icon('arrow')}</a></li>
      <li><a href="${u('umovy-kupivli/')}">Умови купівлі ${icon('arrow')}</a></li>
      <li><details><summary>Про компанію ${icon('chev')}</summary><div class="mnav__sub">${NAV(D)[4].sub.map(([h, t]) => `<a href="${u(h)}">${t}</a>`).join('')}</div></details></li>
      <li><a href="${u('news/')}">Новини ${icon('arrow')}</a></li>
      <li><a href="${u('contacts/')}">Контакти ${icon('arrow')}</a></li>
    </ul>
    <div class="mnav__foot">
      <div class="mnav__phones">${SITE.phones.map((p) => `<a href="tel:${p.tel}"><small>Відділ продажів · ${p.label}</small>${p.text}</a>`).join('')}</div>
      <a class="btn btn--block" href="#lead" data-modal="lead" data-ctx="Мобільне меню">Підібрати квартиру ${icon('arrow', 'i i--arrow')}</a>
      ${socials()}
    </div>
  </div>
</div>`;
}

export const socials = () => `<div class="socials"><a href="${SITE.socials.facebook}" target="_blank" rel="noopener" aria-label="Facebook"><svg><use href="#s-fb"/></svg></a><a href="${SITE.socials.instagram}" target="_blank" rel="noopener" aria-label="Instagram"><svg><use href="#s-ig"/></svg></a><a href="${SITE.socials.youtube}" target="_blank" rel="noopener" aria-label="YouTube"><svg><use href="#s-yt"/></svg></a></div>`;

export function footer(D) {
  return `<footer class="footer">
  <div class="container">
    <div class="footer__top">
      <div class="footer__brand stack" style="--s:24px">
        <a class="logo" href="${u('')}" aria-label="MOLODIST — на головну">${logoSvg()}</a>
        <p style="max-width:340px">Будівельна компанія та інвестиційна група. Житлові комплекси в Ірпені, Вишневому та Софіївській Борщагівці.</p>
        ${socials()}
      </div>
      <div><h2>Проєкти</h2><ul>${D.projects.slice(0, 11).map((p) => `<li><a href="${u('projects/' + p.slug + '/')}">ЖК «${esc(p.name)}»</a></li>`).join('')}</ul></div>
      <div><h2>Компанія</h2><ul>
        <li><a href="${u('apartments/')}">Квартири</a></li><li><a href="${u('commercial/')}">Комерційна нерухомість</a></li><li><a href="${u('umovy-kupivli/')}">Умови купівлі</a></li>
        <li><a href="${u('about/')}">Про компанію</a></li><li><a href="${u('social/')}">Соціальна відповідальність</a></li><li><a href="${u('about-irpin/')}">Наше місто</a></li>
        <li><a href="${u('vlasnikam-zemelnih-diljanok/')}">Власникам ділянок</a></li><li><a href="${u('career/')}">Кар’єра</a></li><li><a href="${u('news/')}">Новини</a></li><li><a href="${u('contacts/')}">Контакти</a></li>
      </ul></div>
      <div class="stack" style="--s:18px"><h2>Відділ продажів</h2>
        ${SITE.phones.map((p) => `<a class="footer__phone" href="tel:${p.tel}"><small>${p.label}</small>${p.text}</a>`).join('')}
        <a href="mailto:${SITE.email}">${SITE.email}</a>
        <p>${SITE.hours.map(([d, h]) => `${d}: ${h}`).join('<br>')}</p>
      </div>
    </div>
    <div class="footer__mega" aria-hidden="true">MOLODIST</div>
    <div class="footer__bottom"><span>© ${new Date().getFullYear()} Інвестиційна група MOLODIST. Усі права захищено.</span><a href="${u('privacy-policy/')}">Політика конфіденційності</a></div>
  </div>
</footer>`;
}

// ------------------------------------------------------------------ forms
export function phoneField(id) {
  return `<div class="field"><input id="${id}-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder=" " required data-phone><label for="${id}-phone">Номер телефону*</label><span class="field__err">Вкажіть номер у форматі +380 XX XXX XX XX</span></div>`;
}
export function nameField(id, label = 'Ваше ім’я') {
  return `<div class="field"><input id="${id}-name" name="name" type="text" autocomplete="name" placeholder=" " required minlength="2"><label for="${id}-name">${label}*</label><span class="field__err">Як до вас звертатися?</span></div>`;
}
const consent = () => `<p class="form__note">Натискаючи кнопку, ви погоджуєтесь з <a href="${u('privacy-policy/')}">політикою конфіденційності</a>.</p>`;
const okBlock = (t = 'Дякуємо! Заявку отримано', s = 'Менеджер відділу продажів зв’яжеться з вами найближчим часом у робочі години.') =>
  `<div class="form__ok" role="status"><div class="ok-ico">${icon('check')}</div><p class="form__title">${t}</p><p class="muted">${s}</p><a class="link" href="tel:${SITE.phones[0].tel}">Або зателефонуйте: <span class="nowrap">${SITE.phones[0].text}</span></a></div>`;

export function leadForm({ id = 'lf', title = 'Записатися на перегляд', sub = 'Залиште номер — менеджер підбере варіанти під ваш бюджет і запропонує зручний час перегляду.', btn = 'Записатися на перегляд', ctx = '', message = false, extra = '' } = {}) {
  return `<form class="form" data-form novalidate data-ctx="${esc(ctx)}">
  <p class="form__title">${title}</p>${sub ? `<p class="form__sub">${sub}</p>` : ''}
  ${extra}
  ${nameField(id)}${phoneField(id)}
  ${message ? `<div class="field"><textarea id="${id}-msg" name="message" placeholder=" "></textarea><label for="${id}-msg">Коментар</label></div>` : ''}
  <div class="hp" aria-hidden="true"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>
  <button class="btn btn--lg btn--block" type="submit">${btn} ${icon('arrow', 'i i--arrow')}</button>
  ${consent()}
  ${okBlock()}
</form>`;
}

export function modal(D) {
  return `<div class="modal" id="modal-lead" role="dialog" aria-modal="true" aria-labelledby="ml-title" hidden>
  <div class="modal__box">
    <button class="modal__close" type="button" aria-label="Закрити" data-modal-close>${icon('close')}</button>
    <form class="form" data-form novalidate data-ctx="">
      <p class="form__title" id="ml-title" data-modal-title>Підібрати квартиру</p>
      <p class="form__sub" data-modal-sub>Залиште номер — менеджер зв’яжеться з вами, розповість про актуальні ціни та умови і підбере варіанти.</p>
      <div class="modal__ctx" data-modal-ctx hidden></div>
      ${nameField('ml')}${phoneField('ml')}
      <div class="hp" aria-hidden="true"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>
      <button class="btn btn--lg btn--block" type="submit"><span data-modal-btn>Отримати консультацію</span> ${icon('arrow', 'i i--arrow')}</button>
      ${consent()}
      <p class="form__alt">або зателефонуйте <a href="tel:${SITE.phones[0].tel}">${SITE.phones[0].text}</a></p>
      ${okBlock()}
    </form>
  </div>
</div>
<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Перегляд зображень" hidden>
  <div class="lb__top"><span data-lb-count></span><button class="lb__btn" type="button" aria-label="Закрити" data-lb-close>${icon('close')}</button></div>
  <div class="lb__stage"><button class="lb__btn lb__prev" type="button" aria-label="Попереднє" data-lb-prev>${icon('left')}</button><img alt="" data-lb-img><button class="lb__btn lb__next" type="button" aria-label="Наступне" data-lb-next>${icon('right')}</button></div>
  <p class="lb__cap" data-lb-cap></p>
</div>
<div class="mbar" id="mbar"><a class="btn btn--outline mbar__call" href="tel:${SITE.phones[0].tel}" aria-label="Подзвонити">${icon('phone')}</a><a class="btn" href="#lead" data-modal="lead" data-ctx="Мобільна панель">Дізнатися ціну та умови</a></div>`;
}

// ------------------------------------------------------------------ layout
export function layout({ D, path, title, desc, body, ogImage, light = false, schema = [], bodyClass = '', noindex = false }) {
  light = light || /^\s*<section class="phero"[ >]/.test(body);
  const canonical = SITE.url + '/' + path;
  const og = ogImage ? SITE.url + '/' + ogImage : SITE.url + '/assets/img/og.jpg';
  const gtm = CFG.gtm ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${CFG.gtm}');</script>` : '';
  const org = { '@context': 'https://schema.org', '@type': 'Organization', name: 'Інвестиційна група MOLODIST', url: SITE.url, logo: SITE.url + '/assets/img/logo.svg', email: SITE.email, telephone: SITE.phones[0].tel, sameAs: Object.values(SITE.socials) };
  return `<!DOCTYPE html>
<html lang="uk" class="no-js" data-form-endpoint="${esc(CFG.formEndpoint)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website"><meta property="og:locale" content="uk_UA"><meta property="og:site_name" content="MOLODIST">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B0B0C">
<link rel="icon" href="${asset('img/favicon.svg')}" type="image/svg+xml"><link rel="icon" href="${asset('img/favicon-32.png')}" sizes="32x32"><link rel="apple-touch-icon" href="${asset('img/apple-touch-icon.png')}">
<link rel="preload" href="${asset('fonts/onest-cyr.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('css/main.css')}?v=${D.version}">
<script>document.documentElement.classList.replace('no-js','js')</script>
${gtm}
${[org, ...schema].map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n')}
</head>
<body class="${bodyClass}">
${sprite()}
${header(D, { light })}
<main id="main">
${body}
</main>
${footer(D)}
${modal(D)}
<script src="${asset('js/main.js')}?v=${D.version}" defer></script>
</body>
</html>`;
}

// ------------------------------------------------------------------ blocks
export const crumbs = (items) => `<nav aria-label="Навігаційний ланцюжок"><ol class="crumbs">${items.map(([t, h], i) => `<li>${h != null && i < items.length - 1 ? `<a href="${u(h)}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}</li>`).join('')}</ol></nav>`;
export const crumbsSchema = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([t, h], i) => ({ '@type': 'ListItem', position: i + 1, name: t, item: SITE.url + '/' + (h || '') })) });

export function projectCta({ cls = '', ctx = 'Допомога з вибором ЖК' } = {}) {
  return `<div class="pcta ${cls}">${markSvg('mark')}<div><h3>Не знаєте, який ЖК обрати?</h3><p>Розкажіть про бюджет і побажання — менеджер порівняє комплекси, умови купівлі та підбере 2–3 варіанти.</p></div><a class="btn" href="#lead" data-modal="lead" data-ctx="${esc(ctx)}" data-title="Допоможемо обрати ЖК" data-btn="Отримати підбірку">Отримати підбірку ${icon('arrow', 'i i--arrow')}</a></div>`;
}

export function projectCard(p, D, { cls = '', sizes = '(max-width:720px) 100vw, (max-width:1080px) 50vw, 33vw', eager = false } = {}) {
  const count = D.apartments.filter((a) => a.project === p.slug).length;
  const types = p.types.map((t) => TYPE_SHORT[t.key]).join(' · ');
  const t = p.terms;
  return `<article class="pcard ${cls}" data-city="${p.city}" data-status="${p.status}">
  <div class="pcard__media">${pic(p.hero, { alt: `ЖК «${p.name}», ${p.cityName}`, sizes, eager })}
    <div class="pcard__badges">${statusChip(p, true)}${p.cls ? `<span class="chip chip--glass">${esc(p.cls[0].toUpperCase() + p.cls.slice(1))}-клас</span>` : ''}${t.installment ? `<span class="chip chip--red">Розтермінування до ${t.installment} міс.</span>` : ''}</div>
    <span class="pcard__city">${esc(p.cityName)}</span>
  </div>
  <div class="pcard__body">
    <h3 class="pcard__name"><a href="${u('projects/' + p.slug + '/')}">ЖК «${esc(p.name)}»</a></h3>
    <p class="pcard__addr">${esc(p.district ? p.district + ' · ' : '')}${esc(p.address)}</p>
    <div class="pcard__meta">${types ? `<span>${types}</span>` : ''}${count ? `<span><b>${count}</b> ${plural(count, 'планування', 'планування', 'планувань')}</span>` : ''}</div>
  </div>
  <span class="pcard__go" aria-hidden="true">${icon('arrow-ur')}</span>
</article>`;
}

export function aptCard(a, D, { sizes = '(max-width:720px) 90vw, (max-width:1200px) 45vw, 28vw' } = {}) {
  const p = D.P[a.project];
  const v = D.viz && D.viz[a.slug];
  const badges = `<div class="acard__badges">${statusChip(p)}${a.terrace ? '<span class="chip">З терасою</span>' : ''}</div>`;
  const plan = v
    ? `<div class="acard__plan acard__viz">
    <div class="viz__2d">${v.svg}</div>
    <div class="viz__3d">${pic(v.img, { alt: `3D-візуалізація: ${TYPE_LABEL[a.type]} ${area(a.area)} з меблями, ЖК «${p.name}»`, sizes })}<span class="viz__note">Меблі та декор — для прикладу</span></div>
    ${badges}
    <div class="viz__tabs" role="group" aria-label="Вигляд планування"><button type="button" class="viz__b viz__b--2d" aria-pressed="true" data-viz="2d">2D</button><button type="button" class="viz__b viz__b--3d" aria-pressed="false" data-viz="3d">3D</button></div>
  </div>`
    : `<div class="acard__plan">${pic(a.plan, { alt: `Планування: ${TYPE_LABEL[a.type]} ${area(a.area)}, ЖК «${p.name}»`, sizes })}
    ${badges}</div>`;
  return `<article class="acard${v ? ' acard--viz vizbox' : ''}">
  ${plan}
  <div class="acard__body">
    <h3 class="acard__title"><a href="${u('apartments/' + a.slug + '/')}">${TYPE_LABEL[a.type]}${a.code ? ` · ${esc(a.code)}` : ''}</a></h3>
    <p class="acard__proj">ЖК «${esc(p.name)}» · ${esc(p.cityName)}</p>
    <div class="acard__nums"><span><b>${fmt(a.area, 2)}</b>м² загальна</span>${a.living ? `<span><b>${fmt(a.living, 2)}</b>м² житлова</span>` : ''}</div>
  </div>
</article>`;
}

export function newsCard(n, D, { lg = false, sizes = '(max-width:720px) 100vw, 33vw', h = 3 } = {}) {
  const CAT = { build: 'Хід будівництва', social: 'Соцвідповідальність', media: 'ЗМІ про нас', company: 'Новини компанії' };
  return `<article class="ncard${lg ? ' ncard--lg' : ''}" data-cat="${n.cat}">
  <div class="ncard__img">${pic(n.cover, { alt: '', sizes: lg ? '(max-width:720px) 100vw, 45vw' : sizes })}</div>
  <div class="stack" style="--s:12px"><div class="ncard__meta"><span class="cat">${CAT[n.cat]}</span><time datetime="${n.date}">${date(n.date)}</time></div>
  <h${h} class="ncard__t"><a href="${u('news/' + n.slug + '/')}">${esc(n.title)}</a></h${h}></div>
</article>`;
}

export function leadSection(D, { title = 'Запишіться на перегляд', text = 'Покажемо квартири та територію комплексу, розповімо про актуальні ціни й умови купівлі. Відділ продажів працює щодня.', ctx = 'Блок «Запис на перегляд»', id = 'lead' } = {}) {
  return `<section class="section lead-sec" id="${id}" aria-labelledby="${id}-t">
  ${markSvg('lead-sec__mark')}
  <div class="container lead-sec__in">
    <div class="stack on-dark" style="--s:28px">
      <span class="eyebrow">Відділ продажів</span>
      <h2 class="h2" id="${id}-t">${title}</h2>
      <p class="lead">${text}</p>
      <div class="contact-line">${SITE.phones.map((p) => `<a href="tel:${p.tel}"><small>${p.label}</small><span>${p.text}</span></a>`).join('')}</div>
      <div class="offices">${SITE.offices.map((o) => `<div class="office"><b>${esc(o.title)}</b><span>${esc(o.addr)}</span></div>`).join('')}</div>
      <p class="small muted">${SITE.hours.map(([d, h]) => `${d} ${h}`).join(' · ')}</p>
    </div>
    ${leadForm({ id: id + 'f', ctx })}
  </div>
</section>`;
}

export function yt(v, { eager = false, poster = null } = {}) {
  const img = poster ? pic(poster, { alt: '', sizes: '(max-width:1080px) 100vw, 60vw' })
    : `<img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" width="480" height="360" ${eager ? '' : 'loading="lazy"'}>`;
  return `<div class="yt" data-yt="${v.id}" role="button" tabindex="0" aria-label="Відтворити відео: ${esc(v.title)}">${img}<span class="yt__play">${icon('play')}</span><span class="yt__title">${esc(v.title)}</span></div>`;
}
