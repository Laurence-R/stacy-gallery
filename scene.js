// Builds the exhibition: rooms with pre-computed light, the works, the wall texts, lace and brushes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { surfaces, boxes, spots, studio, studioLamps, hang, beadSpots, plinthW, plinthH, beadR, notice, rooms, doors, props, titleLamp, AXIS } from './layout.js';
import { at, size } from './lightmap.js';
import { fingers } from './fingers.js';
import { title } from './title.js';
import { starlight } from './stars.js';
import { trimmings } from './trim.js';
import { buildStudio } from './studio.js';
import { baked } from './studiolight.js';
import { sculpt } from './relief.js';
import { artist, works, featured, news, cv, about, contact, brushes } from './content.js';

export { THREE };
const INK = '#141617', SOFT = '#3c3f41', HEAD = '"LXGW WenKai TC", "Noto Serif TC", serif', BODY = '"Noto Sans TC", sans-serif';

export function buildScene(renderer, { reflect = true } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c0b0d);
  const manager = new THREE.LoadingManager(), loader = new THREE.TextureLoader(manager), maxA = renderer.capabilities.getMaxAnisotropy();
  const tex = (url, o = {}) => { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxA); return Object.assign(t, o); };
  const picks = [], solids = [], wind = { value: 0 }, puff = { value: 0 }; // wind: seconds, moves the lace a little
  const plain = o => new THREE.MeshBasicMaterial(o);

  // ---- light for the things that are not pre-lit (sides of canvases, brushes, scanned models)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6f6b66, .75)); const sun = new THREE.DirectionalLight(0xfffaf2, .5); sun.position.set(.3, 1, .25); scene.add(sun);
  const pm = new THREE.PMREMGenerator(renderer);
  const envOf = (wall, lights) => { const s = new THREE.Scene(), room = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), plain({ color: wall, side: THREE.BackSide })); s.add(room); for (const [x, y, z, w, h, k] of lights) { const p = new THREE.Mesh(new THREE.CircleGeometry(.5, 40).scale(w, h, 1), plain({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p); } return pm.fromScene(s, .025, .1, 30).texture; };
  scene.environment = envOf(0x262626, [[0, 2.9, 0, 1.4, 1.4, 7]]);
  const nightEnv = envOf(0x0a080d, [[1.3, 2.8, .9, .75, .75, 26], [-3, 2.4, -1.6, .8, .8, 7]]);

  // ---- rooms
  const light = tex('img/light.webp', { anisotropy: 1, generateMipmaps: false, minFilter: THREE.LinearFilter });
  const V3 = a => new THREE.Vector3(...a), GAIN = 1.12;
  function surfaceGeometry(list, asFloor) {
    const pos = [], uv = [], col = [], idx = [];
    for (const i of list) {
      const s = surfaces[i], [ax, ay, aw, ah] = at[i], U = Math.hypot(...s.u), V = Math.hypot(...s.v), o = V3(s.o), u = V3(s.u), v = V3(s.v);
      const quad = (a, b, c, d, k = 1, lift = 0) => { const n = pos.length / 3, nn = u.clone().cross(v).normalize().multiplyScalar(lift); for (const [p, q] of [[a, c], [b, c], [b, d], [a, d]]) { const w = o.clone().addScaledVector(u, p / U).addScaledVector(v, q / V).add(nn); if (asFloor) pos.push(w.x, -w.z, 0); else pos.push(w.x, w.y, w.z); uv.push((ax + aw * p / U) / size[0], 1 - (ay + ah * q / V) / size[1]); col.push(s.c[0] * k, s.c[1] * k, s.c[2] * k); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
      if (s.kind !== 'wall') { quad(0, U, 0, V); continue; }
      let x = 0; // edges overlap the ceiling and floor by a centimetre so no light leaks through the joints
      const side = (a, b, h) => { quad(a, b, -.01, h); quad(a, b, h, V + .01); }, skirt = (a, b) => quad(a, b, 0, .035, .3, .002);
      for (const [a, b, h] of [...s.cut].sort((p, q) => p[0] - q[0])) { side(x, a, h); skirt(x, a); quad(a, b, h, V + .01); x = b; }
      side(x, U, s.cut.length ? s.cut[0][2] : V / 2); skirt(x, U);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const ids = surfaces.map((s, i) => i), shell = new THREE.Mesh(surfaceGeometry(ids.filter(i => surfaces[i].kind !== 'floor')), new THREE.MeshBasicMaterial({ map: light, vertexColors: true, color: new THREE.Color(GAIN, GAIN, GAIN), dithering: true }));
  scene.add(shell); solids.push(shell);

  // ---- floor: polished, with a soft mirror image of the room
  const floorGeo = surfaceGeometry(ids.filter(i => surfaces[i].kind === 'floor'), true);
  const floorShader = {
    name: 'GalleryFloor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tLight: { value: null }, tGrain: { value: null }, uGain: { value: GAIN } },
    vertexShader: `uniform mat4 textureMatrix; attribute vec3 color; varying vec4 vR; varying vec2 vL; varying vec3 vC; varying vec3 vW;
      void main(){ vR = textureMatrix * vec4(position,1.); vL = uv; vC = color; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tDiffuse, tLight, tGrain; uniform float uGain; varying vec4 vR; varying vec2 vL; varying vec3 vC; varying vec3 vW;
      #include <common>
      #include <dithering_pars_fragment>
      void main(){
        float g = texture2D(tGrain, vW.xz*.21).r + texture2D(tGrain, vW.zx*.93+.37).r*.5 - .75;
        vec3 lit = texture2D(tLight, vL).rgb * uGain;
        vec3 c = vC * lit * (1. + g*.55);
        // joints between the poured slabs
        vec2 j = abs(fract(vW.xz/3.+.5)-.5)*3.; float w = fwidth(vW.x)+fwidth(vW.z); float line = 1.-smoothstep(.004,.004+w,min(j.x,j.y)); c *= 1.-line*.28*clamp(.012/w,0.,1.);
        #ifdef MIRROR
        vec3 e = normalize(cameraPosition - vW); float f = .045 + .55*pow(1.-clamp(e.y,0.,1.),3.2); f *= .85 + g*.6;
        vec2 p = vR.xy/vR.w; float d = .0016 + .006*(1.-e.y); vec3 m = texture2D(tDiffuse,p).rgb*.2;
        for (int i=0;i<8;i++){ float a = float(i)*2.399+.5, r = sqrt((float(i)+.8)/8.)*d; m += min(texture2D(tDiffuse, p+vec2(cos(a),sin(a)*1.9)*r).rgb, vec3(1.6))*.1; }
        c = mix(c, m, f);
        #endif
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
        #include <dithering_fragment>
      }`
  };
  const grain = loader.load('img/grain.jpg'); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.anisotropy = Math.min(4, maxA);
  let mirror = null; const setU = m => { m.uniforms.tLight.value = light; m.uniforms.tGrain.value = grain; m.dithering = true; return m; };
  const matte = setU(new THREE.ShaderMaterial({ ...floorShader, uniforms: THREE.UniformsUtils.clone(floorShader.uniforms), dithering: true })); matte.uniforms.textureMatrix.value = new THREE.Matrix4();
  const floor = new THREE.Mesh(floorGeo, matte); floor.rotation.x = -Math.PI / 2; scene.add(floor); solids.push(floor); floor.userData.floor = true;
  if (reflect) { mirror = new Reflector(floorGeo, { shader: floorShader, textureWidth: 512, textureHeight: 512, multisample: 0 }); setU(mirror.material); mirror.material.defines = { MIRROR: 1 }; mirror.rotation.x = -Math.PI / 2; mirror.raycast = () => {}; scene.add(mirror); floor.material = plain({ colorWrite: false, depthWrite: false }); }

  // spotlight housings
  const can = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .045, .17, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc4c5c6, roughness: .6 }), spots.length), lens = new THREE.InstancedMesh(new THREE.CircleGeometry(.036, 20), plain({ color: 0xfffaf0 }), spots.length), stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(.008, .008, 1, 6), new THREE.MeshStandardMaterial({ color: 0xc4c5c6 }), spots.length), o3 = new THREE.Object3D();
  spots.forEach((s, i) => { const f = V3(s.from), t = V3(s.to), dir = t.clone().sub(f).normalize(); o3.scale.set(1, 1, 1); o3.position.copy(f).addScaledVector(dir, -.06); o3.lookAt(t); o3.updateMatrix(); can.setMatrixAt(i, o3.matrix); o3.position.copy(f).addScaledVector(dir, .026); o3.updateMatrix(); lens.setMatrixAt(i, o3.matrix); const top = Object.values(rooms).find(r => f.x > r.x[0] && f.x < r.x[1] && f.z > r.z[0] && f.z < r.z[1]).h; o3.rotation.set(0, 0, 0); o3.scale.set(1, top - f.y, 1); o3.position.set(f.x, (top + f.y) / 2, f.z); o3.updateMatrix(); stem.setMatrixAt(i, o3.matrix); const tone = new THREE.Color(f.x < -6.4 ? 0x141216 : 0xffffff); can.setColorAt(i, tone); stem.setColorAt(i, tone); });
  scene.add(can, lens, stem);

  // ---- words on the walls
  const words = [];
  const wrap = (g, text, w) => { const out = []; let line = ''; for (const ch of text.match(/[\x21-\x7e]+—?\s?|[^]/gu)) { /* a Latin word stays whole */ if (g.measureText(line + ch).width > w && !'，。、；：」』）！？'.includes(ch)) { out.push(line); line = ch; } else line += ch; } out.push(line); return out; };
  function wallText(p, n, w, h, ppm, paint, o = {}) {
    const c = document.createElement('canvas'); c.width = Math.round(w * ppm); c.height = Math.round(h * ppm); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxA); t.premultiplyAlpha = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plain({ map: t, transparent: true, premultipliedAlpha: true, depthWrite: false })); m.position.set(p[0] + n[0] * .006, p[1], p[2] + n[2] * .006); m.rotation.y = Math.atan2(n[0], n[2]); scene.add(m);
    // lengths are in metres; letters are set at a thousand times that size because browsers space tiny type badly
    const x2 = c.getContext('2d'), g = { fillText: (s, x, y) => { x2.fillText(s, x * 1000, y * 1000); if (g.stroke) { x2.lineWidth = g.stroke * 1000; x2.strokeStyle = x2.fillStyle; x2.strokeText(s, x * 1000, y * 1000); } }, fillRect: (x, y, a, b) => x2.fillRect(x * 1000, y * 1000, a * 1000, b * 1000), measureText: s => ({ width: x2.measureText(s).width / 1000 }), set(px, fam, col, align, sp) { x2.font = `${px * 1000}px ${fam}`; x2.fillStyle = col; x2.textAlign = align; x2.letterSpacing = sp * 1000 + 'px'; }, set fillStyle(v) { x2.fillStyle = v; } };
    const draw = () => { x2.setTransform(1, 0, 0, 1, 0, 0); x2.clearRect(0, 0, c.width, c.height); x2.scale(ppm / 1000, ppm / 1000); g.stroke = 0; paint(g, w, h); t.needsUpdate = true; }; words.push(draw); draw();
    if (o.pick) { m.userData.pick = o.pick; m.userData.label = o.label; picks.push(m); } return m;
  }
  const F = (g, px, fam, col, align = 'left', sp = 0) => g.set(px, fam, col, align, sp);
  const rule = (g, x, y, w, col = 'rgba(46,49,51,.35)') => { g.fillStyle = col; g.fillRect(x, y, w, .006); };
  wallText([5, 1.72, 3.7], [-1, 0, 0], 3.1, 1.9, 420, (g, w) => { F(g, .24, HEAD, INK); g.fillText('最新消息', 0, .3); rule(g, 0, .48, w); let y = .82; for (const [d, t] of news) { F(g, .105, BODY, SOFT); g.fillText(d, 0, y); F(g, .125, BODY, INK); for (const l of wrap(g, t, w - .75)) { g.fillText(l, .72, y); y += .19; } y += .17; } }, { pick: { sheet: 'news' }, label: '最新消息' });
  wallText([-5, 2.62, 3.7], [1, 0, 0], 3.3, .4, 420, (g, w) => { F(g, .24, HEAD, INK); g.fillText('作品精選', 0, .28); });
  wallText([-6, 1.62, -7.4], [1, 0, 0], 1.95, .8, 440, (g, w) => { F(g, .17, HEAD, INK, 'right'); g.fillText('無光之境系列作品', w, .32); });
  wallText([6, 1.62, -7.55], [-1, 0, 0], 1.75, .8, 440, (g, w) => { F(g, .17, HEAD, INK); g.fillText('藝術家的房間', 0, .2); rule(g, 0, .32, 1.2); F(g, .1, BODY, INK); g.fillText('履歷、介紹、聯絡方式', 0, .52); });
  wallText([10.4, 1.95, -14], [0, 0, 1], 6.6, 2.1, 300, (g, w) => {
    F(g, .26, HEAD, INK); g.fillText('藝術履歷', 0, .3); F(g, .15, HEAD, INK, 'right'); g.fillText(`${artist.name} ${artist.latin}`, w, .16); F(g, .09, BODY, SOFT, 'right'); g.fillText(artist.born, w, .36); rule(g, 0, .5, w);
    const xs = [0, 2.0, 4.1], ws = [1.95, 2.05, 2.5]; cv.forEach(([h, rows], i) => { const x = xs[i]; F(g, .15, HEAD, INK); g.fillText(h, x, .84); let y = 1.12; for (const [a, b] of rows) { F(g, .088, BODY, SOFT); g.fillText(a, x, y); F(g, .088, BODY, INK); for (const l of wrap(g, b, ws[i] - .3)) { g.fillText(l, x + .3, y); y += .14; } y += .07; } });
  }, { pick: { sheet: 'cv' }, label: '藝術履歷' });
  wallText([10.4, 2.05, -5.4], [0, 0, -1], 6.6, 2.3, 300, (g, w) => {
    F(g, .26, HEAD, INK); g.fillText('個人介紹', 0, .3); rule(g, 0, .46, w);
    about.forEach(([h, t, hEn, tEn], i) => { const x = i * w / 4, cw = w / 4 - .2; F(g, .15, HEAD, INK); g.fillText(h, x, .76); F(g, .09, BODY, INK); wrap(g, t, cw).forEach((l, k) => g.fillText(l, x, .99 + k * .145)); F(g, .095, HEAD, INK); g.fillText(hEn, x, 1.52); F(g, .068, BODY, INK); wrap(g, tEn, cw).forEach((l, k) => g.fillText(l, x, 1.67 + k * .1)); });
  }, { pick: { sheet: 'about' }, label: '個人介紹' });
  wallText([6.4, 1.72, -12.35], [1, 0, 0], 2.5, 1.5, 420, (g, w) => { F(g, .24, HEAD, INK); g.fillText('聯絡方式', 0, .3); rule(g, 0, .48, w); F(g, .15, HEAD, INK); g.fillText(contact.mail, 0, .82); F(g, .1, BODY, INK); contact.links.forEach((l, k) => g.fillText(`${l[0]} ${l[1]}`, 0, 1.1 + k * .2)); }, { pick: { sheet: 'contact' }, label: '聯絡方式' });
  wallText([14.4, .86, AXIS], [-1, 0, 0], 1.4, .3, 420, (g, w) => { F(g, .13, HEAD, INK, 'center', .03); g.fillText(artist.name, w / 2, .17); });
  wallText([studio.floor.x[0], studio.floor.y / 2, AXIS], [-1, 0, 0], 1.4, .09, 900, (g, w) => { F(g, .052, HEAD, '#e9e6df', 'center', .012); g.fillText(`${artist.name}的工作室`, w / 2, .064); });
  const all = [artist, works, news, cv, about, contact].map(x => JSON.stringify(x)).join('') + '最新消息作品精選無光之境系列正在製藝術家的房間工作室履歷介紹聯絡方式媒材尺寸年份';
  const redraw = () => words.forEach(f => f());
  Promise.all([document.fonts.load(`32px "LXGW WenKai TC"`, all), document.fonts.load(`32px "Noto Sans TC"`, all)]).then(redraw, () => {});

  // ---- works. A scanned model at models/<id>.glb takes the place of the stand-in once its id is listed in models/models.json
  const manifest = fetch('models/models.json').then(r => r.ok ? r.json() : []).catch(() => []), gltf = new GLTFLoader();
  function withModel(id, stand, { floor: sit = false } = {}) {
    const holder = new THREE.Group(); holder.add(stand);
    manifest.then(list => { if (!list.includes(id)) return; gltf.load(`models/${id}.glb`, g => { const m = g.scene, b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), t = stand.userData.size, k = Math.min(t[0] / s.x, t[1] / s.y); m.scale.setScalar(k); m.position.set(-c.x * k, (sit ? -b.min.y : -c.y) * k, (sit ? -c.z : -b.min.z) * k); holder.remove(stand); holder.add(m); }); });
    return holder;
  }
  const edge = new THREE.MeshStandardMaterial({ color: 0xdcd6cf, roughness: .9, envMapIntensity: .3 }), dark = new THREE.MeshStandardMaterial({ color: 0x3b2833, roughness: .9, envMapIntensity: .2 }), zinc = new THREE.MeshStandardMaterial({ color: 0xb4b6bb, roughness: .4, metalness: .8 });
  const slab = (w, h, d, map, side, k = 1) => { const f = plain({ map, color: new THREE.Color(k, k, k) }), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, f, side]); m.position.z = d / 2; return m; };
  const items = {}, tags = {};
  for (const [id, a] of Object.entries(hang)) {
    const g = new THREE.Group();
    if (a.shape === 'disc') { const face = new THREE.Mesh(new THREE.CircleGeometry(a.w / 2, 128), plain({ map: tex('img/cover-base.jpg'), color: new THREE.Color(1.1, 1.1, 1.1) })); face.position.z = a.d; const rim = new THREE.Mesh(new THREE.CylinderGeometry(a.w / 2, a.w / 2, a.d, 128, 1, true).rotateX(Math.PI / 2), edge); rim.position.z = a.d / 2; g.add(face, rim); }
    else if (a.shape === 'panel') { g.add(slab(a.w, a.h, a.d, tex(id === 'blind' ? 'img/blind-back.jpg' : `img/${id}-plate.jpg`), zinc, 1.05)); const b = a.board, m = slab(b.w * a.w, b.h * a.h, b.d, tex(`img/${id}-board.jpg`), edge, 1.05); m.position.set(b.x * a.w, b.y * a.h, a.d + b.d / 2); g.add(m); }
    else g.add(slab(a.w, a.h, a.d, tex(`img/${id}.jpg`), id === 'glow' ? dark : edge, id === 'glow' ? 1.08 : 1));
    if (fingers[id]) { const parts = sculpt(fingers[id], a.w, tex(`img/${id}-parts.jpg`), tex(`img/${id}-skin.jpg`), a.shape === 'disc' ? 1.1 : 1.05); parts.position.z = a.d + (a.board ? a.board.d : 0) + (a.board ? .0005 : 0); g.add(parts); } // the fingers stand off the board
    g.userData.size = [a.w, a.h]; const holder = withModel(id, g); holder.position.set(a.p[0] + a.n[0] * .012, a.p[1], a.p[2] + a.n[2] * .012); holder.rotation.y = Math.atan2(a.n[0], a.n[2]); scene.add(holder);
    const i = works.findIndex(w => w.id === (a.of || id)), whole = a.of ? together(a.of) : a;
    if (i >= 0) { holder.userData.pick = { work: i }; holder.userData.label = works[i].t; picks.push(holder); if (!items[i]) { items[i] = { c: [...whole.p], n: whole.n, w: whole.w, h: whole.h, wall: true }; label(i, whole); } }
    else { holder.userData.pick = { sheet: 'about' }; holder.userData.label = '個人介紹'; picks.push(holder); }
  }
  // the parts of one work, taken as a single picture (parts side by side on the same wall)
  function together(of) {
    const l = Object.values(hang).filter(a => a.of === of), n = l[0].n, k = n[0] ? 2 : 0, lo = Math.min(...l.map(a => a.p[k] - a.w / 2)), hi = Math.max(...l.map(a => a.p[k] + a.w / 2)), p = [...l[0].p]; p[k] = (lo + hi) / 2;
    return { p, n, w: hi - lo, h: Math.max(...l.map(a => a.h)) };
  }
  // small label to the right of each work
  function label(i, a) {
    const tag = new THREE.Group(); scene.add(tag); tags[i] = tag;
    const w = works[i], side = [a.n[2], 0, -a.n[0]], x = a.w / 2 + .26, p = [a.p[0] + side[0] * x, 1.28, a.p[2] + side[2] * x], night = a.p[0] < -6.4;
    const card = new THREE.Mesh(new THREE.BoxGeometry(.3, .19, .006), plain({ color: night ? 0x1d1921 : 0xd2d0cb })); card.position.set(p[0] + a.n[0] * .003, p[1], p[2] + a.n[2] * .003); card.rotation.y = Math.atan2(a.n[0], a.n[2]); tag.add(card);
    tag.add(wallText([p[0] + a.n[0] * .002, p[1], p[2] + a.n[2] * .002], a.n, .3, .19, 1500, g => { F(g, Math.min(.026, .27 / w.t.length), HEAD, night ? '#efe9f0' : INK); g.fillText(w.t, .012, .045); [['媒材', w.m], ['尺寸', w.s], ['年份', w.y]].forEach(([k, v], r) => { F(g, .0125, BODY, night ? '#a79fae' : SOFT); g.fillText(k, .022, .085 + r * .034); F(g, .0125, BODY, night ? '#efe9f0' : INK); g.fillText(v, .06, .085 + r * .034); }); }));
  }
  // three small versions of the works in the entrance lead to the works themselves. They hang straight on the wall, with no card behind them
  const haze = round => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(0,0,0,.34)'; if (round) { g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill(); } else g.fillRect(14, 14, 100, 100); return new THREE.CanvasTexture(c); };
  let left = 5.31; // where the first one starts; the gaps between them are equal
  featured.forEach(id => {
    const i = works.findIndex(w => w.id === id), w = works[i], a = hang[id], round = a.shape === 'disc', g = new THREE.Group(), f = .4 /* one scale for all three */, W = a.w * f, H = a.h * f, d = .022, z = left - W / 2, map = tex(w.img);
    left -= W + .27;
    if (round) {
      const geo = new THREE.CircleGeometry(W / 2, 96), uv = geo.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setXY(n, .5 + (uv.getX(n) - .5) * .97, .5 + (uv.getY(n) - .5) * .97); // just inside the rim, so nothing of the photograph's background shows
      const face = new THREE.Mesh(geo, plain({ map })); face.position.z = d; const rim = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, W / 2, d, 96, 1, true).rotateX(Math.PI / 2), edge); rim.position.z = d / 2; g.add(face, rim);
    } else g.add(slab(W, H, d, map, id === 'glow' ? dark : edge));
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.28, H * 1.28), plain({ map: haze(round), transparent: true, depthWrite: false })); sh.position.set(.004, -.014, .002); sh.raycast = () => {}; g.add(sh);
    g.position.set(-4.998, 1.74, z); g.rotation.y = Math.PI / 2; scene.add(g); g.userData = { pick: { work: i }, label: `走到${w.t}` }; picks.push(g);
    wallText([-5, 1.16, z], [1, 0, 0], 1.1, .16, 700, (c, W) => { F(c, .066, HEAD, INK, 'center'); c.fillText(w.t, W / 2, .1); }, { pick: { work: i }, label: `走到${w.t}` });
  });

  // ---- beads: a rounded dome cut flat underneath; the photograph is laid on from the angle it was taken
  const beadGeo = new THREE.SphereGeometry(1, 72, 48, 0, Math.PI * 2, 0, Math.PI * .655);
  { const p = beadGeo.attributes.position, uv = beadGeo.attributes.uv, e = 52 * Math.PI / 180, s = Math.sin(e), c = Math.cos(e); for (let k = 0; k < p.count; k++) uv.setXY(k, .5 + p.getX(k) * .478, .5 + (p.getY(k) * c - p.getZ(k) * s) * .478); }
  const sink = -Math.cos(Math.PI * .655) * beadR;
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  beadSpots.forEach((b, k) => {
    const i = works.findIndex(w => w.id === 'bead' + String(k + 1).padStart(2, '0')), map = tex(works[i].img);
    const m = new THREE.Mesh(beadGeo, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1.15, roughness: .07, envMap: nightEnv, envMapIntensity: 1 })); m.scale.setScalar(beadR); m.position.y = sink;
    const g = new THREE.Group(); g.add(m); g.userData.size = [beadR * 2, beadR * 2]; const holder = withModel(works[i].id, g, { floor: true }); holder.position.set(b.x, plinthH, b.z); holder.rotation.y = b.f > 0 ? 0 : Math.PI; scene.add(holder);
    holder.userData.pick = { work: i }; holder.userData.label = works[i].t; picks.push(holder); items[i] = { c: [b.x, plinthH + .1, b.z], n: [0, 0, b.f], w: .36, h: .36, bead: true };
    wallText([b.x, plinthH - .1, b.z + b.f * (plinthW / 2)], [0, 0, b.f], .3, .08, 900, (c, W) => { F(c, .032, HEAD, '#a79fae', 'center'); c.fillText(works[i].t.replace(/[《》]/g, ''), W / 2, .045); });
  });

  // ---- the notice beside the door of the dark room
  {
    const { w, h, y } = notice, g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x8d9092, roughness: .35, metalness: .7, envMapIntensity: 1.6 }), add = (geo, y, z, mat = steel) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, z); m.raycast = () => {}; g.add(m); return m; };
    add(new THREE.CylinderGeometry(.21, .215, .016, 56), .009, 0); add(new THREE.CylinderGeometry(.015, .015, y - .05, 16), (y - .05) / 2 + .01, -.025);
    const plate = new THREE.Group(); plate.position.y = y; plate.rotation.x = -.2; g.add(plate); const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, .016), plain({ color: 0x141415 })); back.raycast = () => {}; plate.add(back);
    const t = wallText([0, 0, 0], [0, 0, 1], w, h, 900, (c, W) => { F(c, .132, HEAD, '#f4f1ea', 'center', .016); c.fillText('正在製作', W / 2 + .008, .235); c.fillStyle = 'rgba(244,241,234,.4)'; c.fillRect(W / 2 - .24, .295, .48, .003); F(c, .045, HEAD, '#d6d2c9', 'center', .003); c.fillText('Work in Progress', W / 2, .375); }); t.position.set(0, 0, .0095); t.raycast = () => {}; plate.add(t);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(.74, .74), plain({ map: soft, transparent: true, depthWrite: false })); sh.raycast = () => {}; sh.rotation.x = -Math.PI / 2; sh.position.y = .004; g.add(sh);
    g.position.set(notice.p[0], 0, notice.p[1]); g.rotation.y = Math.atan2(notice.n[0], notice.n[2]); scene.add(g);
  }

  // ---- a little starlight and lace on the walls
  const stars = starlight(light, GAIN), trims = trimmings(light, GAIN, u => tex(u), wind); scene.add(stars.group, trims.group);

  // ---- her studio, set out as an exhibit (studio.js); her five brushes lie on the counter
  scene.add(buildStudio(THREE, baked, GAIN, studioLamps.map(l => l.from)));
  function brush(sp) {
    const b = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: .9, roughness: .28 }), hm = new THREE.MeshStandardMaterial({ color: sp.handle, roughness: .35 });
    const h = new THREE.Mesh(new THREE.CylinderGeometry(sp.hw * .95, sp.hw * .5, sp.len, 20), hm); h.position.y = -sp.len / 2; b.add(h);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(sp.bw * .5, sp.hw * .95, .45, 24), sp.noFerrule ? hm : metal); f.position.y = .22; if (sp.flat) f.scale.z = .45; b.add(f);
    const g = new THREE.CylinderGeometry(sp.bw * .48, sp.bw * .5, sp.bl, 24, 6), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y > sp.bl * .3) { const s = sp.flat ? 1 : 1 - (y - sp.bl * .3) / (sp.bl * .7) * .75; p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); } } g.computeVertexNormals();
    const br = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: sp.bristle, roughness: 1, envMapIntensity: .3 })); br.position.y = .45 + sp.bl / 2; if (sp.flat) br.scale.z = .35; b.add(br); return b;
  }
  const deck = studio.counter.y[1];
  brushes.forEach((sp, k) => { const s = .088, b = brush(sp), x = 6.50 + k * .075, z = -7.29 + (k % 2) * .025, r = (k - 2) * .035; b.scale.setScalar(s); b.userData.size = [.1, .5]; const g = withModel(sp.id, b); g.rotation.set(-Math.PI / 2, 0, r); g.position.set(x, deck + sp.hw * s + .006, z); scene.add(g); const sh = new THREE.Mesh(new THREE.PlaneGeometry(.055, .54), plain({ map: soft, transparent: true, depthWrite: false })); sh.rotation.set(-Math.PI / 2, 0, r); sh.position.set(x + .005, deck + .0015, z + .03); scene.add(sh); });

  // ---- her easel and stool, reconstructed from the videos she filmed walking around them
  for (const [id, a] of Object.entries(props)) {
    const g = new THREE.Group(), map = tex(`img/${id}.jpg`); g.position.set(a.p[0], 0, a.p[1]); g.rotation.y = a.r; scene.add(g);
    for (const [x, z] of a.feet) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(.13, .13), plain({ map: soft, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(x, .004, z); sh.raycast = () => {}; g.add(sh); }
    manager.itemStart(id); fetch(`models/${id}.json`).then(r => r.json()).then(d => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2)); geo.setIndex(d.i);
      const m = new THREE.Mesh(geo, plain({ map, color: new THREE.Color(.42, .41, .40) })); m.raycast = () => {}; g.add(m);
    }).catch(e => { console.warn('missing', id, e); g.visible = false; }).finally(() => manager.itemEnd(id));
  }

  // ---- the title wall: her lace, cut out of its background, hangs a little in front of the plain wall and throws a fine shadow on it.
  // The black letters are solid; they stand on the wall, come through the lace and reach a few centimetres into the room.
  {
    const r = rooms.lobby, z = r.z[0], si = surfaces.findIndex(s => s.kind === 'wall' && s.o[0] === r.x[0] && s.o[2] === z && s.u[0] > 0), [ax, ay, aw, ah] = at[si], W = r.x[1] - r.x[0], H = r.h, D = doors.filter(d => d.b === 'lobby'), cell = .1;
    const pos = [], uv = [], idx = [], seen = new Map();
    const vert = (x, y) => { const k = x.toFixed(3) + ',' + y.toFixed(3); if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(x, y, 0); uv.push((ax + aw * (x - r.x[0]) / W) / size[0], 1 - (ay + ah * y / H) / size[1]); } return seen.get(k); };
    const xs = [], ys = []; for (let k = 0; k <= Math.round(W / cell); k++) xs.push(r.x[0] + k * cell); for (let k = 0; k <= Math.round(H / cell); k++) ys.push(k * cell);
    for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < xs.length; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; if (D.some(d => cx > d.x[0] && cx < d.x[1] && cy < d.h)) continue; const a = vert(xs[i], ys[j]), b = vert(xs[i + 1], ys[j]), c = vert(xs[i + 1], ys[j + 1]), e = vert(xs[i], ys[j + 1]); idx.push(a, b, c, a, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const cloth = loader.load('img/titlelace.webp'), mask = loader.load('img/titlemask.webp'); cloth.anisotropy = Math.min(8, maxA); cloth.colorSpace = mask.colorSpace = THREE.NoColorSpace;
    const rect = d => `edge(p, vec4(${d.x[0].toFixed(3)}, -1., ${d.x[1].toFixed(3)}, ${d.h.toFixed(3)}))`, DEEP = .055, SMALL = .036;
    const uniforms = { tLight: { value: light }, tCloth: { value: cloth }, tMask: { value: mask }, uT: wind, uP: puff, uGain: { value: GAIN }, uLamp: { value: V3(titleLamp).sub(new THREE.Vector3(0, 0, z)) } };
    const shared = `uniform sampler2D tLight, tCloth, tMask; uniform float uGain; uniform vec3 uLamp; varying vec2 vL; varying vec2 vP; varying float vF;
        #include <common>
        #include <dithering_pars_fragment>
        float edge(vec2 p, vec4 b){ vec2 q = abs(p - (b.xy+b.zw)*.5) - (b.zw-b.xy)*.5; return length(max(q,0.)) + min(max(q.x,q.y),0.); }
        vec2 onWall(vec2 p){ return vec2((p.x + 5.001) / 10.002, p.y / 4.2); }
        // share of the lamp hidden by the letters, for a point that stands h in front of the wall
        float letters(vec2 p, float h){ vec2 dir = (uLamp.xy - p) / uLamp.z; float s = 0., deep = p.x > -.80 ? ${SMALL} : ${DEEP}; for (int i = 0; i < 9; i++) { float k = (float(i) + .5) / 9. * (deep - h); s = max(s, texture2D(tMask, onWall(p + dir * k)).r * (1. - .25 * float(i) / 9.)); } return s; }`;
    const back = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, dithering: true, vertexShader: `varying vec2 vL; varying vec2 vP; varying float vF; void main(){ vL = uv; vP = position.xy; vF = 0.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: shared + `void main(){ vec2 p = vP, dir = (uLamp.xy - p) / uLamp.z; float s = 0.; for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566; s += texture2D(tCloth, onWall(p + dir * .016 + vec2(cos(a), sin(a)) * .0032), .6).a * .2; }
          vec3 c = vec3(.50, .50, .495) * (1. - .52 * s) * (1. - .8 * letters(p, 0.)); c *= texture2D(tLight, vL).rgb * uGain; gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          #include <dithering_fragment>
        }` }));
    back.position.z = z + .002; back.raycast = () => {}; scene.add(back);
    const cover = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, dithering: true,
      vertexShader: `uniform float uT, uP; varying vec2 vL; varying vec2 vP; varying float vF;
        float edge(vec2 p, vec4 b){ vec2 q = abs(p - (b.xy+b.zw)*.5) - (b.zw-b.xy)*.5; return length(max(q,0.)) + min(max(q.x,q.y),0.); }
        void main(){ vL = uv; vP = position.xy; vec2 p = position.xy; float e = min(min(${D.map(rect).join(', ')}), min(p.y, ${H.toFixed(2)} - p.y)); float s = smoothstep(0., .5, e);
          float f = sin(p.x*3.1 + sin(p.y*.9 + uT*.35)*.8 + uT*.42) * .6 + sin(p.x*1.3 - p.y*1.1 + uT*.55) * .4; vF = f * s; vec3 q = position; q.z += .006 + s * (.010 + (.004 + uP*.004) * f); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`,
      fragmentShader: shared + `
        void main(){
          vec2 p = vP; vec4 t = texture2D(tCloth, onWall(p)); float a = t.a; vec3 c = pow(t.rgb, vec3(2.2)) * vec3(1.06, 1.055, 1.04);
          float up = texture2D(tCloth, onWall(p + vec2(0., .006))).a; c *= 1. + clamp((a - up) * .35, -.15, .15);   // each cord is lit from above
          float d = min(${D.map(rect).join(', ')}), fw = fwidth(p.x) + fwidth(p.y);
          float tape = 1. - smoothstep(.034 - fw, .034 + fw, d); c = mix(c, vec3(.80,.797,.79) * (.97 + .03 * sin((p.x + p.y) * 900.)), tape); a = max(a, tape);
          c *= (.985 + .05 * vF) * (1. - .8 * letters(p, .016)); c *= texture2D(tLight, vL).rgb * uGain;
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
          #include <dithering_fragment>
        }` }));
    cover.position.z = z; cover.raycast = () => {}; cover.renderOrder = 1; scene.add(cover);
    // the letters: outlines from her picture (title.js), given depth. Black paint, so only the edges turned to the lamp show grey
    const trace = (P, a) => { for (let k = 0; k < a.length; k += 2) k ? P.lineTo(a[k], a[k + 1]) : P.moveTo(a[0], a[1]); P.closePath(); return P; };
    const ink = new THREE.ShaderMaterial({ uniforms, dithering: true,
      vertexShader: `varying vec3 vN, vW; void main(){ vN = normal; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D tLight; uniform vec3 uLamp; varying vec3 vN, vW;
        #include <common>
        #include <dithering_pars_fragment>
        void main(){ vec3 n = normalize(vN), l = normalize(uLamp - vW), e = normalize(cameraPosition - vec3(0., 0., ${z.toFixed(3)}) - vW), h = normalize(l + e);
          float side = 1. - smoothstep(.75, .95, n.z), k = max(dot(n, l), 0.); vec3 c = vec3(.0035) + vec3(.0055) * k + side * vec3(.105, .102, .097) * k + side * vec3(.010) + vec3(.05) * pow(max(dot(n, h), 0.), 60.) * k;
          gl_FragColor = vec4(c * (.45 + .55 * smoothstep(0., .03, vW.z)), 1.);
          #include <colorspace_fragment>
          #include <dithering_fragment>
        }` });
    for (const big of [1, 0]) {
      const shapes = title.filter(t => t[0] === big).map(([, o, ...holes]) => { const s = trace(new THREE.Shape(), o); s.holes = holes.map(q => trace(new THREE.Path(), q)); return s; }), b = big ? .0022 : .0008;
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shapes, { depth: (big ? DEEP : SMALL) - b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 1 }), ink); m.position.z = z; m.raycast = () => {}; scene.add(m);
    }
  }

  // ---- the cream lace ribbon, laid over the table
  const lace = tex('img/lace.webp', { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.RepeatWrapping }), LA = 1107 / 492;
  { // runner: from the wall across the counter, over its front edge and down
    const X = studio.counter.x[1], w = .3, pts = [[6.41, deck + .004], [6.6, deck + .004], [X - .03, deck + .004], [X + .008, deck - .006], [X + .012, deck - .05], [X + .012, deck - .13], [X + .014, deck - .215]].map(p => new THREE.Vector3(p[0], p[1], 0)), c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), N = 90, L = c.getLength(), pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N); for (const s of [0, 1]) { pos.push(p.x, p.y, -7.27 - (s - .5) * w); uv.push(s, i / N * L / (w * LA)); } if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N); for (const s of [0, 1]) { pos.push(p.x + 11.2 + (s - .5) * w, p.y, p.z); uv.push(s, i / N * L / (w * LA)); } if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, plain({ map: lace, color: new THREE.Color(.56, .55, .54), transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.raycast = () => {}; m.renderOrder = 2; scene.add(m);
  }

  // wood grain over the pre-lit bench and table
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 256);
    for (let k = 0; k < 340; k++) { const y = rnd() * 256, a = rnd() * 5, f = 90 + rnd() * 160; g.strokeStyle = `rgba(${95 + rnd() * 40 | 0},${60 + rnd() * 25 | 0},30,${.05 + rnd() * .16})`; g.lineWidth = .6 + rnd() * 2.2; g.beginPath(); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + Math.sin(x / f + k) * a); g.stroke(); }
    g.fillStyle = 'rgba(60,35,18,.5)'; for (const y of [64, 128, 192]) g.fillRect(0, y, 1024, 1.2);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const over = (w, d, x, y, z, tilt) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), plain({ map, transparent: true, blending: THREE.MultiplyBlending, depthWrite: false })); m.rotation.x = tilt; m.position.set(x, y, z); m.raycast = () => {}; m.renderOrder = -1; scene.add(m); };
    over(2.2, .45, 0, .4515, -7.725, -Math.PI / 2); 
    { const { x, z, y } = studio.counter, m = new THREE.Mesh(new THREE.PlaneGeometry(z[1] - z[0], x[1] - x[0]), plain({ map, transparent: true, blending: THREE.MultiplyBlending, depthWrite: false })); m.rotation.set(-Math.PI / 2, 0, Math.PI / 2); m.position.set((x[0] + x[1]) / 2, y[1] + .0008, (z[0] + z[1]) / 2); m.raycast = () => {}; m.renderOrder = -1; scene.add(m); }
    // the grey boards of her studio floor
    const p = document.createElement('canvas'); p.width = 1280; p.height = 1024; const q = p.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 1280, 1024);
    for (let j = 0; j < 13; j++) { const h = 1024 / 13, y = j * h; q.save(); q.beginPath(); q.rect(0, y, 1280, h); q.clip(); let x = -rnd() * 700; while (x < 1280) { const w = 620 + rnd() * 200, v = 150 + rnd() * 90 | 0; q.fillStyle = `rgb(${v},${v},${v + 3})`; q.fillRect(x, y, w, h); for (let k = 0; k < 34; k++) { const yy = y + rnd() * h, f = 60 + rnd() * 120; q.strokeStyle = `rgba(${rnd() > .3 ? '40,40,44' : '255,255,255'},${.05 + rnd() * .16})`; q.lineWidth = .6 + rnd() * 2.4; q.beginPath(); for (let u = x; u <= x + w; u += 20) q.lineTo(Math.min(u, x + w), yy + Math.sin(u / f + k) * 3); q.stroke(); } q.fillStyle = 'rgba(12,12,14,.65)'; q.fillRect(x, y, 2, h); x += w; } q.restore(); q.fillStyle = 'rgba(12,12,14,.65)'; q.fillRect(0, y, 1280, 1.6); }
    const boards = new THREE.CanvasTexture(p); boards.colorSpace = THREE.SRGBColorSpace; boards.anisotropy = 8; const { x, z, y } = studio.floor, m = new THREE.Mesh(new THREE.PlaneGeometry(x[1] - x[0], z[1] - z[0]), plain({ map: boards, transparent: true, blending: THREE.MultiplyBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set((x[0] + x[1]) / 2, y + .001, (z[0] + z[1]) / 2); m.raycast = () => {}; m.renderOrder = -1; scene.add(m); }

  // marker on the floor where a click will take you
  const ring = new THREE.Mesh(new THREE.RingGeometry(.17, .2, 48), plain({ color: 0xe9e6df, transparent: true, opacity: .6, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .012; ring.visible = false; ring.raycast = () => {}; scene.add(ring);

  const ready = new Promise(res => { manager.onLoad = res; manager.onError = u => console.warn('missing', u); setTimeout(res, 15000); });
  return { scene, picks, solids, items, tags, stars, trims, ring, mirror, floor, matte, wind, puff, ready, dropMirror() { if (!mirror) return; scene.remove(mirror); mirror.dispose(); mirror = null; floor.material = matte; } };
}
