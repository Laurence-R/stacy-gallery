// A little starlight on the walls: silver sequins and drifts of glitter, after the two materials Lin sent (glitter paper and star-sequin tulle).
// They are lit by the same light as the wall behind them and catch the lamps as the visitor moves.
import * as THREE from 'three';
import { surfaces } from './layout.js';
import { at, size } from './lightmap.js';

// walls of a room come in the order north, south, west, east after its floor and ceiling (see layout.js)
const WALL = { lobbyW: 4, lobbyE: 5, hallN: 8, hallS: 9, hallW: 10, hallE: 11, artistE: 23 };
// each drift: wall, from (metres along the wall, height) to, how far it bows, sequins, grains. Kept clear of the works and the words
const drifts = [
  ['lobbyW', [.7, 1.15], [2.9, 2.35], .22, 9, 130], ['lobbyE', [5.7, 2.5], [7.9, 1.35], .2, 9, 130],
  ['hallN', [.9, 2.35], [3.7, 3.3], .28, 11, 170], ['hallN', [8.9, 1.05], [11.2, 1.75], -.2, 7, 110],
  ['hallS', [3.7, 3.55], [8.2, 3.35], .22, 11, 170],
  ['hallW', [.8, 2.5], [2.9, 1.3], .2, 9, 140], ['hallW', [11.2, 1.7], [13.3, 2.8], .22, 8, 130],
  ['hallE', [.7, 1.4], [2.8, 2.6], .22, 9, 140], ['hallE', [11.9, 2.75], [13.4, 1.6], .16, 7, 110],
  ['artistE', [5.7, 2.75], [7.9, 1.9], .2, 7, 100]
];

const TILE = 128, KINDS = 8;
function sheet() { // red: how silver, green: which way a grain is turned, alpha: shape and a hint of shadow
  const c = document.createElement('canvas'); c.width = TILE * 4; c.height = TILE * 2; const g = c.getContext('2d'); let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const star = (n, R, r, turn = 0) => { g.beginPath(); for (let k = 0; k < n * 2; k++) { const a = turn - Math.PI / 2 + k * Math.PI / n, q = k % 2 ? r : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
  const disc = R => { g.beginPath(); g.arc(0, 0, R, 0, 7); }, moon = () => { g.beginPath(); g.arc(0, 0, 46, .5, 5.0); g.arc(18, -12, 38, 4.55, .95, true); g.closePath(); };
  const grains = () => { for (let k = 0; k < 900; k++) { const t = 90 + rnd() * 165 | 0; g.fillStyle = `rgb(${t},${rnd() * 255 | 0},0)`; const r = 1.5 + rnd() * 3.4; g.fillRect(rnd() * 124 - 62, rnd() * 124 - 62, r, r); } };
  const net = () => { g.globalCompositeOperation = 'destination-out'; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { g.beginPath(); g.arc((i + (j & 1) / 2) * 11, j * 9.6, 3.5, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; };
  const kinds = [[() => star(5, 54, 25)], [() => star(5, 54, 27, .2), 'net'], [moon], [() => disc(48), 'grain'], [() => star(6, 52, 29), 'net'], [() => disc(44), 'grain'], [() => star(5, 52, 24, .35)], [() => disc(40)]];
  kinds.forEach(([shape, how], k) => {
    g.save(); g.beginPath(); g.rect(k % 4 * TILE, (k >> 2) * TILE, TILE, TILE); g.clip(); g.translate((k % 4 + .5) * TILE, ((k >> 2) + .5) * TILE);
    shape(); g.fillStyle = 'rgb(225,128,0)'; g.fill(); if (how === 'grain') { g.save(); shape(); g.clip(); grains(); g.restore(); } if (how === 'net') net();
    g.globalCompositeOperation = 'destination-over'; g.filter = 'blur(3px)'; g.translate(2, 5); shape(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill(); g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.premultiplyAlpha = false; return t;
}

// a place on a wall: metres along it and up it, turned into a point in the room and the light that falls there
export function wallAt(name) {
  const f = surfaces[WALL[name]], U = Math.hypot(...f.u), V = Math.hypot(...f.v), [ax, ay, aw, ah] = at[WALL[name]], X = new THREE.Vector3(...f.u).normalize(), Y = new THREE.Vector3(...f.v).normalize(), N = new THREE.Vector3().crossVectors(X, Y);
  return { U, V, X, Y, N, lamp: (x, y) => [(ax + aw * x / U) / size[0], 1 - (ay + ah * y / V) / size[1]], on: (x, y, h) => [0, 1, 2].map(e => f.o[e] + X.getComponent(e) * x + Y.getComponent(e) * y + N.getComponent(e) * h) };
}

export function starlight(light, gain) {
  let s = 77; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, bell = () => (rnd() + rnd() + rnd()) / 1.5 - 1, g = new THREE.Group();
  const big = { p: [], l: [], k: [], c: [] }, fine = { p: [], l: [], k: [] }, m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const [wall, a, b, bow, many, dust] of drifts) {
    const i = WALL[wall], { X, Y, N, lamp, on } = wallAt(wall), L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    const put = (t, off) => { const w = Math.sin(t * Math.PI) * bow + off + .07 * Math.sin(t * 11 + i); return [a[0] + (b[0] - a[0]) * t + nx * w, a[1] + (b[1] - a[1]) * t + ny * w]; };
    for (let n = 0; n < many; n++) {
      const [x, y] = put((n + .15 + rnd() * .7) / many, bell() * .42), w = .05 + .075 * rnd() ** 1.8, z = rnd() * 6.283, tint = rnd();
      m.makeBasis(X, Y, N); q.setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), z)); const e = new THREE.Matrix4().compose(new THREE.Vector3(...on(x, y, .004)), q, new THREE.Vector3(w, w, 1));
      big.p.push(e); big.l.push(...lamp(x, y)); big.k.push(rnd() * KINDS | 0, rnd() * 6.283); big.c.push(...(tint > .94 ? [1, .62, .62] : tint > .87 ? [.66, .8, 1] : tint > .78 ? [1, .9, .7] : [1, 1, 1]));
    }
    for (let n = 0; n < dust * 1.6; n++) { const [x, y] = put(.5 + bell() * .5, bell() * .17 * (.5 + rnd())); fine.p.push(...on(x, y, .003)); fine.l.push(...lamp(x, y)); fine.k.push(.0035 + .0085 * rnd() ** 2, rnd() * 6.283); }
  }
  const uniforms = { tLight: { value: light }, tSheet: { value: sheet() }, uGain: { value: gain }, uH: { value: 700 } };
  // a grain is dull most of the time and flares when it lines up with a lamp; `turn` differs from grain to grain
  const flare = `float flare(vec3 e, float turn){ float a = sin(dot(e, vec3(23., 17., 29.)) + turn), b = sin(dot(e, vec3(-13., 31., 11.)) + turn * 2.7); return pow(.5 + .25 * (a + b), 4.); }`;
  const quad = new THREE.PlaneGeometry(1, 1); quad.setAttribute('lamp', new THREE.InstancedBufferAttribute(new Float32Array(big.l), 2)); quad.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(big.k), 2)); quad.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(big.c), 3));
  const sequins = new THREE.InstancedMesh(quad, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 lamp, kind; attribute vec3 tint; varying vec2 vS, vL; varying vec3 vE, vT; varying float vK; void main(){ vec2 c = vec2(mod(kind.x, 4.), floor(kind.x / 4.)); vS = vec2((c.x + uv.x) / 4., 1. - (c.y + 1. - uv.y) / 2.); vL = lamp; vK = kind.y; vT = tint; vec4 w = instanceMatrix * vec4(position, 1.); vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tLight, tSheet; uniform float uGain; varying vec2 vS, vL; varying vec3 vE, vT; varying float vK; ${flare}
      void main(){ vec4 t = texture2D(tSheet, vS); if (t.a < .01) discard; vec3 l = texture2D(tLight, vL).rgb * uGain; float f = flare(normalize(vE), vK + (t.g - .5) * 12.);
        gl_FragColor = vec4(vT * t.r * t.r * (l * (1.25 + 3. * f) + .09 + .5 * f), t.a);
        #include <colorspace_fragment>
      }` }), big.p.length);
  big.p.forEach((e, k) => sequins.setMatrixAt(k, e));
  const dots = new THREE.BufferGeometry(); dots.setAttribute('position', new THREE.Float32BufferAttribute(fine.p, 3)); dots.setAttribute('lamp', new THREE.Float32BufferAttribute(fine.l, 2)); dots.setAttribute('grain', new THREE.Float32BufferAttribute(fine.k, 2));
  const dust = new THREE.Points(dots, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 lamp, grain; uniform sampler2D tLight; uniform float uGain, uH; varying vec4 vC; ${flare}
      void main(){ vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float px = grain.x * uH * projectionMatrix[1][1] * .5 / -p.z; gl_PointSize = max(px, 1.6); float f = flare(normalize(cameraPosition - position), grain.y);
        float dull = fract(grain.y * 7.3); vC = vec4(texture2D(tLight, lamp).rgb * uGain * (.7 + 1.1 * dull + 3. * f) + .03 + .14 * dull + .6 * f, min(1., px / 1.6 * 1.5)); }`,
    fragmentShader: `varying vec4 vC; void main(){ vec2 p = abs(gl_PointCoord - .5); if (p.x + p.y * .8 > .5) discard; gl_FragColor = vC;
        #include <colorspace_fragment>
      }` }));
  for (const o of [sequins, dust]) { o.raycast = () => {}; o.frustumCulled = false; o.layers.set(1); g.add(o); } // layer 1: not drawn in the floor's reflection
  return { group: g, height: h => { uniforms.uH.value = h; } };
}
