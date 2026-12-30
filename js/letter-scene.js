/* The letter: a small lit scene that happens where the letter lies on the page, never over the whole screen.
   Cotton paper that really bends, an envelope, molten gold poured on the flap and pressed with a seal.
   Units are page pixels, so the sheet starts exactly where the letter lies. One clock runs it, forwards or back. */
import * as THREE from '../vendor/three/three.module.min.js';
export const HOLD = 3.35, END = 10.2;
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, k) => a + (b - a) * k, at = (t, a, b) => cl((t - a) / (b - a));
const io = x => x * x * x * (x * (6 * x - 15) + 10), out = x => 1 - Math.pow(1 - x, 4), bell = x => Math.sin(Math.PI * x);
const GOLD = '#c9983f', PAPER = '#ffffff';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return c; };
let kit = null, warming = null, hurry = false;
/* while someone is still writing, the scene is made ready in small slices, so pressing send never stalls */
const breathe = () => hurry ? null : new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 250 }) : setTimeout(r, 40));
export function warm(f) { return warming || (warming = build(f, true).catch(() => {})); }
async function image(u) { const i = new Image(); i.src = u; await i.decode(); return i; }
export function prepare() { return kit || (kit = make().catch(e => { kit = null; throw e; })); }
async function make() {
  const [ss, mono, vein] = await Promise.all([image('images/ss-mask.png'), image('/images/loader-ss.webp'), image('images/letter/back-wide.webp?v=1')]);
  const cv = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.setClearColor(0, 0);
  const scene = new THREE.Scene();
  { // the studio the metal reflects: a white room, long soft lamps, and dark cards that give the gold its depth
    const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1), put = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); };
    put('#f1efec', .3, 0, 0, 0, 20, 20, 20); put('#fff8ea', 2.5, -3, 6, 8.6, 9, 1.6, .2); put('#fff6e6', 1.9, 6, -1, 8, 1.2, 8, .2); put('#ffffff', 1.6, -8.5, 1, 4, .2, 7, 2);
    put('#3a2f1e', .5, 2, 2.6, 9, 9, 1.5, .2); put('#2b2418', .5, -3, -4.5, 8.8, 8, 2, .2); put('#4a3c24', .6, 9, 5, 2, .2, 5, 6);
    const p = new THREE.PMREMGenerator(R); scene.environment = p.fromScene(s, .02).texture; p.dispose();
  }
  await breathe();
  const grain = (() => { const c = canvas(256, 256), x = c.getContext('2d'), d = x.createImageData(256, 256); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const a = new Float32Array(65536).map(rnd);
    for (let i = 0; i < 65536; i++) { const y = i >> 8, q = i & 255; let v = 0; for (let j = -2; j <= 2; j++) v += a[(y << 8) + ((q + j) & 255)] + a[(((y + j) & 255) << 8) + q]; v = v * 25.5; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  await breathe();
  const seal = (() => { // what the seal leaves in the gold: a sunk field, the monogram standing in it, a fine ring. As slopes, and as shade in the corners
    const n = 768, c = canvas(n, n), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.translate(n / 2, n / 2);
    x.strokeStyle = '#b8b8b8'; x.lineWidth = 11; x.beginPath(); x.arc(0, 0, n * .425, 0, 7); x.stroke();
    const m = tint(ss, '#fff', n * .64); x.drawImage(m, -m.width / 2, -m.height / 2);
    const s = x.getImageData(0, 0, n, n).data; let h = new Float32Array(n * n); for (let i = 0; i < n * n; i++) h[i] = s[i * 4] / 255;
    const soft = (a, r) => { for (const st of [1, n]) { const o = new Float32Array(n * n); for (let l = 0; l < n; l++) { const at = i => l * (st === 1 ? n : 1) + i * st; let v = 0; for (let i = -r; i <= r; i++) v += a[at(Math.max(0, i))]; for (let i = 0; i < n; i++) { o[at(i)] = v / (2 * r + 1); v += a[at(Math.min(n - 1, i + r + 1))] - a[at(Math.max(0, i - r))]; } } a = o; } return a; };
    h = soft(soft(h, 2), 3); const wide = soft(soft(h, 9), 9);
    const N = canvas(n, n), nx = N.getContext('2d'), nd = nx.createImageData(n, n), A = canvas(n, n), ax = A.getContext('2d'), ad = ax.createImageData(n, n), C = canvas(n, n), cx = C.getContext('2d'), cd = cx.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) { const i = y * n + q, e = y < 2 || q < 2 || y > n - 3 || q > n - 3, dx = e ? 0 : (h[i - 1] - h[i + 1]) * 11, dy = e ? 0 : (h[i + n] - h[i - n]) * 11, l = 1 / Math.hypot(dx, dy, 1), o = e ? 255 : 255 * cl(1 - Math.max(0, wide[i] - h[i] * .95) * 2.1); nd.data.set([(dx * l * .5 + .5) * 255, (dy * l * .5 + .5) * 255, (l * .5 + .5) * 255, 255], i * 4); ad.data.set([o, o, o, 255], i * 4); const rad = Math.hypot(q - n / 2, y - n / 2) / n, k = e ? 1 : mix(mix(.66, 1, cl((rad - .44) / .05)), 1, cl(h[i] * 1.25)); cd.data.set([255 * Math.pow(k, .75), 255 * k, 255 * Math.pow(k, 1.5), 255], i * 4); }
    nx.putImageData(nd, 0, 0); ax.putImageData(ad, 0, 0); cx.putImageData(cd, 0, 0); return [N, A, C].map((k, i) => { const t = new THREE.CanvasTexture(k); t.anisotropy = 8; if (i > 1) t.colorSpace = THREE.SRGBColorSpace; return t; }); })();
  await breathe();
  return { R, cv, scene, ss, mono, vein, grain, seal, kept: new Map() };
}
function tint(img, color, w) { /* smooth at any size */ const h = w * img.naturalHeight / img.naturalWidth, c = canvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; }
/* one drawing makes two pictures: the colour, and which parts are metal */
function sheet(K, w, h, k, draw, more = {}) {
  const pic = metal => { const c = canvas(w * k, h * k), x = c.getContext('2d'); x.scale(c.width / w, c.height / h); x.imageSmoothingQuality = 'high'; x.fillStyle = metal ? 'rgb(0,232,0)' : PAPER; x.fillRect(0, 0, w, h); draw(x, { metal, foil: metal ? 'rgb(0,66,255)' : GOLD, ink: c => metal ? 'rgb(0,225,0)' : c, soft: c => metal ? 'rgba(0,0,0,0)' : c }); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (!metal) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const map = pic(false), orm = pic(true), bump = K.grain.clone(); bump.repeat.set(w / 190, h / 190); bump.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, bumpMap: bump, bumpScale: .32, envMapIntensity: .72, ...more });
}
/* the front of the envelope: one of five, a different one each time. Each is a picture, a map of what is metal, and its relief */
const FRONTS = ['resonator', 'lorenz', 'wafer', 'vanderpauw', 'silicon'], ART = new Map(); let pick = null;
function choose() { let last = pick; try { last = last || localStorage.getItem('lx-front'); } catch (e) {} const l = FRONTS.filter(f => f !== last); pick = l[Math.random() * l.length | 0]; return pick; }
function art(name, tall) { const k = `${name}-${tall ? 'tall' : 'wide'}`; if (!ART.has(k)) ART.set(k, Promise.all(['c', 'm', 'n'].map(q => image(`images/letter/${k}-${q}.webp?v=2`))).catch(e => { ART.delete(k); throw e; })); return ART.get(k); }
const soon = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('slow')), ms))]);
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
/* a sheet as a grid of points; f(u, v) gives each its place */
function grid(nu, nv, uv) { const g = new THREE.BufferGeometry(), n = (nu + 1) * (nv + 1), U = new Float32Array(n * 2), I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i, q = uv(i / nu, j / nv); U[k * 2] = q[0]; U[k * 2 + 1] = q[1]; if (i < nu && j < nv) I.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); return g; }
function shape(g, nu, nv, f) { const p = g.attributes.position.array; let k = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p[k++] = q[0]; p[k++] = q[1]; p[k++] = q[2]; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
/* paper turning about a crease: the turn is spread over a length, long while it moves and short once pressed flat */
function roll(len, angle, spread, n = 72) { const Y = new Float32Array(n + 1), Z = new Float32Array(n + 1), d = len / n; for (let i = 1; i <= n; i++) { const s = (i - .5) * d, a = angle * io(cl(s / spread)) ; Y[i] = Y[i - 1] + Math.cos(a) * d; Z[i] = Z[i - 1] + Math.sin(a) * d; } return s => { const q = Math.min(n - 1e-4, s / d), i = q | 0, k = q - i; return [mix(Y[i], Y[i + 1], k), mix(Z[i], Z[i + 1], k)]; }; }

const scrap = q => { ['map', 'metalnessMap', 'bumpMap', 'normalMap'].forEach(k => q[k] && q[k].dispose()); q.dispose && q.dispose(); };
export async function build(f, quiet = false) {
  if (!quiet) { hurry = true; await warming; }
  const K = await prepare(), { R, cv, scene, ss, mono, vein } = K, o = document.createElement('div'); o.className = 'lx-o'; o.setAttribute('aria-hidden', 'true'); o.innerHTML = '<div class="hit"></div>'; o.prepend(cv); if (quiet) o.style.visibility = 'hidden'; const home = f.closest('section') || f.parentElement;
  /* what does not depend on the letter is kept from one letter to the next */
  const keep = (name, key, fn) => { const h = K.kept.get(name); if (h && h.key === key) return h.v; if (h) scrap(h.v); const v = fn(); v.userData.keep = true; K.kept.set(name, { key, v }); return v; };
  /* the stage is the letter's own place, with a little room round it for shadows; its rim melts into the page */
  const r = f.getBoundingClientRect(), hr = home.getBoundingClientRect(), W = f.offsetWidth, H = f.offsetHeight, T = H / 2, zm = r.width / W || 1, room = Math.max(0, document.documentElement.clientWidth);
  const ml = Math.min(120, Math.max(0, r.left / zm)), mr = Math.min(120, Math.max(0, (room - r.right) / zm)), mt = Math.min(130, H * .2), mb = 120, VW = W + ml + mr, VH = H + mt + mb;
  o.style.cssText += `;left:${(r.left - hr.left) / zm - ml}px;top:${(r.top - hr.top) / zm - mt}px;width:${VW}px;height:${VH}px`; o.lastChild.style.cssText = `inset:${mt}px ${mr}px ${mb}px ${ml}px`;
  const veilX = `linear-gradient(90deg,transparent,#000 ${ml * .9}px,#000 ${VW - mr * .9}px,transparent)`, veilY = `linear-gradient(180deg,transparent,#000 ${mt * .9}px,#000 ${VH - mb * .95}px,transparent)`; cv.style.webkitMaskImage = cv.style.maskImage = `${veilX},${veilY}`; cv.style.webkitMaskComposite = 'source-in'; cv.style.maskComposite = 'intersect';
  home.append(o); const dpr = Math.min(2, (window.devicePixelRatio || 1) * zm, Math.sqrt(5.2e6 / (VW * VH)));
  R.setPixelRatio(dpr); R.setSize(VW, VH, false); cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  const D = Math.max(VW, VH, 900) * 1.9, cam = new THREE.PerspectiveCamera(2 * Math.atan(VH / 2 / D) * 180 / Math.PI, VW / VH, D * .1, D * 3); cam.position.z = D;
  const HS = Math.min(H, innerHeight / zm), see = (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2, midY = Math.max(r.top + HS * zm / 2, Math.min(r.bottom - HS * zm / 2, see)); /* the middle of what is on screen */
  const lx = (ml - mr) / 2, ly = (mb - mt) / 2, xs = lx, ys = ly - (midY - (r.top + r.bottom) / 2) / zm, x0 = lx - xs, y0 = ly - ys, sB = 1;
  const EW = Math.min(W * .9, 760, HS * .98), wide = EW * .9 / W, tall = EW < 520, EH = EW * (tall ? 654 : 540) / 860, sy = Math.min(wide, EH * .88 / T), sx = Math.max(sy, wide * .72); /* T is the height once folded in half */
  const desk = new THREE.Group(); desk.position.set(xs, ys, 0); scene.add(desk); const bin = [];
  const mesh = (g, m, p, cast = true) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; q.frustumCulled = false; p.add(q); bin.push(g, m); return q; };
  /* light: one window, made of three lamps close together, so shadows soften as things lift */
  const big = Math.max(EW, W * sB, H * sB * .7) * 1.25; [[-.6, .86], [-.47, .97], [-.44, .83], [-.58, .99]].forEach(([a, b], i) => { const l = new THREE.DirectionalLight('#fffcf7', .4); l.position.set(a * big, b * big, 1.5 * big); l.target.position.set(0, 0, 0); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); const c = l.shadow.camera; c.left = c.bottom = -big; c.right = c.top = big; c.near = .1; c.far = big * 5; l.shadow.bias = -.0006; l.shadow.normalBias = .35; l.shadow.radius = 7; desk.add(l, l.target); bin.push(l.shadow); });
  const amb = new THREE.HemisphereLight('#ffffff', '#fbf4e8', 1); desk.add(amb);
  const floorM = keep('floor', 0, () => new THREE.ShadowMaterial({ color: '#3a2f1f', opacity: .3 })), floor = mesh(new THREE.PlaneGeometry(VW * 4, VH * 5), floorM, desk, false); floor.position.z = -1.5;
  const q = Math.min(2.4, Math.max(1.6, dpr * 1.25));
  /* the written letter, drawn from the page itself */
  const box = e => { const b = e.getBoundingClientRect(); return { x: (b.left - r.left) / zm, y: (b.top - r.top) / zm, w: b.width / zm, h: b.height / zm }; };
  const write = (x, e, s, color, b = box(e), dy = 0) => { const c = getComputedStyle(e); x.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = c.letterSpacing === 'normal' ? '0px' : c.letterSpacing; x.fillStyle = color; const m = x.measureText(s), pt = parseFloat(c.paddingTop) || 0, pb = parseFloat(c.paddingBottom) || 0; x.fillText(c.textTransform === 'uppercase' ? s.toUpperCase() : s, b.x + (parseFloat(c.paddingLeft) || 0), b.y + dy + pt + (b.h - pt - pb) / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2); };
  const E = s => f.querySelector(s);
  const front = sheet(K, W, H, q, (x, c) => {
    x.strokeStyle = c.foil; x.lineWidth = 1.5; rr(x, 11, 11, W - 22, H - 22, 7); x.stroke();
    if (!c.metal) { const b = box(E('.lt-mono')); x.drawImage(mono, b.x, b.y, b.w, b.h); }
    [E('.lt-who b'), E('.lt-who span'), E('.lt-date'), E('.lt-dear'), E('.lt-sign')].forEach(e => write(x, e, e.textContent.trim(), c.ink(getComputedStyle(e).color)));
    const hd = box(E('.lt-head')); x.fillStyle = c.foil; x.fillRect(hd.x, hd.y + hd.h - 1, hd.w, .9);
    const ta = f.elements.msg, b = box(ta), cs = getComputedStyle(ta), lh = parseFloat(cs.lineHeight) || 38, pt = parseFloat(cs.paddingTop) || 0; x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = '0px';
    const L = []; ta.value.split('\n').forEach(p => { let l = ''; p.split(' ').forEach(w => { const n = l ? l + ' ' + w : w; if (x.measureText(n).width > b.w && l) { L.push(l); l = w; } else l = n; }); L.push(l); });
    x.fillStyle = c.ink('rgba(16,33,63,.14)'); for (let y = lh; y <= b.h + 1; y += lh) x.fillRect(b.x, b.y + y - 1, b.w, .8);
    L.slice(0, Math.floor(b.h / lh + .5)).forEach((l, i) => write(x, ta, l, c.ink(cs.color), { x: b.x, y: b.y + i * lh, w: b.w, h: lh + pt }, 0));
    ['name', 'email'].forEach(n => { const e = f.elements[n]; if (e.value.trim()) write(x, e, e.value.trim(), c.ink('#24324d')); });
  }, { side: THREE.FrontSide });
  if (quiet) await breathe();
  const rear = sheet(K, W, H, q * .8, (x, c) => { x.strokeStyle = c.foil; x.lineWidth = 1.7; rr(x, 11, T + 11, W - 22, T - 22, 3); x.stroke(); const m = tint(ss, c.foil, 440), w = Math.min(W * .13, T * .36), h = w * m.height / m.width; x.save(); x.translate(W / 2, T * 1.5); x.scale(1, -1); x.drawImage(m, -w / 2, -h / 2, w, h); x.restore(); }, { side: THREE.BackSide, bumpScale: -.32 });
  const pp = new THREE.Group(); desk.add(pp); const NU = 14, NV = 150, pg = grid(NU, NV, (u, v) => [u, v]); mesh(pg, front, pp); { const k = mesh(pg, rear, pp, false); k.receiveShadow = false; }
  /* one fold: the lower half comes up over the upper, and the sheet settles to the middle as it does */
  const bend = b => { const A = roll(T, Math.PI * b, mix(T * .85, 7, io(cl((b - .35) / .65)))), c = bell(b) * T * .035, dy = -T / 2 * b;
    shape(pg, NU, NV, (u, v) => { const x = (u - .5) * W, y = (v - .5) * H; if (y >= 0) return [x, y + dy, 0]; const p = A(-y); return [x, dy - p[0], p[1] - c * Math.pow(Math.abs(u - .5) * 2, 2.4) * y / T]; }); };
  /* envelope */
  const en = new THREE.Group(); desk.add(en); const hw = EW / 2, hh = EH / 2, FL = EH * .64, dV = EH * .55, soft = (x, k = .05) => (Math.sqrt(x * x + k * k) - k) / (Math.sqrt(1 + k * k) - k);
  const size = [Math.round(EW), Math.round(EH), q].join(), cotton = (d, more) => sheet(K, EW, EH, q, d, more);
  const lining = (x, c, w, h, flip) => { const m = tint(ss, c.foil, 96), s = EW * .034, sh = s * m.height / m.width, gx = EW * .076, gy = EW * .062; x.save(); if (flip) { x.translate(0, h); x.scale(1, -1); } for (let j = -1; j < h / gy + 1; j++) for (let i = -1; i < w / gx + 1; i++) x.drawImage(m, w / 2 + (i - Math.round(w / gx / 2) + (j & 1 ? .5 : 0)) * gx - s / 2, j * gy, s, sh); x.restore(); };
  /* the page's own marble runs across the whole back, unbroken from flap to pocket */
  const stone = (x, c) => { if (c.metal) return; const k = Math.max(EW / vein.naturalWidth, EH / vein.naturalHeight), w = vein.naturalWidth * k, h = vein.naturalHeight * k; x.drawImage(vein, (EW - w) / 2, (EH - h) / 2, w, h); };
  const inside = keep('inside', size, () => cotton((x, c) => { x.fillStyle = c.ink('#f7f4ee'); x.fillRect(0, 0, EW, EH); lining(x, c, EW, EH); const g = x.createLinearGradient(0, 0, 0, EH * .3); g.addColorStop(0, c.soft('rgba(90,72,44,.02)')); g.addColorStop(1, c.soft('rgba(90,72,44,.2)')); x.fillStyle = g; x.fillRect(0, 0, EW, EH); }));
  mesh(new THREE.PlaneGeometry(EW - 1, EH - 1), inside, en).position.z = .5;
  const puff = (x, y) => { const e = Math.min((1 - Math.abs(x)) * hw, y); return io(cl(e / (EW * .055))); };
  const edge = (x, c, fn, w) => { x.strokeStyle = c.foil; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 120; i++) { const u = i / 60 - 1; x[i ? 'lineTo' : 'moveTo']((u + 1) * hw, EH - fn(u)); } x.stroke(); };
  const ph = Math.max(2.8, Math.min(5, EW * .0062)), topY = u => Math.min(EH, EH - dV * (1 - soft(u, .03)) + EW * .02), botY = u => EH * .53 * (1 - soft(u, .07));
  const contact = (x, c, fn, d, a) => { if (c.metal) return; for (let i = 7; i > 0; i--) { x.strokeStyle = `rgba(88,86,66,${a / 7})`; x.lineWidth = d * i / 3.5; x.lineJoin = 'round'; x.beginPath(); for (let k = 0; k <= 100; k++) { const u = k / 50 - 1; x[k ? 'lineTo' : 'moveTo']((u + 1) * hw, EH - fn(u)); } x.stroke(); } };
  if (quiet) await breathe();
  const pock = keep('pocket', size, () => cotton((x, c) => { stone(x, c); contact(x, c, botY, 15, .2); edge(x, c, u => topY(u) - 3.4, 2); const g = x.createLinearGradient(0, EH * .4, 0, EH); g.addColorStop(0, c.soft('rgba(120,100,66,0)')); g.addColorStop(1, c.soft('rgba(120,100,66,.05)')); x.fillStyle = g; x.fillRect(0, 0, EW, EH); }));
  const g1 = grid(56, 26, (u, v) => [u, v * topY(u * 2 - 1) / EH]); shape(g1, 56, 26, (u, v) => { const x = u * 2 - 1, y = v * topY(x); return [x * hw, y - hh, 1.2 + ph * puff(x, y)]; }); mesh(g1, pock, en);
  if (quiet) await breathe();
  const base = keep('base', size, () => cotton((x, c) => { stone(x, c); edge(x, c, u => botY(u) - 3.8, 2); }));
  const g2 = grid(56, 20, (u, v) => [u, v * botY(u * 2 - 1) / EH]); shape(g2, 56, 20, (u, v) => { const x = u * 2 - 1, y = v * botY(x); return [x * hw, y - hh, 2 + ph * puff(x, y)]; }); mesh(g2, base, en);
  const fLen = u => FL * (1 - soft(u, .07)), FU = 48, FV = 40, g3 = grid(FU, FV, (u, v) => [u, v * fLen(u * 2 - 1) / FL]);
  const flapSheet = (d, more) => sheet(K, EW, FL, q, d, more), rim = (x, c, inset, w) => { x.strokeStyle = c.foil; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 160; i++) { const u = i / 80 - 1; x[i ? 'lineTo' : 'moveTo']((u + 1) * hw, fLen(u) - inset); } x.stroke(); };
  if (quiet) await breathe();
  const fA = mesh(g3, keep('flapIn', size, () => flapSheet((x, c) => { x.fillStyle = c.ink('#faf8f3'); x.fillRect(0, 0, EW, FL); x.save(); x.beginPath(); x.moveTo(0, FL); for (let i = 0; i <= 160; i++) { const u = i / 80 - 1; x.lineTo((u + 1) * hw, FL - fLen(u) + 16); } x.lineTo(EW, FL); x.clip(); lining(x, c, EW, FL); x.restore(); x.save(); x.translate(0, FL); x.scale(1, -1); rim(x, c, 12, 1.8); x.restore(); }, { side: THREE.FrontSide })), en);
  if (quiet) await breathe();
  const fB = mesh(g3, keep('flapOut', size, () => flapSheet((x, c) => { x.save(); x.translate(0, FL); x.scale(1, -1); stone(x, c); rim(x, c, 5, 2.6); rim(x, c, 12, 1.1); x.restore(); }, { side: THREE.BackSide, bumpScale: -.32 })), en); fB.castShadow = fB.receiveShadow = false;
  let was = -1; const turn = p => { if (p === was) return; was = p; const c = roll(FL, Math.PI * p, mix(FL * .7, Math.max(12, Math.min(21, EW * .026)), io(cl((p - .3) / .7)))); shape(g3, FU, FV, (u, v) => { const x = u * 2 - 1, z = c(v * fLen(x)); return [x * hw, hh - .5 + z[0], 1.5 + z[1]]; }); };
  /* the addressed side */
  const nm = f.elements.name.value.trim(), serif = '"Cormorant Garamond",Georgia,serif';
  if (quiet) await breathe();
  const face1 = pick || choose(), pics1 = await soon(art(face1, tall), quiet ? 20000 : 3500);
  const addr = keep('front', size + face1, () => { const t = pics1.map((im, i) => { const x = new THREE.Texture(im); x.anisotropy = 16; if (!i) x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true; return x; }); return new THREE.MeshStandardMaterial({ color: '#f8f8fb', map: t[0], metalnessMap: t[1], roughnessMap: t[1], normalMap: t[2], metalness: 1, roughness: 1, envMapIntensity: .78 }); });
  const fr = mesh(new THREE.PlaneGeometry(EW, EH), addr, en); fr.rotation.y = Math.PI; fr.position.z = -.4; fr.receiveShadow = false;
  { // who it is from, on its own, so the rest can be made ready beforehand
    const u = EW / 860, w = 430 * u, h = 50 * u, c = canvas(w * 3, h * 3), x = c.getContext('2d'); x.scale(c.width / w, c.height / h); x.fillStyle = '#432f0c'; x.font = `italic 500 ${(tall ? 34 : 23) * u}px ${serif}`; if (nm) { let s = 'From ' + nm; while (x.measureText(s).width > w * .97 && s.length > 8) s = s.slice(0, -2).trimEnd() + '…'; x.fillText(s, 1, h * .68); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const k = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), en, false); k.rotation.y = Math.PI; k.position.set(-((tall ? 60 : 63) * u + w / 2 - hw), hh - ((tall ? 628 : 515) * u - h * .18), -.9); }
  if (quiet) await breathe();
  /* the gold: a pool that is poured, spreads, and takes the shape of the seal pressed into it */
  const P = Math.max(EW * .083, 34), RS = P * .8, HP = P * .3, px = 0, py = hh - FL * .985, pz = ph + 5.4, SEG = 144, RG = 44;
  const std = (n, m) => keep(n, 0, () => new THREE.MeshStandardMaterial({ metalness: 1, ...m }));
  const liquid = std('liquid', { color: '#ffd889', roughness: .06, envMapIntensity: 1.2, emissive: '#ffa41c', emissiveIntensity: 0 });
  const set = std('set', { color: '#f6cf80', roughness: .26, envMapIntensity: 2.35, map: K.seal[2], normalMap: K.seal[0], aoMap: K.seal[1], normalScale: new THREE.Vector2(1.2, 1.2), aoMapIntensity: .8, emissive: '#ffa41c', emissiveIntensity: 0 });
  const pool = (() => { const g = new THREE.BufferGeometry(), n = RG * SEG + 1, I = []; for (let j = 0; j < RG; j++) for (let i = 0; i < SEG; i++) { const a = 1 + (j - 1) * SEG + i, b = 1 + (j - 1) * SEG + (i + 1) % SEG, c = 1 + j * SEG + i, d = 1 + j * SEG + (i + 1) % SEG; if (!j) I.push(0, c, d); else I.push(a, c, d, a, d, b); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(I); return g; })();
  const lobe = Array.from({ length: SEG }, (_, i) => { const a = i / SEG * Math.PI * 2; return .045 * Math.sin(a * 2 + .7) + .04 * Math.sin(a * 3 + 2.1) + .022 * Math.sin(a * 5 + .4) + .012 * Math.sin(a * 9 + 1.3); });
  const gd = new THREE.Group(); gd.position.set(px, py, pz); gd.rotation.z = -.07; en.add(gd); const body = mesh(pool, liquid, gd); bin.push(set);
  let wg = -1, ws = -1, wr = -1; const flow = (g, s, rip) => { if (g === wg && s === ws && rip === wr) return; wg = g; ws = s; wr = rip; const p = pool.attributes.position.array, U = pool.attributes.uv.array;
    const top = HP * mix(.55, 1, g) * (1 + .1 * s), floor = HP * .5, put = (k, x, y, z) => { p[k * 3] = x; p[k * 3 + 1] = y; p[k * 3 + 2] = z; U[k * 2] = .5 + x / RS / 2; U[k * 2 + 1] = .5 + y / RS / 2; };
    put(0, 0, 0, mix(top, floor, s) + rip * HP * .22);
    for (let i = 0; i < SEG; i++) { const a = i / SEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), R1 = Math.max(.5, P * g * (1 + lobe[i] * (.6 + .4 * g))) * (1 + s * (.13 + lobe[i] * .9)), sp = Math.min(RS, R1 * .72);
      for (let j = 0; j < RG; j++) { const q = (j + 1) / RG, d = q <= .5 ? sp * q * 2 : sp + (R1 - sp) * (q - .5) * 2, e = d / R1;
        const dome = top * Math.pow(Math.max(0, 1 - Math.pow(e, 3.2)), .5) * (1 + rip * .16 * Math.cos(e * 15 - wr * 9) * (1 - e));
        const w = cl((d - RS * .955) / (RS * .075)), bead = Math.sqrt(Math.max(0, 1 - Math.pow(cl((d - RS * 1.03) / Math.max(1, R1 - RS * 1.03)), 2.4))), pressed = d < RS * 1.03 ? mix(floor, top * 1.12, w * w * (3 - 2 * w)) : top * 1.12 * bead;
        put(1 + j * SEG + i, ca * d, sa * d, mix(dome, pressed, s)); } }
    pool.attributes.position.needsUpdate = pool.attributes.uv.needsUpdate = true; pool.computeVertexNormals(); };
  /* warmth the liquid gold throws on the paper, and the shade it sits in */
  const spot = (n, rgb, r0, a) => keep(n, 0, () => { const c = canvas(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, r0, 64, 64, 64); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(${rgb},${a * Math.pow(1 - i / 8, 2)})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); });
  const lay = (size, mat, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); q.position.set(px, py, z); en.add(q); bin.push(q.geometry, mat); return q; };
  const under = lay(P * 3.1, spot('under', '60,44,18', 34, .62), pz + .3), warmth = lay(P * 6.4, spot('warmth', '255,176,64', 14, .5), pz + .5);
  /* the melting spoon */
  const hot = std('hot', { color: '#ffd889', roughness: .08, envMapIntensity: 1.2, emissive: '#ffa41c', emissiveIntensity: .5 }), steel = std('spoon', { color: '#d2a45c', roughness: .28, envMapIntensity: 1.45, side: THREE.DoubleSide }), lacquer = std('lacquer', { color: '#14264d', metalness: 0, roughness: .3, envMapIntensity: .9 }), brass = std('brass', { color: '#eec273', roughness: .2, envMapIntensity: 1.65, side: THREE.DoubleSide });
  const turned = (pts, k) => { const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0] * k, q[1] * k)), 72); g.rotateX(Math.PI / 2); return g; };
  const B = P * .92, spoon = new THREE.Group(), cup = new THREE.Group(); en.add(spoon); spoon.add(cup); cup.position.y = 0;
  { const bowl = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI / 2; bowl.push([Math.sin(a), -Math.cos(a) * .72]); } bowl.push([1.05, .03], [1.0, .06], [.95, .02]); for (let i = 17; i >= 0; i--) { const a = i / 18 * Math.PI / 2; bowl.push([Math.sin(a) * .94, -Math.cos(a) * .66]); }
    const g = turned(bowl, B), v = g.attributes.position.array; for (let i = 0; i < v.length; i += 3) { const a = Math.atan2(v[i], -v[i + 1]), k = Math.exp(-a * a * 9) * cl(v[i + 2] / B / .72 + 1); v[i + 1] -= k * B * .26; v[i + 2] -= k * B * .05; } g.computeVertexNormals(); const bw = mesh(g, steel, cup); bw.position.y = B * 1.24; }
  const melt = mesh(turned([[0, .1], [.25, .094], [.5, .07], [.7, .035], [.82, 0], [.9, -.06]].reverse(), B), hot, cup, false); melt.receiveShadow = false;
  { const neck = new THREE.CylinderGeometry(B * .075, B * .1, B * 1.5, 20); neck.rotateZ(Math.PI / 2); const k = mesh(neck, steel, cup); k.position.set(B * 1.72, B * 1.24, B * .02); const w = turned([[0, 0], [.12, .02], [.17, .3], [.2, 1.1], [.17, 2.1], [.13, 2.7], [.15, 2.95], [.1, 3.1], [0, 3.13]], B); w.rotateY(Math.PI / 2); mesh(w, lacquer, cup).position.set(B * 2.36, B * 1.24, B * .02); const c = turned([[.1, 0], [.16, .02], [.16, .16], [.12, .2]], B); c.rotateY(Math.PI / 2); mesh(c, brass, cup).position.set(B * 2.28, B * 1.24, B * .02); }
  const thread = mesh(new THREE.CylinderGeometry(1, .72, 1, 20, 1).rotateX(Math.PI / 2), hot, en);
  /* the seal: a brass die on a lacquered handle */
  const st = new THREE.Group(); en.add(st); mesh(turned([[0, 0], [.985, 0], [1, .03], [1, .3], [.95, .36], [.62, .44], [.46, .6], [.42, .86], [.52, .92], [.52, 1.04], [.42, 1.1]], RS), brass, st); mesh(turned([[.34, 1.08], [.38, 1.2], [.34, 1.7], [.36, 2.3], [.48, 2.95], [.56, 3.4], [.5, 3.78], [.3, 3.98], [0, 4.04]], RS), lacquer, st);
  const m = { o, t: 0, idle: 0, rate: 1 }, Rm = 13;
  let b0 = -1; const top = Math.max(0, Math.min(HS * .5 - hh * .9 - 6, hh + Math.max(FL, T * sy * 1.06) - HS * .5)), below = VH / 2 + ys + hh + FL + 30, near = Math.min(1.16, (W + Math.min(ml, mr)) / EW);
  m.draw = (clock = m.t) => {
    m.t = clock; const t = clock < .75 ? clock * 2 : clock + .75; /* the fold starts at once */
    const a = io(at(clock, 0, 1.25)), g = io(at(t, 1.95, 2.65)), n = io(at(t, 2.62, 3.36)), fl = io(at(t, 3.38, 4.04)), e = out(at(t, 1.85, 2.8)), tw = io(at(t, 8.5, 9.5)), up = io(at(t, 8.4, 8.95)) * (1 - io(at(t, 9.15, 9.7))), lift = hw * 1.02 * up, go = at(t, 10.1, 10.95), gp = go * go * (1.7 - .7 * go), idle = m.idle * Math.sin(performance.now() / 900);
    f.classList.toggle('folding', clock > .1); cv.style.opacity = at(clock, 0, .1) * (1 - io(at(t, 10.42, 10.94))); window.__calm = clock > .1;
    const p1 = io(at(clock, .1, 1.28)); if (p1 !== b0) { bend(p1); b0 = p1; }
    const s = mix(mix(1, sB, a), sx, g), v = mix(s, sy, g), oy = -top * (1 - fl);
    pp.visible = t < 4.06; pp.scale.set(s, v, mix(1, .054 * ph, g)); pp.position.set(x0 * (1 - a), mix(mix(y0 * (1 - a), hh + T * sy * .56 + oy, g), -EH * .03 + oy, n), mix(0, 1.2, g) + 18 * bell(at(clock, 0, 1.25)) + 30 * bell(at(t, 1.9, 3.05)) * (1 - n)); pp.rotation.x = -.1 * bell(at(t, 1.95, 2.95));
    en.visible = t > 1.86; en.position.set(gp * W * .1, -(1 - e) * below + oy + gp * HS * .42 - lift * .46, lift + mix(0, HP + 10, tw) + 90 * io(at(t, 10, 10.7)) + idle * 2); en.rotation.set(-.1 * go + (.52 - .16 * tw) * up, Math.PI * tw, -.05 * gp); en.scale.setScalar(1 - .2 * gp); turn(fl);
    fA.visible = fB.visible = tw < .56;
    /* pour, press, cool */
    const front = tw < .5, sIn = io(at(t, 4.1, 4.8)), sOut = io(at(t, 5.95, 6.6)), tip = io(at(t, 4.6, 5.05)) * (1 - io(at(t, 5.72, 6.0))), pour = at(t, 5.0, 5.94), pg = Math.pow(io(at(t, 5.08, 6.1)) * .5 + .5 * Math.sqrt(at(t, 5.08, 6.1)), 1), dn = io(at(t, 6.2, 6.86)), press = io(at(t, 6.8, 7.06)), off = io(at(t, 7.36, 8.0)), cool = io(at(t, 6.75, 8.5)), rip = pour > 0 ? (1 - at(t, 5.7, 6.5)) * cl(pour * 6) : 0;
    gd.visible = under.visible = pg > .002 && (front || gp < 1); under.visible = under.visible && front; if (pg > .002) flow(Math.max(.02, pg), press, rip * (rip > 0 ? .6 + .4 * Math.sin(t * 26) : 0));
    body.material = press > .55 ? set : liquid; /* changes hands while the seal hides it */ const heat = .5 * (1 - cool); liquid.emissiveIntensity = set.emissiveIntensity = heat; set.roughness = mix(.12, .27, cool);
    under.scale.setScalar(mix(.35, 1 + .1 * press, pg)); under.material.opacity = pg; warmth.visible = front && pg > .002 && cool < 1; warmth.material.opacity = (1 - cool) * pg; warmth.scale.setScalar(mix(.5, 1, pg));
    const zS = P * 3.1; spoon.visible = front && sIn > 0 && sOut < 1; const away = (1 - sIn) + sOut; spoon.position.set(px + away * EW * .75, py + away * EH * .12, pz + zS + away * P * 1.6 + B * .1); spoon.rotation.set(0, away * -.1, .22); cup.rotation.x = tip * .62; const lv = 1 - .75 * at(t, 5.0, 5.95), dep = B * .66 * lv; melt.rotation.x = -tip * .62; melt.position.set(0, B * 1.24 - tip * B * .3 * lv, -B * .66 + dep * .96); melt.scale.setScalar(Math.sqrt(Math.max(.05, 1 - Math.pow(1 - lv * .98, 2))) * (1 - .06 * tip)); melt.scale.y *= 1 - .3 * tip;
    const zt = pz + zS - B * .02, a0 = zt - (zt - pz - HP * .5) * Math.pow(cl((t - 5.7) / .24), 2), a1 = zt - (zt - pz - HP * .4) * Math.pow(cl((t - 5.0) / .2), 2); thread.visible = front && t > 5.0 && a0 - a1 > 1; thread.position.set(px, py - B * .02, (a0 + a1) / 2); const th = P * .085 * (1 - .35 * at(t, 5.45, 5.9)); thread.scale.set(th, th, Math.max(1, a0 - a1));
    st.visible = front && dn > 0 && off < 1; const hi = (1 - dn) + off; st.position.set(px + hi * EW * .42, py + hi * EH * .3, pz + mix(HP * 1.12, HP * .52, press) + (1 - dn) * P * 5 + Math.pow(off, .8) * P * 5); st.rotation.set(hi * -.22, hi * .34, -.07);
    const w = at(t, 4.1, 9), zoom = mix(1, near, io(at(t, 3.9, 4.8)) * (1 - io(at(t, 8.4, 9.4)))); desk.scale.setScalar(zoom); desk.position.y = ys - py * (zoom - 1) + (zoom - 1) / Math.max(.001, near - 1) * (near > 1 ? -P * .7 : 0); desk.rotation.set(-mix(0, .5, a) + .16 * tw, (.03 * Math.sin(w * 5.2) + .03 * idle) * a, (-.03 * (1 - g) + .008 * Math.sin(w * 4)) * a); floorM.opacity = .26 * a * (1 - .72 * bell(tw)) * (1 - io(at(t, 10.1, 10.7))); R.render(scene, cam); };
  o.addEventListener('click', () => { m.rate = 3; });
  m.to = (T1, rate = 1) => new Promise(res => { let last = 0; const dir = Math.sign(T1 - m.t) || 1, step = n => { const dt = Math.min(.045, (n - (last || n)) / 1000); last = n; m.t += dir * dt * rate * m.rate; const fin = dir > 0 ? m.t >= T1 : m.t <= T1; if (fin) m.t = T1; m.draw(); fin ? res() : requestAnimationFrame(step); }; requestAnimationFrame(step); });
  m.rest = () => { let on = true; const s = performance.now(), step = () => { if (!on) return; m.idle = cl((performance.now() - s) / 900); m.draw(); requestAnimationFrame(step); }; requestAnimationFrame(step); return () => { on = false; m.idle = 0; }; };
  m.end = (ms = 0) => { if (ms) { try { localStorage.setItem('lx-front', face1); } catch (e) {} pick = null; const nx = choose(); setTimeout(() => art(nx, tall).catch(() => {}), 1500); } window.__calm = false; if (!quiet) dispatchEvent(new Event('calm-off')); f.classList.remove('folding'); scene.remove(desk); bin.forEach(q => { if (!(q.userData && q.userData.keep)) scrap(q); }); cv.style.maskImage = cv.style.webkitMaskImage = ''; o.remove(); cv.remove(); };
  const pics = new Set(); scene.traverse(q => { const k = q.material; if (k) ['map', 'metalnessMap', 'bumpMap', 'normalMap', 'aoMap'].forEach(n => k[n] && pics.add(k[n])); });
  if (quiet) { await breathe(); await R.compileAsync(scene, cam); }
  for (const p of pics) { R.initTexture(p); if (quiet) await breathe(); }
  if (quiet) { m.draw(4.9); m.draw(6.0); m.draw(7.3); m.draw(0); m.end(); return null; }
  m.draw(4.9); m.draw(6.0); m.draw(7.3); m.draw(0); return m;
}
