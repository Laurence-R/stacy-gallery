import { THREE, buildScene } from './scene.js';
import { createWalker } from './walk.js';
import { rooms, doors, roomAt, free, AXIS } from './layout.js';
import { artist, works, cats, news, cv, about, contact } from './content.js';

const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
// the two phone layouts, in the same words as style.css
const narrow = matchMedia('(max-width:760px) and (orientation:portrait),(max-width:760px) and (min-height:501px),(max-width:760px) and (pointer:fine),(max-width:760px) and (pointer:none)');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- the words, as real text in the side panel
const html = {
  news: () => `<h2>最新消息</h2><ul class="rows">${news.map(([d, t]) => `<li><span>${esc(d)}</span>${esc(t)}</li>`).join('')}</ul>`,
  cv: () => `<h2>藝術履歷</h2><img class="me" src="img/portrait.jpg" alt="${esc(artist.name)}的個人照"><p class="who">${esc(artist.name)} ${esc(artist.latin)}<br>${esc(artist.born)}</p>${cv.map(([h, r]) => `<h3>${h}</h3><ul class="rows">${r.map(([a, b]) => `<li><span>${esc(a)}</span>${esc(b)}</li>`).join('')}</ul>`).join('')}`,
  about: () => `<h2>個人介紹</h2>${about.map(([h, t, hEn, tEn]) => `<h3>${h}</h3><p>${esc(t)}</p><div class="en" lang="en"><h4>${esc(hEn)}</h4><p>${esc(tEn)}</p></div>`).join('')}`,
  works: () => `<h2>作品集</h2><div class="chips" role="group" aria-label="作品分類">${cats.map(c => `<button type="button" data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`).join('')}</div><ul class="index">${works.map((w, i) => cat === '全部' || w.cat === cat ? `<li><button type="button" data-work="${i}"><img src="${w.img}" alt="" loading="lazy"${w.cat === '珠珠' || w.id === 'cover' ? ' class="round"' : ''}><span>${esc(w.t)}</span></button></li>` : '').join('')}</ul>`,
  contact: () => `<h2>聯絡方式</h2><p>展覽邀約、合作或收藏，歡迎來信。</p><p><a class="mail" href="mailto:${contact.mail}">${contact.mail}</a></p><h3>社群</h3><ul class="links">${contact.links.map(([t, n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t} ${esc(n)}</a></li>`).join('')}</ul>`,
  help: () => `<h2>操作方式</h2>${touch ? '<dl class="keys"><dt>左下角的圓盤</dt><dd>推著走動</dd><dt>在畫面上滑動</dt><dd>轉動視角</dd><dt>點地板</dt><dd>走到那裡</dd><dt>點作品</dt><dd>走到作品前</dd><dt>看作品時滑動</dt><dd>繞著作品看</dd><dt>兩指開合</dt><dd>靠近或退後</dd>' + (document.fullscreenEnabled ? '<dt>手機橫拿</dt><dd>按「全螢幕」，畫面更大</dd>' : '') + '</dl>' : '<h3>參觀</h3><dl class="keys"><dt>點一下畫面</dt><dd>開始用滑鼠看</dd><dt>移動滑鼠</dt><dd>轉動視角</dd><dt>W A S D 或 ↑ ↓</dt><dd>走動</dd><dt>Shift</dt><dd>走快一點</dd><dt>轉動滾輪</dt><dd>往前或往後走</dd><dt>對準作品點一下</dt><dd>走到作品前</dd><dt>對準地板點一下</dt><dd>走到那裡</dd></dl><h3>看作品</h3><dl class="keys"><dt>移動滑鼠</dt><dd>繞著作品看</dd><dt>轉動滾輪</dt><dd>靠近或退後</dd><dt>點一下，或走動</dt><dd>繼續參觀</dd></dl><h3>點選單和按鈕</h3><dl class="keys"><dt>按一下滾輪</dt><dd>顯示鼠標，再按一次收起</dd><dt>Esc</dt><dd>也能顯示鼠標</dd></dl>'}`
};
let cat = '全部', open = null, walker = null, world = null;
const spots = { home: [0, 7.4, 0, .035], news: [1.5, 3.8, -Math.PI / 2, .02], works: [0, -5.4, 0, .02], cv: [10.4, -8.08, 0, .04], about: [10.4, -11.32, Math.PI, .04], contact: [9.5, -12.35, Math.PI / 2, .02] };

function inset() { // tell the camera which part of the window is covered
  if (!walker) return; document.body.classList.toggle('panel', !!open); const p = open ? $('sheet') : document.body.classList.contains('viewing') ? $('card') : null;
  if (!p) return walker.setInset(0, 0); const side = !narrow.matches;
  walker.setInset(side ? (p.offsetWidth + 24) / 2 : 0, side ? 0 : (p.offsetHeight + 12) / 2);
}
function sheet(id) {
  if (!id) { if (!open) return; open = null; $('sheet').classList.remove('on'); $('sheet').inert = true; document.querySelectorAll('nav [aria-current]').forEach(a => a.removeAttribute('aria-current')); inset(); return; }
  if (walker) walker.release(); // a panel needs the pointer
  open = id; $('body').innerHTML = html[id](); $('body').scrollTop = 0; $('sheet').inert = false; $('sheet').classList.add('on'); $('sheet').setAttribute('aria-label', $('body').querySelector('h2').textContent);
  document.querySelectorAll('nav [data-go]').forEach(a => a.dataset.go === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); inset();
}
function go(id) { hideHint(); const p = spots[id]; if (id === 'home') sheet(null); else sheet(id); if (walker && p) walker.walkTo(p[0], p[1], { yaw: p[2], pitch: p[3] }); }
function view(i) { if (!walker) return; hideHint(); sheet(null); fillCard(i); document.body.classList.add('viewing'); inset(); walker.focus(i, world.items[i]); }
function fillCard(i) { const w = works[i]; $('c-t').innerHTML = esc(w.t).replace('和', '<wbr>和'); $('c-d').innerHTML = [['媒材', w.m], ['尺寸', w.s], ['年份', w.y]].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join(''); }
const hideHint = () => { if (touch) $('hint').classList.add('off'); };
let hintTimer = 0;
function looking(on) { // the mouse turns the view, or it is a pointer again
  document.body.classList.toggle('looking', on); if (on) { document.body.classList.add('moused'); sheet(null); } clearTimeout(hintTimer);
  $('say').textContent = on ? '按一下滾輪顯示鼠標，就能點上方選單。' : '點一下畫面，繼續用滑鼠看展。'; $('hint').classList.remove('off'); if (on) hintTimer = setTimeout(() => $('hint').classList.add('off'), 6000);
}

document.addEventListener('click', e => {
  const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); return go(a.dataset.go); }
  const w = e.target.closest('[data-work]'); if (w) return view(+w.dataset.work);
  const c = e.target.closest('[data-cat]'); if (c) { cat = c.dataset.cat; $('body').innerHTML = html.works(); $('body').querySelector(`[data-cat="${cat}"]`).focus(); }
});
$('close').addEventListener('click', () => { sheet(null); $('view').focus({ preventScroll: true }); });
$('help').addEventListener('click', () => open === 'help' ? sheet(null) : (hideHint(), sheet('help')));
$('leave').addEventListener('click', e => { walker.leave(); $('view').focus({ preventScroll: true }); if (!touch && e.detail) walker.grab(); });
addEventListener('auxclick', e => { if (e.button === 1 && e.target.closest('[data-go]')) e.preventDefault(); }); // the wheel button must not open the menu in a new tab
$('prev').addEventListener('click', () => view((walker.s.item + works.length - 1) % works.length));
$('next').addEventListener('click', () => view((walker.s.item + 1) % works.length));
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (walker && walker.look.on) walker.release(); else if (open) sheet(null); else if (walker) walker.leave(); });
addEventListener('resize', inset);

// ---- a phone held sideways: the menu opens from a button, and the browser's own bars can be put away
const menu = on => { document.body.classList.toggle('menu', on); $('menu').setAttribute('aria-expanded', on); $('menu').textContent = on ? '收起' : '選單'; };
$('menu').addEventListener('click', () => menu(!document.body.classList.contains('menu')));
$('nav').addEventListener('click', () => menu(false)); $('view').addEventListener('pointerdown', () => menu(false));
if (touch && document.fullscreenEnabled) {
  $('full').hidden = false; $('full').addEventListener('click', () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p) p.catch(() => {}); });
  document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; document.body.classList.toggle('full', on); $('full').textContent = on ? '離開全螢幕' : '全螢幕'; });
}

// ---- floor plan
const NAMES = { lobby: '入口', hall: '主展廳', night: '暗房', artist: '藝術家的房間' }, SP = { lobby: 'home', hall: 'works' };
function plan() {
  const k = 6.6, X = x => (x + 15.4) * k + 3, Z = z => (z + 14) * k + 3; let o = '';
  for (const [id, r] of Object.entries(rooms)) { const x = X(r.x[0]), y = Z(r.z[0]), w = (r.x[1] - r.x[0]) * k, h = (r.z[1] - r.z[0]) * k, two = id === 'artist'; o += `<g class="room ${id}" data-room="${id}" role="button" tabindex="0" aria-label="走到${NAMES[id]}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><text x="${x + w / 2}" y="${y + h / 2 + (two ? -3 : 4)}">${two ? '藝術家<tspan x="' + (x + w / 2) + '" dy="14">的房間</tspan>' : NAMES[id]}</text></g>`; }
  for (const d of doors) o += `<rect class="door" x="${X(d.x[0]) - (d.along === 'x' ? 1 : 0)}" y="${Z(d.z[0]) - (d.along === 'z' ? 1 : 0)}" width="${(d.x[1] - d.x[0]) * k + (d.along === 'x' ? 2 : 0)}" height="${(d.z[1] - d.z[0]) * k + (d.along === 'z' ? 2 : 0)}"/>`;
  $('plan').innerHTML = `<svg viewBox="0 0 ${29.8 * k + 6} ${23 * k + 6}" aria-label="展場平面圖">${o}<g id="you"><path d="M0 0L-9 -17A19 19 0 0 1 9 -17Z"/><circle r="4.2"/></g></svg>`;
  const visit = { lobby: [0, 7.4, 0], hall: [0, -5.4, 0], night: [-7.6, AXIS, Math.PI / 2], artist: [7.3, AXIS, -Math.PI / 2] }, f = e => { const g = e.target.closest('[data-room]'); if (!g || !walker) return; if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); } hideHint(); sheet(null); const v = visit[g.dataset.room]; walker.walkTo(v[0], v[1], { yaw: v[2] }); };
  $('plan').addEventListener('click', f); $('plan').addEventListener('keydown', f);
  return (x, z, h) => $('you').setAttribute('transform', `translate(${X(x).toFixed(1)} ${Z(z).toFixed(1)}) rotate(${(-h * 180 / Math.PI).toFixed(1)})`);
}

// ---- thumb stick
function stick() {
  const b = $('stick'), n = b.firstElementChild; let id = null;
  const mv = e => { if (e.pointerId !== id) return; const r = b.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } n.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; walker.joy.x = Math.abs(x) < .12 ? 0 : x; walker.joy.y = Math.abs(y) < .12 ? 0 : y; };
  b.addEventListener('pointerdown', e => { id = e.pointerId; b.setPointerCapture(id); hideHint(); mv(e); }); b.addEventListener('pointermove', mv);
  const end = e => { if (e.pointerId !== id) return; id = null; walker.joy.x = walker.joy.y = 0; n.style.transform = ''; }; b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
}

// ---- start
async function start() {
  const el = $('view'); let r;
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.NoToneMapping; el.append(r.domElement);
  let dpr = Math.min(devicePixelRatio, touch ? 1.75 : 2); const cam = new THREE.PerspectiveCamera(55, 1, .05, 80); cam.layers.enable(1);
  world = buildScene(r, { reflect: !touch });
  const place = plan(), names = $('where'); let room = '';
  walker = createWalker(cam, el, { still, onMove: hideHint, onLook: looking, onFocus: i => { document.body.classList.toggle('viewing', i >= 0); for (const k in world.tags) world.tags[k].visible = +k !== i; /* the panel shows the same words */ if (i >= 0) fillCard(i); inset(); } });
  const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h > 1.25 ? 55 : Math.min(74, 55 + (1.25 - w / h) * 26); cam.updateProjectionMatrix(); world.stars.height(r.domElement.height); world.trims.height(r.domElement.height); if (world.mirror) world.mirror.getRenderTarget().setSize(Math.round(w * dpr * .5), Math.round(h * dpr * .5)); inset(); if (walker.s.mode === 'focus') walker.refit(world.items[walker.s.item]); };
  new ResizeObserver(size).observe(el); size(); stick();
  // what is under the pointer
  const ray = new THREE.Raycaster(), m = new THREE.Vector2(), tip = $('tip');
  const under = e => { const b = el.getBoundingClientRect(); if (e) m.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); else m.set(0, 0); cam.updateMatrixWorld(); ray.setFromCamera(m, cam); const h = ray.intersectObjects([...world.picks, ...world.solids], true)[0]; if (!h) return {}; let o = h.object; while (o && !o.userData.pick) o = o.parent; return { pick: o && o.userData.pick, label: o && o.userData.label, floor: h.object.userData.floor ? h.point : null }; };
  walker.onClick = e => {
    hideHint(); const on = walker.look.on, u = under(on ? null : e); // while the mouse turns the view, a click means whatever the mark in the middle is on
    if (e.pointerType === 'mouse') {
      if (on && walker.s.mode === 'focus') return walker.leave();
      if (!on) { if (u.pick && u.pick.sheet) return go(u.pick.sheet); walker.grab(); if (u.pick && u.pick.work !== walker.s.item) view(u.pick.work); return; }
    }
    if (u.pick) { if (u.pick.work !== undefined) { if (u.pick.work !== walker.s.item) view(u.pick.work); } else go(u.pick.sheet); } else if (u.floor) { if (open && narrow.matches) sheet(null); walker.walkTo(u.floor.x, u.floor.z, { quick: true, steer: !on }); } else if (walker.s.mode === 'focus') walker.leave();
  };
  let hover = null; el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hover = e.buttons ? null : e; }); el.addEventListener('pointerleave', () => { hover = null; });
  await world.ready; await Promise.race([Promise.all([document.fonts.ready]), new Promise(f => setTimeout(f, 1500))]);
  let last = performance.now(), slow = 0, n = 0, tick = 0;
  function frame(now, once) {
    const raw = (now - last) / 1000, dt = Math.min(.25, raw); last = now; for (let q = dt; q > 0; q -= .05) walker.step(Math.min(.05, q)); // on slow machines, several small steps per picture
    const s = walker.s, near = Math.min(Math.hypot(cam.position.x + 2.6, cam.position.z - .4), Math.hypot(cam.position.x - 2.6, cam.position.z - .4)); if (!still) world.wind.value = now / 1000; world.puff.value += ((near < 2 ? (2 - near) * .9 * Math.min(1, Math.hypot(s.vx, s.vz) + (s.path ? s.path.speed : 0)) : 0) - world.puff.value) * Math.min(1, dt * 2);
    if (++tick % 3 === 0) {
      place(cam.position.x, cam.position.z, walker.heading()); const q = roomAt(cam.position.x, cam.position.z); if (q !== room) { room = q; names.textContent = NAMES[q]; document.body.dataset.room = q; }
      const aim = walker.look.on; if ((aim ? s.mode === 'walk' : hover && s.mode !== 'auto')) { const u = under(aim ? null : hover); $('aim').classList.toggle('on', !!u.pick); el.style.cursor = u.pick ? 'pointer' : ''; tip.textContent = u.label || ''; tip.classList.toggle('on', !!u.label && !(u.pick.work === s.item)); if (u.label) { const b = el.getBoundingClientRect(); const x = aim ? b.width / 2 : hover.clientX - b.left, y = aim ? b.height / 2 : hover.clientY - b.top; tip.style.transform = `translate(${Math.min(x + 16, b.width - tip.offsetWidth - 8)}px,${y + 18}px)`; } const f = u.floor && s.mode === 'walk' && free(u.floor.x, u.floor.z); world.ring.visible = !!f; if (f) world.ring.position.set(u.floor.x, .012, u.floor.z); world.ring.material.color.set(room === 'night' ? 0xd9d2de : 0x2e3133); }
      else { $('aim').classList.remove('on'); tip.classList.remove('on'); world.ring.visible = false; }
    }
    r.render(world.scene, cam);
    // slow machine: draw fewer pixels first, then give up the mirror floor
    if (!once && raw < .5) { slow += raw; if (++n === 45) { const ms = slow / n * 1000; if (ms > 30) { if (dpr > 1) { dpr = Math.max(1, dpr * .75); size(); } else if (world.mirror) { world.dropMirror(); world.mirror = null; } else if (dpr > .7) { dpr = .7; size(); } } slow = n = 0; } }
  }
  if (location.hash.startsWith('#check')) window.gallery = { walker, cam, world, view, go, sheet, r, frame, works, run(sec) { for (let k = 0; k < sec * 40; k++) walker.step(.025, 0); last = performance.now(); frame(last, true); } };
  if (location.hash === '#check') window.gallery.run(.1); else r.setAnimationLoop(t => frame(t));
  document.body.classList.add('ready'); if (!still) { walker.s.z = 8.55; walker.s.push = 3; }
}
start().catch(e => { // no 3D here: show everything as an ordinary page
  console.error(e); document.body.classList.add('flat', 'ready'); $('flat').innerHTML = `<h1>${artist.line}</h1><p>這台裝置無法顯示 3D 展廳，以下是展覽內容。</p>` + ['news', 'cv', 'about', 'works', 'contact'].map(k => `<section>${html[k]()}</section>`).join('');
});
