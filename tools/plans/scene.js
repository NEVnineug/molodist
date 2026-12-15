// Renders a normalised apartment model (see lib.mjs) as a furnished 3D cut-away.
// Soft lighting: N frames, each lit by one shadow-casting "sky" direction plus a jittered sun,
// accumulated in a float buffer with sub-pixel camera jitter (= anti-aliasing), then tone-mapped.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

// ---------------------------------------------------------------- textures
function canvasTex(size, draw, rep = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.repeat.set(rep, rep); return t;
}
const woodTex = (tones) => canvasTex(1024, (g, S) => {
  // 4 m × 4 m tile of oak planks 0.19 × 1.3 m (herringbone would be nicer but straight planks read better at this scale)
  const pw = S / 21, pl = S / 3.1;
  for (let i = 0; i < 21; i++) {
    let y = -rnd() * pl;
    while (y < S) {
      const base = tones[Math.floor(rnd() * tones.length)];
      const l = 6 * (rnd() - 0.5);
      g.fillStyle = `hsl(${base[0]},${base[1]}%,${base[2] + l}%)`; g.fillRect(i * pw, y, pw, pl);
      for (let k = 0; k < 9; k++) { // grain
        g.strokeStyle = `rgba(80,50,20,${0.04 + rnd() * 0.06})`; g.lineWidth = 0.6 + rnd();
        const x = i * pw + rnd() * pw; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd() * 4 - 2, y + pl / 3, x + rnd() * 4 - 2, y + pl * 2 / 3, x + rnd() * 3 - 1.5, y + pl); g.stroke();
      }
      g.fillStyle = 'rgba(60,40,25,.35)'; g.fillRect(i * pw, y, pw, 1.2); g.fillRect(i * pw, y, 1, pl);
      y += pl;
    }
  }
});
const tileTex = (col, grout, n, vary = 3) => canvasTex(1024, (g, S) => {
  g.fillStyle = grout; g.fillRect(0, 0, S, S); const t = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const l = vary * (rnd() - 0.5); g.fillStyle = `hsl(${col[0]},${col[1]}%,${col[2] + l}%)`; g.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3);
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.025})`; g.fillRect(i * t + rnd() * t, j * t + rnd() * t, 2 + rnd() * 8, 2 + rnd() * 8); }
  }
});
const fabricTex = (hex) => canvasTex(256, (g, S) => {
  g.fillStyle = hex; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 6000; k++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(rnd() * S, rnd() * S, 1, 1 + rnd() * 2); }
}, 4);

// ---------------------------------------------------------------- materials
const M = {};
function mats() {
  const std = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  Object.assign(M, {
    wall: std('#F2F0EB', 0.95), cap: std('#3A3A3D', 0.9), wallBath: std('#E9E7E2', 0.6),
    oak: std('#FFFFFF', 0.55, { map: woodTex([[33, 30, 70], [31, 28, 66], [35, 32, 73], [30, 24, 63]]) }),
    hallFloor: std('#D8D2C8', 0.6, { map: tileTex([35, 10, 80], '#B9B2A6', 7) }),
    bathFloor: std('#CFCDC8', 0.45, { map: tileTex([40, 4, 77], '#A9A6A0', 10, 4) }),
    balcony: std('#BDB8AF', 0.8, { map: tileTex([30, 8, 68], '#8E8980', 12) }),
    slab: std('#CFC9BF', 0.9),
    white: std('#F4F2ED', 0.55), offwhite: std('#E9E5DD', 0.7), linen: std('#F6F4EF', 0.9, { map: fabricTex('#F3F0EA') }),
    sage: std('#8E978A', 0.95, { map: fabricTex('#8E978A') }), sand: std('#CDBEA7', 0.95, { map: fabricTex('#CDBEA7') }),
    terracotta: std('#A9705C', 0.95, { map: fabricTex('#A9705C') }), charcoalFab: std('#4A4B4D', 0.95, { map: fabricTex('#4A4B4D') }),
    mustard: std('#C99A3E', 0.95, { map: fabricTex('#C99A3E') }), boucle: std('#E4DDD0', 1, { map: fabricTex('#E4DDD0') }),
    walnut: std('#6A4A34', 0.5), oakF: std('#BC9670', 0.55), graphite: std('#38393B', 0.55), black: std('#1C1C1D', 0.4),
    stone: std('#E6E2DA', 0.35), steel: std('#C9CACB', 0.25, { metalness: 0.9 }), brass: std('#B8955A', 0.3, { metalness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: '#BFD6DE', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28 }),
    ceramic: std('#FBFBF9', 0.15), mirror: std('#C7D2D6', 0.05, { metalness: 1 }), screen: std('#141416', 0.2),
    leaf: std('#557A45', 0.8), leaf2: std('#6E8F4E', 0.8), pot: std('#D9D3C9', 0.8), potT: std('#A8664A', 0.8),
    rug: std('#D9CFBF', 1, { map: fabricTex('#D6CAB8') }), rug2: std('#B9AE9C', 1, { map: fabricTex('#B3A893') }),
    curtain: new THREE.MeshStandardMaterial({ color: '#EFEBE3', roughness: 1, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
    frame: std('#E9E9E7', 0.5), doorLeaf: std('#D9D3C8', 0.6), entry: std('#3A3B3D', 0.5), book1: std('#B5624A'), book2: std('#5E7385'), book3: std('#D8C7A2'),
    towel: std('#E2D7C5', 1), lampShade: std('#F1E9DA', 0.9, { emissive: '#3a2f1c', emissiveIntensity: 0.3 }),
  });
}

// ---------------------------------------------------------------- primitives
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); return o; };
const rbox = (w, h, d, r, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2) - 1e-4), m); o.position.set(x, y + h / 2, z); return o; };
const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 32) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y + h / 2, z); return o; };
const sph = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; };
const grp = (...c) => { const g = new THREE.Group(); c.flat().forEach((o) => o && g.add(o)); return g; };
const legs = (w, d, h, m, inset = 0.05, r = 0.02) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(r, r * 0.8, h, m, a * (w / 2 - inset), 0, b * (d / 2 - inset), 12));

// ---------------------------------------------------------------- furniture (local: x width, z depth, back at -z)
const F = {
  bed2(w, d, o) {
    const fab = M[o.fab || 'sand'];
    const n = o.f === 'bed1' ? 1 : 2, g = grp();
    g.add(rbox(w, 0.28, d - 0.08, 0.04, fab, 0, 0.06, 0.04)); // base
    g.add(...legs(w, d - 0.08, 0.06, M.walnut, 0.08, 0.025).map((l) => (l.position.z += 0.04, l)));
    g.add(rbox(w + 0.04, 1.05, 0.1, 0.04, fab, 0, 0, -d / 2 + 0.05)); // headboard
    g.add(rbox(w - 0.06, 0.2, d - 0.2, 0.06, M.linen, 0, 0.34, 0.06)); // mattress
    g.add(rbox(w - 0.02, 0.06, d * 0.62, 0.03, M.linen, 0, 0.52, d / 2 - d * 0.31 - 0.03)); // duvet
    g.add(rbox(w + 0.02, 0.04, 0.42, 0.02, M[o.throw || 'terracotta'], 0, 0.555, d / 2 - 0.3)); // throw
    const pw = (w - 0.2 - (n - 1) * 0.06) / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.1 + pw / 2 + i * (pw + 0.06);
      const p = rbox(pw, 0.16, 0.38, 0.07, M.linen, x, 0.52, -d / 2 + 0.36); p.rotation.x = -0.35; g.add(p);
      const q = rbox(pw * 0.55, 0.13, 0.3, 0.06, i ? M.sand : M.sage, x + (i ? -0.05 : 0.05), 0.56, -d / 2 + 0.58); q.rotation.x = -0.25; g.add(q);
    }
    return g;
  },
  bed1(w, d, o) { return F.bed2(w, d, { ...o, f: 'bed1' }); },
  nightstand(w, d) {
    return grp(rbox(w, 0.42, d, 0.015, M.oakF, 0, 0.12), ...legs(w, d, 0.12, M.black, 0.04, 0.012), box(w * 0.5, 0.012, 0.01, M.brass, 0, 0.36, d / 2 + 0.004),
      cyl(0.05, 0.07, 0.03, M.brass, -0.06, 0.54), cyl(0.008, 0.008, 0.25, M.brass, -0.06, 0.57), cyl(0.1, 0.14, 0.18, M.lampShade, -0.06, 0.76),
      box(0.14, 0.03, 0.2, M.book2, 0.1, 0.54, 0.02), box(0.13, 0.025, 0.19, M.book3, 0.1, 0.57, 0.02));
  },
  wardrobe(w, d, o) {
    const h = o.h || 2.3, g = grp(box(w, h, d, M[o.m || 'offwhite']));
    const n = Math.max(2, Math.round(w / 0.5));
    for (let i = 1; i < n; i++) g.add(box(0.006, h - 0.02, 0.01, M.graphite, -w / 2 + (i * w) / n, 0.01, d / 2));
    for (let i = 0; i < n; i++) g.add(box(0.012, 0.3, 0.02, M.black, -w / 2 + (i + 0.5) * (w / n) + ((i % 2) ? -1 : 1) * (w / n / 2 - 0.05), 1.0, d / 2 + 0.01));
    return g;
  },
  hallwardrobe(w, d) { return grp(F.wardrobe(w, d, { m: 'oakF', h: 2.3 })); },
  dresser(w, d) {
    const g = grp(box(w, 0.75, d, M.oakF, 0, 0.1), ...legs(w, d, 0.1, M.black, 0.04, 0.012));
    for (let i = 1; i < 3; i++) g.add(box(w - 0.02, 0.006, 0.01, M.walnut, 0, 0.1 + i * 0.25, d / 2));
    g.add(cyl(0.07, 0.05, 0.22, M.pot, -w / 2 + 0.15, 0.85), sph(0.1, M.leaf2, -w / 2 + 0.15, 1.12, 0), box(0.4, 0.5, 0.03, M.sand, w / 4, 0.85, -d / 2 + 0.03));
    return g;
  },
  sofa(w, d, o) {
    const fab = M[o.fab || 'sage'], g = grp();
    g.add(rbox(w, 0.22, d, 0.04, fab, 0, 0.1), ...legs(w, d, 0.1, M.walnut, 0.08, 0.02));
    g.add(rbox(w, 0.5, 0.22, 0.08, fab, 0, 0.3, -d / 2 + 0.11)); // back
    g.add(rbox(0.2, 0.36, d, 0.08, fab, -w / 2 + 0.1, 0.3), rbox(0.2, 0.36, d, 0.08, fab, w / 2 - 0.1, 0.3));
    const n = w > 1.8 ? 3 : 2, sw = (w - 0.4) / n;
    for (let i = 0; i < n; i++) {
      g.add(rbox(sw - 0.02, 0.16, d - 0.26, 0.06, fab, -w / 2 + 0.2 + sw / 2 + i * sw, 0.31, 0.1));
      const b = rbox(sw - 0.04, 0.4, 0.16, 0.07, fab, -w / 2 + 0.2 + sw / 2 + i * sw, 0.45, -d / 2 + 0.28); b.rotation.x = -0.12; g.add(b);
    }
    const p1 = rbox(0.42, 0.4, 0.13, 0.06, M[o.p1 || 'terracotta'], -w / 2 + 0.45, 0.5, -d / 2 + 0.4); p1.rotation.set(-0.25, 0.2, 0.1);
    const p2 = rbox(0.4, 0.38, 0.13, 0.06, M[o.p2 || 'boucle'], w / 2 - 0.45, 0.5, -d / 2 + 0.4); p2.rotation.set(-0.25, -0.2, -0.08);
    g.add(p1, p2, rbox(0.6, 0.03, 0.45, 0.015, M.sand, w / 2 - 0.55, 0.47, 0.05));
    return g;
  },
  armchair(w, d, o) {
    const fab = M[o.fab || 'boucle'];
    return grp(rbox(w, 0.42, d, 0.18, fab, 0, 0.08), rbox(w, 0.75, 0.22, 0.1, fab, 0, 0.1, -d / 2 + 0.11), ...legs(w, d, 0.08, M.walnut, 0.1, 0.018),
      rbox(0.36, 0.32, 0.12, 0.05, M.terracotta, 0, 0.55, -d / 2 + 0.27));
  },
  coffee(w, d) {
    const r = Math.min(w, d) / 2;
    return grp(cyl(r, r, 0.03, M.walnut, 0, 0.38, 0, 48), cyl(r * 0.35, r * 0.45, 0.38, M.walnut, 0, 0, 0, 32),
      box(0.22, 0.03, 0.28, M.book1, -0.08, 0.41, 0.02), box(0.2, 0.025, 0.26, M.book3, -0.07, 0.44, 0.02), cyl(0.05, 0.04, 0.12, M.ceramic, 0.15, 0.41, -0.08), sph(0.07, M.leaf2, 0.15, 0.56, -0.08));
  },
  tvunit(w, d, o) {
    const g = grp(box(w, 0.45, d, M.walnut, 0, 0.12), ...legs(w, d, 0.12, M.black, 0.05, 0.012));
    for (let i = 1; i < 3; i++) g.add(box(0.006, 0.43, 0.01, M.oakF, -w / 2 + (i * w) / 3, 0.13, d / 2));
    if (!o.notv) { g.add(box(Math.min(1.25, w * 0.8), 0.72, 0.04, M.screen, 0, 0.95, -d / 2 + 0.05)); }
    g.add(cyl(0.06, 0.05, 0.25, M.ceramic, w / 2 - 0.18, 0.57), sph(0.12, M.leaf, w / 2 - 0.18, 0.92, 0, 1, 1.4, 1), box(0.24, 0.05, 0.18, M.book2, -w / 2 + 0.2, 0.57));
    return g;
  },
  rug(w, d, o) { return grp(rbox(w, 0.012, d, 0.005, M[o.m || 'rug'])); },
  dining(w, d, o) {
    const g = grp(rbox(w, 0.04, d, 0.012, M.oakF, 0, 0.72), ...legs(w, d, 0.72, M.black, 0.08, 0.018));
    const n = Math.max(1, Math.round(w / 0.6)), chair = (x, z, rot) => {
      const c = grp(rbox(0.42, 0.06, 0.42, 0.02, M[o.fab || 'boucle'], 0, 0.42), rbox(0.42, 0.38, 0.05, 0.02, M.oakF, 0, 0.5, -0.2), ...legs(0.42, 0.42, 0.42, M.black, 0.03, 0.012));
      c.position.set(x, 0, z); c.rotation.y = rot; return c;
    };
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); if (!o.one) g.add(chair(x, -d / 2 - 0.12, 0)); g.add(chair(x, d / 2 + 0.12, Math.PI)); }
    if (o.ends) { g.add(chair(-w / 2 - 0.15, 0, Math.PI / 2), chair(w / 2 + 0.15, 0, -Math.PI / 2)); }
    g.add(cyl(0.09, 0.07, 0.06, M.ceramic, 0, 0.76), sph(0.06, M.leaf2, 0, 0.87, 0), rbox(0.35, 0.01, 0.3, 0.005, M.sand, w / 4, 0.76, 0));
    return g;
  },
  kitchen(w, d, o) {
    const g = grp(box(w, 0.08, d - 0.05, M.black, 0, 0, -0.025), box(w, 0.78, d - 0.02, M[o.fronts || 'graphite'], 0, 0.08, -0.01), box(w + 0.01, 0.04, d + 0.02, M.stone, 0, 0.86));
    const n = Math.max(1, Math.round(w / 0.6));
    for (let i = 1; i < n; i++) g.add(box(0.005, 0.76, 0.01, M.black, -w / 2 + (i * w) / n, 0.09, d / 2));
    if (o.sink != null) {
      const x = -w / 2 + o.sink;
      g.add(box(0.5, 0.012, 0.38, M.steel, x, 0.9, 0.02), box(0.44, 0.005, 0.32, M.black, x, 0.904, 0.02));
      g.add(cyl(0.02, 0.025, 0.28, M.steel, x, 0.9, -0.22), box(0.025, 0.025, 0.16, M.steel, x, 1.16, -0.15));
    }
    if (o.hob != null) {
      const x = -w / 2 + o.hob;
      g.add(box(0.58, 0.012, 0.5, M.black, x, 0.9, 0));
      for (const [dx, dz] of [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.12], [0.14, 0.12]]) g.add(cyl(0.085, 0.085, 0.002, M.graphite, x + dx, 0.913, dz, 32));
      if (!o.nohood) g.add(box(0.6, 0.35, 0.45, M.steel, x, 1.75, -d / 2 + 0.23));
    }
    if (!o.noupper) {
      const uw = o.upper || w, ux = (o.upperx || 0);
      g.add(box(uw, 0.72, 0.34, M.white, ux, 1.55, -d / 2 + 0.17));
      const m = Math.max(1, Math.round(uw / 0.6));
      for (let i = 1; i < m; i++) g.add(box(0.005, 0.7, 0.01, M.offwhite, ux - uw / 2 + (i * uw) / m, 1.56, -d / 2 + 0.34));
      g.add(box(uw, 0.01, 0.3, M.lampShade, ux, 1.54, -d / 2 + 0.17));
    }
    if (o.deco !== false) g.add(cyl(0.07, 0.06, 0.18, M.ceramic, w / 2 - 0.25, 0.9, -0.12), box(0.3, 0.02, 0.2, M.oakF, -w / 2 + 0.3, 0.9, -0.1), sph(0.06, M.terracotta, -w / 2 + 0.25, 0.97, -0.1));
    return g;
  },
  fridge(w, d) { return grp(box(w, 2.0, d, M.steel), box(0.012, 0.6, 0.03, M.graphite, w / 2 - 0.07, 1.2, d / 2 + 0.015), box(w - 0.01, 0.006, 0.01, M.graphite, 0, 1.15, d / 2)); },
  island(w, d) { return grp(box(w, 0.86, d, M.graphite), box(w + 0.04, 0.04, d + 0.04, M.stone, 0, 0.86)); },
  bar(w, d) {
    const g = grp(box(w, 0.04, d, M.oakF, 0, 1.0), box(w - 0.1, 1.0, 0.06, M.graphite, 0, 0, -d / 2 + 0.05));
    for (const x of [-w / 4, w / 4]) g.add(cyl(0.18, 0.18, 0.05, M.boucle, x, 0.7, d / 2 + 0.15), cyl(0.012, 0.012, 0.7, M.black, x, 0, d / 2 + 0.15));
    return g;
  },
  bath(w, d) {
    return grp(rbox(w, 0.55, d, 0.06, M.ceramic), rbox(w - 0.14, 0.05, d - 0.14, 0.12, M.wallBath, 0, 0.51), box(0.2, 0.04, 0.05, M.steel, w / 2 - 0.15, 0.6, -d / 2 + 0.05),
      rbox(0.5, 0.04, 0.3, 0.015, M.towel, -w / 4, 0.555, d / 2 - 0.1));
  },
  shower(w, d) { return grp(box(w, 0.05, d, M.ceramic), box(0.008, 2.0, d, M.glass, w / 2, 0.05, 0), box(w, 2.0, 0.008, M.glass, 0, 0.05, d / 2), cyl(0.1, 0.1, 0.01, M.steel, 0, 2.0, -d / 2 + 0.2), cyl(0.01, 0.01, 1.9, M.steel, 0, 0.1, -d / 2 + 0.03)); },
  toilet(w, d) {
    return grp(rbox(0.36, 0.3, 0.14, 0.03, M.ceramic, 0, 0.45, -d / 2 + 0.07), sph(0.19, M.ceramic, 0, 0.3, -d / 2 + 0.37, 0.95, 0.55, 1.25), cyl(0.12, 0.15, 0.25, M.ceramic, 0, 0, -d / 2 + 0.32),
      sph(0.19, M.white, 0, 0.42, -d / 2 + 0.37, 0.98, 0.08, 1.28));
  },
  vanity(w, d) {
    return grp(box(w, 0.4, d - 0.02, M.oakF, 0, 0.45, -0.01), rbox(w, 0.12, d, 0.03, M.ceramic, 0, 0.85), cyl(0.012, 0.012, 0.22, M.steel, 0, 0.95, -d / 2 + 0.07), box(w * 0.85, 0.75, 0.025, M.mirror, 0, 1.25, -d / 2 + 0.013),
      cyl(0.03, 0.03, 0.12, M.ceramic, w / 2 - 0.1, 0.97, -d / 2 + 0.1));
  },
  washer(w, d) { const g = grp(box(w, 0.85, d, M.white), cyl(0.18, 0.18, 0.02, M.graphite, 0, 0.42, d / 2)); g.children[1].rotation.x = Math.PI / 2; g.children[1].position.set(0, 0.45, d / 2); return g; },
  desk(w, d) {
    return grp(box(w, 0.03, d, M.oakF, 0, 0.72), ...legs(w, d, 0.72, M.black, 0.03, 0.012), box(0.5, 0.3, 0.02, M.screen, 0, 0.9, -d / 2 + 0.12), box(0.08, 0.15, 0.05, M.black, 0, 0.75, -d / 2 + 0.12),
      cyl(0.22, 0.22, 0.06, M.charcoalFab, 0, 0.45, d / 2 + 0.2), rbox(0.42, 0.4, 0.05, 0.02, M.charcoalFab, 0, 0.5, d / 2 + 0.42), cyl(0.02, 0.02, 0.45, M.black, 0, 0, d / 2 + 0.2));
  },
  plant(w, d, o) {
    const r = w / 2, g = grp(cyl(r * 0.55, r * 0.42, 0.42, M[o.pot || 'pot']));
    for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 0.55 + rnd() * 0.75; g.add(sph(0.11 + rnd() * 0.08, i % 2 ? M.leaf : M.leaf2, Math.cos(a) * r * 0.45, h, Math.sin(a) * r * 0.45, 1.3, 0.7, 1.3)); }
    g.add(cyl(0.012, 0.012, 1.0, M.walnut, 0, 0.4, 0));
    return g;
  },
  lamp(w) { return grp(cyl(0.15, 0.15, 0.02, M.black), cyl(0.01, 0.01, 1.4, M.black, 0, 0.02), cyl(0.15, 0.21, 0.3, M.lampShade, 0, 1.35)); },
  shelf(w, d) { const g = grp(box(w, 1.8, d, M.oakF)); for (let i = 0; i < 4; i++) { g.add(box(w - 0.04, 0.2, d - 0.08, [M.book1, M.book2, M.book3][i % 3], 0, 0.1 + i * 0.42, 0.02)); } return g; },
  bench(w, d) { return grp(box(w, 0.06, d, M.oakF, 0, 0.42), ...legs(w, d, 0.42, M.black, 0.04, 0.015), rbox(w * 0.7, 0.08, d - 0.05, 0.03, M.sand, 0, 0.48), box(0.6, 0.9, 0.02, M.mirror, 0, 1.2, -d / 2 + 0.01)); },
  art(w, d, o) { // framed print on a wall; back at -z, hung at 1.35 m
    const h = o.h || w * 0.7, g = grp(box(w, h, 0.03, M.black, 0, o.y || 1.3, -d / 2 + 0.015), box(w - 0.06, h - 0.06, 0.01, M.offwhite, 0, (o.y || 1.3) + 0.03, -d / 2 + 0.03));
    g.add(box(w * 0.5, h * 0.45, 0.005, M[o.m || 'terracotta'], -w * 0.08, (o.y || 1.3) + h * 0.3, -d / 2 + 0.036), box(w * 0.3, h * 0.25, 0.005, M.sage, w * 0.15, (o.y || 1.3) + h * 0.15, -d / 2 + 0.037));
    return g;
  },
  pendant(w, d, o) { const y = o.y || 1.55; return grp(cyl(0.004, 0.004, 2.4 - y, M.black, 0, y + 0.2), cyl(0.06, 0.2, 0.2, M.black, 0, y), cyl(0.18, 0.18, 0.005, M.lampShade, 0, y + 0.002)); },
  balconyset(w, d) {
    const g = grp(cyl(0.25, 0.25, 0.02, M.oakF, 0, 0.6), cyl(0.015, 0.015, 0.6, M.black), cyl(0.05, 0.04, 0.1, M.potT, 0, 0.62), sph(0.07, M.leaf, 0, 0.75, 0));
    for (const x of [-0.45, 0.45]) g.add(rbox(0.38, 0.06, 0.38, 0.03, M.boucle, x, 0.4), ...legs(0.38, 0.38, 0.4, M.black, 0.03, 0.01).map((l) => (l.position.x += x, l)));
    return g;
  },
};

// ---------------------------------------------------------------- build scene
function floorMesh(poly, mat, y = 0.0) {
  const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, uv = [];
  for (let i = 0; i < pos.count; i++) uv.push(pos.getX(i) / 4, pos.getZ(i) / 4);
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, mat); m.position.y = y; return m;
}

function wallPieces(w) {
  const d = [w.b[0] - w.a[0], w.b[1] - w.a[1]], L = Math.hypot(...d);
  const out = []; let s = -w.ea;
  for (const o of w.ops) { if (o.s0 > s + 1e-3) out.push([s, o.s0]); s = Math.max(s, o.s1); }
  if (L + w.eb > s + 1e-3) out.push([s, L + w.eb]);
  return out;
}

function build(model, opt) {
  const scene = new THREE.Scene();
  const H = model.H;
  const capMat = [M.wall, M.wall, M.cap, M.wall, M.wall, M.wall];
  const root = new THREE.Group(); scene.add(root);
  // slab under everything
  // slab: room polygons extruded down + walls reach below floor + thresholds under openings
  for (const r of model.rooms) {
    const sh = new THREE.Shape(r.p.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -0.122, 0);
    root.add(new THREE.Mesh(g, M.slab));
  }
  const floorMat = { living: M.oak, bed: M.oak, kitchen: M.oak, hall: M.hallFloor, bath: M.bathFloor, wc: M.bathFloor, balcony: M.balcony, storage: M.hallFloor };
  for (const r of model.rooms) root.add(floorMesh(r.p, (r.floor && M[r.floor]) || floorMat[r.k] || M.oak, 0.002));
  for (const w of model.walls) {
    const d = [w.b[0] - w.a[0], w.b[1] - w.a[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L], ang = Math.atan2(u[1], u[0]);
    const piece = (s0, s1, y0, y1, mat = capMat) => {
      const len = s1 - s0, c = (s0 + s1) / 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, y1 - y0, w.t), mat);
      m.position.set(w.a[0] + u[0] * c, (y0 + y1) / 2, w.a[1] + u[1] * c); m.rotation.y = -ang; root.add(m); return m;
    };
    for (const [s0, s1] of wallPieces(w)) piece(s0, s1, -0.12, H);
    for (const o of w.ops) piece(o.s0, o.s1, -0.12, 0.003, [M.slab, M.slab, o.t === 'entry' || o.t === 'bdoor' || o.t === 'fwin' ? M.graphite : M.oakF, M.slab, M.slab, M.slab]);
    for (const o of w.ops) {
      const wd = o.s1 - o.s0, c = (o.s0 + o.s1) / 2, cx = w.a[0] + u[0] * c, cz = w.a[1] + u[1] * c;
      const head = o.t === 'win' || o.t === 'fwin' ? 2.25 : o.t === 'open' ? 2.15 : 2.1;
      if (head < H) piece(o.s0, o.s1, head, H);
      if (o.t === 'win') piece(o.s0, o.s1, 0, 0.85, [M.wall, M.wall, M.frame, M.wall, M.wall, M.wall]);
      if (o.t === 'win' || o.t === 'fwin' || o.t === 'bdoor') {
        const y0 = o.t === 'win' ? 0.85 : 0, hh = head - y0;
        const gl = new THREE.Group(); gl.position.set(cx, y0, cz); gl.rotation.y = -ang; root.add(gl);
        gl.add(box(wd, hh, 0.02, M.glass, 0, 0, 0));
        for (const yy of [0, hh - 0.05]) gl.add(box(wd, 0.05, 0.07, M.frame, 0, yy, 0));
        const nm = Math.max(1, Math.round(wd / 0.75));
        for (let i = 0; i <= nm; i++) gl.add(box(0.05, hh, 0.07, M.frame, -wd / 2 + (i * wd) / nm, 0, 0));
        // sheer curtains on the room side for windows of living rooms
        if (o.curtain) {
          const side = o.curtain;
          for (const sx of [-1, 1]) { const c = box(0.35, 2.4, 0.08, M.curtain, sx * (wd / 2 + 0.05), 0.05 - y0, side * (w.t / 2 + 0.08)); gl.add(c); }
          gl.add(box(wd + 0.9, 0.03, 0.03, M.black, 0, 2.5 - y0, side * (w.t / 2 + 0.08)));
        }
      }
      if (o.t === 'door' || o.t === 'entry' || o.t === 'bdoor') {
        const hs = o.h ? o.s1 : o.s0, sd = o.sd || 1;
        const n = [-u[1], u[0]];
        const hp = [w.a[0] + u[0] * hs + n[0] * sd * w.t / 2, w.a[1] + u[1] * hs + n[1] * sd * w.t / 2];
        const lw = wd - 0.04, open = (o.open ?? 70) * Math.PI / 180;
        const pivot = new THREE.Group(); pivot.position.set(hp[0], 0, hp[1]);
        // leaf direction: from hinge toward free end, rotated toward n*sd by `open`
        const dirFree = o.h ? -1 : 1;
        const base = Math.atan2(u[1] * dirFree, u[0] * dirFree);
        const target = Math.atan2(n[1] * sd, n[0] * sd);
        let delta = target - base; while (delta > Math.PI) delta -= 2 * Math.PI; while (delta < -Math.PI) delta += 2 * Math.PI;
        const a = base + Math.sign(delta) * open;
        pivot.rotation.y = -a;
        const leaf = o.t === 'bdoor' ? grp(box(lw, 2.05, 0.04, M.frame, lw / 2, 0, 0), box(lw - 0.1, 1.9, 0.02, M.glass, lw / 2, 0.08, 0)) : grp(box(lw, 2.05, 0.04, o.t === 'entry' ? M.entry : M.doorLeaf, lw / 2, 0, 0), box(0.12, 0.02, 0.05, M.black, lw - 0.08, 1.0, 0));
        pivot.add(leaf); root.add(pivot);
      }
    }
  }
  for (const f of model.furn) {
    const make = F[f.f]; if (!make) continue;
    const o = make(f.w, f.d, f); o.position.set(f.x, f.y0 || 0, f.y); o.rotation.y = -f.r * Math.PI / 180; root.add(o);
  }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material === M.glass || o.material === M.curtain) o.castShadow = false; } });
  return scene;
}

// ---------------------------------------------------------------- camera fit
function fitCamera(cam, model, az, el, fill) {
  const c = new THREE.Vector3(model.W / 2, 0.6, model.D / 2);
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const pts = []; for (const x of [0, model.W]) for (const y of [0, model.H]) for (const z of [0, model.D]) pts.push(new THREE.Vector3(x, y, z));
  let dist = Math.max(model.W, model.D) * 3;
  for (let it = 0; it < 6; it++) {
    cam.position.copy(c).addScaledVector(dir, dist); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) { const q = p.clone().project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    const span = Math.max(x1 - x0, (y1 - y0)) / 2;
    // shift target so the projected box is centred
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const k = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    c.addScaledVector(right, ((x0 + x1) / 2) * k).addScaledVector(up, ((y0 + y1) / 2) * k);
    dist *= span / fill;
  }
  cam.position.copy(c).addScaledVector(dir, dist); cam.lookAt(c); cam.updateMatrixWorld();
}

// ---------------------------------------------------------------- accumulation render
window.render = async (model, opt = {}) => {
  mats();
  const S = opt.size || 1400, N = opt.samples || 64;
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(S, S); renderer.setPixelRatio(1); document.body.appendChild(renderer.domElement);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = opt.exposure || 1.0;
  const scene = build(model, opt);
  const cam = new THREE.PerspectiveCamera(opt.fov || 24, 1, 0.1, 200);
  fitCamera(cam, model, (opt.az ?? -24) * Math.PI / 180, (opt.el ?? 63) * Math.PI / 180, opt.fill || 0.94);

  const amb = new THREE.HemisphereLight('#FFF7EC', '#B8AE9F', opt.amb ?? 0.18); scene.add(amb);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = opt.env ?? 0.2;
  const sky = new THREE.DirectionalLight('#F4F6FF', 1); const sun = new THREE.DirectionalLight('#FFE9CF', 1);
  const ctr = new THREE.Vector3(model.W / 2, 0, model.D / 2), R = Math.hypot(model.W, model.D);
  for (const L of [sky, sun]) {
    L.castShadow = true; L.shadow.mapSize.set(4096, 4096); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.015; L.shadow.radius = 2;
    const sc = L.shadow.camera; sc.left = sc.bottom = -R * 0.75; sc.right = sc.top = R * 0.75; sc.near = 0.5; sc.far = R * 4;
    L.target.position.copy(ctr); scene.add(L, L.target);
  }
  const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace };
  const frame = new THREE.WebGLRenderTarget(S, S, { ...rtOpts, samples: 4 });
  const accum = new THREE.WebGLRenderTarget(S, S, rtOpts);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const addMat = new THREE.ShaderMaterial({
    uniforms: { t: { value: frame.texture }, k: { value: 1 / N } }, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor = texture2D(t,v)*k; }',
  });
  const outMat = new THREE.ShaderMaterial({
    uniforms: { t: { value: accum.texture } }, toneMapped: true,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ vec4 c = texture2D(t,v); gl_FragColor = vec4(c.a>0.0001 ? c.rgb/c.a : vec3(0.), c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb *= gl_FragColor.a; }',
  });
  outMat.premultipliedAlpha = true;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addMat); const qs = new THREE.Scene(); qs.add(quad);
  renderer.setRenderTarget(accum); renderer.setClearColor(0x000000, 0); renderer.clear();
  const sunAz = (opt.sunAz ?? -40) * Math.PI / 180, sunEl = (opt.sunEl ?? 70) * Math.PI / 180;
  for (let i = 0; i < N; i++) {
    // cosine-weighted direction in the upper hemisphere (stratified)
    const u1 = (i + rnd()) / N, u2 = rnd(), r = Math.sqrt(u1) * (opt.skyCone ?? 0.62), ph = 2 * Math.PI * u2;
    const dSky = new THREE.Vector3(r * Math.cos(ph), Math.sqrt(1 - r * r), r * Math.sin(ph));
    sky.position.copy(ctr).addScaledVector(dSky, R * 2); sky.intensity = opt.sky ?? 2.9;
    const j = 0.05;
    const dSun = new THREE.Vector3(Math.sin(sunAz) * Math.cos(sunEl) + (rnd() - 0.5) * j, Math.sin(sunEl), Math.cos(sunAz) * Math.cos(sunEl) + (rnd() - 0.5) * j).normalize();
    sun.position.copy(ctr).addScaledVector(dSun, R * 2); sun.intensity = opt.sun ?? 1.5;
    cam.setViewOffset(S, S, rnd() - 0.5, rnd() - 0.5, S, S);
    renderer.setRenderTarget(frame); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    quad.material = addMat; renderer.setRenderTarget(accum); renderer.autoClear = false; renderer.render(qs, quadCam); renderer.autoClear = true;
    if (i % 8 === 7) await new Promise((r2) => setTimeout(r2, 0));
  }
  quad.material = outMat; renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(qs, quadCam);
  return renderer.domElement.toDataURL('image/png');
};
window.ready = true;
