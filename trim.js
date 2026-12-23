// Lace on the walls, from the three pictures Lin chose (tools/trim.py cuts them out): flower lace that hangs from ceiling to floor,
// a ribbon with a bow on a pin, and scrollwork made of small pearls. Only at the ends of a wall, so the works keep their quiet.
import * as THREE from 'three';
import { wallAt } from './stars.js';
import { dots } from './dots.js';

// [wall, metres along it to the middle, turned over, width]
const lace = [['hallN', .62, 0, .6], ['hallN', 11.38, 1, .6], ['artistE', .5, 0, .54], ['artistE', 8.1, 1, .54]];
// [wall, metres along it to the pin, height of the pin, height of the ribbon, turned over]
const ribbons = [['hallW', 13.1, 3.95, 2.5, 0], ['hallE', 12.55, 3.95, 2.5, 1], ['lobbyW', 1.75, 3.6, 2.3, 0]];
// [wall, metres along it to the left edge, height, turned over]: it grows from the floor
const scrolls = [['hallW', .25, 3.1, 1], ['hallE', .25, 3.1, 0], ['lobbyE', 6.55, 2.9, 1]];

const REPEAT = .4681, RIBBON = .5969, PIN = .7181, WIDE = 736 / 1308; // measures of the pictures

export function trimmings(light, gain, tex, wind) {
  const group = new THREE.Group(), uH = { value: 700 }, base = { tLight: { value: light }, uGain: { value: gain }, uT: wind };
  const shade = map => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, transparent: true, depthWrite: false, vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vU; void main(){ float a = 0.; for (int i = 0; i < 8; i++) { float t = float(i) * .785; a += texture2D(map, vU + vec2(cos(t), sin(t)) * .006, 3.).a * .125; } gl_FragColor = vec4(0., 0., 0., .13 * a); }` });
  const thread = map => new THREE.ShaderMaterial({ uniforms: { ...base, map: { value: map } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 lamp; attribute vec4 lift; uniform float uT; varying vec2 vU, vL; varying float vF;
      void main(){ vU = uv; vL = lamp; float f = sin(position.y * 2.3 + lift.w * 3. + uT * .45) * .6 + sin(position.y * 5.1 - uT * .31 + lift.w * 7.) * .4; vF = f; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + lift.xyz * (.55 + .45 * f), 1.); }`,
    fragmentShader: `uniform sampler2D map, tLight; uniform float uGain; varying vec2 vU, vL; varying float vF;
      void main(){ vec4 t = texture2D(map, vU); if (t.a < .01) discard; vec3 c = vec3(1.02, 1., .97) * (.97 + .04 * vF);
        gl_FragColor = vec4(c * (texture2D(tLight, vL).rgb * uGain * 2.9 + .04), t.a * .92);
        #include <colorspace_fragment>
      }` });
  // a sheet of cloth in front of a wall, from (x0, y0) to (x1, y1), with the picture coordinates of its corners
  function hang(wall, mat, dark, [x0, x1, y0, y1], [u0, u1, v0, v1], lift) {
    const w = wallAt(wall), nx = 4, ny = 40; for (const cloth of [0, 1]) {
      const pos = [], uv = [], lamp = [], off = [], idx = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, y = y0 + (y1 - y0) * j / ny; pos.push(...(cloth ? w.on(x, y, .005) : w.on(x + .005, y - .009, .003))); uv.push(u0 + (u1 - u0) * i / nx, v0 + (v1 - v0) * j / ny); lamp.push(...w.lamp(x, y)); const l = lift(j / ny); off.push(w.N.x * l, w.N.y * l, w.N.z * l, x); if (i < nx && j < ny) { const k = j * (nx + 1) + i; idx.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (cloth) { g.setAttribute('lamp', new THREE.Float32BufferAttribute(lamp, 2)); g.setAttribute('lift', new THREE.Float32BufferAttribute(off, 4)); } g.setIndex(idx);
      const m = new THREE.Mesh(g, cloth ? mat : dark); m.raycast = () => {}; m.renderOrder = cloth ? 1 : 0; group.add(m);
    }
  }
  const flowers = tex('img/trimlace.webp'), bow = tex('img/trimribbon.webp'); flowers.wrapT = THREE.RepeatWrapping;
  const fm = thread(flowers), fd = shade(flowers), bm = thread(bow), bd = shade(bow);
  for (const [wall, x, over, w] of lace) { const { V } = wallAt(wall), n = V / (w / REPEAT); hang(wall, fm, fd, [x - w / 2, x + w / 2, .035, V], over ? [1, 0, 1 - n, 1] : [0, 1, 1 - n, 1], () => .012); }
  const steel = new THREE.MeshBasicMaterial({ color: 0x8f9193 }), pin = new THREE.SphereGeometry(.012, 20, 14);
  for (const [wall, x, top, h, over] of ribbons) {
    const w = h * RIBBON, x0 = x - w * (over ? 1 - PIN : PIN); hang(wall, bm, bd, [x0, x0 + w, top - h, top], over ? [1, 0, 0, 1] : [0, 1, 0, 1], t => .022 * Math.min(1, (1 - t) * 6));
    const p = new THREE.Mesh(pin, steel); p.position.set(...wallAt(wall).on(x, top - .004, .014)); p.raycast = () => {}; group.add(p);
  }
  // the pearls: half spheres, drawn as points. They grow smaller where the picture ends, so the scrolls fade out and are not cut off
  const pos = [], lamp = [], rad = [];
  for (const [wall, x0, h, over] of scrolls) { const w = wallAt(wall); for (let k = 0; k < dots.length; k += 2) { const u = dots[k] / 1000 / WIDE, y = dots[k + 1] / 1000, end = Math.min(1, (1 - y) / .13, u / .03 + .2, (1 - u) / .03 + .2), x = x0 + (over ? 1 - u : u) * h * WIDE, r = h * .0024 * Math.max(0, end); if (r < .002 || y * h < .06) continue; pos.push(...w.on(x, y * h, r * .7)); lamp.push(...w.lamp(x, y * h)); rad.push(r); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lamp', new THREE.Float32BufferAttribute(lamp, 2)); g.setAttribute('rad', new THREE.Float32BufferAttribute(rad, 1));
  const pearls = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...base, uH }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 lamp; attribute float rad; uniform sampler2D tLight; uniform float uGain, uH; varying vec3 vL; varying float vA; void main(){ vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float px = rad * 2.5 * uH * projectionMatrix[1][1] * .5 / -p.z; gl_PointSize = max(px, 2.); vA = min(1., px * px / 4. * 1.3); vL = texture2D(tLight, lamp).rgb * uGain; }`,
    fragmentShader: `varying vec3 vL; varying float vA; void main(){ vec2 q = (gl_PointCoord - .5) * 2.5; float d = dot(q, q), s = max(0., 1. - length(q - vec2(.12, .3)) / 1.05); // the ball, and its small shadow below
        float ball = 1. - smoothstep(.82, 1., d); vec3 n = vec3(q.x, -q.y, sqrt(max(0., 1. - d))); float k = max(dot(n, vec3(.10, .72, .69)), 0.); vec3 c = (vL * 2.5 + .05) * (.30 + .75 * k) + (vL * 2.5 + .12) * pow(max(dot(n, vec3(.05, .45, .89)), 0.), 40.);
        float a = mix(s * .45, 1., ball); if (a < .01) discard; gl_FragColor = vec4(c * ball / max(a, .001), a * vA);
        #include <colorspace_fragment>
      }` }));
  pearls.raycast = () => {}; pearls.frustumCulled = false; pearls.layers.set(1); group.add(pearls); // layer 1: not drawn in the floor's reflection
  return { group, height: h => { uH.value = h; } };
}
