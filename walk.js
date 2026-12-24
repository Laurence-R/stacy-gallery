// Moving and looking: keyboard, mouse, touch, and the guided walk to a work.
import { THREE } from './scene.js';
import { free, nearest, route, rooms } from './layout.js';

const EYE = 1.62, UP = new THREE.Vector3(0, 1, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

export function createWalker(cam, el, { still = false, onFocus = () => {}, onMove = () => {}, onArrive = () => {}, onLook = () => {} } = {}) {
  const s = { mode: 'walk', x: 0, z: 8.3, yaw: 0, pitch: .035, vx: 0, vz: 0, path: null, orbit: null, blend: 1, dur: 1, from: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, push: 0, inset: [0, 0], insetTo: [0, 0], item: -1 };
  const keys = new Set(), joy = { x: 0, y: 0 }, spin = { x: 0, y: 0 };
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), T = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const view = () => ({ w: el.clientWidth, h: el.clientHeight });

  // ---- where the camera wants to be
  function pose() {
    if (s.mode === 'focus') { const o = s.orbit, c = Math.cos(o.el); T.set(...o.c); P.set(T.x + Math.sin(o.az) * c * o.d, T.y + Math.sin(o.el) * o.d, T.z + Math.cos(o.az) * c * o.d); if (o.room) { P.x = clamp(P.x, o.room.x[0] + .2, o.room.x[1] - .2); P.z = clamp(P.z, o.room.z[0] + .2, o.room.z[1] - .2); } P.y = clamp(P.y, .3, 3.8); Q.setFromRotationMatrix(M.lookAt(P, T, UP)); }
    else { P.set(s.x, EYE, s.z); Q.setFromEuler(E.set(s.pitch, s.yaw, 0)); }
  }
  const cut = d => { s.from.p.copy(cam.position); s.from.q.copy(cam.quaternion); s.blend = still ? 1 : 0; s.dur = d; };

  function leave() { // from looking at a work back to walking, exactly where you stand
    if (s.mode !== 'focus') return; cut(.8); const n = nearest(cam.position.x, cam.position.z); s.x = n[0]; s.z = n[1]; E.setFromQuaternion(cam.quaternion); s.yaw = E.y; s.pitch = clamp(E.x, -.5, .4); s.mode = 'walk'; s.item = -1; s.vx = s.vz = 0; onFocus(-1);
  }
  const stop = () => { s.path = null; if (s.mode === 'auto') s.mode = 'walk'; };

  // ---- walk along a route, then call `then`
  function walkTo(x, z, { yaw = null, pitch = 0, then = null, quick = false, steer = true } = {}) {
    leave(); const pts = route([s.x, s.z], [x, z]); let len = 0, p = [s.x, s.z]; for (const q of pts) { len += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
    if (still) { cut(0); s.x = p[0]; s.z = p[1]; if (yaw !== null) { s.yaw = yaw; s.pitch = pitch; } s.mode = 'walk'; then && then(); return; }
    s.mode = 'auto'; s.push = 0; s.path = { pts: [[s.x, s.z], ...pts], at: 0, len, speed: 0, top: quick ? 2.6 : clamp(len / 3.2, 2.2, 6), yaw, pitch, then, looked: !steer }; s.vx = s.vz = 0;
  }
  const along = (pts, d) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === pts.length - 1) { const t = l ? Math.min(1, d / l) : 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } d -= l; } return pts[0]; };

  // ---- stand in front of a work
  function fitDist(it) { const { w, h } = view(), f = cam.fov * Math.PI / 360, aw = Math.max(.3, 1 - Math.abs(s.insetTo[0]) * 2 / w), ah = Math.max(.3, 1 - Math.abs(s.insetTo[1]) * 2 / h), t = Math.tan(f); return Math.max(it.h / 2 / t / ah, it.w / 2 / (t * w / h) / aw) * (it.bead ? 1.12 : 1.2); }
  function focus(i, it) {
    const go = () => {
      const d = fitDist(it), az0 = Math.atan2(it.n[0], it.n[2]), room = Object.values(rooms).find(r => it.c[0] >= r.x[0] - .01 && it.c[0] <= r.x[1] + .01 && it.c[2] >= r.z[0] - .01 && it.c[2] <= r.z[1] + .01);
      cut(1.1); s.mode = 'focus'; s.item = i; s.path = null;
      s.orbit = { c: it.c, az0, az: az0, el: it.bead ? .8 : 0, d, dTo: d, min: it.bead ? .34 : .45, max: d * 1.35, free: !!it.bead, room, elMin: it.bead ? .28 : -.3, elMax: it.bead ? 1.35 : .45 }; onArrive(i);
    };
    onFocus(i); const d = Math.min(it.bead ? 1 : 2.4, 3), tx = it.c[0] + it.n[0] * d, tz = it.c[2] + it.n[2] * d, was = s.mode === 'focus' ? [cam.position.x, cam.position.z] : [s.x, s.z];
    if (Math.hypot(was[0] - tx, was[1] - tz) < 3.4 && route(was, [tx, tz]).length === 1 || still) { if (still) { s.x = tx; s.z = tz; } go(); return; } // already near: just turn to it
    walkTo(tx, tz, { yaw: Math.atan2(it.n[0], it.n[2]), then: go }); s.item = i;
    onFocus(i);
  }

  // ---- first person: the mouse turns the view with no button held. The browser hides and holds the pointer;
  // where it refuses, `soft` hides it here instead and keeps turning while it rests at the left or right edge.
  const look = { on: false, locked: false, soft: false, edge: 0, rest: 0, x: 0, y: 0 }, hand = { v: 0, t: 0, out: 0, skip: 0 };
  const soften = () => { if (look.on && !look.locked) look.soft = true; };
  function lock() { try { const p = el.requestPointerLock(); if (p && p.catch) p.catch(soften); } catch { soften(); } }
  function grab() { if (look.on) return; look.on = true; look.soft = false; look.edge = look.x = look.y = 0; hand.skip = 1; spin.x = spin.y = 0; el.focus({ preventScroll: true }); lock(); onLook(true); }
  function release() { if (!look.on) return; look.on = look.soft = false; look.edge = look.x = look.y = 0; if (document.pointerLockElement === el) document.exitPointerLock(); onLook(false); }
  document.addEventListener('pointerlockerror', soften);
  document.addEventListener('pointerlockchange', () => { const was = look.locked; look.locked = document.pointerLockElement === el; if (look.locked) { look.soft = false; hand.skip = 1; if (!look.on) document.exitPointerLock(); } else if (was) release(); }); // Esc or another window also ends it
  addEventListener('blur', () => { if (look.soft) release(); });
  // Chrome on Windows now and then reports a jump of about half a window while it holds the pointer.
  // No hand changes speed that fast, so such a sample is left out; three in a row are taken as a real, very quick move.
  function real(dx, dy, t, longest) {
    const d = Math.hypot(dx, dy), gap = t - hand.t, dt = clamp(gap, 1, longest); hand.t = t; if (gap > 80) hand.v = 0;
    if (hand.skip) { hand.skip--; return false; } // the first report after the pointer is caught holds the way to where it was caught
    if (d > 30 + dt * (1.5 + 3 * hand.v) && ++hand.out < 3) return false;
    hand.out = 0; hand.v = Math.min(8, hand.v + (d / dt - hand.v) * (1 - Math.exp(-dt / 30))); return true;
  }
  function mouse(e) {
    const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [], sum = all.reduce((n, c) => n + c.movementX, 0), parts = all.length > 1 && Math.abs(sum - e.movementX) < 2 ? all : [e]; let dx = 0, dy = 0;
    for (const c of parts) if (real(c.movementX, c.movementY, c.timeStamp, parts === all ? 20 : 50)) { dx += c.movementX; dy += c.movementY; }
    const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
    look.edge = look.soft ? (x < .04 ? x / .04 - 1 : x > .96 ? 1 - (1 - x) / .04 : 0) : 0;
    if (s.mode === 'auto' && !s.path.looked) { s.path.nudge = (s.path.nudge || 0) + Math.abs(dx) + Math.abs(dy); if (s.path.nudge < 180) return; } // a small shake does not end the guided turn
    const g = s.mode === 'focus' ? .55 : 1.15; look.x += dx * g; look.y += dy * g; // spent over the next few frames
  }

  // ---- input
  const turn = (dx, dy) => { const { h } = view(), k = cam.fov * Math.PI / 180 / h * 1.15; if (s.mode === 'focus') { const o = s.orbit; o.az = o.az - dx * .0055; if (!o.free) o.az = o.az0 + clamp(wrapA(o.az - o.az0), -1.15, 1.15); o.el = clamp(o.el + dy * .004, o.elMin, o.elMax); } else { s.yaw -= dx * k; s.pitch = clamp(s.pitch - dy * k, -1.1, 1); if (s.path) s.path.yaw = null, s.path.looked = true; } };
  // A finger has only the narrow side of the phone to move across, so its turn goes by the size of the screen, not by the
  // height of the picture: one swipe over the narrow side turns about 115 degrees, the same upright and sideways.
  const finger = () => s.mode === 'focus' ? 1 : 2 / clamp(Math.min(screen.width, screen.height), 320, 600) / (cam.fov * Math.PI / 180 / view().h * 1.15);
  const zoom = f => { const o = s.orbit; o.dTo = clamp(o.dTo * f, o.min, o.max); };
  const pts = new Map(); let pinch = 0, moved = 0, last = 0, click = null;
  el.addEventListener('pointerdown', e => { if (e.button > 0) return; if (look.on && e.pointerType === 'mouse') { if (look.soft) lock(); click && click(e); return; } el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); spin.x = spin.y = 0; if (pts.size === 1) moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; } });
  el.addEventListener('pointermove', e => { if (look.on && e.pointerType === 'mouse') return mouse(e); const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (s.mode === 'focus' && pinch) zoom(pinch / d); pinch = d; return; }
    if (moved > 6) { const g = e.pointerType === 'mouse' ? 1 : finger(), x = dx * g, y = dy * (g > 1 ? 1 + (g - 1) * .6 : g), top = 14 * Math.max(1, Math.min(g, 2)); last = e.timeStamp; turn(x, y); spin.x = clamp(x, -top, top); spin.y = clamp(y, -top, top); el.classList.add('drag'); } });
  const up = e => { if (!pts.delete(e.pointerId)) return; el.classList.remove('drag'); if (e.pointerType !== 'mouse' && e.timeStamp - last > 70) spin.x = spin.y = 0; /* a finger that had come to rest leaves no swing */ if (e.type === 'pointerup' && moved <= 6 && !pts.size && click) { spin.x = spin.y = 0; click(e); } if (pts.size < 2) pinch = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); const d = clamp(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120); if (s.mode === 'focus') zoom(Math.exp(d * .0016)); else { stop(); s.push = clamp(s.push - d * .02, -4.2, 4.2); } onMove(); }, { passive: false });
  el.addEventListener('pointerleave', () => { look.edge = 0; }); el.addEventListener('pointerenter', () => { if (look.soft) hand.skip = 1; });
  // pressing the wheel shows the pointer; pressing it again on the picture hides it
  addEventListener('mousedown', e => { if (e.button !== 1) return; if (look.on) { e.preventDefault(); release(); } else if (el.contains(e.target)) { e.preventDefault(); grab(); } });
  const MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || !MOVE[e.code]) return; if (e.code.startsWith('Arrow') && e.target.closest && e.target.closest('[data-scroll]')) return; e.preventDefault(); keys.add(e.code); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

  // ---- every frame
  function step(dt) {
    const k = c => keys.has(c) ? 1 : 0; let f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - joy.y, r = k('KeyD') - k('KeyA') + joy.x; const t = k('ArrowLeft') - k('ArrowRight');
    if (s.mode === 'focus' && t && !f && !r) turn(-t * dt * 260, 0); else if (f || r || t) { if (s.mode === 'focus') leave(); stop(); onMove(); }
    if (s.mode !== 'focus') s.yaw += t * dt * 1.7;
    if (!pts.size && (Math.abs(spin.x) > .1 || Math.abs(spin.y) > .1)) { turn(spin.x * dt * 28, spin.y * dt * 28); const q = Math.exp(-dt * 9); spin.x *= q; spin.y *= q; }
    if (look.x || look.y) { const q = 1 - Math.exp(-dt * 34), x = look.x * q, y = look.y * q; look.x -= x; look.y -= y; turn(x, y); }
    look.rest = look.edge ? look.rest + dt : 0; if (look.rest > .25) turn(look.edge * dt * 330 * Math.min(1, look.rest - .25), 0);
    if (s.mode === 'auto') {
      if (s.path.nudge) s.path.nudge *= Math.exp(-dt * 2);
      const a = s.path, left = a.len - a.at; a.speed += (Math.min(a.top, .35 + left * 1.9) - a.speed) * (1 - Math.exp(-dt * 3.2)); a.at = Math.min(a.len, a.at + a.speed * dt);
      const p = along(a.pts, a.at), q = 1 - Math.exp(-dt * 9); s.x += (p[0] - s.x) * q; s.z += (p[1] - s.z) * q;
      if (!a.looked) { const l = along(a.pts, Math.min(a.len, a.at + 1.6)), dx = l[0] - s.x, dz = l[1] - s.z, end = a.yaw !== null && left < 2.2, want = end ? a.yaw : Math.hypot(dx, dz) > .5 ? Math.atan2(-dx, -dz) : s.yaw; s.yaw += wrapA(want - s.yaw) * (1 - Math.exp(-dt * (end ? 3.4 : 2.8))); s.pitch += ((end ? a.pitch : 0) - s.pitch) * (1 - Math.exp(-dt * 3)); }
      const z = a.pts[a.pts.length - 1]; if (left < .05 && Math.hypot(z[0] - s.x, z[1] - s.z) < .02 && (a.yaw === null || a.looked || a.then || Math.abs(wrapA(a.yaw - s.yaw)) < .02)) { s.mode = 'walk'; s.path = null; a.then && a.then(); }
    } else if (s.mode === 'walk') {
      const n = Math.hypot(f, r), top = (keys.size && shift ? 4.4 : 2.7); if (n > 1) { f /= n; r /= n; }
      const sx = Math.sin(s.yaw), cz = Math.cos(s.yaw), fw = f * top + s.push, wx = -sx * fw + cz * r * top, wz = -cz * fw - sx * r * top, q = 1 - Math.exp(-dt * 9); s.push *= Math.exp(-dt * 3.4); if (Math.abs(s.push) < .02) s.push = 0;
      s.vx += (wx - s.vx) * q; s.vz += (wz - s.vz) * q; const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt;
      if (free(nx, nz)) { s.x = nx; s.z = nz; } else if (free(nx, s.z)) { s.x = nx; s.vz = 0; } else if (free(s.x, nz)) { s.z = nz; s.vx = 0; } else s.vx = s.vz = 0;
    } else { const o = s.orbit; o.d += (o.dTo - o.d) * (1 - Math.exp(-dt * 8)); }
    pose(); if (s.blend < 1) { s.blend = Math.min(1, s.blend + dt / s.dur); const e = ease(s.blend); cam.position.lerpVectors(s.from.p, P, e); cam.quaternion.slerpQuaternions(s.from.q, Q, e); } else { cam.position.copy(P); cam.quaternion.copy(Q); }
    // keep the picture centred in the part of the window no panel covers
    const g = still ? 1 : 1 - Math.exp(-dt * 6); s.inset[0] += (s.insetTo[0] - s.inset[0]) * g; s.inset[1] += (s.insetTo[1] - s.inset[1]) * g; const { w, h } = view(); if (Math.abs(s.inset[0]) + Math.abs(s.inset[1]) > .5) cam.setViewOffset(w, h, s.inset[0], s.inset[1], w, h); else if (cam.view && cam.view.enabled) cam.clearViewOffset();
  }
  let shift = false; addEventListener('keydown', e => { shift = e.shiftKey; }); addEventListener('keyup', e => { shift = e.shiftKey; });

  return { s, joy, look, grab, release, step, walkTo, focus, leave, stop, zoom, set onClick(f) { click = f; }, setInset(x, y) { s.insetTo = [x, y]; if (s.mode === 'focus') return; }, refit(it) { if (s.mode === 'focus') { s.orbit.dTo = fitDist(it); s.orbit.max = s.orbit.dTo * 1.35; } }, heading: () => { E.setFromQuaternion(cam.quaternion); return E.y; } };
}
