// Her small studio, rebuilt from the video she filmed of it and set out as an exhibit: the nail table and its lamps on a low platform, the counter along the wall.
// model() only makes shapes, so tools/bake.mjs can use the same ones to work out the light that falls on every point (studiolight.js).
import { studio, lampHeads } from './layout.js';

// where each pattern sits in the picture drawn by patterns(), in 1/1024: x0, y0, x1, y1
const A = { plain: [4, 4, 28, 28], plaid: [520, 8, 1016, 504], rug: [8, 520, 504, 1016], doily: [520, 520, 760, 760], dots: [776, 520, 1016, 760], mat: [520, 776, 760, 1016], towel: [776, 776, 1016, 1016] };
const WHITE = [.74, .735, .72], CREAM = [.70, .655, .56], BLACK = [.022, .022, .024], STEEL = [.62, .63, .64], PINK = [.80, .235, .38], SHADE = [.66, .60, .52], CLEAR = [.80, .84, .86];
const NAILS = [[.55, .30, .28], [.38, .10, .15], [.70, .50, .46], [.09, .08, .10], [.50, .46, .52], [.62, .62, .66], [.30, .18, .30], [.72, .60, .55], [.45, .07, .10], [.24, .26, .36], [.66, .38, .44], [.78, .72, .68]];
const CAPS = [[.60, .60, .61], [.03, .03, .035], [.58, .44, .28], [.70, .69, .67], [.45, .45, .47]];

export function model(THREE) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), out = { p: [], n: [], c: [], u: [], k: [], flat: [], solid: [], clear: [] };
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // o: g gloss, m metal, e gives light itself, flat = lies on something (throws no shadow), clear = see-through, at = pattern
  function add(geo, place, c, o = {}) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, base = out.p.length / 3, m = place || new THREE.Matrix4(), nm = new THREE.Matrix3().getNormalMatrix(m), v = V(), [x0, y0, x1, y1] = A[o.at || 'plain'], ok = o.at && U;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); out.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); out.n.push(v.x, v.y, v.z);
      const q = typeof c === 'function' ? c(i, P) : c; out.c.push(...q); out.k.push(o.g || 0, o.m || 0, o.e || 0); out.flat.push(o.flat || o.clear || o.e ? 1 : 0);
      const a = ok ? U.getX(i) : .5, b = ok ? U.getY(i) : .5; out.u.push((x0 + (x1 - x0) * a) / 1024, 1 - (y1 + (y0 - y1) * b) / 1024);
    }
    const idx = geo.index ? geo.index.array : Array.from({ length: P.count }, (_, i) => i), to = o.clear ? out.clear : out.solid, get = (a, i, v) => v.set(a[(base + i) * 3], a[(base + i) * 3 + 1], a[(base + i) * 3 + 2]), a = V(), b = V(), d = V(), e = V(), f = V();
    for (let t = 0; t < idx.length; t += 3) { const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]]; get(out.p, i, a); get(out.p, j, b).sub(a); get(out.p, k, d).sub(a); b.cross(d); if (b.lengthSq() < 1e-16) continue; e.set(0, 0, 0); for (const q of [i, j, k]) e.add(get(out.n, q, f)); const turned = b.dot(e) < 0; to.push(base + i, base + (turned ? k : j), base + (turned ? j : k)); } // every face looks the way its normals point
  }
  const at = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1));
  // a box with rounded edges, fine enough to carry soft light
  function rbox(w, h, d, r = .004, cell = .06) {
    const line = s => { const H = s / 2, i = Math.max(1, Math.round((s - 2 * r) / cell)), a = [-H, -H + r * .3]; for (let k = 0; k <= i; k++) a.push(-H + r + (s - 2 * r) * k / i); a.push(H - r * .3, H); return a; };
    const L = [line(w), line(h), line(d)], S = [w, h, d], g = new THREE.BoxGeometry(w, h, d, L[0].length - 1, L[1].length - 1, L[2].length - 1), P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const q = [P.getX(i), P.getY(i), P.getZ(i)].map((v, k) => L[k][Math.round((v / S[k] + .5) * (L[k].length - 1))]), inner = q.map((v, k) => Math.max(-S[k] / 2 + r, Math.min(S[k] / 2 - r, v))), n = V(...q.map((v, k) => v - inner[k])).normalize();
      P.setXYZ(i, inner[0] + n.x * r, inner[1] + n.y * r, inner[2] + n.z * r); N.setXYZ(i, n.x, n.y, n.z);
    }
    return g;
  }
  const block = (x, y, z, w, h, d, c, o = {}) => add(rbox(w, h, d, o.r ?? .004, o.cell), at(x, y + h / 2, z, o.ry || 0), c, o); // y = underside
  const along = (a, b) => { const d = b.clone().sub(a), z = d.clone().normalize(), up = Math.abs(z.y) > .95 ? V(0, 0, 1) : V(0, 1, 0), x = up.clone().cross(z).normalize(), y = z.clone().cross(x), m = new THREE.Matrix4().makeBasis(x, y, z); m.setPosition(a.clone().add(b).multiplyScalar(.5)); return [m, d.length()]; };
  const beam = (a, b, w, h, c, o = {}) => { const [m, l] = along(a, b); add(rbox(w, h, l, o.r ?? .003), m, c, o); };
  const rod = (a, b, r, c, o = {}, r1 = r) => { const [m, l] = along(a, b); add(new THREE.CylinderGeometry(r1, r, l, o.n || 14, Math.max(1, Math.round(l / .07))).rotateX(Math.PI / 2), m, c, o); };
  const turn = (pts, place, c, o = {}) => add(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), o.n || 32), place, c, o);
  const wire = (pts, r, c, o = {}) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), o.s || 28, r, o.n || 8), null, c, o);
  // a sheet given by a function of (0..1, 0..1); both sides are drawn
  function sheet(f, nu, nv, c, o = {}) {
    for (const s of [1, -1]) {
      const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, N = g.attributes.normal, e = 1e-3;
      for (let i = 0; i < P.count; i++) { const a = Math.min(1, Math.max(0, P.getX(i) + .5)), b = Math.min(1, Math.max(0, P.getY(i) + .5)), p = V(...f(a, b)), hi = v => Math.min(1, v + e), lo = v => Math.max(0, v - e), n = V(...f(hi(a), b)).sub(V(...f(lo(a), b))).cross(V(...f(a, hi(b))).sub(V(...f(a, lo(b))))).normalize().multiplyScalar(s); P.setXYZ(i, p.x + n.x * .0015, p.y + n.y * .0015, p.z + n.z * .0015); N.setXYZ(i, n.x, n.y, n.z); }
      if (s < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; } } add(g, null, c, o); if (o.one) break;
    }
  }
  const bottle = (x, y, z, k, body, cap, h = 1) => { const b = .0125 * k; turn([[0, 0], [b, 0], [b, .001], [b, .03 * k * h], [b * .55, .036 * k * h], [b * .5, .037 * k * h]], at(x, y, z), body, { g: .9, n: 12 }); turn([[b * .62, .036 * k * h], [b * .62, .037 * k * h], [b * .5, .078 * k * h], [b * .42, .08 * k * h], [0, .08 * k * h]], at(x, y, z), cap, { g: .7, n: 12, m: cap[0] > .5 ? .5 : 0 }); };
  const pick = a => a[rnd() * a.length | 0];

  const { floor: F, table: T, side: B, stool: S, chair: C, counter: K } = studio;

  // ---- the long white table on its two trestles
  {
    const y = T.y[0], xm = (T.x[0] + T.x[1]) / 2, w = T.x[1] - T.x[0];
    for (const [z, s] of [[T.z[0] + .27, -1], [T.z[1] - .27, 1]]) {
      for (const e of [-1, 1]) { const x = xm + e * (w / 2 - .06); beam(V(x, y - .02, z - .025), V(x + e * .02, F.y, z - .2), .04, .026, WHITE, { g: .25 }); beam(V(x, y - .02, z + .025), V(x + e * .02, F.y, z + .2), .04, .026, WHITE, { g: .25 }); beam(V(x + e * .01, F.y + .24, z - .14), V(x + e * .01, F.y + .24, z + .14), .02, .04, WHITE, { g: .25 }); }
      beam(V(xm - w / 2 + .04, y - .03, z), V(xm + w / 2 - .04, y - .03, z), .05, .055, WHITE, { g: .25 });
      for (const q of [-1, 1]) beam(V(xm - w / 2 + .05, F.y + .3, z + q * .127), V(xm + w / 2 - .05, F.y + .3, z + q * .127), .018, .04, WHITE, { g: .25 });
    }
    const t = T.y[1], zc = -9.42, mw = w - .05, mz0 = T.z[0] + .04, md = T.z[1] - T.z[0] - .08;
    sheet((a, b) => [T.x[0] + .025 + a * mw, t + .003, T.z[1] - .04 - b * md], 22, 52, WHITE, { at: 'mat', flat: 1, g: .35, one: 1 });
    // pink cloth, hanging over the edge on her side
    const cz = [-9.82, -9.10], hang = .17, top = .50, L = hang + top;
    sheet((a, b) => { const s = a * L, z = cz[0] + (1 - b) * (cz[1] - cz[0]), r = .012; if (s < hang) { const d = (hang - s) / hang; return [T.x[0] - .006 - .012 * d * (1 + Math.sin(z * 26) * .8), t - (hang - s) + .003, z + .02 * d * (b - .5)]; } const u = s - hang; return [T.x[0] - .006 + u, t + .005 + .0015 * Math.sin(z * 9 + u * 7), z + .012 * Math.sin(u * 3)]; }, 34, 34, PINK, { at: 'towel', flat: 1 });
    // the padded arm rest: a thick U on four feet, open towards the visitor's chair
    const ax = 10.50, ay = t + .135, R = .085, hz = .175, X0 = -.115, X1 = .175, path = [];
    const line = (a, b, n) => { for (let i = 0; i < n; i++) path.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }, arc = (cx, cz, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; path.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); } };
    line([X1, -hz], [X0 + R, -hz], 12); arc(X0 + R, -hz + R, -Math.PI / 2, -Math.PI, 9); line([X0, -hz + R], [X0, hz - R], 9); arc(X0 + R, hz - R, Math.PI, Math.PI / 2, 9); line([X0 + R, hz], [X1, hz], 12); path.push([X1, hz]);
    const n = path.length - 1, pad = (hw, hh, y0, c, o, trim = 0) => { const len = path.map((p, i) => i ? Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0), run = []; len.reduce((s, v, i) => run[i] = s + v, 0); const total = run[n];
      // points crowd together towards both ends, where the pad is rounded off
      const f = (a, b) => { const d0 = (.5 - .5 * Math.cos(a * Math.PI)) * total; let j = 0; while (j < n - 1 && run[j + 1] < d0) j++; const q = (d0 - run[j]) / (run[j + 1] - run[j]), p = path[j], r = path[j + 1], p0 = path[Math.max(0, j - 1)], r1 = path[Math.min(n, j + 2)], dx = (r[0] - p0[0]) * (1 - q) + (r1[0] - p[0]) * q, dz = (r[1] - p0[1]) * (1 - q) + (r1[1] - p[1]) * q, l = Math.hypot(dx, dz), d = Math.min(d0, total - d0), round = R0 => Math.sqrt(Math.max(1e-6, 1 - (1 - Math.min(1, d / R0)) ** 2)), t2 = b * Math.PI * 2, k = v => Math.sign(v) * Math.abs(v) ** .55, off = k(Math.cos(t2)) * hw * round(hw * .8), up = k(Math.sin(t2)) * hh * round(hh); return [ax + p[0] + (r[0] - p[0]) * q - dz / l * off, y0 + up, zc + p[1] + (r[1] - p[1]) * q + dx / l * off]; };
      sheet(f, 84, 28, c, { ...o, one: 1 }); };
    pad(.066, .024, ay, [.80, .79, .77], { g: .45 }); pad(.058, .010, ay - .027, [.60, .59, .57], { g: .3 });
    for (const [x, z] of [[X0 + .02, -hz + .02], [X0 + .02, hz - .02], [X1 - .045, -hz], [X1 - .045, hz]]) turn([[0, 0], [.021, 0], [.021, .004], [.017, .012], [.017, .11]], at(ax + x, t + .002, zc + z), WHITE, { g: .5, n: 18 });
    // dust collector between its arms, with a black telephone stand on top
    block(10.655, t + .003, zc, .17, .078, .205, [.78, .77, .76], { r: .012, g: .55, cell: .03 }); block(10.7415, t + .018, zc, .003, .046, .15, [.05, .05, .055], { r: .001, g: .5 });
    block(10.655, t + .081, zc, .10, .008, .07, BLACK, { r: .003, g: .4 }); beam(V(10.665, t + .09, zc), V(10.635, t + .135, zc), .035, .006, BLACK, { g: .4 }); beam(V(10.665, t + .10, zc), V(10.622, t + .20, zc), .066, .007, BLACK, { g: .4 }); block(10.682, t + .092, zc, .03, .012, .05, BLACK, { r: .003, g: .4 });
    // tablet on its round stand; the screen is off
    { const x = 10.50, z = -9.97, yaw = -2.0, dir = V(Math.sin(yaw), 0, Math.cos(yaw)); turn([[0, 0], [.082, 0], [.084, .004], [.082, .009], [.02, .011], [0, .011]], at(x, t + .003, z), WHITE, { g: .5 }); turn([[0, .01], [.026, .01], [.026, .016], [.016, .018], [.016, .02], [0, .02]], at(x, t + .003, z), [.72, .40, .45], { g: .5, n: 20 });
      const back = V(x, t + .12, z).addScaledVector(dir, .012); beam(V(x, t + .015, z), back, .03, .008, STEEL, { m: .8, g: .5 });
      const m = at(x + dir.x * .028, t + .135, z + dir.z * .028, yaw, -.32), g = rbox(.25, .168, .007, .003, .03); add(g, m, [.62, .62, .64], { g: .5, m: .3 }); add(new THREE.PlaneGeometry(.238, .156, 6, 4).translate(0, 0, .0042), m, [.028, .025, .034], { g: 1, flat: 1 }); }
    // crochet doily, clear box of polishes, a small round block with gold bits
    add(new THREE.CircleGeometry(.072, 24).rotateX(-Math.PI / 2), at(10.66, t + .0055, -8.96), [.62, .50, .36], { at: 'doily', flat: 1 });
    { const x = 10.37, z = -8.86; for (const [dx, dz, w2, d2] of [[-.058, 0, .003, .12], [.058, 0, .003, .12], [0, -.059, .118, .003], [0, .059, .118, .003]]) block(x + dx, t + .003, z + dz, w2, .055, d2, CLEAR, { r: .001, clear: 1, g: 1 });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bottle(x - .036 + i * .036, t + .005, z - .036 + j * .036, 1.08, pick(NAILS), pick(CAPS), .9 + rnd() * .35); }
    turn([[0, 0], [.036, 0], [.037, .003], [.037, .013], [.035, .015], [0, .015]], at(10.55, t + .003, -8.79), [.50, .33, .18], { g: .2, n: 24 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; rod(V(10.55 + Math.cos(a) * .022, t + .016, -8.79 + Math.sin(a) * .022), V(10.55 + Math.cos(a) * .022, t + .046, -8.79 + Math.sin(a) * .022), .0028, [.95, .68, .28], { m: 1, g: .8, n: 8 }); }
  }

  // ---- the two swing-arm lamps
  for (const l of lampHeads) {
    const base = V(...l.base), mid = V(...l.elbow), head = V(...l.head), dir = V(...l.aim).normalize(), c = [.70, .655, .60], side = V(0, 1, 0).cross(mid.clone().sub(base).setY(0).normalize()).normalize();
    block(base.x, base.y - .002, base.z, .05, .03, .05, c, { g: .3 }); block(base.x, T.y[0] - .035, base.z, .045, .012, .045, c, { g: .3 }); rod(V(base.x, T.y[0] - .07, base.z), V(base.x, T.y[0] - .02, base.z), .006, STEEL, { m: .8, g: .6 }); rod(base, base.clone().add(V(0, .05, 0)), .011, c, { g: .3 });
    const foot = base.clone().add(V(0, .05, 0)), neck = head.clone().add(V(0, .055, 0)).addScaledVector(dir, -.02);
    const up = V(0, 1, 0), pair = (a, b, w) => { const z = b.clone().sub(a).normalize(), y = up.clone().addScaledVector(z, -up.dot(z)); if (y.length() < .1) y.copy(side); y.normalize(); for (const s of [-1, 1]) { const o = y.clone().multiplyScalar(s * w); beam(a.clone().add(o), b.clone().add(o), .010, .010, c, { g: .3, r: .002 }); } // the spring between the two bars
      const n = 20, q = []; for (let i = 0; i <= n * 5; i++) { const u = i / (n * 5), a2 = u * n * 6.283; q.push(a.clone().lerp(b, .12 + u * .3).addScaledVector(y, Math.cos(a2) * .0045).addScaledVector(side, Math.sin(a2) * .0045 + .012)); } wire(q, .0011, STEEL, { m: .9, g: .7, s: n * 5, n: 3 }); };
    pair(foot, mid, .013); pair(mid, neck, .013);
    for (const p of [foot, mid, neck]) { rod(p.clone().addScaledVector(side, -.016), p.clone().addScaledVector(side, .016), .017, c, { g: .3, n: 18 }); rod(p.clone().addScaledVector(side, .016), p.clone().addScaledVector(side, .024), .008, STEEL, { m: .8, g: .6 }); }
    // shade: a bell, open below. Its axis is the way the light goes
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), dir), m = new THREE.Matrix4().compose(head, q, V(1, 1, 1));
    turn([[.088, -.085], [.0885, -.0835], [.086, -.06], [.075, -.028], [.056, -.004], [.034, .010], [.030, .014], [.030, .055], [.026, .062], [0, .064]], m, SHADE, { g: .3, n: 40 });
    turn([[0, .006], [.030, .004], [.053, -.009], [.072, -.032], [.083, -.062], [.0865, -.0845]], m, [.80, .76, .68], { n: 40, in: 1 });
    add(new THREE.SphereGeometry(.024, 20, 14).scale(1, 1.15, 1).translate(0, -.034, 0), m, [1.5, 1.32, 1.02], { e: 1 });
    wire([neck.clone().addScaledVector(side, .02), neck.clone().add(V(0, .055, 0)), head.clone().addScaledVector(dir, -.10).add(V(0, .015, 0)), head.clone().addScaledVector(dir, -.06)], .0028, c, { n: 6 });
  }

  // ---- the small table across its end: nail lamp, polishes, tissue box
  {
    const [x0, x1] = B.x, [z0, z1] = B.z, t = B.y[1];
    for (const x of [x0 + .05, x1 - .05]) for (const z of [z0 + .05, z1 - .05]) rod(V(x, F.y, z), V(x, B.y[0], z), .014, WHITE, { g: .4 });
    for (const x of [x0 + .05, x1 - .05]) beam(V(x, F.y + .12, z0 + .05), V(x, F.y + .12, z1 - .05), .016, .016, WHITE, { g: .4 }); beam(V(x0 + .05, F.y + .12, z0 + .05), V(x1 - .05, F.y + .12, z0 + .05), .016, .016, WHITE, { g: .4 });
    // nail lamp: a white dome with an opening for the hand
    const lx = x0 + .17, lz = (z0 + z1) / 2, dome = (a, b) => { const th = a * Math.PI, r = Math.sin(b * Math.PI / 2), h = Math.cos(b * Math.PI / 2); return [lx - Math.cos(th) * (.115 * Math.max(.0001, r) ** .55), t + .012 + .098 * h ** .6 * 1, lz - Math.sin(th) * .125 * Math.max(.0001, r) ** .55 + .055]; };
    sheet((a, b) => dome(a, b), 32, 18, [.80, .79, .78], { g: .8 }); block(lx, t, lz - .008, .232, .012, .128, [.78, .77, .76], { r: .004, g: .5 });
    { const g = new THREE.CircleGeometry(.108, 24, 0, Math.PI).scale(1, .86, 1); add(g, at(lx, t + .012, lz + .03), [.10, .085, .12], { flat: 1, g: .5 }); } add(new THREE.TorusGeometry(.028, .0016, 6, 40).rotateX(Math.PI / 2), at(lx, t + .1105, lz + .005), [.12, .12, .13], { flat: 1 });
    // polishes in a tray
    const tx = x0 + .56, tz = z0 + .14; block(tx, t, tz, .27, .012, .095, [.55, .56, .57], { r: .004, g: .7, m: .4 }); for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) bottle(tx - .112 + i * .0373, t + .011, tz - .022 + j * .044, 1.15, j ? pick(NAILS) : [.045, .045, .05], i > 3 ? CAPS[1] : pick(CAPS), 1 + (rnd() > .6 ? .25 : 0));
    turn([[0, 0], [.055, 0], [.058, .004], [.058, .022], [.054, .026], [.042, .026], [.040, .022], [0, .022]], at(x0 + .40, t, z1 - .1), i => [.70, .28, .15], { g: .45, n: 36 }); turn([[.039, .0225], [0, .0226]], at(x0 + .40, t, z1 - .1), [.20, .20, .21], { g: .8, flat: 1 });
    for (const [x, z, c] of [[x0 + .53, z1 - .09, [.75, .73, .70]], [x0 + .575, z1 - .115, [.05, .05, .05]], [x0 + .62, z1 - .08, [.70, .45, .46]]]) turn([[0, 0], [.017, 0], [.018, .002], [.018, .017], [.0195, .018], [.0195, .027], [.018, .029], [0, .029]], at(x, t, z), c, { g: .6, n: 20 });
    // dotted tissue box
    const bx = x1 - .17, bz = (z0 + z1) / 2, w = .21, d = .115, h = .10; for (const [g, m] of [[new THREE.PlaneGeometry(w, h, 6, 4), at(bx, t + h / 2, bz + d / 2)], [new THREE.PlaneGeometry(w, h, 6, 4), at(bx, t + h / 2, bz - d / 2, Math.PI)], [new THREE.PlaneGeometry(d, h, 4, 4), at(bx + w / 2, t + h / 2, bz, Math.PI / 2)], [new THREE.PlaneGeometry(d, h, 4, 4), at(bx - w / 2, t + h / 2, bz, -Math.PI / 2)], [new THREE.PlaneGeometry(w, d, 6, 4).rotateX(-Math.PI / 2), at(bx, t + h, bz)]]) { const U = g.attributes.uv, wide = g.parameters.width; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * wide / .22, U.getY(i) * g.parameters.height / .22); add(g, m, [.78, .74, .71], { at: 'dots' }); }
    sheet((a, b) => { const r = .008 + .052 * b ** 1.3, th = a * Math.PI * 2; return [bx + Math.cos(th) * r * (1.15 + .35 * Math.sin(th * 3 + 1)), t + h - .004 + .085 * b * (1 + .3 * Math.sin(th * 2 + .6) + .16 * Math.sin(th * 5)), bz + Math.sin(th) * r * (.55 + .25 * Math.sin(th * 4))]; }, 48, 8, [.82, .815, .80], {});
  }

  // ---- her swivel stool: five feet on castors, a soft white cover, a small oval back
  {
    const M = at(S.p[0], F.y, S.p[1], S.r), L = (x, y, z) => V(x, y, z).applyMatrix4(M), P = m => M.clone().multiply(m), c = [.70, .68, .63], start = out.p.length;
    turn([[0, .055], [.05, .055], [.052, .06], [.045, .105], [.028, .12], [.026, .28], [.018, .285], [.018, .43]], M, c, { g: .4, n: 24 });
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * .4 + .3, s = Math.sin(a), e = Math.cos(a); beam(L(s * .03, .088, e * .03), L(s * .275, .066, e * .275), .042, .026, c, { g: .35, r: .006 }); const w = L(s * .272, .026, e * .272), ax = V(Math.cos(a + S.r + .5), 0, -Math.sin(a + S.r + .5)); rod(L(s * .272, .05, e * .272), L(s * .272, .066, e * .272), .008, STEEL, { m: .6 }); for (const q of [-1, 1]) rod(w.clone().addScaledVector(ax, q * .007), w.clone().addScaledVector(ax, q * .021), .026, [.66, .62, .60], { g: .4, n: 20 }); }
    turn([[0, .425], [.12, .425], [.17, .432], [.175, .44], [.172, .455]], M, [.55, .53, .48], { g: .3, n: 40 });
    // the cover: puffed on top, gathered underneath
    { const g = new THREE.SphereGeometry(1, 64, 36), Q = g.attributes.position; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), th = Math.atan2(z, x), low = Math.max(0, -y), r = 1 + .05 * low * Math.sin(th * 13) + .03 * low * Math.sin(th * 7 + 1) + .02 * Math.cos(th * 3), up = y > 0 ? .052 * y ** .8 : -.062 * low ** .7; Q.setXYZ(i, x * .212 * r * (1 - .14 * low), .497 + up + .003 * Math.sin(x * 9 + z * 6) * Math.max(0, y), z * .208 * r * (1 - .14 * low)); } g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= 36; j++) { const a = j * 65, b = a + 64, n = V().fromBufferAttribute(N, a).add(V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } add(g, M, [.80, .79, .75], { at: 'towel' }); }
    wire([L(0, .415, -.08), L(0, .405, -.2), L(0, .44, -.262), L(0, .56, -.272), L(0, .70, -.262)], .012, c, { g: .3, n: 10 });
    { const g = new THREE.SphereGeometry(1, 40, 24), Q = g.attributes.position; for (let i = 0; i < Q.count; i++) { const k = v => Math.sign(v) * Math.abs(v) ** .72, x = k(Q.getX(i)) * .178, y = k(Q.getY(i)) * .092, z = Math.sign(Q.getZ(i)) * Math.abs(Q.getZ(i)) ** .5 * .027; Q.setXYZ(i, x, y, z + x * x * 1.3); } g.computeVertexNormals(); add(g, P(at(0, .745, -.25, 0, -.06)), [.78, .765, .70], { g: .5 }); }
  }

  // ---- the visitor's chair with the plaid blanket, on the round rug
  {
    add(new THREE.RingGeometry(.0001, C.rug[2], 72, 18).rotateX(-Math.PI / 2), at(C.rug[0], F.y + .006, C.rug[1]), [.9, .9, .9], { at: 'rug', flat: 1 }); add(new THREE.CylinderGeometry(C.rug[2], C.rug[2], .006, 72, 1, true), at(C.rug[0], F.y + .003, C.rug[1]), [.06, .11, .12], { flat: 1 });
    const M = at(C.p[0], F.y + .006, C.p[1], C.r), L = (x, y, z) => V(x, y, z).applyMatrix4(M), W = [.20, .062, .030], h = .45; // faces its own +z
    for (const s of [-1, 1]) { beam(L(s * .185, h - .03, .185), L(s * .20, 0, .20), .032, .032, W, { g: .35 }); beam(L(s * .18, .86, -.235), L(s * .185, h, -.19), .026, .034, W, { g: .35 }); beam(L(s * .185, h, -.19), L(s * .2, 0, -.225), .032, .032, W, { g: .35 }); beam(L(s * .185, h - .05, -.18), L(s * .185, h - .05, .18), .02, .05, W, { g: .35 }); }
    for (const z of [-.185, .185]) beam(L(-.18, h - .05, z), L(.18, h - .05, z), .02, .05, W, { g: .35 }); for (const y of [.62, .72, .83]) beam(L(-.18, y, -.19 - (y - h) * .11), L(.18, y, -.19 - (y - h) * .11), .014, .05, W, { g: .35 });
    add(rbox(.42, .045, .42, .018, .04), M.clone().multiply(at(0, h, 0)), [.10, .16, .24], {});
    // blanket: from the seat, up the back, over it and down behind
    const Y = .895, front = .50, behind = .47, len = front + behind, wide = .62;
    sheet((a, b) => {
      let s = b * len, x = (a - .5) * wide, over = Math.max(0, Math.abs(x) - .20), y, z, f; const fold = (k, p) => Math.sin(x * 21 + p) * .55 + Math.sin(x * 37 + p * 2.3) * .3;
      if (s < front) { const d = front - s; y = Y - d; z = -.225 + (Y - y) * .105 + .012; f = d / front; if (y < h + .055) { const u = h + .055 - y; y = h + .03 + .024 * Math.exp(-u * 40); z += u; } z += .010 * f * (fold(1, 1) + 1); }
      else { const d = s - front; y = Y - d; z = -.262 + (Y - y) * .02 - .012; f = d / behind; z -= .034 * f * (fold(1, .4) + 1.1); }
      const near = Math.abs(s - front); if (near < .03) { const q = (s - front) / .03 * Math.PI / 2; z = -.243 - Math.sin(q) * .022 + (s < front ? .0 : 0); y = Y - .03 + Math.cos(q) * .03; f = 0; }
      y -= over * (1.05 + .3 * Math.sin(b * 9)); x -= Math.sign(x) * over * .55; z += over * .12 * Math.sin(b * 11); if (b < .25 && y < h + .03) y = Math.abs(x) < .205 ? h + .03 : y;
      const p = L(x, y + .006, z); return [p.x, p.y, p.z];
    }, 56, 84, [.80, .79, .76], { at: 'plaid' });
  }

  // ---- the counter along the wall: white cupboards, black handles, swatches on rings
  {
    const X = K.x[1] - .04, y0 = .085, y1 = K.y[0] - .012, H = y1 - y0; let z = K.z[0] + .004;
    const front = (z0, w, y, h) => block(X + .010, y, z0 + w / 2, .018, h - .005, w - .005, [.76, .755, .74], { r: .003, g: .35, cell: .05 });
    const handle = (z, y, up) => { const e = .05, q = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, u = -Math.cos(a) * e, d = Math.sin(a) ** .7 * .026; q.push(V(X + .019 + d, up ? y + u : y - Math.sin(a) * .012, up ? z : z + u)); } wire(q, .0048, BLACK, { g: .6, n: 8, s: 24 }); };
    const rings = (z0, w) => { for (const f of [.3, .7]) {
      const zc = z0 + w * f, x = X + .0235, y = y1 - .062; block(X + .0205, y1 - .055, zc, .0025, .058, .013, STEEL, { r: .001, m: .9, g: .7 }); add(new THREE.TorusGeometry(.019, .0014, 6, 32).rotateY(Math.PI / 2), at(x + .004, y - .012, zc), STEEL, { m: .9, g: .8 });
      for (let i = 0; i < 15; i++) { const a = (i / 14 - .5) * .62 + (rnd() - .5) * .05, l = .105 + rnd() * .012, m = at(x + .003 + (i % 3) * .0042, y - .03, zc, 0).multiply(new THREE.Matrix4().makeRotationX(a)), c = NAILS[(i * 5 + (f > .5 ? 3 : 0) + (z0 * 10 | 0) + 100) % NAILS.length]; add(new THREE.BoxGeometry(.0016, l, .008, 1, 3, 1).translate(0, -l / 2, 0), m, [.52, .53, .55], { g: .8 }); add(new THREE.SphereGeometry(1, 10, 8).scale(.0034, .019, .0062).translate(.0006, -l - .010, 0), m, c, { g: .9 }); }
    } };
    for (const [w, kind] of [[.55, 'r'], [.55, 'l'], [.66, 'd'], [.467, 'r'], [.465, 'l']]) {
      if (kind === 'd') for (const [k, h] of [[0, .44], [.44, .28], [.72, .28]]) { front(z, w, y0 + H * k, H * h); handle(z + w / 2, y0 + H * (k + h / 2) + .01, 0); }
      else { front(z, w, y0, H); handle(kind === 'r' ? z + w - .05 : z + .05, y1 - .12, 1); if (w > .5) rings(z + (kind === 'r' ? 0 : .06), w - .06); } z += w;
    }
    const t = K.y[1];
    // black rack with polishes
    const r = { x: [6.445, 6.685], z: [-8.36, -7.98] }, xm = (r.x[0] + r.x[1]) / 2, zm = (r.z[0] + r.z[1]) / 2; for (const x of r.x) for (const q of r.z) rod(V(x, t, q), V(x, t + .60, q), .010, BLACK, { g: .4 });
    for (const [k, y] of [.025, .295, .565].entries()) { block(xm, t + y, zm, .24, .014, .38, BLACK, { r: .003, g: .35 }); for (const x of r.x) block(x, t + y, zm, .008, .03, .37, BLACK, { r: .002, g: .35 }); const n = 9; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { if (k === 2 && (i > 5 || j > 1)) continue; bottle(xm - .062 + j * .062, t + y + .014, r.z[0] + .035 + i * .0385, k === 1 ? 1.45 : 1.25, pick(NAILS), pick(CAPS), 1 + (j % 2) * .15); } }
    // two beige pots
    for (const q of [-7.86, -7.755]) turn([[0, .004], [.036, .004], [.036, 0], [.038, 0], [.045, .062], [.047, .064], [.045, .066], [.042, .064], [.035, .008], [0, .008]].slice(1), at(6.62, t, q), [.58, .55, .46], { g: .3, n: 32 });
    // steel dish
    turn([[0, .002], [.072, .002], [.078, .018], [.081, .019], [.080, .021], [.076, .019], [.070, .005], [0, .005]], at(6.66, t, -6.58), STEEL, { m: 1, g: .8, n: 48 });
    // cream toaster oven, where she cures the clay
    { const z = -6.19, x = 6.60, w = .36, d = .25, h = .215, f = x + d / 2; block(x, t + .012, z, d, h, w, CREAM, { r: .022, g: .5, cell: .035 }); for (const a of [-1, 1]) for (const b of [-1, 1]) rod(V(x + a * .09, t, z + b * .14), V(x + a * .09, t + .02, z + b * .14), .012, BLACK);
      block(f + .003, t + .042, z + .042, .008, .15, .235, [.60, .56, .48], { r: .003, g: .4 }); block(f + .0065, t + .054, z + .042, .004, .115, .205, [.035, .030, .028], { r: .001, g: 1 }); for (const q of [-.085, .085]) rod(V(f + .006, t + .182, z + .042 + q), V(f + .026, t + .182, z + .042 + q), .004, STEEL, { m: .9, g: .7 }); rod(V(f + .026, t + .182, z - .053), V(f + .026, t + .182, z + .137), .0055, [.70, .66, .58], { g: .6 });
      for (const y of [.09, .165]) { rod(V(f, t + y, z - .128), V(f + .016, t + y, z - .128), .021, [.66, .60, .48], { g: .5, n: 24 }, .019); block(f + .018, t + y - .018, z - .128, .005, .036, .005, [.45, .40, .32], { r: .001 }); } }
  }
  return out;
}

// the patterns, all drawn on one picture
function patterns() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const box = (id, f) => { const [x0, y0, x1, y1] = A[id]; g.save(); g.beginPath(); g.rect(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16); g.clip(); g.translate(x0, y0); f(x1 - x0); g.restore(); };
  box('plaid', w => { g.fillStyle = '#eee7d6'; g.fillRect(-8, -8, w + 16, w + 16); const band = [[.10, .115, '#4a4c52', .85], [.24, .02, '#5b5d62', .6], [.29, .02, '#5b5d62', .6], [.44, .10, '#8b8c8d', .55], [.60, .115, '#4a4c52', .85], [.74, .02, '#5b5d62', .6], [.79, .02, '#5b5d62', .6], [.93, .09, '#8b8c8d', .55]]; for (const v of [0, 1]) for (const [p, t, col, a] of band) { g.globalAlpha = a * .8; g.fillStyle = col; v ? g.fillRect(p * w, -8, t * w, w + 16) : g.fillRect(-8, p * w, w + 16, t * w); } g.globalAlpha = .10; for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() > .5 ? '#fff' : '#20242a'; g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 5, 1.2); } g.globalAlpha = 1; });
  box('rug', w => { const m = w / 2; g.fillStyle = '#4c6c70'; g.fillRect(-8, -8, w + 16, w + 16); for (const [r, col] of [[1, '#4a676d'], [.93, '#86a9a6'], [.86, '#a99a9f'], [.80, '#4f7f86'], [.62, '#7d9d8e'], [.50, '#4a6b74'], [.30, '#5f8b8b']]) { g.fillStyle = col; g.beginPath(); g.arc(m, m, r * m, 0, 7); g.fill(); } g.lineWidth = 1; for (let r = 3; r < m; r += 4) { g.strokeStyle = `rgba(20,34,40,${.10 + rnd() * .12})`; g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); } });
  box('doily', w => { const m = w / 2; g.clearRect(-8, -8, w + 16, w + 16); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 7; for (const r of [.16, .34, .52, .70]) { g.beginPath(); g.arc(m, m, r * m, 0, 7); g.stroke(); } for (const [r0, r1, n] of [[.05, .16, 8], [.16, .34, 16], [.34, .52, 24], [.52, .70, 32]]) for (let i = 0; i < n; i++) { const a = i / n * 6.2832; g.lineWidth = 6; g.beginPath(); g.moveTo(m + Math.cos(a) * r0 * m, m + Math.sin(a) * r0 * m); g.lineTo(m + Math.cos(a) * r1 * m, m + Math.sin(a) * r1 * m); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; g.beginPath(); g.arc(m + Math.cos(a) * .79 * m, m + Math.sin(a) * .79 * m, .19 * m, 0, 7); g.fill(); } });
  box('dots', w => { g.fillStyle = '#f6efeb'; g.fillRect(-8, -8, w + 16, w + 16); g.fillStyle = '#3a2c30'; for (let j = -1; j < 13; j++) for (let i = -1; i < 13; i++) { g.beginPath(); g.arc((i + (j % 2 ? .5 : 0)) * w / 11, j * w / 11, w * .012, 0, 7); g.fill(); } });
  box('mat', w => { g.fillStyle = '#f7f7f6'; g.fillRect(-8, -8, w + 16, w + 16); g.fillStyle = 'rgba(120,122,126,.07)'; for (let j = 0; j < 62; j++) for (let i = 0; i < 28; i++) g.fillRect((i + (j % 2 ? .5 : 0)) * w / 28, j * w / 62, w / 60, w / 150); });
  box('towel', w => { g.fillStyle = '#f7f7f7'; g.fillRect(-8, -8, w + 16, w + 16); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '90,90,95'},${.02 + rnd() * .05})`; g.fillRect(rnd() * w, rnd() * w, 1.5 + rnd() * 3, 1.3); } });
  return c;
}

export function buildStudio(THREE, light, gain, lamps) {
  const d = model(THREE), g = new THREE.Group(), n = d.p.length / 3, raw = Uint8Array.from(atob(light), c => c.charCodeAt(0)); if (raw.length !== n * 3) console.warn('studiolight.js is out of date: run tools/bake.mjs', raw.length / 3, n);
  const map = new THREE.CanvasTexture(patterns()); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const geo = new THREE.BufferGeometry(), set = (k, a, s) => geo.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); set('position', d.p, 3); set('normal', d.n, 3); set('tint', d.c, 3); set('uv', d.u, 2); set('kind', d.k, 3);
  geo.setAttribute('baked', new THREE.BufferAttribute(raw, 3, true));
  const make = clear => new THREE.ShaderMaterial({ uniforms: { tMap: { value: map }, uGain: { value: gain }, uLamp: { value: lamps.map(l => new THREE.Vector3(...l)) } }, transparent: clear, depthWrite: !clear, side: clear ? THREE.DoubleSide : THREE.FrontSide, dithering: true, defines: clear ? { CLEAR: 1 } : {},
    vertexShader: `attribute vec3 tint, kind, baked; varying vec3 vC, vL, vN, vW, vK; varying vec2 vU; void main(){ vC = tint; vK = kind; vU = uv; vN = normal; vW = position; vL = baked; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D tMap; uniform float uGain; uniform vec3 uLamp[2]; varying vec3 vC, vL, vN, vW, vK; varying vec2 vU;
      #include <common>
      #include <dithering_pars_fragment>
      void main(){
        vec4 t = texture2D(tMap, vU); if (t.a < .5) discard; vec3 c = vC * t.rgb, lit = vL * vL * 1.6 * uGain, n = normalize(vN), e = normalize(cameraPosition - vW), r = reflect(-e, n);
        vec3 l = normalize((vW.x < 8. ? uLamp[1] : uLamp[0]) - vW); float gl = vK.x, me = vK.y, f = pow(1. - max(dot(n, e), 0.), 5.), k = luminance(lit);
        float spot = pow(max(dot(r, l), 0.), 20. + 380. * gl * gl) * (.15 + 5. * gl * gl), room = .16 + .5 * smoothstep(-.1, .9, r.y) + .9 * smoothstep(.72, .97, dot(r, l));
        vec3 spec = (spot + room * gl) * (.045 + .55 * f * gl) * vec3(min(1., k * 1.6));
        vec3 o = mix(c * lit + spec, c * (room * 1.15 + spot * .6) * (.25 + .75 * min(1., k * 1.8)), me); o = mix(o, vC, vK.z);
        #ifdef CLEAR
          gl_FragColor = vec4(c * lit * .5 + spec * 6. + .02, .16 + .5 * f);
        #else
          gl_FragColor = vec4(o, 1.);
        #endif
        #include <colorspace_fragment>
        #include <dithering_fragment>
      }` });
  for (const clear of [false, true]) { const q = new THREE.BufferGeometry(); for (const k in geo.attributes) q.setAttribute(k, geo.attributes[k]); q.setIndex(clear ? d.clear : d.solid); const m = new THREE.Mesh(q, make(clear)); m.raycast = () => {}; m.renderOrder = clear ? 3 : 0; g.add(m); }
  return g;
}
