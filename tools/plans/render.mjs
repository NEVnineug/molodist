// Usage: node tools/plans/render.mjs [id ...] [--svg-only] [--samples=N] [--size=S]
// Builds unified 2D SVG plans and furnished 3D renders for the models in tools/plans/models/.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { normalize, toSVG } from './lib.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../..');
const OUT_SVG = path.join(ROOT, 'src/data/plans');
const OUT_IMG = path.join(ROOT, 'src/assets/img/plans');
const RAW = path.join(DIR, '.raw');
[OUT_SVG, OUT_IMG, RAW].forEach((d) => fs.mkdirSync(d, { recursive: true }));

const args = process.argv.slice(2);
const flag = (n, d) => { const a = args.find((x) => x.startsWith(`--${n}`)); return a ? (a.includes('=') ? a.split('=')[1] : true) : d; };
const ids = args.filter((a) => !a.startsWith('--'));
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/site.json'), 'utf8'));
const files = fs.readdirSync(path.join(DIR, 'models')).filter((f) => f.endsWith('.mjs') && (!ids.length || ids.includes(f.replace('.mjs', ''))));

const NAME = (n) => n.replace(/^Житлова кімната.*$/, 'Кімната').replace('Ванна кімната', 'Ванна').replace(/^(С\/В|Санвузол)$/, 'Санвузол').replace('Кухня - вітальня', 'Кухня-вітальня');
const fmt = (v) => String(Math.round(v * 100) / 100).replace('.', ',') + ' м²';

const manifest = fs.existsSync(path.join(OUT_SVG, 'index.json')) ? JSON.parse(fs.readFileSync(path.join(OUT_SVG, 'index.json'), 'utf8')) : {};
const models = [];
for (const f of files) {
  const m = (await import(path.join(DIR, 'models', f) + `?${Date.now()}`)).default;
  const apt = site.apartments.find((a) => a.slug === m.slug);
  if (!apt) throw new Error('no apartment ' + m.slug);
  const N = normalize(m);
  const rooms = Object.fromEntries(apt.rooms.map(([n, a]) => [n, { a: fmt(a), t: NAME(n) }]));
  for (const r of N.rooms) if (r.n && !rooms[r.n]) throw new Error(`${m.slug}: room "${r.n}" not in data (${Object.keys(rooms)})`);
  const svg = toSVG(N, { rooms, aria: `Схема планування: ${apt.h1}` });
  fs.writeFileSync(path.join(OUT_SVG, `${m.slug}.svg`), svg);
  manifest[m.slug] = { ...(manifest[m.slug] || {}), svg: `${m.slug}.svg`, view: m.view || {} };
  models.push({ id: f.replace('.mjs', ''), m, N });
  console.log('svg', m.slug, `${N.W}×${N.D} m`, svg.length, 'bytes');
}

if (!flag('svg-only')) {
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
  const srv = http.createServer((q, r) => {
    const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!p.startsWith(DIR) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  }).listen(0);
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const { m, N } of models) {
    const page = await browser.newPage();
    page.on('console', (x) => x.type() === 'error' && console.log('  console:', x.text()));
    page.on('pageerror', (e) => console.log('  pageerror:', e.message));
    await page.goto(`http://localhost:${port}/scene.html`);
    await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
    const t = Date.now();
    const opt = { size: +flag('size', 1600), samples: +flag('samples', 96), ...(m.view || {}) };
    const url = await page.evaluate(([M, o]) => window.render(M, o), [N, opt]);
    const png = path.join(RAW, `${m.slug}.png`);
    fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
    execFileSync('python3', [path.join(DIR, 'post.py'), png, path.join(OUT_IMG, m.slug)], { stdio: 'inherit' });
    manifest[m.slug].img = { src: `plans/${m.slug}-1000.webp`, srcset: `plans/${m.slug}-600.webp 600w, plans/${m.slug}-1000.webp 1000w, plans/${m.slug}-1600.webp 1600w`, big: `plans/${m.slug}-1600.webp`, w: 1000, h: 1000 };
    console.log('3d ', m.slug, ((Date.now() - t) / 1000).toFixed(1) + 's');
    await page.close();
  }
  await browser.close(); srv.close();
}
fs.writeFileSync(path.join(OUT_SVG, 'index.json'), JSON.stringify(manifest, null, 1));
