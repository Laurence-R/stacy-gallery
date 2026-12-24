// Floor plan of the exhibition, in metres. x: west to east, z: north (negative) to south, y: up.
// Used by the page and by tools/bake.mjs, which works out the light on every surface.
export const rooms = {
  lobby:  { x: [-5, 5],       z: [.4, 9],      h: 4.2 },
  hall:   { x: [-6, 6],       z: [-14, 0],     h: 4.8 },
  night:  { x: [-15.4, -6.4], z: [-14, -5.4],  h: 4.2 },
  artist: { x: [6.4, 14.4],   z: [-14, -5.4],  h: 4.2 }
};
// doorways: the short passage between two rooms. `along` is the axis you walk through it.
export const doors = [
  { x: [-4.4, -2.8], z: [0, .4],        h: 2.9, along: 'z', a: 'hall', b: 'lobby' },
  { x: [2.8, 4.4],   z: [0, .4],        h: 2.9, along: 'z', a: 'hall', b: 'lobby' },
  { x: [-6.4, -6],   z: [-10.6, -8.8],  h: 2.9, along: 'x', a: 'night', b: 'hall' },
  { x: [6, 6.4],     z: [-10.6, -8.8],  h: 2.9, along: 'x', a: 'hall', b: 'artist' }
];
export const AXIS = -9.7; // the sight line through both side doors

const WHITE = [.88, .877, .868], LACE = [.70, .70, .69], NIGHT = [.085, .066, .100], CONCRETE = [.50, .49, .47], NFLOOR = [.070, .060, .080], OAK = [.50, .335, .19], CEIL = [.84, .84, .83], BLACKP = [.050, .042, .060];
const wallColour = { lobby: { n: LACE, s: WHITE, e: WHITE, w: WHITE }, hall: WHITE, night: NIGHT, artist: WHITE };
const floorColour = { lobby: CONCRETE, hall: CONCRETE, night: NFLOOR, artist: CONCRETE };
const ceilColour = { lobby: CEIL, hall: CEIL, night: NIGHT, artist: CEIL };

// The ceilings are off. What is left is a breath of light, so that the corners keep their shape; nothing of it is seen as a lamp.
export const panels = [
  { x: [-4, 4], z: [-12, -2], y: 4.79, le: .05 }, { x: [-3, 3], z: [1.6, 8], y: 4.19, le: .05 },
  { x: [8.4, 12.4], z: [-12.2, -7.2], y: 4.19, le: .06 }, { x: [-13.4, -8.4], z: [-12.2, -7.2], y: 4.19, le: .35 }
];

// where each work hangs. n = the direction it faces
// Every work hangs at the same enlargement, so beside each other they are as large as in life. Lin wants them bigger than life; the labels give the real sizes.
export const SCALE = 2.45;
const real = (w, h) => ({ w: w * SCALE, h: h * SCALE }); // real size in metres
export const hang = {
  reach: { p: [0, 1.75, -14], n: [0, 0, 1], ...real(1.165, .91), d: .05, shape: 'canvas' },
  cover: { p: [-6, 1.65, -4.4], n: [1, 0, 0], ...real(.74, .74), d: .05, shape: 'disc' },
  // one work in two parts, side by side as in her photo; the gap is 7 cm at the same enlargement. The painted board is the 54 x 39 cm (its size here goes with the photographs, right to half a per cent); the metal plate is behind it
  petal: { of: 'summer', p: [6, 1.65, -4.886], n: [-1, 0, 0], w: 1.2, h: 1.588, d: .015, shape: 'panel', board: { w: .796, h: .828, x: -.008, y: -.015, d: .05 } },
  blind: { of: 'summer', p: [6, 1.65, -3.514], n: [-1, 0, 0], w: 1.2, h: 1.588, d: .015, shape: 'panel', board: { w: .796, h: .828, x: .0105, y: -.01, d: .05 } },
  glow:  { p: [0, 1.7, 0], n: [0, 0, -1], ...real(.605, .725), d: .06, shape: 'canvas' }, // on the back of the title wall
  portrait: { p: [14.4, 1.65, AXIS], n: [-1, 0, 0], w: 1.05, h: 1.278, d: .03, shape: 'print' }
};
// twelve beads, each on its own plinth, six either side of the aisle
export const plinthH = .98, plinthW = .34, beadR = .135;
const bx = [-8.2, -9.5, -10.7, -11.9, -13.1, -14.2], bz = [1.75, 3.0, 1.75, 3.0, 1.75, 3.0];
export const beadSpots = [...bx.map((x, i) => ({ x, z: AXIS - bz[i], f: 1 })), ...bx.map((x, i) => ({ x, z: AXIS + bz[i], f: -1 }))];
// a notice on a stand beside the door of the dark room; the room itself is open
export const notice = { p: [-5.2, -11.55], n: [.9, 0, .436], w: .74, h: .5, y: 1.2, half: .26 };

// Her studio as an exhibit, measured by eye from her video. y = underside and top of each table; stool and chair stand on the platform.
export const studio = {
  floor: { x: [8.95, 12.05], z: [-10.9, -8.5], y: .1 },
  table: { x: [10.2, 10.84], y: [.80, .83], z: [-10.15, -8.7] },
  side: { x: [10.0, 11.15], y: [.77, .80], z: [-10.72, -10.25] },
  stool: { p: [9.62, -9.62], r: Math.PI / 2 + .45 },
  chair: { p: [11.40, -9.38], r: -Math.PI / 2 - .12, rug: [11.32, -9.36, .62] },
  counter: { x: [6.4, 6.92], y: [.865, .9], z: [-8.45, -5.75] }
};
// the two swing-arm lamps on the table: clamp, elbow, shade, and the way the shade points. They are kept low, so the words on the walls stay in sight
export const lampHeads = [
  { base: [10.74, .83, -8.74], elbow: [10.98, 1.20, -8.62], head: [10.72, 1.33, -9.12], aim: [-.35, -1, -.42] },
  { base: [10.27, .83, -10.09], elbow: [10.0, 1.17, -10.26], head: [10.36, 1.29, -10.0], aim: [.25, -1, .5] }
];

const box = (x0, x1, y0, y1, z0, z1, c, o = {}) => ({ x: [x0, x1], y: [y0, y1], z: [z0, z1], c, ...o });
export const boxes = [
  ...beadSpots.map(b => box(b.x - plinthW / 2, b.x + plinthW / 2, 0, plinthH, b.z - plinthW / 2, b.z + plinthW / 2, BLACKP, { solid: 1 })),
  // bench in the hall
  box(-1.1, 1.1, .38, .45, -7.95, -7.5, OAK, { solid: 1 }), box(-.95, -.88, 0, .38, -7.9, -7.55, [.05, .05, .05]), box(.88, .95, 0, .38, -7.9, -7.55, [.05, .05, .05]),
  // the artist's room: a low platform with the grey wood floor of her studio, two tables on it, and the counter along the west wall (what stands on them: studio.js)
  box(...studio.floor.x, 0, studio.floor.y, ...studio.floor.z, [.43, .42, .415], { solid: 1, res: 36 }),
  box(...studio.table.x, ...studio.table.y, ...studio.table.z, [.76, .755, .74], { res: 56 }), box(...studio.side.x, ...studio.side.y, ...studio.side.z, [.74, .735, .72], { res: 56 }),
  box(6.4, studio.counter.x[1] - .09, 0, .08, ...studio.counter.z, [.05, .05, .05]), box(6.4, studio.counter.x[1] - .04, .08, studio.counter.y[0], ...studio.counter.z, [.16, .16, .16], { solid: 1 }), box(6.4, studio.counter.x[1], ...studio.counter.y, ...studio.counter.z, OAK, { res: 56 })
];

// her easel and stool, measured from the videos (models/easel.json, models/stool.json). r = the way they face, turned about y
export const props = {
  easel: { p: [13.3, -12.45], r: Math.atan2(-1, .36), half: .36, feet: [[-.27, .21], [.27, .21], [-.01, -.29], [.045, .14]] },
  stool: { p: [12.57, -11.95], r: .5, half: .2, feet: [[-.166, -.166], [.166, -.166], [-.166, .166], [.166, .166]] }
};
// what they look like to the light: strings of small blocks, only used for shadows by tools/bake.mjs
export const shade = [];
{
  const put = ({ p, r }) => { const c = Math.cos(r), s = Math.sin(r); return (x, y, z) => [p[0] + x * c + z * s, y, p[1] - x * s + z * c]; };
  const bar = (at, a, b, n, e, h) => { for (let k = 0; k < n; k++) { const t = (k + .5) / n, q = at(...a.map((v, i) => v + (b[i] - v) * t)); shade.push(box(q[0] - e, q[0] + e, Math.max(.001, q[1] - h), q[1] + h, q[2] - e, q[2] + e, [.2, .36, .32])); } };
  const E = put(props.easel), T = put(props.stool);
  for (const s of [-1, 1]) bar(E, [s * .27, 0, .21], [s * .118, 1.355, -.12], 14, .015, .048);
  bar(E, [-.01, 1.05, -.09], [-.01, 0, -.29], 10, .013, .053); bar(E, [.03, 1.1, -.03], [.045, 0, .14], 9, .008, .06);
  for (const [y, z, w] of [[1.045, -.05, .13], [.80, .01, .16], [.27, .14, .23]]) bar(E, [-w, y, z], [w, y, z], 9, .017, .012);
  for (let k = 0; k < 7; k++) { const x = (k - 3) / 3.5 * .143, w = Math.sqrt(.143 ** 2 - x * x), c = props.stool.p; shade.push(box(c[0] + x - .0205, c[0] + x + .0205, .463, .503, c[1] - w, c[1] + w, [.42, .24, .1])); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) bar(T, [a * .166, 0, b * .166], [a * .088, .463, b * .088], 6, .014, .039);
  for (const [y, w, along] of [[.155, .14, 0], [.287, .118, 1]]) for (const s of [-1, 1]) bar(T, along ? [-w, y, s * w] : [s * w, y, -w], along ? [w, y, s * w] : [s * w, y, w], 5, .015, .017);
}

// light on the works and on the wall texts: from, to, strength, cone (inner, outer half angle in degrees)
const wash = (p, n, y = 1.6, i = 13, out = 2.1, h = 4.5, inner = 9, outer = 38) => ({ from: [p[0] + n[0] * out, h, p[2] + n[2] * out], to: [p[0], y, p[2]], i, inner, outer });
export const titleLamp = [-.9, 4.05, 3.3]; // also decides which way the title letters throw their shadow
export const studioLamps = [{ from: [9.1, 4.0, -8.1], to: [10.55, .8, -9.65], i: 21, inner: 9, outer: 27 }, { from: [8.5, 4.0, -7.0], to: [6.5, .8, -7.1], i: 10, inner: 8, outer: 30 }];
export const glow = lampHeads.map(l => { const n = Math.hypot(...l.aim), at = k => l.head.map((v, i) => v + l.aim[i] / n * k); return { from: at(.09), to: at(1), i: .17, inner: 20, outer: 62, warm: 1, small: 1 }; }); // light from her own lamps: only for the bake
export const spots = [
  wash(hang.reach.p, hang.reach.n, 1.7, 29, 2.3, 4.5, 10, 36), wash(hang.cover.p, hang.cover.n, 1.6, 22, 2.1, 4.5, 8, 33), wash(hang.petal.p, hang.petal.n, 1.6, 17, 2.1, 4.5, 6, 27), wash(hang.blind.p, hang.blind.n, 1.6, 17, 2.1, 4.5, 6, 27),
  wash(hang.glow.p, hang.glow.n, 1.7, 27, 2.4, 4.5, 9, 32), { from: [-3.4, 4.5, -10.5], to: [-5.2, 1.1, -11.55], i: 9, inner: 4, outer: 13 },
  ...beadSpots.map(b => ({ from: [b.x, 4.1, b.z + b.f * .5], to: [b.x, plinthH, b.z], i: 26, inner: 5, outer: 11, warm: 1 })),
  { from: titleLamp, to: [-.9, 1.95, .4], i: 34, inner: 14, outer: 50 },
  wash([-5, 0, 3.7], [1, 0, 0], 1.6, 14, 2.0, 4.0, 10, 42), wash([5, 0, 3.7], [-1, 0, 0], 1.6, 13, 2.0, 4.0, 10, 42),
  wash(hang.portrait.p, hang.portrait.n, 1.6, 15, 2.0, 4.0, 8, 32), wash([10.4, 0, -14], [0, 0, 1], 1.45, 14, 2.4, 4.0, 16, 54), wash([10.4, 0, -5.4], [0, 0, -1], 1.45, 14, 2.4, 4.0, 16, 54), wash([6.4, 0, -12.4], [1, 0, 0], 1.6, 8, 1.8, 4.0, 8, 38),
  ...studioLamps,
  // two faint ones for the signs beside the side doors
  wash([-6, 0, -7.0], [1, 0, 0], 1.6, 5, 1.6, 4.5, 5, 24), wash([6, 0, -7.1], [-1, 0, 0], 1.6, 5, 1.6, 4.5, 5, 24)
];

// ---- surfaces -------------------------------------------------------------
// a surface is a flat rectangle: corner o, edges u and v (metres), colour c, res = light samples per metre, cut = openings in u/v metres
export const surfaces = [];
const S = (kind, o, u, v, c, res, cut = []) => surfaces.push({ kind, o, u, v, c, res, cut });
for (const [name, r] of Object.entries(rooms)) {
  const [x0, x1] = r.x, [z0, z1] = r.z, W = x1 - x0, D = z1 - z0, wc = wallColour[name], pick = k => Array.isArray(wc) ? wc : wc[k];
  const near = (a, b) => Math.abs(a - b) < .01;
  const cuts = (axis, at) => doors.filter(d => d.along === axis && (d.a === name || d.b === name) && (near(d[axis][0], at) || near(d[axis][1], at)));
  S('floor', [x0, 0, z1], [W, 0, 0], [0, 0, -D], floorColour[name], name === 'artist' ? 24 : 14);
  S('ceil', [x0, r.h, z0], [W, 0, 0], [0, 0, D], ceilColour[name], 7);
  S('wall', [x0, 0, z0], [W, 0, 0], [0, r.h, 0], pick('n'), 20, cuts('z', z0).map(d => [d.x[0] - x0, d.x[1] - x0, d.h]));
  S('wall', [x1, 0, z1], [-W, 0, 0], [0, r.h, 0], pick('s'), 20, cuts('z', z1).map(d => [x1 - d.x[1], x1 - d.x[0], d.h]));
  S('wall', [x0, 0, z1], [0, 0, -D], [0, r.h, 0], pick('w'), name === 'hall' ? 44 : 20, cuts('x', x0).map(d => [z1 - d.z[1], z1 - d.z[0], d.h]));
  S('wall', [x1, 0, z0], [0, 0, D], [0, r.h, 0], pick('e'), name === 'hall' ? 44 : 20, /* finer where the smaller works hang */ cuts('x', x1).map(d => [d.z[0] - z0, d.z[1] - z0, d.h]));
}
for (const d of doors) {
  const [x0, x1] = d.x, [z0, z1] = d.z, W = x1 - x0, D = z1 - z0, c = d.a === 'night' ? NIGHT : WHITE;
  S('floor', [x0, 0, z1], [W, 0, 0], [0, 0, -D], CONCRETE, 14); S('jamb', [x0, d.h, z0], [W, 0, 0], [0, 0, D], c, 14);
  if (d.along === 'z') { S('jamb', [x0, 0, z1], [0, 0, -D], [0, d.h, 0], c, 14); S('jamb', [x1, 0, z0], [0, 0, D], [0, d.h, 0], c, 14); }
  else { S('jamb', [x0, 0, z0], [W, 0, 0], [0, d.h, 0], c, 14); S('jamb', [x1, 0, z1], [-W, 0, 0], [0, d.h, 0], c, 14); }
}
for (const b of boxes) {
  const [x0, x1] = b.x, [y0, y1] = b.y, [z0, z1] = b.z, W = x1 - x0, H = y1 - y0, D = z1 - z0, n = b.res || 26;
  S('box', [x0, y1, z1], [W, 0, 0], [0, 0, -D], b.c, n); S('box', [x0, y0, z1], [W, 0, 0], [0, H, 0], b.c, n); S('box', [x1, y0, z0], [-W, 0, 0], [0, H, 0], b.c, n);
  S('box', [x1, y0, z1], [0, 0, -D], [0, H, 0], b.c, n); S('box', [x0, y0, z0], [0, 0, D], [0, H, 0], b.c, n);
  if (y0 > 0) S('box', [x0, y0, z0], [W, 0, 0], [0, 0, D], b.c, n);
}

// ---- walking --------------------------------------------------------------
const R0 = .34;
export function free(x, z, R = R0) {
  let ok = false;
  for (const r of Object.values(rooms)) if (x > r.x[0] + R && x < r.x[1] - R && z > r.z[0] + R && z < r.z[1] - R) { ok = true; break; }
  if (!ok) for (const d of doors) {
    const dx = d.along === 'x' ? -R - .05 : R, dz = d.along === 'z' ? -R - .05 : R;
    if (x > d.x[0] + dx && x < d.x[1] - dx && z > d.z[0] + dz && z < d.z[1] - dz) { ok = true; break; }
  }
  if (!ok) return false;
  for (const { p, half } of Object.values(props)) if (Math.abs(x - p[0]) < half + R && Math.abs(z - p[1]) < half + R) return false;
  if (Math.hypot(x - notice.p[0], z - notice.p[1]) < notice.half + R) return false;
  for (const b of boxes) if (b.solid && x > b.x[0] - R && x < b.x[1] + R && z > b.z[0] - R && z < b.z[1] + R) return false;
  return true;
}
// A* over a 20 cm grid, then pulled straight
const G = .2, X0 = -15.6, Z0 = -14.2, NX = 152, NZ = 117;
let grid;
function cells() { if (grid) return grid; grid = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * G, z = Z0 + j * G; grid[j * NX + i] = free(x, z, R0 + .28) ? 1 : free(x, z) ? 4 : 0; } return grid; }
// can you walk straight from a to b, keeping a comfortable distance from walls except close to either end?
const clear = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / .08); for (let k = 0; k <= n; k++) { const t = n ? k / n : 0, e = Math.min(t, 1 - t) * len; if (!free(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, e > .5 ? R0 + .26 : R0)) return false; } return true; };
export function nearest(x, z) {
  if (free(x, z)) return [x, z];
  const g = cells(); let best = null, bd = 1e9;
  for (let k = 0; k < g.length; k++) if (g[k]) { const px = X0 + k % NX * G, pz = Z0 + (k / NX | 0) * G, d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; best = [px, pz]; } }
  return best;
}
export function route(from, to) {
  const a = nearest(...from), b = nearest(...to); if (clear(a, b)) return [b];
  const g = cells(), id = p => { let best = -1, bd = 1e9; const ci = Math.round((p[0] - X0) / G), cj = Math.round((p[1] - Z0) / G); for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) { const k = j * NX + i; if (g[k]) { const d = (X0 + i * G - p[0]) ** 2 + (Z0 + j * G - p[1]) ** 2; if (d < bd) { bd = d; best = k; } } } return best; };
  const s = id(a), e = id(b); if (s < 0 || e < 0) return [b];
  const cost = new Float32Array(NX * NZ).fill(1e9), prev = new Int32Array(NX * NZ).fill(-1), open = [s], ei = e % NX, ej = e / NX | 0, f = new Float32Array(NX * NZ); cost[s] = 0;
  while (open.length) {
    let m = 0; for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[m]]) m = k;
    const c = open.splice(m, 1)[0]; if (c === e) break;
    const ci = c % NX, cj = c / NX | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const n = (cj + dj) * NX + ci + di; if (!g[n] || (di && dj && (!g[cj * NX + ci + di] || !g[(cj + dj) * NX + ci]))) continue;
      const q = cost[c] + Math.hypot(di, dj) * g[n]; if (q < cost[n] - 1e-4) { cost[n] = q; prev[n] = c; f[n] = q + Math.hypot(ci + di - ei, cj + dj - ej); if (!open.includes(n)) open.push(n); }
    }
  }
  const pts = [b]; for (let c = e; c !== -1; c = prev[c]) pts.unshift([X0 + c % NX * G, Z0 + (c / NX | 0) * G]);
  pts.unshift(a); const out = []; let i = 0;
  while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
  return out;
}
export const roomAt = (x, z) => Object.keys(rooms).find(k => { const r = rooms[k]; return x > r.x[0] - .2 && x < r.x[1] + .2 && z > r.z[0] - .2 && z < r.z[1] + .2; }) || 'hall';
