// Shared geometry for apartment plan models.
// A model is traced in pixels of the original plan image (`scale` = px per metre)
// and normalised here to metres with the origin at the top-left of the plan.
// Plan axes: x → right, y → down. In 3D: x → x, y → z.

export const FURN = {
  // default footprints in metres: [width (x), depth (y)]
  bed2: [1.7, 2.1], bed1: [1.0, 2.05], nightstand: [0.45, 0.4], wardrobe: [1.6, 0.6], sofa: [2.2, 0.95],
  armchair: [0.8, 0.8], coffee: [0.8, 0.8], tvunit: [1.8, 0.42], rug: [2.0, 1.4], dining: [1.2, 0.8],
  kitchen: [2.4, 0.62], fridge: [0.62, 0.66], bath: [1.7, 0.75], shower: [0.9, 0.9], toilet: [0.38, 0.62],
  vanity: [0.6, 0.46], washer: [0.6, 0.58], desk: [1.2, 0.6], plant: [0.45, 0.45], shelf: [0.8, 0.35],
  bench: [1.0, 0.4], hallwardrobe: [1.2, 0.45], lamp: [0.4, 0.4], balconyset: [0.9, 0.6], island: [1.4, 0.6],
  bar: [1.2, 0.45], dresser: [1.0, 0.45], art: [0.8, 0.1], pendant: [0.4, 0.4],
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);

export function normalize(m) {
  const k = 1 / m.scale;
  const xs = m.walls.flatMap((w) => [w[0], w[2]]), ys = m.walls.flatMap((w) => [w[1], w[3]]);
  const pad = Math.max(...m.walls.map((w) => w[4])) / 2;
  const ox = Math.min(...xs) - pad, oy = Math.min(...ys) - pad;
  const P = (x, y) => [+((x - ox) * k).toFixed(4), +((y - oy) * k).toFixed(4)];
  const walls = m.walls.map(([x1, y1, x2, y2, t, ea, eb], i) => {
    const a = P(x1, y1), b = P(x2, y2), T = t * k;
    return { i, a, b, t: T, ea: ea == null ? T / 2 : ea * k, eb: eb == null ? T / 2 : eb * k, ops: [], ext: t >= 12 };
  });
  for (const o of m.open || []) {
    const p1 = P(o.p[0], o.p[1]), p2 = P(o.p[2], o.p[3]), mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    let best = null;
    for (const w of walls) {
      const d = sub(w.b, w.a), L = len(d), u = [d[0] / L, d[1] / L];
      const s = dot(sub(mid, w.a), u);
      if (s < -0.05 || s > L + 0.05) continue;
      const perp = Math.abs((mid[0] - w.a[0]) * u[1] - (mid[1] - w.a[1]) * u[0]);
      const dirOk = Math.abs(dot(u, (() => { const e = sub(p2, p1), l = len(e); return [e[0] / l, e[1] / l]; })())) > 0.9;
      if (!dirOk) continue;
      if (!best || perp < best.perp) best = { w, perp, u, L };
    }
    if (!best) throw new Error(`${m.slug}: opening ${JSON.stringify(o)} has no wall`);
    const { w, u } = best;
    let s0 = dot(sub(p1, w.a), u), s1 = dot(sub(p2, w.a), u);
    if (s0 > s1) [s0, s1] = [s1, s0];
    w.ops.push({ ...o, s0, s1 });
  }
  for (const w of walls) w.ops.sort((p, q) => p.s0 - q.s0);
  const rooms = (m.rooms || []).map((r) => ({ ...r, p: r.p.map(([x, y]) => P(x, y)), l: r.l ? P(...r.l) : null }));
  const furn = (m.furn || []).map((f) => {
    const [x, y] = P(f.x, f.y);
    const [dw, dd] = FURN[f.f] || [1, 1];
    return { ...f, x, y, w: f.w ? f.w * (f.px ? k : 1) : dw, d: f.d ? f.d * (f.px ? k : 1) : dd, r: f.r || 0 };
  });
  const all = walls.flatMap((w) => [w.a, w.b]);
  const W = Math.max(...all.map((p) => p[0])) + pad * k, Hh = Math.max(...all.map((p) => p[1])) + pad * k;
  return { slug: m.slug, H: m.H || 2.4, walls, rooms, furn, W: +W.toFixed(3), D: +Hh.toFixed(3) };
}

// Solid pieces of a wall between openings: [{s0,s1}] along its axis, ends extended.
export function wallPieces(w) {
  const L = len(sub(w.b, w.a));
  const out = []; let s = -w.ea;
  for (const o of w.ops) { if (o.s0 > s + 1e-3) out.push({ s0: s, s1: o.s0 }); s = Math.max(s, o.s1); }
  if (L + w.eb > s + 1e-3) out.push({ s0: s, s1: L + w.eb });
  return out;
}
export function wallFrame(w) {
  const d = sub(w.b, w.a), L = len(d), u = [d[0] / L, d[1] / L], n = [-u[1], u[0]];
  return { L, u, n, at: (s, off = 0) => [w.a[0] + u[0] * s + n[0] * off, w.a[1] + u[1] * s + n[1] * off] };
}

// ------------------------------------------------------------------ 2D SVG (unified style)
const FLOOR = { living: '#E6DED1', bed: '#E6DED1', kitchen: '#E2DDD3', hall: '#E9E5DD', bath: '#DADDDD', wc: '#DADDDD', balcony: '#E1DFDA', storage: '#E4E1DA' };
const f2 = (v) => +v.toFixed(3);
const pts = (a) => a.map((p) => p.map(f2).join(',')).join(' ');

function furn2d(f) {
  const { w, d } = f, hw = w / 2, hd = d / 2;
  const R = (x, y, ww, dd, rx = 0.03, cls = '') => `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(ww)}" height="${f2(dd)}" rx="${rx}"${cls ? ` class="${cls}"` : ''}/>`;
  const C = (x, y, r, cls = '') => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}"${cls ? ` class="${cls}"` : ''}/>`;
  const L = (x1, y1, x2, y2) => `<path d="M${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}" class="ln"/>`;
  let g = '';
  switch (f.f) {
    case 'bed2': case 'bed1': {
      g = R(-hw, -hd, w, d, 0.05) + R(-hw + 0.04, -hd, w - 0.08, 0.1, 0.03, 'dk');
      const n = f.f === 'bed2' ? 2 : 1, pw = (w - 0.2 - (n - 1) * 0.08) / n;
      for (let i = 0; i < n; i++) g += R(-hw + 0.1 + i * (pw + 0.08), -hd + 0.16, pw, 0.36, 0.08);
      g += R(-hw + 0.02, -hd + 0.72, w - 0.04, d - 0.74, 0.04, 'ac') + L(-hw + 0.02, -hd + 0.86, hw - 0.02, -hd + 0.86);
      break;
    }
    case 'sofa': g = R(-hw, -hd, w, d, 0.08) + R(-hw, -hd, w, 0.22, 0.06) + R(-hw, -hd, 0.18, d, 0.06) + R(hw - 0.18, -hd, 0.18, d, 0.06) + L(0, -hd + 0.22, 0, hd); break;
    case 'armchair': g = R(-hw, -hd, w, d, 0.1) + R(-hw + 0.14, -hd + 0.2, w - 0.28, d - 0.24, 0.06); break;
    case 'coffee': g = C(0, 0, Math.min(hw, hd)); break;
    case 'dining': {
      g = R(-hw, -hd, w, d, 0.04);
      const n = Math.max(1, Math.round(w / 0.6));
      for (let i = 0; i < n; i++) { const x = -hw + (i + 0.5) * (w / n); g = R(x - 0.21, -hd - 0.36, 0.42, 0.4, 0.06) + R(x - 0.21, hd - 0.04, 0.42, 0.4, 0.06) + g; }
      break;
    }
    case 'kitchen': {
      g = R(-hw, -hd, w, d, 0.01);
      for (let x = -hw + 0.6; x < hw - 0.05; x += 0.6) g += L(x, -hd, x, hd);
      if (f.sink != null) g += R(-hw + f.sink - 0.25, -hd + 0.1, 0.5, 0.38, 0.05, 'lt');
      if (f.hob != null) for (const [dx, dy] of [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.12], [0.14, 0.12]]) g += C(-hw + f.hob + dx, dy + 0.02, 0.085);
      break;
    }
    case 'fridge': g = R(-hw, -hd, w, d, 0.02) + L(-hw, hd - 0.06, hw, hd - 0.06); break;
    case 'bath': g = R(-hw, -hd, w, d, 0.08) + R(-hw + 0.08, -hd + 0.08, w - 0.16, d - 0.16, 0.25, 'lt'); break;
    case 'shower': g = R(-hw, -hd, w, d, 0.02) + L(-hw, -hd, hw, hd) + L(hw, -hd, -hw, hd); break;
    case 'toilet': g = R(-0.19, -hd, 0.38, 0.18, 0.03) + `<ellipse cx="0" cy="${f2(-hd + 0.4)}" rx="0.18" ry="0.23"/>`; break;
    case 'vanity': g = R(-hw, -hd, w, d, 0.03) + `<ellipse cx="0" cy="0.02" rx="${f2(hw - 0.1)}" ry="${f2(hd - 0.12)}" class="lt"/>`; break;
    case 'washer': g = R(-hw, -hd, w, d, 0.03) + C(0, 0.04, 0.2, 'lt'); break;
    case 'wardrobe': case 'hallwardrobe': case 'dresser': {
      g = R(-hw, -hd, w, d, 0.01);
      if (f.f !== 'dresser') g += L(-hw, -hd, hw, hd) + L(hw, -hd, -hw, hd);
      break;
    }
    case 'tvunit': case 'shelf': case 'bench': case 'bar': case 'island': g = R(-hw, -hd, w, d, 0.02); break;
    case 'desk': g = R(-hw, -hd, w, d, 0.02) + C(0, hd + 0.18, 0.2); break;
    case 'rug': g = R(-hw, -hd, w, d, 0.04, 'rug'); break;
    case 'art': case 'pendant': return '';
    case 'plant': g = C(0, 0, hw * 0.55) + C(0, 0, hw, 'lf'); break;
    case 'lamp': g = C(0, 0, hw * 0.8) + C(0, 0, 0.04, 'dk'); break;
    case 'balconyset': g = C(0, 0, 0.26) + C(-0.45, 0, 0.2) + C(0.45, 0, 0.2); break;
    default: g = R(-hw, -hd, w, d);
  }
  return `<g transform="translate(${f2(f.x)} ${f2(f.y)}) rotate(${f.r})">${g}</g>`;
}

export function toSVG(M, labels) {
  // bounds: walls + door swings
  const B = M.walls.flatMap((w) => [w.a, w.b]);
  for (const w of M.walls) { const F = wallFrame(w); for (const o of w.ops) if (o.t === 'door' || o.t === 'entry' || o.t === 'bdoor') { const hs = o.h ? o.s1 : o.s0; const h = F.at(hs, (o.sd || 1) * w.t / 2); B.push([h[0] + F.n[0] * (o.sd || 1) * (o.s1 - o.s0), h[1] + F.n[1] * (o.sd || 1) * (o.s1 - o.s0)]); } }
  const pad = 0.3, x0 = Math.min(...B.map((p) => p[0])) - pad, y0 = Math.min(...B.map((p) => p[1])) - pad;
  const W = Math.max(...B.map((p) => p[0])) + pad - x0, D = Math.max(...B.map((p) => p[1])) + pad - y0;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(x0)} ${f2(y0)} ${f2(W)} ${f2(D)}" class="plan2d" role="img" aria-label="${labels.aria}">`;
  s += `<g class="fl">${M.rooms.map((r) => `<polygon points="${pts(r.p)}" fill="${FLOOR[r.k] || '#E6E1D8'}"/>`).join('')}</g>`;
  s += `<g class="fu">${M.furn.filter((f) => f.f === 'rug').map(furn2d).join('')}${M.furn.filter((f) => f.f !== 'rug').map(furn2d).join('')}</g>`;
  // doors & windows
  let ow = '';
  for (const w of M.walls) {
    const F = wallFrame(w);
    for (const o of w.ops) {
      const a = F.at(o.s0), b = F.at(o.s1), wd = o.s1 - o.s0;
      if (o.t === 'win' || o.t === 'fwin' || o.t === 'bdoor') {
        const q = (s, off) => F.at(s, off);
        ow += `<polygon class="win" points="${pts([q(o.s0, -w.t / 2), q(o.s1, -w.t / 2), q(o.s1, w.t / 2), q(o.s0, w.t / 2)])}"/>`;
        ow += `<path class="wl" d="M${pts([q(o.s0, -w.t / 6)])}L${pts([q(o.s1, -w.t / 6)])}M${pts([q(o.s0, w.t / 6)])}L${pts([q(o.s1, w.t / 6)])}"/>`;
      }
      if (o.t === 'door' || o.t === 'entry' || o.t === 'bdoor') {
        const hs = o.h ? o.s1 : o.s0, fs = o.h ? o.s0 : o.s1, side = o.sd || 1;
        const off = side * w.t / 2, hinge = F.at(hs, off), free = F.at(fs, off);
        const open = [hinge[0] + F.n[0] * side * wd, hinge[1] + F.n[1] * side * wd];
        const v1 = [open[0] - hinge[0], open[1] - hinge[1]], v2 = [free[0] - hinge[0], free[1] - hinge[1]];
        const sweep = v1[0] * v2[1] - v1[1] * v2[0] > 0 ? 1 : 0;
        ow += `<path class="${o.t === 'entry' ? 'dr en' : 'dr'}" d="M${pts([hinge])}L${pts([open])}A${f2(wd)} ${f2(wd)} 0 0 ${sweep} ${pts([free])}"/>`;
      }
    }
  }
  // walls
  let wl = '';
  for (const w of M.walls) {
    const F = wallFrame(w);
    for (const p of wallPieces(w)) wl += `<polygon points="${pts([F.at(p.s0, -w.t / 2), F.at(p.s1, -w.t / 2), F.at(p.s1, w.t / 2), F.at(p.s0, w.t / 2)])}"/>`;
  }
  s += `<g class="op">${ow}</g><g class="wa">${wl}</g>`;
  // room highlight layer (driven by the room list on the apartment page)
  const ea = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  s += `<g class="hl">${M.rooms.filter((r) => r.n).map((r) => `<polygon data-room="${ea(r.n)}" points="${pts(r.p)}"/>`).join('')}</g>`;
  // label size follows the plan size so it stays legible in a card
  const fs = Math.min(0.5, Math.max(0.27, Math.max(W, D) / 30));
  s += `<g class="plb" style="font-size:${f2(fs)}px">${M.rooms.filter((r) => r.l && labels.rooms[r.n]).map((r) => {
    const L = labels.rooms[r.n];
    const xs = r.p.map((p) => p[0]), rw = Math.max(...xs) - Math.min(...xs);
    if (L.a.length * fs * 0.55 > rw * 1.02) return '';
    const name = L.t && L.t.length * fs * 0.5 * 0.62 < rw ? `<tspan class="lb-n" x="${f2(r.l[0])}" dy="${f2(fs * 1.05)}">${L.t}</tspan>` : '';
    return `<text data-room="${ea(r.n)}" x="${f2(r.l[0])}" y="${f2(r.l[1])}"><tspan class="lb-a" x="${f2(r.l[0])}">${L.a}</tspan>${name}</text>`;
  }).join('')}</g>`;
  // hover labels: name + area per room, shown only while the room is highlighted
  const hs = Math.max(W / 34, D / 24.5); // ~same on-screen size in the apartment-page plan box
  s += `<g class="hlb" style="font-size:${f2(hs)}px">${M.rooms.filter((r) => r.n && labels.rooms[r.n]).map((r) => {
    const L = labels.rooms[r.n], xs = r.p.map((q) => q[0]), ys = r.p.map((q) => q[1]);
    const c = r.l ? [r.l[0], r.l[1] + hs * 0.1] : [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    // fit the label into the room: centre it across the room, pick full or short name,
    // turn it vertical in narrow tall rooms, shrink only as a last resort
    const seg = (pos, k) => { // free segment along axis (1-k) through the line coord pos on axis k, containing c
      const X = [];
      r.p.forEach((a, i) => { const b = r.p[(i + 1) % r.p.length]; if ((a[k] <= pos) !== (b[k] <= pos)) X.push(a[1 - k] + (pos - a[k]) / (b[k] - a[k]) * (b[1 - k] - a[1 - k])); });
      X.sort((u, v) => u - v);
      for (let i = 0; i + 1 < X.length; i += 2) if (X[i] <= c[1 - k] + 1e-6 && c[1 - k] <= X[i + 1] + 1e-6) return [X[i], X[i + 1]];
      const v = k ? xs : ys; return [Math.min(...v), Math.max(...v)];
    };
    const both = (pos, k) => { const a = seg(pos - hs * 0.5, k), b = seg(pos + hs * 0.5, k); return [Math.max(a[0], b[0]), Math.min(a[1], b[1])]; };
    const H = both(c[1], 1); c[0] = (H[0] + H[1]) / 2;
    const V = both(c[0], 0);
    const tw = (t, em, k) => t.length * em * k * hs;
    const aw = tw(L.a, 1, 0.56);
    const fit = (avail) => {
      const nm = [r.n, L.t].find((t) => t && Math.max(aw, tw(t, 0.6, 0.72)) <= avail) || L.t || r.n;
      return { nm, k: Math.min(1, avail / Math.max(aw, tw(nm, 0.6, 0.72))) };
    };
    const h = fit(H[1] - H[0] - 0.12), v = fit(V[1] - V[0] - 0.12);
    const vert = h.k < 0.85 && v.k > h.k + 0.15;
    const { nm, k } = vert ? v : h;
    if (vert) c[1] = (V[0] + V[1]) / 2;
    const tf = `translate(${f2(c[0])} ${f2(c[1])})${vert ? ' rotate(-90)' : ''}${k < 0.99 ? ` scale(${f2(Math.max(0.65, k))})` : ''}`;
    return `<g transform="${tf}"><g data-room="${ea(r.n)}"><text y="${f2(-hs * 0.12)}" class="hlb-a">${L.a}</text><text y="${f2(hs * 0.78)}" class="hlb-n">${ea(nm)}</text></g></g>`;
  }).join('')}</g>`;
  return s + '</svg>';
}
