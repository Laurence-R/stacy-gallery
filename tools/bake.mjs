// node tools/bake.mjs [samples]  →  img/light.webp + lightmap.js. Run again after changing layout.js.
import { writeFileSync } from 'fs';
import { execFileSync } from 'child_process';
import * as THREE from '../lib/three.module.js';
import { surfaces, boxes, shade, spots, glow, studio, panels, hang, notice } from '../layout.js';
import { model } from '../studio.js';
const spp = process.argv[2] || '256', T = '/tmp/w/', out = [], len = a => Math.hypot(...a);
const maps = surfaces.map(s => ({ nu: Math.max(2, Math.round(len(s.u) * s.res)), nv: Math.max(2, Math.round(len(s.v) * s.res)) }));
surfaces.forEach((s, i) => {
  out.push(['S', ...s.o, ...s.u, ...s.v, maps[i].nu, maps[i].nv].join(' '));
  if (s.kind === 'box') return;
  const U = len(s.u), V = len(s.v), P = (a, b) => s.o.map((q, k) => q + s.u[k] * a / U + s.v[k] * b / V);
  // split walls around their openings, exactly as the page does
  let parts = [[0, U, 0, V]], x = 0; if (s.cut.length) { parts = []; for (const [a, b, h] of [...s.cut].sort((p, q) => p[0] - q[0])) { parts.push([x, a, 0, V], [a, b, h, V]); x = b; } parts.push([x, U, 0, V]); }
  for (const [a, b, c, d] of parts) { const p = P(a, c), q = P(b, d), ax = [0, 1, 2].find(k => Math.abs(p[k] - q[k]) < 1e-6), b1 = (ax + 1) % 3, c1 = (ax + 2) % 3; out.push(['R', ax, p[ax], Math.min(p[b1], q[b1]), Math.max(p[b1], q[b1]), Math.min(p[c1], q[c1]), Math.max(p[c1], q[c1]), ...s.c].join(' ')); }
});
const B = (lo, hi, c) => out.push(['B', ...[0, 1, 2].flatMap(k => [Math.min(lo[k], hi[k]), Math.max(lo[k], hi[k])]), ...c].join(' '));
for (const b of boxes) B([b.x[0], b.y[0], b.z[0]], [b.x[1], b.y[1], b.z[1]], b.c);
for (const [k, w] of Object.entries(hang)) {
  const side = [w.n[2], 0, -w.n[0]], c = k === 'glow' ? [.12, .05, .05] : [.6, .58, .56];
  const slab = (cx, cy, ww, hh, d0, d1) => { const e = (s, y, d) => w.p.map((q, i) => q + side[i] * (cx + s * ww / 2) + (i === 1 ? cy + y * hh / 2 : 0) + w.n[i] * d); B(e(-1, -1, d0), e(1, 1, d1), c); };
  if (w.shape === 'disc') for (let i = 0; i < 48; i++) { const y = -1 + (i + .5) / 24; slab(0, y * w.h / 2, w.w * Math.sqrt(1 - y * y), w.h / 48, .012, w.d); }
  else slab(0, 0, w.w, w.h, .012, w.d + .012);
  if (w.board) slab(w.board.x * w.w, w.board.y * w.h, w.board.w * w.w, w.board.h * w.h, .02, .02 + w.board.d);
}
for (let k = 0; k < 25; k++) { const t = ((k + .5) / 25 - .5) * notice.w, x = notice.p[0] + notice.n[2] * t, z = notice.p[1] - notice.n[0] * t; B([x - .015, notice.y - notice.h / 2, z - .015], [x + .015, notice.y + notice.h / 2, z + .015], [.05, .05, .05]); }
for (const b of shade) out.push(['G', b.x, b.y, b.z, b.c].flat().join(' ')); // after every other box
const rad = Math.PI / 180;
for (const l of [...spots, ...glow]) { const d = l.to.map((q, i) => q - l.from[i]), n = len(d); out.push(['L', ...l.from, ...d.map(q => q / n), l.i, Math.cos(l.inner * rad), Math.cos(l.outer * rad), ...(l.warm ? [1.03, .985, .92] : [1.01, 1, .975]), l.small ? .03 : .12].join(' ')); }
for (const p of panels) out.push(['P', ...p.x, ...p.z, p.y, p.le].join(' '));
// the studio's furniture: the space it stands in is cut into small cubes, and the light is worked out for each point of its shapes
{
  const d = model(THREE), h = .0125, chunks = [], F = studio.floor, K = studio.counter, num = (A, ...v) => chunks.push(Buffer.from(new A(v).buffer));
  const grids = [[[F.x[0], F.y, F.z[0]], [F.x[1], 1.6, F.z[1]]], [[K.x[0], .08, K.z[0]], [K.x[1] + .1, 1.6, K.z[1]]]].map(([lo, hi]) => { const n = lo.map((v, k) => Math.ceil((hi[k] - v) / h)); return { lo, n, v: Buffer.alloc(n[0] * n[1] * n[2] * 4) }; });
  const at = i => [d.p[i * 3], d.p[i * 3 + 1], d.p[i * 3 + 2]], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let t = 0; t < d.solid.length; t += 3) {
    const i = d.solid[t]; if (d.flat[i]) continue; const [a, b, c] = [0, 1, 2].map(k => at(d.solid[t + k])), n = Math.ceil(Math.max(dist(a, b), dist(b, c), dist(c, a)) / (h * .5)) + 1, col = d.c.slice(i * 3, i * 3 + 3).map(v => Math.min(255, v * 255));
    for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) { const p = a.map((v, k) => v + (b[k] - v) * u / n + (c[k] - v) * w / n - d.n[i * 3 + k] * .002); for (const g of grids) { const q = p.map((v, k) => Math.floor((v - g.lo[k]) / h)); if (q.some((v, k) => v < 0 || v >= g.n[k])) continue; const o = ((q[2] * g.n[1] + q[1]) * g.n[0] + q[0]) * 4; g.v[o] = col[0]; g.v[o + 1] = col[1]; g.v[o + 2] = col[2]; g.v[o + 3] = 1; } }
  }
  num(Int32Array, grids.length); for (const g of grids) { num(Float32Array, ...g.lo, h); num(Int32Array, ...g.n); chunks.push(g.v); }
  const n = d.p.length / 3, pts = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pts[i * 6 + k] = d.p[i * 3 + k]; pts[i * 6 + 3 + k] = d.n[i * 3 + k]; }
  num(Int32Array, n); chunks.push(Buffer.from(pts.buffer)); writeFileSync(T + 'studio.bin', Buffer.concat(chunks)); writeFileSync(T + 'studio-tri.bin', Buffer.from(new Int32Array([...d.solid, ...d.clear]).buffer)); console.log(n, 'studio points');
}
writeFileSync(T + 'scene.txt', out.join('\n')); writeFileSync(T + 'maps.json', JSON.stringify(maps));
execFileSync('gcc', ['-O3', '-march=native', '-ffast-math', '-w', '-fopenmp', 'tools/bake.c', '-lm', '-o', T + 'bake'], { stdio: 'inherit' });
execFileSync(T + 'bake', [T + 'scene.txt', T + 'light.bin', spp, T + 'studio.bin'], { stdio: 'inherit' });
execFileSync('python3', ['tools/pack.py'], { stdio: 'inherit' });
