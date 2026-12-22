/* How the box is built, on the sricloud page. The box stays on screen while the page scrolls: it comes apart, then goes back together from the tray up.
   Everything here follows the scroll position; nothing takes the scroll over. */
import * as THREE from 'three';
import { buildParts } from './sricloud-parts.js?v=1';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, land = x => 1 - Math.pow(1 - clamp(x), 3), lift = x => { x = clamp(x); return x * x * (3 - 2 * x); };

export function startTour(k) {
  const { stage, canvas, camera, box, lid, fan, socks, faces, und, seams, legacy, vent, ventM, lamps0, home, L, WD, H } = k;
  const D = document, $ = q => D.querySelector(q), R = D.documentElement;
  const open = $('.open'), rail = $('.rail'), film = $('.film'), run = $('.tour'), pin = $('.t-pin'), head = $('.t-head'), caps = $('.t-caps');
  if (!open || !rail || !film || !run || !pin) return null;
  const items = [...D.querySelectorAll('.t-cap')], after = $('.t-on'), cue = $('.first-out');

  /* ---------- the story, in screens of scrolling: 0 is the first screen, 1 is when the tour takes the whole view ---------- */
  const rad = Math.PI / 180;
  // el: camera height in degrees, d: distance, y: the height it looks at, yaw: how far the box has turned
  const KEYS = {
    A: { el: 0, d: 0, y: 0, yaw: 0, plate: 0, screw: 0, pi: 0, hat: 0, lid: 0, fan: 0 },
    B: { el: 20, d: 12, y: 1.05, yaw: -0.1, plate: 0, screw: 0, pi: 0, hat: 0, lid: 0, fan: 0 },
    C: { el: 26, d: 28, y: 3.5, yaw: 1.72, plate: 0.95, screw: 0.26, pi: 0.86, hat: 1.95, lid: 4.3, fan: 4.95 },
    D: { el: 34, d: 17, y: 0.55, yaw: 1.42, plate: 0.8, screw: 0.24, pi: 6, hat: 7.2, lid: 8.4, fan: 9.2 },
    E: { el: 38, d: 17, y: 0.45, yaw: 1.86, plate: 7, screw: 0.2, pi: 0, hat: 6, lid: 7.4, fan: 8.4 },
    F: { el: 36, d: 17, y: 0.75, yaw: 1.62, plate: 7, screw: 0.2, pi: 0, hat: 0, lid: 6, fan: 7.2 },
    G: { el: 23, d: 13, y: 1.05, yaw: 0.02, plate: 0, screw: 0, pi: 0, hat: 0, lid: 0, fan: 4.4 },
    H: { el: 21.5, d: 12, y: 1.1, yaw: 0, plate: 0, screw: 0, pi: 0, hat: 0, lid: 0, fan: 0 }
  };
  const PARTS = ['plate', 'screw', 'pi', 'hat', 'lid', 'fan'], EYE = ['el', 'd', 'y', 'yaw', 's', 'cx', 'cy'];
  const LEGS = [
    { a: 'A', b: 'B', t: [0.04, 0.8] },
    { a: 'B', b: 'C', t: [1.12, 1.78], w: { screw: [0, 0.34], plate: [0.16, 0.72], fan: [0.08, 0.86], lid: [0.16, 0.92], hat: [0.28, 0.96], pi: [0.4, 1] }, e: lift, eye: [0, 0.8] },
    { a: 'C', b: 'D', t: [2.16, 2.68], w: { fan: [0, 0.6], lid: [0.03, 0.68], hat: [0.08, 0.76], pi: [0.14, 0.86] }, e: lift },
    { a: 'D', b: 'E', t: [2.98, 3.5], w: { plate: [0, 0.62], screw: [0, 0.4], pi: [0.12, 1] }, e: land },
    { a: 'E', b: 'F', t: [3.86, 4.38], w: { hat: [0.06, 1] }, e: land },
    { a: 'F', b: 'G', t: [4.74, 5.3], w: { lid: [0.1, 0.94], plate: [0.34, 0.92], screw: [0.8, 1] }, e: land },
    { a: 'G', b: 'H', t: [5.44, 5.86], w: { fan: [0, 0.9] }, e: land }
  ];
  const END = 6.3;
  // which words are up, and for how long
  const TEXT = [[head, 0.6, 2.12], [items[0], 2.36, 3.1], [items[1], 3.2, 3.98], [items[2], 4.08, 4.86], [items[3], 4.96, 5.52], [items[4], 5.6, 99]];

  /* ---------- the inside is built once the first screen is up, so it never delays it ---------- */
  // lights for the tour are here from the start at zero, so nothing has to be recompiled when they come up
  const blue = new THREE.PointLight(0x4d7cff, 0, 3.4, 1.6), backL = new THREE.DirectionalLight(0xf4f1ea, 0), sideL = new THREE.DirectionalLight(0xf2f4ff, 0), env0 = k.scene.environmentIntensity;
  box.add(blue); backL.position.set(1.5, 5, -8); sideL.position.set(9, 2.6, 4.5); k.scene.add(backL, sideL);
  let P = null;
  let making = false, hurry = false;                              // hurry: someone is already scrolling towards it
  async function build() {
    if (P || making) return; making = true;
    const idle = () => new Promise(r => { if (hurry) setTimeout(r, 0); else if (window.requestIdleCallback) requestIdleCallback(r, { timeout: 300 }); else setTimeout(r, 30); });
    const Q = await buildParts(k, idle); await idle();
    lid.add(Q.shell); faces[0].add(Q.plate); faces[1].add(Q.rear); box.add(Q.tray, Q.pi5, Q.hat);
    late = t > 1.05 ? 1 : 0; P = Q; parts(true); try { k.renderer.compile(k.scene, camera); } catch (e) { /* compiled on first use instead */ } parts(false);
    for (const x of Q.maps) { await idle(); k.renderer.initTexture(x); }
  }
  let shown = null;
  function parts(v) {                                               // closed: the box exactly as it always was. Open: the real parts
    if (v === shown || !P) return; shown = v;
    for (const m of [P.shell, P.plate, P.rear, P.tray, P.pi5, P.hat, ...P.shanks]) m.visible = v;
    for (const m of legacy) m.visible = !v;
    ventM.transparent = v; ventM.depthWrite = !v; ventM.needsUpdate = true;
  }

  /* ---------- layout ---------- */
  const beside = matchMedia('(min-width:1001px)');
  let W = 1, HT = 1, joined = true, away = false, t = -1, tv = 0, frames = {}, base = null, seen = -1;
  function place() {
    joined = beside.matches;
    const at = joined ? rail : pin; if (film.parentNode !== at) at.prepend(film);
    const to = joined || away ? film : stage; if (canvas.parentNode !== to) { to.prepend(canvas); if (to === film && !joined) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' }); return true; }
    return false;
  }
  function size() { place(); const h = canvas.parentNode; W = Math.max(1, film.clientWidth); HT = Math.max(1, film.clientHeight); return [Math.max(1, h.clientWidth), Math.max(1, h.clientHeight)]; }

  // the solid shapes used to frame each picture, in the box's own frame: x0 x1 y0 y1 z0 z1
  const SHAPES = { tray: [-1.55, 1.8, 0, 1.95, -1.25, 1.25], plate: [-1.8, -1.72, 0, 1.95, -1.25, 1.25], pi: [-1.8, 1.75, 0.17, 0.8, -1.2, 1.12], hat: [-1.7, 1.75, 0.9, 1.4, -1.12, 1.12], lid: [-1.74, 1.51, 0, 1.95, -1.25, 1.25], fan: [-0.14, 1.38, 1.95, 2.36, -0.76, 0.76] };
  const v3 = new THREE.Vector3(), cam = new THREE.PerspectiveCamera(), Y = new THREE.Vector3(0, 1, 0);
  function bounds(key, names) {
    const s = KEYS[key], e = s.el * rad; cam.position.set(0, s.y + Math.sin(e) * s.d, Math.cos(e) * s.d); cam.lookAt(0, s.y, 0); cam.updateMatrixWorld(); const inv = cam.matrixWorld.clone().invert(), b = [1e9, -1e9, 1e9, -1e9];
    for (const n of names) { const q = SHAPES[n], up = n === 'tray' || n === 'plate' ? 0 : s[n], out = n === 'plate' ? -s.plate : 0;
      for (const x of [q[0] + out, q[1] + out]) for (const y of [q[2] + up, q[3] + up]) for (const z of [q[4], q[5]]) { v3.set(x, y + 0.075, z).applyAxisAngle(Y, box.rotation.y + s.yaw).applyMatrix4(inv); const px = v3.x / -v3.z, py = -v3.y / -v3.z; b[0] = Math.min(b[0], px); b[1] = Math.max(b[1], px); b[2] = Math.min(b[2], py); b[3] = Math.max(b[3], py); } }
    return b;
  }
  // the focal length and centre that put those shapes inside a rectangle of the screen
  function fit(key, names, x0, x1, y0, y1, most = 1e9) {
    const b = bounds(key, names), f = Math.min((x1 - x0) / (b[1] - b[0]), (y1 - y0) / (b[3] - b[2]), most * KEYS[key].d);
    return { s: f / KEYS[key].d, cx: (x0 + x1) / 2 - f * (b[0] + b[1]) / 2, cy: (y0 + y1) / 2 - f * (b[2] + b[3]) / 2 };
  }
  let labX = 0, wide = true, late = 0;
  function arrange(fov, w, h) {
    if (fov) base = { fov, w, h };
    W = Math.max(1, film.clientWidth); HT = Math.max(1, film.clientHeight); wide = W / HT > 1.02; pin.classList.toggle('tall', !wide);
    const m = Math.max((W - 1280) / 2, W < 700 ? 20 : 28), all = ['tray', 'plate', 'pi', 'hat', 'lid', 'fan'];
    const zoom = pin.getBoundingClientRect().width / (pin.clientWidth || 1) || 1, rel = el => { const a = el.getBoundingClientRect(), p = pin.getBoundingClientRect(); return { l: (a.left - p.left) / zoom, r: (a.right - p.left) / zoom, t: (a.top - p.top) / zoom, b: (a.bottom - p.top) / zoom }; };
    const hd = rel(head), cp = rel(caps);
    if (wide) {
      const x0 = Math.max(hd.r, cp.r) + Math.max(18, W * 0.03), x1 = W - (m > 60 ? 60 + (m - 60) * 0.5 : m), lab = clamp(W * 0.15, 118, 210); labX = x1 - lab;
      frames = { B: fit('B', ['tray', 'fan'], x0, x1, HT * 0.16, HT * 0.86, W * 0.082), C: fit('C', all, x0, labX - 16, HT * 0.045, HT * 0.955), D: fit('D', ['tray', 'plate'], x0, x1, HT * 0.13, HT * 0.88), E: fit('E', ['tray', 'pi'], x0, x1, HT * 0.12, HT * 0.88), F: fit('F', ['tray', 'hat'], x0, x1, HT * 0.12, HT * 0.88), G: fit('G', ['tray', 'lid', 'plate'], x0, x1, HT * 0.26, HT * 0.88, W * 0.082), H: fit('H', ['tray', 'fan'], x0, x1, HT * 0.14, HT * 0.86, W * 0.082) };
      { const b = bounds('C', all), slack = labX - 16 - x0 - (b[1] - b[0]) * frames.C.s * KEYS.C.d; if (slack > 0) { frames.C.cx += slack * 0.1; labX -= slack * 0.18; } }   // the names come a little closer to the layers
    } else {
      const a = W * 0.05, b = W * 0.95, foot = cp.t - 14; labX = W < 350 ? W * 0.685 : W < 700 ? W * 0.735 : W * 0.7;
      frames = { B: fit('B', ['tray', 'fan'], W * 0.1, W * 0.9, hd.b + 8, HT * 0.96), C: fit('C', all, W * 0.03, labX - 8, hd.b + 10, HT * 0.975), D: fit('D', ['tray', 'plate'], a, b, HT * 0.06, foot), E: fit('E', ['tray', 'pi'], a, b, HT * 0.06, foot), F: fit('F', ['tray', 'hat'], a, b, HT * 0.06, foot), G: fit('G', ['tray', 'lid', 'plate'], W * 0.09, W * 0.91, HT * 0.14, foot), H: fit('H', ['tray', 'fan'], W * 0.09, W * 0.91, HT * 0.06, foot) };
    }
    for (const n in frames) Object.assign(KEYS[n], frames[n]);
    // the first screen's own framing, seen from the full-height canvas
    if (joined && base) {
      const o = open.getBoundingClientRect(), s = stage.getBoundingClientRect(), z = o.width / (open.clientWidth || 1) || 1, dy = home.pos.y - home.look.y, dz = home.pos.z, d = Math.hypot(dy, dz), f = base.h / 2 / Math.tan(base.fov * rad / 2);
      Object.assign(KEYS.A, { el: Math.atan2(dy, dz) / rad, d, y: home.look.y, s: f / d, cx: (s.left - o.left) / z + base.w / 2, cy: (s.top - o.top) / z + base.h / 2 });
    } else Object.assign(KEYS.A, KEYS.B);
    seen = -1;
  }

  /* ---------- where we are ---------- */
  function where() {
    const f = film.getBoundingClientRect(), r = run.getBoundingClientRect(), h = f.height || 1;
    if (!joined) return clamp(1 - r.top / h, 0.2, END);
    const o = open.getBoundingClientRect(), y = f.top - o.top, a = r.top - o.top; return y < a ? y / a : Math.min(END, 1 + (y - a) / h);
  }
  const S = {};
  function solve(x) {
    let leg = LEGS[0]; for (const l of LEGS) if (x >= l.t[0]) leg = l;
    const a = KEYS[leg.a], b = KEYS[leg.b], u = clamp((x - leg.t[0]) / (leg.t[1] - leg.t[0])), g = leg.eye || [0, 1], e = smooth((u - g[0]) / (g[1] - g[0]));
    for (const n of EYE) S[n] = n === 's' || n === 'd' ? a[n] * Math.pow(b[n] / a[n], e) : mix(a[n], b[n], e);
    for (const n of PARTS) { const w = leg.w && leg.w[n] || [0, 1]; S[n] = mix(a[n], b[n], (leg.e || smooth)((u - w[0]) / (w[1] - w[0]))); }
    // a very slow turn while the words are being read
    S.yaw += 0.05 * Math.sin((x - 2) * 2.1) * lift((x - 1.5) / 0.4) * (1 - lift((x - 4.8) / 0.4));
  }

  /* ---------- names beside the layers, and small notes on the parts ---------- */
  const NS = 'http://www.w3.org/2000/svg', svg = D.createElementNS(NS, 'svg'); svg.setAttribute('class', 't-lines'); svg.setAttribute('aria-hidden', 'true'); pin.appendChild(svg);
  const mk = (cls, html) => { const e = D.createElement('span'); e.className = cls; e.setAttribute('aria-hidden', 'true'); e.innerHTML = html; pin.appendChild(e); const p = D.createElementNS(NS, 'path'), c = D.createElementNS(NS, 'circle'); c.setAttribute('r', 2.6); const g = D.createElementNS(NS, 'g'); g.append(p, c); svg.appendChild(g); return { e, g, line: p, dot: c, on: null }; };
  const show = (o, v) => { if (o.on === v) return; o.on = v; o.e.classList.toggle('on', v); o.g.setAttribute('class', v ? 'on' : ''); };
  // where each name points: a spot on the layer, in the box's frame
  const NAMES = [['Base tray', 'Tray', 'plate', [-1.8, 1.1, 1.25]], ['Raspberry Pi 5', 'Pi 5', 'pi', [-1.8, 0.62, 0.98]], ['X1004 and SSD', 'SSD board', 'hat', [-1.6, 1.1, 1.1]], ['Slotted cover', 'Cover', 'lid', [-1.7, 1.2, 1.25]], ['Small fan', 'Fan', 'fan', [-0.1, 2.15, 0.72]]].map(([s, short, on, p], i) => ({ ...mk('t-lab', `<i>${i + 1}</i><b class="lg">${s}</b><b class="sm">${short}</b>`), part: on, p }));
  const NOTES = [];
  const note = (from, to, part, p, dx, dy, str, phone) => NOTES.push({ ...mk('t-note', str), from, to, part, p, dx, dy, phone });
  note(2.56, 3.0, 'tray', [0.05, 0.05, -0.95], -0.35, 1.05, 'Keyhole for a wall hook', true);
  note(2.6, 3.0, 'plate', [-1.8, 1.55, 0.3], 0.1, -0.8, 'Cut out for LAN and USB', true);
  note(3.44, 3.9, 'pi', [0.74, 0.33, 0.22], -0.5, -1.05, 'Processor', true);
  note(3.48, 3.9, 'pi', [-0.2, 0.28, 0.27], 0.62, -1.42, '8 GB of memory', true);
  note(3.52, 3.9, 'pi', [-1.79, 0.44, -0.7], 0.75, 0.75, 'Ethernet to the router', false);
  note(4.32, 4.78, 'hat', [0.3, 1.24, -0.88], -1.15, 1.75, '1 TB drive', true);
  note(4.36, 4.78, 'hat', [-1.48, 1.22, 0.42], 0.5, -1.1, 'Free slot for another', true);
  note(4.4, 4.78, 'hat', [-0.74, 0.62, -0.98], -0.35, 1.0, 'Brass posts', false);

  const q3 = new THREE.Vector3();
  function spot(part, p) { const up = part === 'plate' || part === 'tray' ? 0 : S[part], out = part === 'plate' ? -S.plate : 0; q3.set(p[0] + out, p[1] + up, p[2]); box.localToWorld(q3).project(camera); return [(q3.x + 1) / 2 * W, (1 - q3.y) / 2 * HT]; }
  function words(x) {
    for (const [el, a, b] of TEXT) { const v = x < b && (x >= a || el === head && !joined); if (el && el.__on !== v) { el.__on = v; el.classList.toggle('on', v); } }
    if (after) { const v = x > 5.84; if (after.__on !== v) { after.__on = v; after.classList.toggle('on', v); } }
    // the names keep the height of their layer, never closer than a line to each other
    const ok = P && Math.abs(tv - x) < 0.05, lab = ok && x > 1.7 && x < 2.26, y = []; const gap = wide ? 40 : 34;
    if (lab || NAMES[0].on) { const at = NAMES.map(n => spot(n.part, n.p)); at.forEach((q, i) => { y[i] = q[1]; }); for (let i = 1; i < 5; i++) y[i] = Math.min(y[i], y[i - 1] - gap);
      NAMES.forEach((n, i) => { const [ax, ay] = at[i], ly = y[i], bend = labX - 14; n.e.style.transform = `translate3d(${labX.toFixed(1)}px,${ly.toFixed(1)}px,0) translateY(-50%)`; n.dot.setAttribute('cx', ax.toFixed(1)); n.dot.setAttribute('cy', ay.toFixed(1)); n.line.setAttribute('d', Math.abs(ly - ay) < 1 ? `M${ax.toFixed(1)} ${ay.toFixed(1)}H${bend.toFixed(1)}` : `M${ax.toFixed(1)} ${ay.toFixed(1)}L${(ax + Math.min(28, (bend - ax) * 0.5)).toFixed(1)} ${ly.toFixed(1)}H${bend.toFixed(1)}`); }); }
    NAMES.forEach((n, i) => show(n, lab && x > 1.7 + i * 0.02));
    for (const n of NOTES) { const v = ok && x > n.from && x < n.to && (wide || n.phone) && W > 340; if (v || n.on) { const [ax, ay] = spot(n.part, n.p), u = S.s, w = n.w || (n.w = n.e.offsetWidth || 90), bx = clamp(ax + n.dx * u, w / 2 + 6, W - w / 2 - 6), by = ay + n.dy * u; n.e.style.transform = `translate3d(${bx.toFixed(1)}px,${by.toFixed(1)}px,0) translate(-50%,${n.dy < 0 ? '-100%' : '0'})`; n.dot.setAttribute('cx', ax.toFixed(1)); n.dot.setAttribute('cy', ay.toFixed(1)); n.line.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${(by + (n.dy < 0 ? 5 : -5)).toFixed(1)}`); } show(n, v); }
  }

  /* ---------- every frame ---------- */
  let lampV = 1, go = 0;
  const act = {
    yaw: 0, floor: 1, near: 0,
    aim(off) {
      const e = S.el * rad, f = S.s * S.d; camera.position.set(off * 2.2, S.y + Math.sin(e) * S.d + off * 1.6, Math.cos(e) * S.d + off * 4); camera.lookAt(0, S.y, 0);
      camera.fov = 2 * Math.atan(HT / 2 / f) / rad; camera.aspect = W / HT; camera.setViewOffset(W, HT, W / 2 - S.cx, HT / 2 - S.cy, W, HT);
    },
    power: on => tv < 1.2 ? on : tv > 5.8,
    after() { words(t); }
  };
  function step(dt) {
    if (!joined) {                                                  // on phones the box lives in the first screen until that has gone by
      const r = stage.getBoundingClientRect(), gone = r.bottom < r.height * 0.2; if (gone !== away) { away = gone; k.resize(); }
      if (!away) { if (t >= 0) { t = -1; reset(); } return null; }
    }
    const x = where(); t = t < 0 || Math.abs(x - t) > 2.5 ? x : t + (x - t) * (1 - Math.exp(-dt * 9)); if (Math.abs(x - t) < 0.0004) t = x;
    if (seen < 0) seen = t;
    { const moved = Math.abs(t - seen); if (moved > 0.002) { k.settle(Math.min(1, moved * 9), Math.max(t, seen)); seen = t; } }
    if (t > 0.12 && !hurry) { hurry = true; build(); }
    if (!P) tv = Math.min(t, 1); else if (tv !== t) { const go_ = t - tv; tv = Math.abs(go_) < 0.35 || late <= 0 ? t : tv + Math.sign(go_) * Math.min(Math.abs(go_), dt * 2.4); if (tv === t) late = 0; }
    solve(tv);
    const out = Math.max(S.plate, S.pi, S.hat, S.lid, S.fan, S.screw * 0.5), isOpen = out > 0.0005; if (P) parts(isOpen);
    lid.position.y = S.lid; fan.position.y = H + S.fan; socks.position.y = S.pi; faces[0].position.x = -L / 2 - S.plate; k.screws.forEach((g, i) => { g.position.z = S.screw; g.rotation.z = g.userData.a + S.screw * (7 + i); });
    if (P) { P.pi5.position.y = S.pi; P.hat.position.y = S.hat; P.pi5.visible = socks.visible = !isOpen ? (P.pi5.visible = false, true) : S.pi < 5.6; P.hat.visible = isOpen && S.hat < 5.8; lid.visible = S.lid < 5.9; fan.visible = S.fan < 7; faces[0].visible = S.plate < 5.5; }
    vent.uShut.value = isOpen ? 1 - clamp((S.lid - 0.02) / 0.3) : 1;
    const lampT = tv < 1.3 || tv > 4.3 ? 1 : 0; lampV += (lampT - lampV) * (1 - Math.exp(-dt / 0.35));
    if (P) { const f = lampV * vent.uFlick.value; P.lamps.forEach((q, i) => { const g = i ? lampV * 0.85 : f; q.m.emissiveIntensity = g * 2.6; q.s.material.opacity = g * 0.75; }); }
    const near = clamp((tv - 0.05) / 0.6), amt = near * (1 - 0.55 * lift((tv - 4.9) / 0.4)); blue.position.set(1.62, 1.42 + S.hat, 0.78); blue.intensity = isOpen && S.hat < 5 ? lampV * 1.3 : 0;
    k.scene.environmentIntensity = env0 + amt * 0.3; backL.intensity = amt * 0.42; sideL.intensity = amt * 0.95; k.floor.scale.setScalar(1 - 0.4 * near);   // the pool of light ends inside the picture, so its edge never shows
    act.yaw = S.yaw; act.floor = 1 - clamp(out * 6); act.near = clamp((t - 0.05) / 0.4);
    const g = joined ? clamp(t / 0.2) : 0; if (Math.abs(g - go) > 0.004 || (g !== go && (g === 0 || g === 1))) { go = g; open.style.setProperty('--gone', g.toFixed(3)); }
    return act;
  }
  function reset() { k.settle(1, 1); solve(0); for (const n of PARTS) S[n] = 0; parts(false); lid.visible = fan.visible = socks.visible = faces[0].visible = true; lid.position.y = 0; fan.position.y = H; socks.position.y = 0; faces[0].position.x = -L / 2; k.screws.forEach(g => { g.position.z = 0; g.rotation.z = g.userData.a; }); vent.uShut.value = 1; blue.intensity = backL.intensity = sideL.intensity = 0; k.scene.environmentIntensity = env0; k.floor.scale.setScalar(1); camera.clearViewOffset(); words(0); }

  beside.addEventListener('change', () => { away = false; t = -1; reset(); k.resize(); });
  new ResizeObserver(() => k.resize()).observe(film); D.fonts && D.fonts.ready.then(() => k.resize());
  const later = window.requestIdleCallback || (f => setTimeout(f, 300)), start = () => later(() => build(), { timeout: 1500 });
  if (R.classList.contains('hold')) { const mo = new MutationObserver(() => { if (!R.classList.contains('hold')) { mo.disconnect(); setTimeout(start, 900); } }); mo.observe(R, { attributes: true, attributeFilter: ['class'] }); } else start();
  R.classList.add('film-ready');
  return { size, step, arrange, get joined() { return joined; }, get away() { return away; }, build, get t() { return t; } };
}
