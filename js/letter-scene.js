/* The letter: a small lit scene. Cotton paper that really bends, an envelope, one gold medallion.
   Units are page pixels, so the sheet starts exactly where the letter lies on the page. One clock runs it, forwards or back. */
import * as THREE from '../vendor/three/three.module.min.js';
export const HOLD = 4.1, END = 7.7;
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
  const [ss, mono] = await Promise.all([image('images/ss-mask.png'), image('/images/loader-ss.webp')]);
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
  const relief = (() => { // the medallion's face, turned into a normal map
    const n = 512, c = canvas(n, n), x = c.getContext('2d'); x.fillStyle = '#404040'; x.fillRect(0, 0, n, n); x.translate(n / 2, n / 2);
    x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 226, 0, 7); x.stroke(); x.fillStyle = '#ddd'; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(Math.cos(i * Math.PI / 45) * 205, Math.sin(i * Math.PI / 45) * 205, 3.6, 0, 7); x.fill(); }
    const m = tint(ss, '#fff', 262); x.filter = 'blur(1.5px)'; x.drawImage(m, -m.width / 2, -m.height / 2); x.filter = 'none';
    const s = x.getImageData(0, 0, n, n).data, h = new Float32Array(n * n); for (let i = 0; i < n * n; i++) h[i] = s[i * 4] / 255;
    const b = new Float32Array(n * n), r = 3; for (let y = r; y < n - r; y++) for (let q = r; q < n - r; q++) { let v = 0; for (let j = -r; j <= r; j++) v += h[y * n + q + j] + h[(y + j) * n + q]; b[y * n + q] = v / (4 * r + 2); }
    const o = canvas(n, n), ox = o.getContext('2d'), d = ox.createImageData(n, n); for (let y = 1; y < n - 1; y++) for (let q = 1; q < n - 1; q++) { const i = y * n + q, dx = (b[i - 1] - b[i + 1]) * 9, dy = (b[i + n] - b[i - n]) * 9, l = 1 / Math.hypot(dx, dy, 1); d.data.set([(dx * l * .5 + .5) * 255, (dy * l * .5 + .5) * 255, (l * .5 + .5) * 255, 255], i * 4); }
    ox.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(o); t.anisotropy = 8; return t; })();
  await breathe();
  return { R, cv, scene, ss, mono, grain, relief, kept: new Map() };
}
function tint(img, color, w) { /* smooth at any size */ const h = w * img.naturalHeight / img.naturalWidth, c = canvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; }
/* one drawing makes two pictures: the colour, and which parts are metal */
function sheet(K, w, h, k, draw, more = {}) {
  const pic = metal => { const c = canvas(w * k, h * k), x = c.getContext('2d'); x.scale(c.width / w, c.height / h); x.imageSmoothingQuality = 'high'; x.fillStyle = metal ? 'rgb(0,232,0)' : PAPER; x.fillRect(0, 0, w, h); draw(x, { metal, foil: metal ? 'rgb(0,66,255)' : GOLD, ink: c => metal ? 'rgb(0,225,0)' : c, soft: c => metal ? 'rgba(0,0,0,0)' : c }); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (!metal) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const map = pic(false), orm = pic(true), bump = K.grain.clone(); bump.repeat.set(w / 190, h / 190); bump.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, bumpMap: bump, bumpScale: .32, envMapIntensity: .72, ...more });
}
/* the front: foil pressed into heavy card, so it needs its own height map */
function engraved(K, w, h, k, draw, ss) {
  const pic = mode => { const c = canvas(w * k, h * k), x = c.getContext('2d'); x.scale(c.width / w, c.height / h); x.imageSmoothingQuality = 'high'; const col = mode === 0, orm = mode === 1; x.fillStyle = col ? '#fffdf8' : orm ? 'rgb(0,226,0)' : '#5a5a5a'; x.fillRect(0, 0, w, h);
    let foil = orm ? 'rgb(0,58,255)' : '#d2d2d2'; if (col) { foil = x.createLinearGradient(0, 0, w, h); [['#a8772a', 0], ['#d9ae58', .16], ['#b5822f', .3], ['#e6c477', .44], ['#b27e2b', .56], ['#dcb25e', .72], ['#a06f25', .86], ['#cf9f49', 1]].forEach(([q, a]) => foil.addColorStop(a, q)); }
    draw(x, { foil, mark: tint(ss, col ? '#bd8a35' : foil, 440), fine: col ? 'rgba(186,140,62,.36)' : orm ? 'rgba(0,0,0,0)' : 'rgba(160,160,160,.35)', paper: col ? '#fffdf8' : orm ? 'rgb(0,226,0)' : '#5a5a5a', clear: col ? 'rgba(255,253,248,' : orm ? '' : 'rgba(90,90,90,', ink: q => col ? q : orm ? 'rgb(0,220,0)' : '#5a5a5a' });
    const t = new THREE.CanvasTexture(c); t.anisotropy = 16; if (col) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const map = pic(0), orm = pic(1), bump = pic(2);
  return new THREE.MeshStandardMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, bumpMap: bump, bumpScale: w < 520 ? .5 : .9, envMapIntensity: .95 });
}
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
/* a sheet as a grid of points; f(u, v) gives each its place */
function grid(nu, nv, uv) { const g = new THREE.BufferGeometry(), n = (nu + 1) * (nv + 1), U = new Float32Array(n * 2), I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i, q = uv(i / nu, j / nv); U[k * 2] = q[0]; U[k * 2 + 1] = q[1]; if (i < nu && j < nv) I.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); return g; }
function shape(g, nu, nv, f) { const p = g.attributes.position.array; let k = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p[k++] = q[0]; p[k++] = q[1]; p[k++] = q[2]; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
/* paper turning about a crease: the turn is spread over a length, long while it moves and short once pressed flat */
function roll(len, angle, spread, n = 72) { const Y = new Float32Array(n + 1), Z = new Float32Array(n + 1), d = len / n; for (let i = 1; i <= n; i++) { const s = (i - .5) * d, a = angle * io(cl(s / spread)) ; Y[i] = Y[i - 1] + Math.cos(a) * d; Z[i] = Z[i - 1] + Math.sin(a) * d; } return s => { const q = Math.min(n - 1e-4, s / d), i = q | 0, k = q - i; return [mix(Y[i], Y[i + 1], k), mix(Z[i], Z[i + 1], k)]; }; }

const scrap = q => { ['map', 'metalnessMap', 'bumpMap'].forEach(k => q[k] && q[k].dispose()); q.dispose && q.dispose(); };
export async function build(f, quiet = false) {
  if (!quiet) { hurry = true; await warming; }
  const K = await prepare(), { R, cv, scene, ss, mono } = K, o = document.createElement('div'); o.className = 'lx-o'; o.setAttribute('aria-hidden', 'true'); o.innerHTML = '<div class="veil"></div>'; o.append(cv); if (quiet) o.style.cssText = 'visibility:hidden;pointer-events:none'; document.body.append(o);
  /* what does not depend on the letter is kept from one letter to the next */
  const keep = (name, key, fn) => { const h = K.kept.get(name); if (h && h.key === key) return h.v; if (h) scrap(h.v); const v = fn(); v.userData.keep = true; K.kept.set(name, { key, v }); return v; };
  const veil = o.firstChild, VW = o.offsetWidth, VH = o.offsetHeight, zm = o.getBoundingClientRect().width / VW || 1, dpr = Math.min(2, (window.devicePixelRatio || 1) * zm);
  R.setPixelRatio(dpr); R.setSize(VW, VH, false); cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  const D = Math.max(VW, VH) * 1.9, cam = new THREE.PerspectiveCamera(2 * Math.atan(VH / 2 / D) * 180 / Math.PI, VW / VH, D * .2, D * 3); cam.position.z = D;
  const r = f.getBoundingClientRect(), W = f.offsetWidth, H = f.offsetHeight, T = H / 3, x0 = (r.left + r.width / 2) / zm - VW / 2, y0 = -((r.top + r.height / 2) / zm - VH / 2);
  const EW = Math.min(VW * .84, Math.max(560, Math.min(880, VW * .45)), VH * .9), sx = EW * .9 / W, EH = Math.min(EW * .76, Math.max(EW * .62, T * sx / .88)), sy = Math.min(sx, EH * .88 / T), sB = Math.min(1, VH * .8 / H, VW * .92 / W);
  const desk = new THREE.Group(); scene.add(desk); const bin = [];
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
  const rear = sheet(K, W, H, q * .8, (x, c) => { x.strokeStyle = c.foil; x.lineWidth = 1.7; [[0], [2]].forEach(([i]) => { rr(x, 11, i * T + 11, W - 22, T - 22, 3); x.stroke(); }); const m = tint(ss, c.foil, 440), w = Math.min(W * .13, T * .36), h = w * m.height / m.width; x.save(); x.translate(W / 2, T / 2); x.scale(1, -1); x.drawImage(m, -w / 2, -h / 2, w, h); x.restore(); }, { side: THREE.BackSide, bumpScale: -.32 });
  const pp = new THREE.Group(); desk.add(pp); const NU = 14, NV = 150, pg = grid(NU, NV, (u, v) => [u, v]); mesh(pg, front, pp); { const k = mesh(pg, rear, pp, false); k.receiveShadow = false; }
  const bend = (b, t) => { const lo = v => mix(T * .85, 5, io(cl((v - .35) / .65))), up = v => mix(T * .85, 8.5, io(cl((v - .35) / .65))), A = roll(T, Math.PI * b, lo(b)), B = roll(T, Math.PI * t, up(t)), cb = bell(b) * T * .035, ct = bell(t) * T * .035;
    shape(pg, NU, NV, (u, v) => { const x = (u - .5) * W, y = (v - .5) * H, e = Math.pow(Math.abs(u - .5) * 2, 2.4); if (y < -T / 2) { const s = -T / 2 - y, p = A(s); return [x, -T / 2 - p[0], p[1] + cb * e * s / T]; } if (y > T / 2) { const s = y - T / 2, p = B(s); return [x, T / 2 + p[0], p[1] + ct * e * s / T]; } return [x, y, 0]; }); };
  /* envelope */
  const en = new THREE.Group(); desk.add(en); const hw = EW / 2, hh = EH / 2, FL = EH * .64, dV = EH * .55, soft = (x, k = .05) => (Math.sqrt(x * x + k * k) - k) / (Math.sqrt(1 + k * k) - k);
  const size = [Math.round(EW), Math.round(EH), q].join(), cotton = (d, more) => sheet(K, EW, EH, q, d, more);
  const lining = (x, c, w, h, flip) => { const m = tint(ss, c.foil, 96), s = EW * .034, sh = s * m.height / m.width, gx = EW * .076, gy = EW * .062; x.save(); if (flip) { x.translate(0, h); x.scale(1, -1); } for (let j = -1; j < h / gy + 1; j++) for (let i = -1; i < w / gx + 1; i++) x.drawImage(m, w / 2 + (i - Math.round(w / gx / 2) + (j & 1 ? .5 : 0)) * gx - s / 2, j * gy, s, sh); x.restore(); };
  const inside = keep('inside', size, () => cotton((x, c) => { x.fillStyle = c.ink('#f7f4ee'); x.fillRect(0, 0, EW, EH); lining(x, c, EW, EH); const g = x.createLinearGradient(0, 0, 0, EH * .3); g.addColorStop(0, c.soft('rgba(90,72,44,.02)')); g.addColorStop(1, c.soft('rgba(90,72,44,.2)')); x.fillStyle = g; x.fillRect(0, 0, EW, EH); }));
  mesh(new THREE.PlaneGeometry(EW - 1, EH - 1), inside, en).position.z = .5;
  const puff = (x, y) => { const e = Math.min((1 - Math.abs(x)) * hw, y); return io(cl(e / (EW * .055))); };
  const edge = (x, c, fn, w) => { x.strokeStyle = c.foil; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 120; i++) { const u = i / 60 - 1; x[i ? 'lineTo' : 'moveTo']((u + 1) * hw, EH - fn(u)); } x.stroke(); };
  const ph = Math.max(2.8, Math.min(5, EW * .0062)), topY = u => Math.min(EH, EH - dV * (1 - soft(u, .03)) + EW * .02), botY = u => EH * .53 * (1 - soft(u, .07));
  const contact = (x, c, fn, d, a) => { if (c.metal) return; for (let i = 7; i > 0; i--) { x.strokeStyle = `rgba(88,86,66,${a / 7})`; x.lineWidth = d * i / 3.5; x.lineJoin = 'round'; x.beginPath(); for (let k = 0; k <= 100; k++) { const u = k / 50 - 1; x[k ? 'lineTo' : 'moveTo']((u + 1) * hw, EH - fn(u)); } x.stroke(); } };
  if (quiet) await breathe();
  const pock = keep('pocket', size, () => cotton((x, c) => { contact(x, c, botY, 15, .2); edge(x, c, u => topY(u) - 3.4, 2); const g = x.createLinearGradient(0, EH * .4, 0, EH); g.addColorStop(0, c.soft('rgba(120,100,66,0)')); g.addColorStop(1, c.soft('rgba(120,100,66,.05)')); x.fillStyle = g; x.fillRect(0, 0, EW, EH); }));
  const g1 = grid(56, 26, (u, v) => [u, v * topY(u * 2 - 1) / EH]); shape(g1, 56, 26, (u, v) => { const x = u * 2 - 1, y = v * topY(x); return [x * hw, y - hh, 1.2 + ph * puff(x, y)]; }); mesh(g1, pock, en);
  if (quiet) await breathe();
  const base = keep('base', size, () => cotton((x, c) => { edge(x, c, u => botY(u) - 3.8, 2); }));
  const g2 = grid(56, 20, (u, v) => [u, v * botY(u * 2 - 1) / EH]); shape(g2, 56, 20, (u, v) => { const x = u * 2 - 1, y = v * botY(x); return [x * hw, y - hh, 2 + ph * puff(x, y)]; }); mesh(g2, base, en);
  const fLen = u => FL * (1 - soft(u, .07)), FU = 48, FV = 40, g3 = grid(FU, FV, (u, v) => [u, v * fLen(u * 2 - 1) / FL]);
  const flapSheet = (d, more) => sheet(K, EW, FL, q, d, more), rim = (x, c, inset, w) => { x.strokeStyle = c.foil; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 160; i++) { const u = i / 80 - 1; x[i ? 'lineTo' : 'moveTo']((u + 1) * hw, fLen(u) - inset); } x.stroke(); };
  if (quiet) await breathe();
  const fA = mesh(g3, keep('flapIn', size, () => flapSheet((x, c) => { x.fillStyle = c.ink('#faf8f3'); x.fillRect(0, 0, EW, FL); x.save(); x.beginPath(); x.moveTo(0, FL); for (let i = 0; i <= 160; i++) { const u = i / 80 - 1; x.lineTo((u + 1) * hw, FL - fLen(u) + 16); } x.lineTo(EW, FL); x.clip(); lining(x, c, EW, FL); x.restore(); x.save(); x.translate(0, FL); x.scale(1, -1); rim(x, c, 12, 1.8); x.restore(); }, { side: THREE.FrontSide })), en);
  if (quiet) await breathe();
  const fB = mesh(g3, keep('flapOut', size, () => flapSheet((x, c) => { x.save(); x.translate(0, FL); x.scale(1, -1); rim(x, c, 5, 2.6); rim(x, c, 12, 1.1); x.restore(); }, { side: THREE.BackSide, bumpScale: -.32 })), en); fB.castShadow = fB.receiveShadow = false;
  let was = -1; const turn = p => { if (p === was) return; was = p; const c = roll(FL, Math.PI * p, mix(FL * .7, Math.max(12, Math.min(21, EW * .026)), io(cl((p - .3) / .7)))); shape(g3, FU, FV, (u, v) => { const x = u * 2 - 1, z = c(v * fLen(x)); return [x * hw, hh - .5 + z[0], 1.5 + z[1]]; }); };
  /* the addressed side */
  const nm = f.elements.name.value.trim(), serif = '"Cormorant Garamond",Georgia,serif';
  if (quiet) await breathe();
  const addr = keep('front', size, () => engraved(K, EW, EH, Math.min(3.2, Math.max(q, 2500 / EW)), (x, c) => {
    const u = EW / 860, sm = EW < 520, cy = EH * (sm ? .305 : .3), ring = (sm ? 78 : 70) * u, line = (w, col) => { x.lineWidth = w; x.strokeStyle = col; x.stroke(); };
    // a frame with scooped corners, a heavy line and a fine one
    const frame = (d, k) => { const a = d, b = d, A = EW - d, B = EH - d; x.beginPath(); x.moveTo(a + k, b); x.lineTo(A - k, b); x.arc(A, b, k, Math.PI, Math.PI / 2, true); x.lineTo(A, B - k); x.arc(A, B, k, -Math.PI / 2, Math.PI, true); x.lineTo(a + k, B); x.arc(a, B, k, 0, -Math.PI / 2, true); x.lineTo(a, b + k); x.arc(a, b, k, Math.PI / 2, 0, true); x.closePath(); };
    // engine turning: fine woven rings behind the crest, as on an old certificate
    x.save(); frame(33 * u, 30 * u); x.clip(); x.translate(hw, cy); const R0 = EW * .47;
    for (let i = 0; i < 48; i++) { x.save(); x.rotate(i * Math.PI / 24); x.beginPath(); x.ellipse(R0 * .5, 0, R0 * .5, R0 * .19, 0, 0, 7); line(Math.max(.55, .8 * u), c.fine); x.restore(); } x.restore();
    if (c.clear) { const g = x.createRadialGradient(hw, EH * .66, EH * .08, hw, EH * .66, EH * .62); g.addColorStop(0, c.clear + '1)'); g.addColorStop(.45, c.clear + '.86)'); g.addColorStop(1, c.clear + '0)'); x.fillStyle = g; x.save(); frame(33 * u, 30 * u); x.clip(); x.fillRect(0, 0, EW, EH); x.restore(); }
    x.lineJoin = 'round'; x.beginPath(); x.rect(0, 0, EW, EH); line(7 * u, c.foil); frame(22 * u, 30 * u); line(4.6 * u, c.foil); frame(32 * u, 30 * u); line(1.5 * u, c.foil);
    const gem = (a, b, z) => { x.beginPath(); x.moveTo(a, b - z); x.lineTo(a + z, b); x.lineTo(a, b + z); x.lineTo(a - z, b); x.closePath(); x.fillStyle = c.foil; x.fill(); };
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => gem(hw + a * (hw - 27 * u), hh + b * (hh - 27 * u), 6.5 * u));
    // the crest
    x.beginPath(); x.arc(hw, cy, ring + 9 * u, 0, 7); x.fillStyle = c.paper; x.fill(); x.beginPath(); x.arc(hw, cy, ring, 0, 7); line(2.8 * u, c.foil); x.beginPath(); x.arc(hw, cy, ring - 13 * u, 0, 7); line(1.2 * u, c.foil);
    x.fillStyle = c.foil; for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32; x.beginPath(); x.arc(hw + Math.cos(a) * (ring - 6.5 * u), cy + Math.sin(a) * (ring - 6.5 * u), 1.75 * u, 0, 7); x.fill(); }
    const mk = c.mark, mw = (ring - 13 * u) * 1.24, mh = mw * mk.height / mk.width; x.drawImage(mk, hw - mw / 2, cy - mh / 2, mw, mh);
    // the name
    x.textAlign = 'center'; const sp = v => { if ('letterSpacing' in x) x.letterSpacing = v + 'px'; }, ny = EH * (sm ? .64 : .652); x.fillStyle = c.foil; sp(.6 * u); x.font = `600 ${(sm ? 86 : 80) * u}px ${serif}`; x.fillText('Sri Sankaran', hw, ny);
    const dy = ny + 29 * u; [-1, 1].forEach(k => { x.beginPath(); x.moveTo(hw + k * 16 * u, dy - 1.1 * u); x.lineTo(hw + k * 128 * u, dy); x.lineTo(hw + k * 16 * u, dy + 1.1 * u); x.closePath(); x.fillStyle = c.foil; x.fill(); }); gem(hw, dy, 5.5 * u);
    x.fillStyle = c.ink('#54472f'); const L = ['Department of Electrical Engineering', 'Indian Institute of Technology Bombay']; if (sm) { sp(.2); x.font = `600 ${31 * u}px ${serif}`; L.forEach((s, i) => x.fillText(s, hw, dy + (43 + i * 38) * u)); } else { sp(3 * u); x.font = `600 ${17 * u}px ${serif}`; L.forEach((s, i) => x.fillText(s.toUpperCase(), hw + 1.5 * u, dy + (35 + i * 27) * u)); }
  }, ss));
  const fr = mesh(new THREE.PlaneGeometry(EW, EH), addr, en); fr.rotation.y = Math.PI; fr.position.z = -.4; fr.receiveShadow = false;
  { // who it is from, on its own, so the rest can be made ready beforehand
    const w = EW * .7, h = EH * .09, c = canvas(w * 3, h * 3), x = c.getContext('2d'); x.scale(c.width / w, c.height / h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#6f5a34'; x.font = `italic 500 ${EW < 520 ? 11.5 : EW * .0215}px ${serif}`; if (nm) { let s = 'From ' + nm; while (x.measureText(s).width > w * .96 && s.length > 8) s = s.slice(0, -2).trimEnd() + '…'; x.fillText(s, w / 2, h / 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const k = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), en, false); k.rotation.y = Math.PI; k.position.set(0, -hh + EH * .108, -.9); }
  if (quiet) await breathe();
  /* the medallion: solid, turned metal with the monogram in relief */
  const md = new THREE.Group(); en.add(md); const MR = EW * .068, gold = (n, m) => keep(n, size, () => new THREE.MeshStandardMaterial({ color: '#dcb468', metalness: 1, roughness: .27, envMapIntensity: 1.5, ...m }));
  const lathe = new THREE.LatheGeometry([[0, 0], [.97, 0], [1, .03], [1, .13], [.975, .165], [.93, .175], [.905, .16], [.895, .13]].map(p => new THREE.Vector2(p[0] * MR, p[1] * MR)), 96); lathe.rotateX(Math.PI / 2); mesh(lathe, gold('rim', { roughness: .2, side: THREE.DoubleSide }), md); const fc = canvas(512, 512), fx = fc.getContext('2d'); fx.fillStyle = '#c79a48'; fx.fillRect(0, 0, 512, 512); { const m = tint(ss, '#f7e2ae', 262); fx.drawImage(m, 256 - m.width / 2, 256 - m.height / 2); fx.strokeStyle = '#f2d99c'; fx.lineWidth = 9; fx.beginPath(); fx.arc(256, 256, 226, 0, 7); fx.stroke(); } const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const face = mesh(new THREE.CircleGeometry(MR * .9, 96), gold('face', { color: '#ffffff', map: ft, normalMap: K.relief, normalScale: new THREE.Vector2(.9, .9) }), md); face.position.z = MR * .132;
  const bc = canvas(128, 128), bx = bc.getContext('2d'), bg = bx.createRadialGradient(64, 64, 30, 64, 64, 64); bg.addColorStop(0, 'rgba(60,44,18,.6)'); bg.addColorStop(1, 'rgba(60,44,18,0)'); bx.fillStyle = bg; bx.fillRect(0, 0, 128, 128);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(MR * 2.7, MR * 2.7), keep('under', 0, () => new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false }))); en.add(under); bin.push(under.geometry, under.material);
  const m = { o, t: 0, idle: 0, rate: 1 }, Rm = 13;
  let b0 = -1, b1 = -1; const top = Math.max(0, Math.min(VH * .5 - hh * .9 - 10, hh + FL - VH * .47));
  m.draw = (t = m.t) => {
    m.t = t; const a = io(at(t, 0, .95)), g = io(at(t, 1.95, 2.65)), n = io(at(t, 2.62, 3.36)), fl = io(at(t, 3.38, 4.04)), e = out(at(t, 1.85, 2.75)), tw = io(at(t, 4.98, 6.02)), up = io(at(t, 4.86, 5.4)) * (1 - io(at(t, 5.62, 6.22))), lift = hw * 1.02 * up, go = at(t, 6.7, 7.6), gp = go * go * go * (1.6 - .6 * go), idle = m.idle * Math.sin(performance.now() / 900);
    f.classList.toggle('folding', t > .16); cv.style.opacity = at(t, 0, .16); veil.style.opacity = a.toFixed(3); window.__calm = a > .995;
    const p1 = io(at(t, .78, 1.5)), p2 = io(at(t, 1.28, 2.02)); if (p1 !== b0 || p2 !== b1) { bend(p1, p2); b0 = p1; b1 = p2; }
    const s = mix(mix(1, sB, a), sx, g), v = mix(s, sy, g), oy = -top * (1 - fl);
    pp.visible = t < 4.06; pp.scale.set(s, v, mix(1, .054 * ph, g)); pp.position.set(x0 * (1 - a), mix(mix(y0 * (1 - a), hh + T * sy * .56 + oy, g), -EH * .03 + oy, n), mix(0, 1.2, g) + 46 * bell(at(t, 0, .95)) + 30 * bell(at(t, 1.9, 3.05)) * (1 - n)); pp.rotation.x = -.1 * bell(at(t, 1.95, 2.95));
    en.visible = t > 1.86; en.position.set(0, -(1 - e) * (VH * .62 + EH * 1.4) + oy + gp * (VH * .95 + EH) - lift * .46, lift + mix(0, MR * .17 + 9, tw) + 130 * io(at(t, 6.55, 7.3)) + idle * 2); en.rotation.set(-.16 * io(at(t, 6.6, 7.4)) + (.52 - .16 * tw) * up, Math.PI * tw, 0); turn(fl);
    fA.visible = fB.visible = tw < .56; const d = io(at(t, 4.16, 4.86)); under.visible = t > 4.15 && tw < .5; under.material.opacity = d * d; under.position.set(MR * (.07 + .5 * (1 - d)), hh - FL * .985 - MR * (.1 + .8 * (1 - d)), ph + 6.4); under.scale.setScalar(1 + .5 * (1 - d)); md.visible = t > 4.15; md.position.set(0, hh - FL * .985, ph + 6 + (1 - d) * EW * .3); md.rotation.set((1 - d) * .5, (1 - d) * -.35, (1 - d) * -.9); md.scale.setScalar(mix(.72, 1, io(at(t, 4.15, 4.5))));
    const w = at(t, 4.1, 6.9); desk.rotation.set(-mix(0, .52, a) + .16 * tw, (.05 * Math.sin(w * 5.2) + .035 * idle) * a, (-.035 * (1 - g) + .012 * Math.sin(w * 4)) * a); floorM.opacity = .3 * a * (1 - .35 * bell(tw)) * (1 - .7 * io(at(t, 6.55, 7.4))); R.render(scene, cam); };
  o.addEventListener('click', () => { m.rate = 3; }); const stop = e => e.preventDefault(); o.addEventListener('wheel', stop, { passive: false }); o.addEventListener('touchmove', stop, { passive: false });
  m.to = (T1, rate = 1) => new Promise(res => { let last = 0; const dir = Math.sign(T1 - m.t) || 1, step = n => { const dt = Math.min(.045, (n - (last || n)) / 1000); last = n; m.t += dir * dt * rate * m.rate; const fin = dir > 0 ? m.t >= T1 : m.t <= T1; if (fin) m.t = T1; m.draw(); fin ? res() : requestAnimationFrame(step); }; requestAnimationFrame(step); });
  m.rest = () => { let on = true; const s = performance.now(), step = () => { if (!on) return; m.idle = cl((performance.now() - s) / 900); m.draw(); requestAnimationFrame(step); }; requestAnimationFrame(step); return () => { on = false; m.idle = 0; }; };
  m.end = (ms = 0) => { window.__calm = false; if (!quiet) dispatchEvent(new Event('calm-off')); f.classList.remove('folding'); cv.remove(); scene.remove(desk); bin.forEach(q => { if (!(q.userData && q.userData.keep)) scrap(q); }); if (!ms) { o.remove(); return; } o.style.pointerEvents = 'none'; veil.style.transition = `opacity ${ms}ms ease`; requestAnimationFrame(() => { veil.style.opacity = 0; }); setTimeout(() => o.remove(), ms + 60); };
  const pics = new Set(); scene.traverse(q => { const k = q.material; if (k) ['map', 'metalnessMap', 'bumpMap', 'normalMap'].forEach(n => k[n] && pics.add(k[n])); });
  if (quiet) { await breathe(); await R.compileAsync(scene, cam); }
  for (const p of pics) { R.initTexture(p); if (quiet) await breathe(); }
  if (quiet) { m.draw(4.6); m.draw(0); m.end(); return null; }
  m.draw(4.6); m.draw(0); return m;
}
