// Turns the traced outlines in fingers.js into solid fingers and nails that stand off the board.
import * as THREE from 'three';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// a traced line: position, direction and half width at any distance from the tip. Both ends are rounded off.
function trace(rows) {
  const [a, b] = rows, l0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = a[2] * .8 / l0, tip = [a[0] - (b[0] - a[0]) * k, a[1] - (b[1] - a[1]) * k];
  const P = [tip, ...rows].map(p => new THREE.Vector3(p[0], p[1], 0)), c = new THREE.CatmullRomCurve3(P, false, 'centripetal'); c.arcLengthDivisions = 240;
  const L = c.getLength(), d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + P[i].distanceTo(P[i - 1])); const f = L / d[d.length - 1]; for (let i = 0; i < d.length; i++) d[i] *= f;
  const w = [a[2], ...rows.map(p => p[2])], n = w.length; w[n - 1] = w[n - 2];
  const wide = s => { let i = 1; while (i < n - 1 && s > d[i]) i++; return lerp(w[i - 1], w[i], clamp((s - d[i - 1]) / (d[i] - d[i - 1] || 1), 0, 1)); };
  const capA = d[1], capB = L - d[n - 2], round = s => Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - s / capA) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (L - s) / capB) ** 2));
  return { L, wide, round, at: s => c.getPointAt(clamp(s / L, 0, 1)), dir: s => c.getTangentAt(clamp(s / L, 0, 1)), nearest(x, y) { let best = 0, bd = 1e9; for (let i = 0; i <= 60; i++) { const s = i / 60 * L, p = c.getPointAt(i / 60), q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < bd) { bd = q; best = s; } } return best; } };
}
// closed grid of rings → geometry, with the photo laid on from the front
function solid(rings, W, uvOf) {
  const n = rings.length, m = rings[0].length, pos = [], uv = [], idx = [];
  for (const r of rings) for (const v of r) { pos.push(v[0] * W, v[1] * W, v[2] * W); uv.push(...uvOf(v[3], v[4])); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const join = list => {
  const g = new THREE.BufferGeometry(), idx = []; let n = 0; for (const k of ['position', 'normal', 'uv', 'color']) { if (!list[0].attributes[k]) continue; const size = list[0].attributes[k].itemSize, a = new Float32Array(list.reduce((s, q) => s + q.attributes[k].array.length, 0)); let o = 0; for (const q of list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, size)); }
  for (const q of list) { for (const i of q.index.array) idx.push(i + n); n += q.attributes.position.count; } g.setIndex(idx); return g;
};

export function sculpt(data, W, map, skin, tone = 1.05) {
  const group = new THREE.Group(), clay = [], nail = [], gems = [], blooms = [], { uv, px, lie } = data;
  const uvOf = (x, y) => [uv[0][0] * x + uv[0][1] * y + uv[0][2], uv[1][0] * x + uv[1][1] * y + uv[1][2]];
  const surfaces = data.parts.map(p => {
    const f = trace(p.s), n = trace(p.n), N = lie ? 44 : 26, M = 28;
    // height of the finger's middle line, and half its thickness
    const thick = s => f.wide(s) * .95, mid = s => lie ? f.wide(s) * .42 : f.wide(s) * lerp(1.35, .1, clamp(s / f.L, 0, 1)), top = s => mid(s) + thick(s);
    clay.push(solid(Array.from({ length: N + 1 }, (_, i) => {
      const u = i / N, s = f.L * (.5 - .5 * Math.cos(Math.PI * u)), c = f.at(s), t = f.dir(s), r = f.wide(s) * f.round(s), h = thick(s) * f.round(s), z = mid(s);
      return Array.from({ length: M }, (_, j) => { const a = j / M * Math.PI * 2, x = Math.cos(a), q = (Math.asin(clamp(x, -1, 1)) / (Math.PI / 2) * .55 + x * .45) * .9; return [c.x - t.y * r * x, c.y + t.x * r * x, z + h * Math.sin(a), c.x - t.y * r * q, c.y + t.x * r * q]; });
    }), W, uvOf));
    // nail: a thin curved shell that starts on the finger and runs out over its tip
    const K = lie ? 22 : 40, J = 9, end = n.at(n.L), root = f.nearest(end.x, end.y), z0 = lie ? 0 : top(root) + .6 * px, side = lie && p.n[1][2] < px * 3.6;
    const lift = s => { const t = 1 - s / n.L; if (side) return px * 9; if (!lie) return z0 + n.L * (.3 * t - .15 * t * t) - px * 1.2 * Math.max(0, 1 - t * 8); const c = n.at(s), q = Math.max(f.nearest(c.x, c.y), f.wide(0) * .8); return top(q) + px * (1.7 - 1.2 * Math.max(0, 1 - t * 6)); };
    const surf = (s, x) => { const c = n.at(s), t = n.dir(s), r = n.wide(s) * n.round(s); return [c.x - t.y * r * x, c.y + t.x * r * x, lift(s) - r * x * x * (lie ? .3 : .6), c.x - t.y * r * x * .84, c.y + t.x * r * x * .84]; };
    nail.push(solid(Array.from({ length: K + 1 }, (_, i) => {
      const u = i / K, s = n.L * (.5 - .5 * Math.cos(Math.PI * u)), k = n.round(s), ring = [], th = px * (side ? 0 : 1.3) * Math.min(1, k * 1.4);
      if (side) { const c = n.at(s), t = n.dir(s), r = n.wide(s) * k; for (let j = 0; j < J * 2; j++) { const a = j / (J * 2) * Math.PI * 2, x = Math.cos(a); ring.push([c.x - t.y * r * x, c.y + t.x * r * x, px * 9 + px * 6.5 * k * Math.sin(a), c.x - t.y * r * x * .7, c.y + t.x * r * x * .7]); } return ring; }
      for (let j = 0; j < J; j++) ring.push(surf(s, 1 - j / (J - 1) * 2)); for (let j = 0; j < J; j++) { const v = surf(s, -1 + j / (J - 1) * 2); v[2] -= th; ring.push(v); } return ring;
    }), W, uvOf));
    for (const [t, x, r, c] of p.g || []) { const v = surf(t * n.L, x); gems.push([v[0], v[1], v[2] + r * .35, r, c]); }
    return { n, surf, lift };
  });
  const M = (map, o, e, a) => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(e, e, e), color: new THREE.Color(a, a, a), ...o });
  group.add(new THREE.Mesh(join(clay), M(skin, { roughness: .95, envMapIntensity: .25 }, tone * .74, .36)));
  group.add(new THREE.Mesh(join(nail), M(map, { roughness: .16, envMapIntensity: .55, side: THREE.DoubleSide }, tone * .84, .16)));
  if (gems.length) {
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .12, metalness: .35, flatShading: true, envMapIntensity: 1.6 }), gems.length), o = new THREE.Object3D();
    gems.forEach(([x, y, z, r, c], i) => { o.position.set(x * W, y * W, z * W); o.rotation.set(i, i * 2.1, 0); o.scale.setScalar(r * W * .8); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(c).multiplyScalar(1.25)); }); group.add(m);
  }
  // dried-flower heads glued on the nails: rows of thin petals round a heart
  for (const [x, y, r, k, count, outer, inner, heart, lean] of data.flowers) {
    const { n, surf } = surfaces[k], s = n.nearest(x, y), z = surf(s, 0)[2], pos = [], col = [], idx = [], co = new THREE.Color(outer), ci = new THREE.Color(inner), ch = new THREE.Color(heart);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < count; i++) {
      const a = (i + ring * .5) / count * Math.PI * 2 + k, R = r * (ring ? .78 : 1) * (.9 + .1 * Math.sin(i * 7.3)), w = r * .15, up = ring ? .42 : .2, b = pos.length / 3, dx = Math.cos(a), dy = Math.sin(a);
      for (const [q, side, h, c] of [[.12, 0, .1, ci], [.6, 1, up * .55 + .02, ci], [.6, 0, up * .55 + .1, ci], [.6, -1, up * .55 + .02, ci], [1, 0, up, co]]) { pos.push(dx * R * q - dy * w * side, dy * R * q + dx * w * side, r * h); col.push(c.r, c.g, c.b); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 1, b + 4, b + 2, b + 2, b + 4, b + 3);
    }
    const c0 = pos.length / 3; pos.push(0, 0, r * .34); col.push(ch.r, ch.g, ch.b); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; pos.push(Math.cos(a) * r * .27, Math.sin(a) * r * .27, r * .16); col.push(ch.r * .8, ch.g * .8, ch.b * .8); idx.push(c0, c0 + 1 + i, c0 + 1 + (i + 1) % 12); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.map(v => v * W), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.rotateX(-lean); g.translate(x * W, y * W, (z + r * .12 * (1 + lean * 3)) * W); g.computeVertexNormals(); blooms.push(g);
  }
  if (blooms.length) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, envMapIntensity: .4, emissive: 0xffffff, emissiveIntensity: 0 }); group.add(new THREE.Mesh(join(blooms), m)); }
  return group;
}
