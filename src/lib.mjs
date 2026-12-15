// Shared helpers for the static site generator
export const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let CURRENT = '';            // path of the page being rendered, e.g. "projects/zhk-d25/"
export const setPage = (p) => { CURRENT = p; };
export const getPage = () => CURRENT;

// Relative URL from the current page to a site path ("" = home, "projects/" ...)
// Emits a root marker that write() swaps for the right "../" prefix of the file being written,
// so markup can be rendered before or after setPage() without producing wrong relative paths.
export const ROOT_MARK = '@@ROOT@@';
export const rootPrefix = (p) => {
  const depth = p.endsWith('.html') ? p.split('/').length - 1 : p.split('/').filter(Boolean).length;
  return depth ? '../'.repeat(depth) : './';
};
export function u(target = '') {
  if (/^(https?:|mailto:|tel:|#)/.test(target)) return target;
  return ROOT_MARK + target.replace(/^\//, '');
}
export const asset = (p) => u('assets/' + p);

export const fmt = (n, d = 1) => {
  if (n == null) return '';
  const v = Math.round(n * 10 ** d) / 10 ** d;
  return String(v).replace('.', ',');
};
export const area = (n) => n == null ? '' : `${fmt(n, 2)} м²`;
export const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many; if (b > 1 && b < 5) return few; if (b === 1) return one; return many;
};
export const MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
export const date = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

// Responsive image
export function pic(ref, { alt = '', sizes = '100vw', cls = '', eager = false, attrs = '' } = {}) {
  if (!ref) return '';
  const base = asset('img/');
  const srcset = ref.srcset.split(', ').map((s) => base + s).join(', ');
  const last = ref.srcset.split(', ').pop().split(' ');
  const w = parseInt(last[1]); const h = Math.round(ref.h * w / ref.w);
  return `<img src="${base + ref.src}" srcset="${srcset}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} ${eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'} ${attrs}>`;
}
export const imgUrl = (ref, max = 99999) => {
  if (!ref) return '';
  const set = ref.srcset.split(', ').map((s) => s.split(' ')).map(([p, w]) => [p, parseInt(w)]);
  const pick = set.filter(([, w]) => w <= max).pop() || set[0];
  return asset('img/' + pick[0]);
};
export const absImg = (ref) => ref ? 'assets/img/' + ref.src : '';

// Icons (inline sprite)
const ICONS = {
  arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  'arrow-ur': '<path d="M7 17 17 7M8 7h9v9"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  cube: '<path d="M12 3 3 8v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 7h8M8 11h2M12 11h2M16 11v6M8 15h2M12 15h2"/>',
  plan: '<rect x="3" y="3" width="18" height="18"/><path d="M3 12h7v9M14 3v8h7"/>',
};
export const icon = (n, cls = 'i') => `<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-${n}"/></svg>`;
export const sprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('')}
<symbol id="s-fb" viewBox="0 0 24 24"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.4H7.6V14h2.7v8z"/></symbol>
<symbol id="s-ig" viewBox="0 0 24 24"><path d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM21.9 8.2c-.1-1.6-.4-3-1.6-4.2-1.1-1.1-2.6-1.5-4.2-1.6-1.6-.1-6.6-.1-8.3 0-1.6.1-3 .4-4.2 1.6S2.2 6.6 2.1 8.2c-.1 1.6-.1 6.6 0 8.3.1 1.6.4 3 1.6 4.2s2.6 1.5 4.2 1.6c1.6.1 6.6.1 8.3 0 1.6-.1 3-.4 4.2-1.6 1.1-1.1 1.5-2.6 1.6-4.2.1-1.7.1-6.6-.1-8.3zm-2.1 10.2c-.3.9-1 1.5-1.9 1.9-1.3.5-4.4.4-5.9.4s-4.6.1-5.9-.4c-.9-.3-1.5-1-1.9-1.9-.5-1.3-.4-4.4-.4-5.9s-.1-4.6.4-5.9c.3-.9 1-1.5 1.9-1.9C7.4 4.3 10.5 4.4 12 4.4s4.6-.1 5.9.4c.9.3 1.5 1 1.9 1.9.5 1.3.4 4.4.4 5.9s.1 4.6-.4 5.8z"/></symbol>
<symbol id="s-yt" viewBox="0 0 24 24"><path d="M22.5 6.9a2.8 2.8 0 0 0-2-2C18.8 4.4 12 4.4 12 4.4s-6.8 0-8.5.5a2.8 2.8 0 0 0-2 2C1 8.6 1 12 1 12s0 3.4.5 5.1a2.8 2.8 0 0 0 2 2c1.7.5 8.5.5 8.5.5s6.8 0 8.5-.5a2.8 2.8 0 0 0 2-2c.5-1.7.5-5.1.5-5.1s0-3.4-.5-5.1zM9.8 15.1V8.9l5.7 3.1z"/></symbol>
</defs></svg>`;

// Logo (paths generated by tools/logo.py from the original logo geometry)
import fs from 'node:fs';
const LOGO = fs.readFileSync(new URL('./assets/img/logo.svg', import.meta.url), 'utf8');
const MARK_PATH = LOGO.match(/<g>(.*?)<\/g>/)[1];
export const logoSvg = (title = 'MOLODIST — Інвестиційна група') => LOGO
  .replace('<svg ', `<svg role="img" aria-label="${title}" `)
  .replace(`<g>${MARK_PATH}</g>`, `<g class="logo-mark">${MARK_PATH}</g>`);
export const markSvg = (cls = '') => `<svg class="${cls}" viewBox="0 20 192 152" fill="currentColor" aria-hidden="true">${MARK_PATH}</svg>`;
