/* MOLODIST — site interactions (no dependencies) */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const html = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cssHref = ($('link[href*="css/main.css"]') || {}).href || location.href;
  const ASSETS = cssHref.replace(/css\/main\.css.*$/, '');
  const ROOT = ASSETS.replace(/assets\/$/, '');
  const plural = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; if (x > 10 && x < 20) return c; if (y > 1 && y < 5) return b; if (y === 1) return a; return c; };
  const fmt = (n) => n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ',');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let lockCount = 0;
  const lock = (on) => { lockCount = Math.max(0, lockCount + (on ? 1 : -1)); body.classList.toggle('no-scroll', lockCount > 0); };

  /* ---------------- header ---------------- */
  const header = $('#header');
  const solidAlways = header && header.classList.contains('header--light');
  const firstSection = $('main > section');
  const hasDarkHero = firstSection && /(hero|phero--img|phero--dark)/.test(firstSection.className);
  if (header && !hasDarkHero) header.classList.add('header--light');
  let lastY = scrollY;
  const mbar = $('#mbar');
  const onScroll = () => {
    const y = scrollY;
    if (header) {
      header.classList.toggle('is-solid', y > 40);
      const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
      if (y > 480 && goingDown && !$('.nav__item.is-open')) header.classList.add('is-hidden');
      else if (goingUp || y < 200) header.classList.remove('is-hidden');
    }
    if (mbar) {
      const lead = $('.lead-sec'); let nearForm = false;
      if (lead) { const r = lead.getBoundingClientRect(); nearForm = r.top < innerHeight && r.bottom > 0; }
      mbar.classList.toggle('is-visible', y > 520 && !nearForm);
    }
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  void solidAlways;

  /* ---------------- dropdowns ---------------- */
  const drops = $$('[data-drop]');
  const loadMegaImgs = (el) => $$('img[data-src]', el).forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
  const closeDrops = (except) => drops.forEach((d) => { if (d !== except) { d.classList.remove('is-open'); const a = d.querySelector('[aria-expanded]'); a && a.setAttribute('aria-expanded', 'false'); } });
  drops.forEach((d) => {
    const trg = d.querySelector('.nav__link'); let t;
    const open = () => { clearTimeout(t); closeDrops(d); d.classList.add('is-open'); trg.setAttribute('aria-expanded', 'true'); loadMegaImgs(d); };
    const close = () => { t = setTimeout(() => { d.classList.remove('is-open'); trg.setAttribute('aria-expanded', 'false'); }, 160); };
    d.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) open(); });
    d.addEventListener('mouseleave', () => { if (matchMedia('(hover:hover)').matches) close(); });
    d.addEventListener('focusin', open);
    d.addEventListener('focusout', (e) => { if (!d.contains(e.relatedTarget)) close(); });
    trg.addEventListener('click', (e) => { if (!d.classList.contains('is-open') || !matchMedia('(hover:hover)').matches) { if (!d.classList.contains('is-open')) { e.preventDefault(); open(); } } });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrops(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-drop]')) closeDrops(); });

  /* ---------------- mobile nav ---------------- */
  const mnav = $('#mnav');
  const burger = $('[data-mnav-open]');
  const setMnav = (on) => {
    if (!mnav) return;
    mnav.classList.toggle('is-open', on); burger && burger.setAttribute('aria-expanded', String(on)); lock(on);
    if (on) setTimeout(() => $('.mnav__close', mnav).focus(), 50); else burger && burger.focus();
  };
  burger && burger.addEventListener('click', () => setMnav(true));
  mnav && mnav.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMnav(false); else trap(mnav, e); });
  $$('[data-mnav-close]').forEach((b) => b.addEventListener('click', () => setMnav(false)));
  mnav && mnav.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a && a.getAttribute('href') && !a.getAttribute('href').startsWith('#')) setMnav(false); });

  /* ---------------- focus trap helper ---------------- */
  const trap = (el, e) => {
    if (e.key !== 'Tab') return;
    const f = $$('a[href],button:not([disabled]),input:not([type=hidden]):not([tabindex="-1"]),select,textarea,[tabindex="0"]', el).filter((x) => x.offsetParent !== null);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  /* ---------------- modal ---------------- */
  const modal = $('#modal-lead');
  let lastFocus = null;
  const DEF = modal ? { title: $('[data-modal-title]', modal).textContent, sub: $('[data-modal-sub]', modal).textContent, btn: $('[data-modal-btn]', modal).textContent } : {};
  const openModal = (trigger) => {
    if (!modal) return;
    if (mnav && mnav.classList.contains('is-open')) setMnav(false);
    const d = trigger ? trigger.dataset : {};
    const form = $('form', modal); form.classList.remove('is-sent'); form.reset(); $$('.is-invalid', form).forEach((x) => x.classList.remove('is-invalid'));
    $('[data-modal-title]', modal).textContent = d.title || DEF.title;
    $('[data-modal-sub]', modal).textContent = d.title ? 'Залиште номер — менеджер зв’яжеться з вами найближчим часом у робочі години.' : DEF.sub;
    $('[data-modal-btn]', modal).textContent = d.btn || DEF.btn;
    form.dataset.ctx = d.ctx || '';
    const ctx = $('[data-modal-ctx]', modal);
    if (d.img || d.sub) { ctx.hidden = false; ctx.innerHTML = `${d.img ? `<img src="${esc(d.img)}" alt="">` : ''}<span><b>${esc(d.ctx || '')}</b>${esc(d.sub || '')}</span>`; } else { ctx.hidden = true; ctx.innerHTML = ''; }
    lastFocus = document.activeElement; modal.hidden = false;
    requestAnimationFrame(() => { modal.classList.add('is-open'); setTimeout(() => $('input[name=name]', modal).focus(), 60); });
    lock(true);
  };
  const closeModal = () => {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open'); lock(false);
    setTimeout(() => { modal.hidden = true; }, 250);
    lastFocus && lastFocus.focus();
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-modal="lead"]');
    if (t) { e.preventDefault(); openModal(t); }
    if (e.target.closest('[data-modal-close]') || e.target === modal) closeModal();
  });
  modal && modal.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); trap(modal, e); });
  if (location.hash === '#lead' && modal) openModal(null);

  /* ---------------- forms ---------------- */
  const phoneFmt = (v) => {
    let d = v.replace(/\D/g, '');
    if (d.startsWith('380')) d = d.slice(3); else if (d.startsWith('80')) d = d.slice(2); else if (d.startsWith('0')) d = d.slice(1);
    d = d.slice(0, 9);
    let out = '+380';
    if (d.length) out += ' (' + d.slice(0, 2);
    if (d.length >= 2) out += ')';
    if (d.length > 2) out += ' ' + d.slice(2, 5);
    if (d.length > 5) out += ' ' + d.slice(5, 7);
    if (d.length > 7) out += ' ' + d.slice(7, 9);
    return out;
  };
  const phoneOk = (v) => /^380\d{9}$/.test(v.replace(/\D/g, ''));
  $$('input[data-phone]').forEach((i) => {
    i.addEventListener('focus', () => { if (!i.value) i.value = '+380 '; });
    i.addEventListener('blur', () => { if (i.value.replace(/\D/g, '') === '380') i.value = ''; });
    i.addEventListener('input', () => { const pos = i.selectionStart === i.value.length; i.value = phoneFmt(i.value); if (pos) i.setSelectionRange(i.value.length, i.value.length); if (phoneOk(i.value)) i.closest('.field').classList.remove('is-invalid'); });
  });
  $$('input[type=file]').forEach((i) => i.addEventListener('change', () => { const l = i.closest('label').querySelector('[data-file-label]'); if (l) l.textContent = i.files.length ? Array.from(i.files).map((f) => f.name).join(', ') : 'Додати файл'; }));
  const validate = (form) => {
    let ok = true;
    $$('input[name=name]', form).forEach((i) => { const bad = i.value.trim().length < 2; i.closest('.field').classList.toggle('is-invalid', bad); if (bad) ok = false; });
    $$('input[data-phone]', form).forEach((i) => { const bad = !phoneOk(i.value); i.closest('.field').classList.toggle('is-invalid', bad); if (bad) ok = false; });
    if (!ok) { const f = $('.is-invalid input', form); f && f.focus(); }
    return ok;
  };
  $$('input[name=name]').forEach((i) => i.addEventListener('input', () => { if (i.value.trim().length >= 2) i.closest('.field').classList.remove('is-invalid'); }));
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-form]'); if (!form) return;
    e.preventDefault();
    if (!validate(form)) return;
    if ($('input[name=website]', form) && $('input[name=website]', form).value) return; // honeypot
    const btn = $('button[type=submit]', form); btn.disabled = true;
    const fd = new FormData(form); fd.delete('website');
    fd.append('context', form.dataset.ctx || ''); fd.append('page_title', document.title); fd.append('url', location.href);
    const endpoint = html.dataset.formEndpoint;
    try {
      if (endpoint) {
        const r = await fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
      } else {
        await new Promise((r) => setTimeout(r, 500)); // demo mode: no endpoint configured
      }
      (window.dataLayer = window.dataLayer || []).push({ event: 'lead_submit', form_context: form.dataset.ctx || '', page_path: location.pathname });
      form.classList.add('is-sent');
      const ok = $('.form__ok', form); ok && ok.setAttribute('tabindex', '-1'); ok && ok.focus();
    } catch (err) {
      alert('Не вдалося надіслати заявку. Будь ласка, зателефонуйте нам: +380 (67) 787 94 34');
    } finally { btn.disabled = false; }
  });

  /* ---------------- lightbox ---------------- */
  const lb = $('#lb');
  let lbItems = [], lbIdx = 0;
  const lbShow = (i) => {
    lbIdx = (i + lbItems.length) % lbItems.length; const it = lbItems[lbIdx];
    const img = $('[data-lb-img]', lb); img.src = it.href; img.alt = it.cap; img.classList.toggle('is-plan', it.plan);
    $('[data-lb-cap]', lb).textContent = it.cap; $('[data-lb-count]', lb).textContent = lbItems.length > 1 ? `${lbIdx + 1} / ${lbItems.length}` : '';
    $$('.lb__prev,.lb__next', lb).forEach((b) => { b.hidden = lbItems.length < 2; });
    const n = lbItems[(lbIdx + 1) % lbItems.length]; if (n) { const pre = new Image(); pre.src = n.href; }
  };
  const lbOpen = (a) => {
    const g = a.dataset.lb;
    const els = $$(`[data-lb="${g}"]`);
    lbItems = els.map((x) => ({ href: x.getAttribute('href'), cap: x.dataset.cap || '', plan: x.hasAttribute('data-plan') }));
    lastFocus = document.activeElement; lb.hidden = false; requestAnimationFrame(() => lb.classList.add('is-open'));
    lbShow(els.indexOf(a)); lock(true); setTimeout(() => $('[data-lb-close]', lb).focus(), 50);
  };
  const lbClose = () => { lb.classList.remove('is-open'); lock(false); setTimeout(() => { lb.hidden = true; $('[data-lb-img]', lb).src = ''; }, 250); lastFocus && lastFocus.focus(); };
  if (lb) {
    document.addEventListener('click', (e) => { const a = e.target.closest('a[data-lb]'); if (a) { e.preventDefault(); lbOpen(a); } });
    $('[data-lb-close]', lb).addEventListener('click', lbClose);
    $('[data-lb-prev]', lb).addEventListener('click', () => lbShow(lbIdx - 1));
    $('[data-lb-next]', lb).addEventListener('click', () => lbShow(lbIdx + 1));
    lb.addEventListener('click', (e) => { if (e.target.classList.contains('lb__stage')) lbClose(); });
    lb.addEventListener('keydown', (e) => { if (e.key === 'Escape') lbClose(); if (e.key === 'ArrowLeft') lbShow(lbIdx - 1); if (e.key === 'ArrowRight') lbShow(lbIdx + 1); trap(lb, e); });
    let sx = null;
    lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) lbShow(lbIdx + (dx < 0 ? 1 : -1)); sx = null; });
  }

  /* ---------------- YouTube lite ---------------- */
  const playYt = (el) => {
    if (el.querySelector('iframe')) return;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${el.dataset.yt}?autoplay=1&rel=0`;
    f.title = el.getAttribute('aria-label') || 'Відео'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    el.appendChild(f);
  };
  document.addEventListener('click', (e) => { const y = e.target.closest('[data-yt]'); if (y) playYt(y); });

  /* ---------------- plan cards: 2D / 3D toggle ---------------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-viz]'); if (!b) return;
    e.preventDefault();
    const card = b.closest('.vizbox'), v = b.dataset.viz;
    card.classList.toggle('is-3d', v === '3d'); card.classList.toggle('is-2d', v === '2d');
    $$('[data-viz]', card).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });

  // Apartment page: hovering a room in the list highlights it on the 2D plan
  const vbox = $('.aplan--viz'), vsvg = vbox && $('svg', vbox);
  if (vsvg) {
    const rows = $$('.kv--rooms [data-room]'), zones = $$('[data-room]', vsvg);
    const hover = matchMedia('(hover:hover)').matches;
    const set = (name) => {
      vbox.classList.toggle('is-hl', !!name); vsvg.classList.toggle('has-hl', !!name);
      zones.forEach((z) => z.classList.toggle('is-on', z.dataset.room === name));
      rows.forEach((r) => r.classList.toggle('is-on', r.dataset.room === name));
      // fit the label pill to the real text width once fonts are in
      zones.forEach((z) => {
        if (z.dataset.room !== name || z.dataset.fit) return;
        const rect = $('rect', z), tx = $$('text', z); if (!rect || !tx.length) return;
        try {
          const w = Math.max(...tx.map((t) => t.getBBox().width)), pad = +rect.getAttribute('height') * 0.2;
          rect.setAttribute('x', String(-w / 2 - pad)); rect.setAttribute('width', String(w + pad * 2)); z.dataset.fit = '1';
        } catch (e) { /* not rendered yet */ }
      });
    };
    rows.forEach((r) => {
      r.addEventListener('mouseenter', () => hover && set(r.dataset.room));
      r.addEventListener('mouseleave', () => hover && set(null));
      r.addEventListener('click', () => {
        if (hover) return;
        const on = !r.classList.contains('is-on'); set(on ? r.dataset.room : null);
        const bb = vbox.getBoundingClientRect();
        if (on && (bb.bottom < 80 || bb.top > innerHeight - 80)) vbox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }
  document.addEventListener('keydown', (e) => { const y = e.target.closest && e.target.closest('[data-yt]'); if (y && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); playYt(y); } });
  $$('[data-videos]').forEach((w) => {
    const main = $('[data-yt]', w);
    $$('.vlist button', w).forEach((b) => b.addEventListener('click', () => {
      $$('.vlist button', w).forEach((x) => x.removeAttribute('aria-current')); b.setAttribute('aria-current', 'true');
      main.dataset.yt = b.dataset.v; main.setAttribute('aria-label', 'Відтворити відео: ' + b.dataset.t);
      const old = main.querySelector('iframe'); old && old.remove();
      const im = $('img', main); im.removeAttribute('srcset'); im.src = `https://i.ytimg.com/vi/${b.dataset.v}/hqdefault.jpg`; $('.yt__title', main).textContent = b.dataset.t;
      playYt(main); if (innerWidth < 1080) main.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }));
  });

  /* ---------------- reveal & counters ---------------- */
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach((el) => io.observe(el));
    const co = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return; co.unobserve(en.target);
      const el = en.target, to = +el.dataset.count, t0 = performance.now(), dur = 1400;
      const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      el.textContent = '0'; requestAnimationFrame(step);
    }), { threshold: .6 });
    $$('[data-count]').forEach((el) => co.observe(el));
  } else $$('.rv').forEach((el) => el.classList.add('is-in'));

  /* ---------------- project filters ---------------- */
  $$('[data-pgrid]').forEach((grid) => {
    const scope = grid.closest('section');
    const state = { city: '', status: '' };
    const apply = () => {
      $$('.pcard', grid).forEach((c) => c.classList.toggle('is-filtered-out', (state.city && c.dataset.city !== state.city) || (state.status && c.dataset.status !== state.status)));
      // keep the feature card wide only when it's the first visible one
      const vis = $$('.pcard:not(.is-filtered-out)', grid);
      $$('.pcard--feature', grid).forEach((c) => { if (vis[0] !== c) c.dataset.wasFeature = '1'; });
      $$('[data-was-feature]', grid).forEach((c) => c.classList.toggle('pcard--feature', vis[0] === c && !state.city && !state.status));
    };
    [['[data-pfilter]', 'city'], ['[data-sfilter]', 'status']].forEach(([sel, key]) => {
      const g = $(sel, scope); if (!g) return;
      $$('.fbtn', g).forEach((b) => b.addEventListener('click', () => { $$('.fbtn', g).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); state[key] = b.dataset.v; apply(); }));
    });
  });

  /* ---------------- hero finder ---------------- */
  const finder = $('[data-finder]');
  const fdata = $('#finder-data');
  if (finder && fdata) {
    const rows = JSON.parse(fdata.textContent);
    const label = $('[data-finder-label]', finder);
    const upd = () => {
      const c = finder.city.value, t = finder.type.value, s = finder.status.value;
      const n = rows.filter(([rc, rt, rs]) => (!c || rc === c) && (!t || rt === t) && (!s || rs === s)).length;
      label.textContent = n ? `Показати ${n} ${plural(n, 'планування', 'планування', 'планувань')}` : 'Підібрати з менеджером';
      finder.dataset.empty = n ? '' : '1';
    };
    finder.addEventListener('change', upd); upd();
    finder.addEventListener('submit', (e) => {
      if (finder.dataset.empty) { e.preventDefault(); openModal({ dataset: { ctx: 'Підбір з головної (немає збігів)' } }); return; }
      $$('select', finder).forEach((s) => { if (!s.value) s.disabled = true; });
      setTimeout(() => $$('select', finder).forEach((s) => { s.disabled = false; }), 100);
    });
  }

  /* ---------------- catalog (apartments / commercial) ---------------- */
  const cat = $('[data-catalog]');
  if (cat) {
    const kind = cat.dataset.catalog;
    const data = JSON.parse(($(kind === 'apt' ? '#apt-data' : '#com-data') || {}).textContent || '[]');
    const P = JSON.parse(($('#proj-data') || {}).textContent || '{}');
    const preset = JSON.parse(cat.dataset.preset || '{}');
    const panel = $('#fpanel'), list = $('[data-list]', cat), more = $('[data-more]', cat), empty = $('[data-empty]', cat), sortSel = $('[data-sort]', cat);
    const PAGE = 24; let shown = PAGE; let firstRender = true;
    const TL = { smart: 'Smart-квартира', 1: '1-кімнатна квартира', 2: '2-кімнатна квартира', 3: '3-кімнатна квартира', 4: '4-кімнатна квартира' };
    const ST = { built: ['Збудовано', 'ok'], building: ['Будується', 'wip'] };
    const img = (p) => ASSETS + 'img/' + p;
    const chip = (st) => `<span class="chip chip--dot chip--${ST[st][1]}">${ST[st][0]}</span>`;
    const card = kind === 'apt'
      ? (a) => { const p = P[a.p]; return `<article class="acard"><div class="acard__plan">${a.img ? `<img src="${img(a.img)}" alt="Планування: ${TL[a.t]} ${fmt(a.a)} м², ЖК «${esc(p.n)}»" loading="lazy" decoding="async" width="480" height="480">` : ''}<div class="acard__badges">${chip(p.st)}${a.tr ? '<span class="chip">З терасою</span>' : ''}</div></div><div class="acard__body"><h3 class="acard__title"><a href="${ROOT}apartments/${a.s}/">${TL[a.t]}${a.code ? ' · ' + esc(a.code) : ''}</a></h3><p class="acard__proj">ЖК «${esc(p.n)}» · ${esc(p.c)}</p><div class="acard__nums"><span><b>${fmt(a.a)}</b>м² загальна</span>${a.l ? `<span><b>${fmt(a.l)}</b>м² житлова</span>` : ''}</div></div></article>`; }
      : (c) => { const p = P[c.p]; return `<article class="acard"><div class="acard__plan">${c.img ? `<img src="${img(c.img)}" alt="Комерційне приміщення ${fmt(c.a)} м², ЖК «${esc(p.n)}»" loading="lazy" decoding="async" width="480" height="480">` : ''}<div class="acard__badges">${chip(p.st)}</div></div><div class="acard__body"><h3 class="acard__title"><a href="${ROOT}comercial/${c.s}/">Комерційне приміщення</a></h3><p class="acard__proj">ЖК «${esc(p.n)}» · ${esc(c.ad)}</p><div class="acard__nums"><span><b>${fmt(c.a)}</b>м² площа</span></div></div></article>`; };
    const words = kind === 'apt' ? ['планування', 'планування', 'планувань'] : ['приміщення', 'приміщення', 'приміщень'];
    const order = Object.keys(P);
    // initial state: preset + URL
    const qs = new URLSearchParams(location.search);
    const st = { type: new Set((qs.get('type') || preset.type || '').split(',').filter(Boolean)), city: qs.get('city') || preset.city || '', project: qs.get('project') || preset.project || '', status: qs.get('status') || '', min: qs.get('min') || '', max: qs.get('max') || '', terrace: qs.get('terrace') === '1', sort: qs.get('sort') || '' };
    const sync = () => {
      $$('input[name=type]', panel).forEach((i) => { i.checked = st.type.has(i.value); });
      const cs = $('select[name=city]', panel); if (cs) cs.value = st.city;
      $('select[name=project]', panel).value = st.project;
      $$('input[name=status]', panel).forEach((i) => { i.checked = i.value === st.status; });
      $('input[name=min]', panel).value = st.min; $('input[name=max]', panel).value = st.max;
      const tr = $('input[name=terrace]', panel); if (tr) tr.checked = st.terrace;
      if (sortSel) sortSel.value = st.sort;
    };
    const filtered = () => {
      const min = parseFloat(String(st.min).replace(',', '.')), max = parseFloat(String(st.max).replace(',', '.'));
      let r = data.filter((x) => (kind !== 'apt' || !st.type.size || st.type.has(x.t)) && (!st.city || x.c === st.city) && (!st.project || x.p === st.project)
        && (!st.status || x.st === st.status) && (isNaN(min) || x.a >= min) && (isNaN(max) || x.a <= max) && (!st.terrace || x.tr));
      if (st.sort === 'area-asc') r = r.slice().sort((a, b) => a.a - b.a);
      else if (st.sort === 'area-desc') r = r.slice().sort((a, b) => b.a - a.a);
      else r = r.slice().sort((a, b) => order.indexOf(a.p) - order.indexOf(b.p));
      return r;
    };
    const render = () => {
      const r = filtered();
      $$('[data-total]', cat).forEach((el) => { el.textContent = r.length; });
      $('[data-count-word]', cat).textContent = plural(r.length, ...words);
      const cb = $('[data-count-btn]', panel); if (cb) cb.textContent = `${r.length} ${plural(r.length, ...words)}`;
      list.innerHTML = r.slice(0, shown).map(card).join('');
      empty.hidden = r.length > 0; list.hidden = !r.length;
      more.hidden = r.length <= shown; more.textContent = `Показати ще ${Math.min(PAGE, r.length - shown)}`;
      if (!firstRender) {
        const q = new URLSearchParams();
        if (st.type.size && !(preset.type && st.type.size === 1 && st.type.has(preset.type))) q.set('type', [...st.type].join(','));
        if (st.city && st.city !== preset.city) q.set('city', st.city);
        ['project', 'status', 'min', 'max', 'sort'].forEach((k) => { if (st[k]) q.set(k, st[k]); });
        if (st.terrace) q.set('terrace', '1');
        history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
      }
      firstRender = false;
    };
    panel.addEventListener('change', (e) => {
      const t = e.target; shown = PAGE;
      if (t.name === 'type') { t.checked ? st.type.add(t.value) : st.type.delete(t.value); }
      else if (t.name === 'terrace') st.terrace = t.checked;
      else if (t.name in st) st[t.name] = t.value;
      render();
    });
    $$('input[name=min],input[name=max]', panel).forEach((i) => i.addEventListener('input', () => { st[i.name] = i.value; shown = PAGE; clearTimeout(i._t); i._t = setTimeout(render, 250); }));
    sortSel && sortSel.addEventListener('change', () => { st.sort = sortSel.value; render(); });
    more.addEventListener('click', () => { shown += PAGE; render(); });
    $('[data-freset]', panel).addEventListener('click', () => { st.type.clear(); st.city = ''; st.project = ''; st.status = ''; st.min = ''; st.max = ''; st.terrace = false; shown = PAGE; sync(); render(); });
    const fopen = $('[data-fopen]', cat);
    fopen && fopen.addEventListener('click', () => { panel.classList.add('is-open'); lock(true); });
    $$('[data-fclose]', panel).forEach((b) => b.addEventListener('click', () => { if (panel.classList.contains('is-open')) { panel.classList.remove('is-open'); lock(false); list.scrollIntoView({ block: 'start' }); } }));
    sync(); render();
  }

  /* ---------------- news filter ---------------- */
  const nw = $('[data-news]');
  if (nw) {
    const cards = $$('.ncard', nw), btn = $('[data-nmore]', nw), PAGE = 12; let shown = PAGE;
    let cur = new URLSearchParams(location.search).get('cat') || '';
    const apply = () => {
      const m = cards.filter((c) => !cur || c.dataset.cat === cur);
      cards.forEach((c) => { c.hidden = true; c.classList.remove('ncard--lg'); });
      m.slice(0, shown).forEach((c, i) => { c.hidden = false; if (i === 0) c.classList.add('ncard--lg'); });
      btn.hidden = m.length <= shown;
      $$('[data-nfilter] .fbtn', nw).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === cur)));
    };
    $$('[data-nfilter] .fbtn', nw).forEach((b) => b.addEventListener('click', () => { cur = b.dataset.v; shown = PAGE; apply(); history.replaceState(null, '', location.pathname + (cur ? '?cat=' + cur : '')); }));
    btn.addEventListener('click', () => { shown += PAGE; apply(); });
    apply();
  }

  /* ---------------- project subnav ---------------- */
  const sub = $('.subnav');
  if (sub && 'IntersectionObserver' in window) {
    const links = $$('a[href^="#"]', sub).filter((a) => a.getAttribute('href').length > 1 && !a.dataset.modal);
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const so = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { links.forEach((l) => l.classList.remove('is-active')); const a = map.get(en.target.id); if (a) { a.classList.add('is-active'); const c = a.parentElement; c.scrollTo({ left: a.offsetLeft - c.clientWidth / 2 + a.clientWidth / 2, behavior: reduce ? 'auto' : 'smooth' }); } }
    }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((a, id) => { const s = document.getElementById(id); s && so.observe(s); });
  }
})();
