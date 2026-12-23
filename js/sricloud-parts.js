/* What is inside the box, drawn only on the sricloud page: the tray, the Raspberry Pi 5, the X1004 board with its drive, and the cover as a real shell.
   On the boards u runs in millimetres from the card end (0) to the sockets (85), v from the HDMI edge (0) to the pin header (56). One millimetre is 0.04 units, as on the case. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';

export async function buildParts(k, idle) {
  const { L, WD, H, CAP, PORTS, M, capsule, rr, at, run, face, screwAt } = k;
  const maps = [], U = 0.04, X = u => 1.72 - u * U, Z = v => (v - 28) * U, T = 0.045;      // T: thickness of the sheet metal
  const std = (color, metalness, roughness, more) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...more });
  const mesh = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const refit = (g, ox, oy, w, h) => { const p = g.attributes.position, t = g.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, (p.getX(i) - ox) / w, (p.getY(i) - oy) / h); return g; };
  const paint = (w, h, draw, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    draw(c.getContext('2d'), w, h); if (w > 1000) maps.push(t); return t;
  };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- the cover: top and two sides folded from one sheet, every slot a real opening ---------- */
  const shell = new THREE.Group();
  {
    const len = L - CAP * 2, a = len / 2 - 0.054, e = 0.05, r = 0.035, o = { depth: T, bevelEnabled: false, curveSegments: 7 };
    const sheet = (h0, h1, holes) => { const s = new THREE.Shape(); s.moveTo(-a, h0); s.lineTo(a, h0); s.lineTo(a, h1); s.lineTo(-a, h1); s.closePath(); s.holes.push(...holes); return refit(new THREE.ExtrudeGeometry(s, o), -len / 2, h0, len, h1 - h0); };
    const lid = sheet(-WD / 2 + e, WD / 2 - e, k.top.map(q => capsule(...q))); lid.rotateX(-Math.PI / 2); mesh(shell, lid, M.alu, 0, H - T, 0);
    mesh(shell, sheet(0, H - e, k.sideRows(false).map(q => capsule(...q))), M.alu, 0, 0, WD / 2 - T);
    const back = sheet(0, H - e, [...k.sideRows(true).map(q => capsule(...q)), ...k.sideHoles.map(q => at(q[0], q[1], 0.42))]); back.rotateY(Math.PI); mesh(shell, back, M.alu, 0, 0, -WD / 2 + T);
    for (const s of [1, -1]) {                                    // the folded edges
      const c = new THREE.Shape(), z = WD / 2; c.moveTo(s * z, H - e); c.lineTo(s * z, H - r); c.absarc(s * (z - r), H - r, r, s > 0 ? 0 : Math.PI, Math.PI / 2, s < 0); c.lineTo(s * (z - e), H); c.lineTo(s * (z - e), H - T); c.lineTo(s * (z - T), H - e); c.closePath();
      const g = new THREE.ExtrudeGeometry(c, { depth: a * 2, bevelEnabled: false, curveSegments: 6 }); g.rotateY(-Math.PI / 2); mesh(shell, g, M.alu, a, 0, 0);
    }
  }
  // the bright machined edge around each opening, as on the closed case but open in the middle
  const edges = (g, list, place) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(list.map(([x, y, l, h]) => { const o = capsule(x, y, l + 0.02, h + 0.02); o.holes.push(capsule(x, y, l, h)); return o; }), 7), M.lipM); place(m); g.add(m); };
  edges(shell, k.top, m => { m.rotation.x = -Math.PI / 2; m.position.y = H + 0.0015; });
  edges(shell, k.sideRows(false), m => { m.position.z = WD / 2 + 0.0015; });
  edges(shell, k.sideRows(true), m => { m.position.z = -WD / 2 - 0.0015; m.rotation.y = Math.PI; });
  // a U of sheet metal: what closes the case around each end plate
  const hoop = (() => {
    const a = WD / 2, r = 0.035, s = new THREE.Shape(); s.moveTo(-a, 0); s.lineTo(-a, H - r); s.absarc(-a + r, H - r, r, Math.PI, Math.PI / 2, true); s.lineTo(a - r, H); s.absarc(a - r, H - r, r, Math.PI / 2, 0, true); s.lineTo(a, 0); s.lineTo(a - T, 0); s.lineTo(a - T, H - T); s.lineTo(-a + T, H - T); s.lineTo(-a + T, 0); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.206, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 2, curveSegments: 6 });
  })();
  { const g = new THREE.Group(); g.position.set(-L / 2, 0, 0); g.rotation.y = -Math.PI / 2; shell.add(g); mesh(g, hoop, M.plateM, 0, 0, -0.282); }

  const thin = { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 3, curveSegments: 9 };

  await idle();
  /* ---------- the port plate, with its four screws ready to come out ---------- */
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(k.capShape, thin), M.plateM); plate.position.z = -0.052;

  const shank = new THREE.CylinderGeometry(0.024, 0.024, 0.14, 14); shank.rotateX(Math.PI / 2);
  const shanks = k.screws.map(g => { const m = mesh(g, shank, std(0x4c4f58, 1, 0.4), 0, 0, -0.07); return m; });

  /* ---------- the tray: slotted floor, keyholes for the wall, brass stand-offs, and the vented back ---------- */
  const tray = new THREE.Group(), brass = std(0xe6b45c, 1, 0.3);
  {
    const x0 = -1.53, x1 = L / 2 - 0.05, y = WD / 2 - 0.03, n = CAP + 0.03, s = new THREE.Shape();
    s.moveTo(x0, -y); s.lineTo(x1, -y); s.lineTo(x1, -0.374); s.lineTo(L / 2 - n, -0.374); s.lineTo(L / 2 - n, 0.096); s.lineTo(x1, 0.096); s.lineTo(x1, y); s.lineTo(x0, y); s.closePath();
    s.holes.push(...k.floorSlots.map(q => capsule(...q)), k.keyhole(-0.95, 0), k.keyhole(0.95, 0));
    const g = refit(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 8 }), x0, -y, x1 - x0, y * 2); g.rotateX(Math.PI / 2);
    const floorM = M.alu.clone(); floorM.color.setHex(0x2c2c33); floorM.roughness = 0.6;
    mesh(tray, g, floorM, 0, 0.05, 0);
    const rim = std(0x74757e, 0.85, 0.4);                          // the cut edge of every opening catches a little light
    const ring = (q, d) => { const o = q(d), i = q(0); o.holes.push(i); return o; };
    const lips = [...k.floorSlots.map(([x, yy, l, h]) => ring(d => capsule(x, yy, l + d * 2, h + d * 2), 0.007)), ...[-0.95, 0.95].map(v => ring(d => k.keyhole(v, d), 0.009))];
    const lg = new THREE.ShapeGeometry(lips, 8); lg.rotateX(-Math.PI / 2); lg.scale(1, 1, -1); lg.index && flipWinding(lg); mesh(tray, lg, rim, 0, 0.0515, 0);
    for (const [u, v] of HOLES()) { mesh(tray, new THREE.CylinderGeometry(0.085, 0.085, 0.12, 6), brass, X(u), 0.11, Z(v)); mesh(tray, new THREE.CylinderGeometry(0.04, 0.04, 0.004, 20), M.holeM, X(u), 0.1715, Z(v)); }
  }
  function flipWinding(g) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } g.computeVertexNormals(); }
  function HOLES() { return [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]]; }
  const rear = new THREE.Group();                                  // sits in the frame of the rear end plate
  {
    const b = k.backShape.clone(); b.holes = [...k.backShape.holes, ...k.backSlots.map(q => capsule(...q))];
    mesh(rear, new THREE.ExtrudeGeometry(b, thin), M.plateM, 0, 0, -0.052); mesh(rear, hoop, M.plateM, 0, 0, -0.282); edges(rear, k.backSlots, m => { m.position.z = 0.0015; });
  }

  /* ---------- shared pieces for the two boards ---------- */
  const can = std(0x9da1aa, 1, 0.38), canS = std(0x8d919b, 1, 0.32), chipM = std(0x17181c, 0.25, 0.46), blackM = std(0x111115, 0.05, 0.55), cream = std(0xb9b2a2, 0, 0.62), brown = std(0x3d2a20, 0, 0.6), pinG = std(0xe9b855, 1, 0.32), pinS = std(0xb4b8c1, 1, 0.3), tan = std(0xffffff, 0.1, 0.6);
  const boardShape = (holes, r = 3 * U) => { const p = at(rr(85 * U, 56 * U, r), 0.02, 0), s = new THREE.Shape(p.getPoints()); holes.forEach(h => s.holes.push(h)); return s; };
  const round = (u, v, mm) => { const p = new THREE.Path(); p.absarc(X(u), -Z(v), mm * U, 0, Math.PI * 2, true); return p; };
  const board = (g, shape, th, y, face_, edge) => {                 // face_ is painted with u to the right and the pin header at the top
    const geo = new THREE.ExtrudeGeometry(shape, { depth: th, bevelEnabled: false, curveSegments: 14 }), p = geo.attributes.position, t = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) t.setXY(i, (1.72 - p.getX(i)) / 3.4, (-p.getY(i) + 1.12) / 2.24);
    geo.rotateX(-Math.PI / 2); return mesh(g, geo, [face_, edge], 0, y, 0);
  };
  const slab = (g, u, v, w, d, t, mat, y) => mesh(g, new THREE.BoxGeometry(w * U, t * U, d * U), mat, X(u), y + t * U / 2, Z(v));
  const soft = (g, u, v, w, d, t, mat, y, r = 0.35) => mesh(g, new RoundedBoxGeometry(w * U, t * U, d * U, 2, r * U), mat, X(u), y + t * U / 2, Z(v));
  // lettering that lies on a part, read with the pin header away from you
  const text = (g, u, v, w, d, y, draw, px = 512, glow = 0.12) => {
    const t = paint(px, Math.round(px * d / w), draw), m = new THREE.MeshStandardMaterial({ map: t, transparent: true, metalness: 0.1, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const q = mesh(g, new THREE.PlaneGeometry(w * U, d * U), m, X(u), y + 0.0015, Z(v)); q.rotation.set(-Math.PI / 2, 0, Math.PI); return q;
  };
  const say = (str, col, font, spacing = 0) => (c, w, h) => { c.fillStyle = col; c.font = font(h); c.textAlign = 'center'; c.textBaseline = 'middle'; if ('letterSpacing' in c) c.letterSpacing = spacing + 'px'; const L_ = str.split('\n'); L_.forEach((s, i) => c.fillText(s, w / 2, h * (i + 0.5) / L_.length + h * 0.02)); };
  const pins = (g, u0, v0, n, rows, y, hgt, mat, pitch = 2.54, s = 0.64) => {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(s * U, hgt * U, s * U), mat, n * rows), o = new THREE.Object3D(); let i = 0;
    for (let a = 0; a < n; a++) for (let b = 0; b < rows; b++) { o.position.set(X(u0 + a * pitch), y + hgt * U / 2, Z(v0 + b * pitch)); o.updateMatrix(); im.setMatrixAt(i++, o.matrix); }
    g.add(im); return im;
  };
  // small parts: rows of capacitors and resistors, square to the board
  const smalls = (g, list, y) => {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), tan, list.length * 3), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
    const put = (u, v, w, d, t, col) => { o.position.set(X(u), y + t * U / 2, Z(v)); o.scale.set(w * U, t * U, d * U); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i++, c.set(col)); };
    for (const [u, v, turn, kind] of list) {
      const [l, w, t, col] = kind === 1 ? [1.6, 0.85, 0.55, '#1b1b20'] : kind === 2 ? [2.1, 1.3, 1.1, '#9b7a52'] : [1.35, 0.75, 0.7, '#a98a62'];
      const e = l * 0.24; put(u, v, turn ? w : l - e * 2, turn ? l - e * 2 : w, t, col);
      for (const s of [-1, 1]) put(u + (turn ? 0 : s * (l - e) / 2), v + (turn ? s * (l - e) / 2 : 0), turn ? w * 1.03 : e, turn ? e : w * 1.03, t * 1.04, '#c9ccd2');
    }
    im.instanceMatrix.needsUpdate = true; g.add(im); return im;
  };
  const row = (u, v, n, du, dv, turn, kind) => Array.from({ length: n }, (_, i) => [u + du * i, v + dv * i, turn, kind]);
  // copper under the solder mask: 45-degree runs, bundled where chips talk to each other
  const tracks = (c, col, lw, n, step) => { c.strokeStyle = col; c.lineWidth = lw; for (let i = 0; i < n; i++) { let x = rnd() * 85, y = rnd() * 56, a = Math.floor(rnd() * 8); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { const l = step * (0.4 + rnd()); x += Math.cos(a * Math.PI / 4) * l; y += Math.sin(a * Math.PI / 4) * l; c.lineTo(x, y); a += rnd() > 0.5 ? 1 : -1; } c.stroke(); } };
  const bus = (c, pts, n, gap, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap; c.beginPath(); pts.forEach(([x, y, nx, ny], j) => { const px = x + nx * o, py = y + ny * o; j ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); } };
  const vias = (c, n, pad, hole) => { for (let i = 0; i < n; i++) { const x = rnd() * 85, y = rnd() * 56; c.fillStyle = pad; c.beginPath(); c.arc(x, y, 0.3, 0, 7); c.fill(); c.fillStyle = hole; c.beginPath(); c.arc(x, y, 0.13, 0, 7); c.fill(); } };
  const ringPad = (c, u, v) => { c.fillStyle = '#d9a94e'; c.beginPath(); c.arc(u, 56 - v, 3, 0, 7); c.fill(); c.strokeStyle = '#f3d592'; c.lineWidth = 0.18; c.beginPath(); c.arc(u, 56 - v, 2.75, 0, 7); c.stroke(); };

  await idle(); await (document.fonts && document.fonts.load('600 32px Inter').catch(() => {}));
  /* ---------- Raspberry Pi 5 ---------- */
  const pi5 = new THREE.Group(), PT = 0.226;                       // PT: the top of its board
  {
    const tex = paint(2048, 1349, (g, w, h) => {
      g.scale(w / 85, h / 56); const q = g.createLinearGradient(0, 0, 85, 56); q.addColorStop(0, '#128055'); q.addColorStop(0.5, '#0f7049'); q.addColorStop(1, '#0c5c3c'); g.fillStyle = q; g.fillRect(0, 0, 85, 56);
      tracks(g, 'rgba(70,190,134,.30)', 0.16, 150, 7); tracks(g, 'rgba(4,52,32,.55)', 0.22, 90, 9);
      const c = 'rgba(96,214,156,.42)';
      bus(g, [[38, 27, 0, 1], [41, 27, 0, 1]], 16, 0.62, c, 0.2); bus(g, [[38, 34, 0.4, 1], [44, 40, 0.4, 1], [55, 40, 0.4, 1]], 6, 0.6, c, 0.2); bus(g, [[24, 37, 1, 0], [24, 44, 1, 0.4], [26, 48, 1, 0.4]], 5, 0.6, c, 0.2); bus(g, [[33, 37, 1, 0], [33, 43, 1, -0.4], [39, 49, 1, -0.4]], 5, 0.6, c, 0.2);
      bus(g, [[20, 24, 0, 1], [9, 24, 0, 1]], 5, 0.62, c, 0.2); bus(g, [[56, 20, 1, 0], [56, 8, 1, 0]], 12, 0.62, c, 0.17); bus(g, [[66, 26, 0, 1], [71, 26, 0, 1]], 8, 0.62, c, 0.2);
      vias(g, 240, '#c69a4b', '#0a3a26');
      g.fillStyle = '#d3a550'; for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(8.4 + i * 2.54, 56 - 51.2 - j * 2.54, 0.85, 0, 7); g.fill(); }
      HOLES().forEach(([u, v]) => ringPad(g, u, v));
      g.strokeStyle = 'rgba(232,246,238,.8)'; g.lineWidth = 0.18;
      [[6.6, 2.3, 51.8, 5.7], [38.7, 17.6, 15.6, 16], [53.6, 19.2, 13.8, 13.8], [6.6, 8.6, 14, 12.6], [9.8, 29.3, 9.6, 9.6]].forEach(r => g.strokeRect(...r));
      g.fillStyle = '#eef8f2'; g.textBaseline = 'middle'; g.font = '600 3.1px Inter, system-ui, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '.12px'; g.fillText('Raspberry Pi 5', 21.5, 45.6);
      g.font = '500 1.35px Inter, system-ui, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '.06px'; [['GPIO', 60.6, 3.6], ['PCIe', 6.6, 24.6], ['USB-C', 8.6, 47.4], ['HDMI 0', 23, 48.7], ['HDMI 1', 36.4, 48.7], ['CAM/DISP 0', 44.4, 38.2], ['LAN', 62, 45], ['ON', 2.8, 42.4], ['FAN', 62.6, 9.8]].forEach(([s, x, y]) => g.fillText(s, x, y));
      g.fillStyle = 'rgba(230,244,236,.6)'; for (let i = 0; i < 46; i++) g.fillRect(6 + rnd() * 60, 10 + rnd() * 34, 0.9 + rnd() * 1.2, 0.18);
    });
    const face_ = new THREE.MeshPhysicalMaterial({ map: tex, metalness: 0.1, roughness: 0.58, clearcoat: 0.22, clearcoatRoughness: 0.42, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.05 });
    board(pi5, boardShape(HOLES().map(([u, v]) => round(u, v, 1.35))), 0.056, PT - 0.056, face_, std(0x0b4a30, 0.1, 0.6));
    // pin header
    slab(pi5, 32.5, 52.5, 50.9, 5.1, 2.5, blackM, PT); pins(pi5, 8.37, 51.23, 20, 2, PT, 8.4, pinG);
    // the metal can over the radio
    soft(pi5, 13.6, 41, 12.6, 11, 1.7, can, PT); text(pi5, 13.6, 41, 9, 4, PT + 1.7 * U, say('Wi-Fi', '#33363e', h => `600 ${h * 0.62}px Inter, system-ui, sans-serif`, 2), 256, 0);
    // processor, with its lid
    slab(pi5, 29.6, 28.5, 20.6, 20.6, 0.75, std(0x0f4a33, 0.1, 0.5), PT); soft(pi5, 29.6, 28.5, 17, 17, 1.7, can, PT + 0.75 * U, 0.5);
    text(pi5, 29.6, 28.5, 14, 8, PT + 2.45 * U, (g, w, h) => { say('BCM2712', '#2b2e36', x => `600 ${x * 0.3}px Inter, system-ui, sans-serif`, 3)(g, w, h * 0.8); g.fillStyle = '#3c4049'; g.font = `500 ${h * 0.14}px Inter, system-ui, sans-serif`; if ('letterSpacing' in g) g.letterSpacing = '2px'; g.fillText('2.4 GHz · 4 CORES', w / 2, h * 0.78); }, 512, 0);
    // memory
    soft(pi5, 46.5, 30.4, 14.2, 12.6, 1.15, chipM, PT, 0.2); text(pi5, 46.5, 30.4, 11, 6, PT + 1.15 * U, say('8 GB', '#c9ccd4', h => `600 ${h * 0.56}px Inter, system-ui, sans-serif`, 3), 256, 0.18);
    // input and output controller, power management, network
    soft(pi5, 60.5, 30, 11.6, 11.6, 1.1, chipM, PT, 0.2); text(pi5, 60.5, 30, 8, 4, PT + 1.1 * U, say('RP1', '#a9adb7', h => `600 ${h * 0.6}px Inter, system-ui, sans-serif`, 3), 256, 0.12);
    soft(pi5, 14.6, 22, 7.6, 7.6, 1, chipM, PT, 0.2); soft(pi5, 58.6, 14.4, 5.6, 5.6, 0.9, chipM, PT, 0.2); soft(pi5, 6.6, 20.5, 3, 3, 0.9, chipM, PT, 0.15);
    const coil = std(0x6d6b67, 0.35, 0.55); [[21.4, 15, 4], [21.4, 20.4, 3.2], [9.6, 14.2, 3.4], [26.2, 14.6, 3.2]].forEach(([u, v, s]) => soft(pi5, u, v, s, s, 2, coil, PT, 0.35));
    soft(pi5, 40, 19.4, 3.2, 2.5, 0.8, canS, PT, 0.2); soft(pi5, 60.8, 20.4, 3.2, 2.5, 0.8, canS, PT, 0.2);
    // power and the two micro HDMI sockets, hanging a little over the edge
    const mouth = (u, w, h2, r) => { const y = PT; const q = new THREE.Mesh(new RoundedBoxGeometry(w * U, h2 * U, 7.4 * U, 2, r * U), canS); q.position.set(X(u), y + h2 * U / 2, Z(2.6)); pi5.add(q); const o = new THREE.Mesh(new RoundedBoxGeometry((w - 1.1) * U, (h2 - 1.1) * U, 0.4 * U, 2, Math.min(r, (h2 - 1.1) / 2) * U), M.holeM); o.position.set(X(u), y + h2 * U / 2, Z(-1.16)); pi5.add(o); };
    mouth(11.2, 9, 3.3, 1.5); mouth(25.8, 7.2, 3.2, 0.5); mouth(39.2, 7.2, 3.2, 0.5);
    soft(pi5, 32.5, 3.4, 4.6, 4, 3.4, cream, PT, 0.2); soft(pi5, 18.6, 3.2, 3.6, 3.6, 3, cream, PT, 0.2);
    // ribbon sockets: two for camera and display, one at the card end for the drive board
    for (const u of [47.6, 53.4]) { soft(pi5, u, 9.2, 2.7, 14.4, 2.3, cream, PT, 0.15); soft(pi5, u + 1.75, 9.2, 0.9, 14.4, 2, brown, PT, 0.12); }
    soft(pi5, 3.4, 33, 2.7, 11.6, 2.2, cream, PT, 0.15); soft(pi5, 5.1, 33, 0.8, 11.6, 1.9, brown, PT, 0.12);
    soft(pi5, 63.8, 49.8, 6, 3.4, 3, cream, PT, 0.2); pins(pi5, 62, 43.2, 2, 2, PT, 5, pinG);
    soft(pi5, 1.2, 14.4, 2.6, 4, 1.6, canS, PT, 0.25); slab(pi5, -0.4, 14.4, 1, 2, 0.9, cream, PT + 0.3 * U);
    // every brass-ringed corner
    smalls(pi5, [...row(20.4, 40.4, 6, 1.9, 0, 0, 0), ...row(33, 40.4, 5, 1.9, 0, 0, 0), ...row(18.2, 25, 5, 0, 2.1, 1, 0), ...row(41, 15.2, 5, 0, 1.9, 0, 1), ...row(8.8, 27.2, 3, 0, -1.7, 0, 0), ...row(55.4, 38.6, 6, 1.9, 0, 0, 0), ...row(55.4, 21.4, 3, 1.9, 0, 0, 1), ...row(67.4, 24, 6, 0, 2.1, 1, 0), ...row(9.6, 27.2, 6, 1.8, 0, 1, 1), ...row(43, 39.4, 4, 2, 0, 0, 1), ...row(12, 9.4, 4, 2.2, 0, 0, 2), ...row(22, 46.6, 14, 2.3, 0, 1, 0), ...row(57, 5.4, 4, 0, 1.8, 0, 0), ...row(63.6, 36.8, 3, 1.9, 0, 0, 2), ...row(6, 27.4, 3, 0, 1.6, 0, 1)], PT);
    // the metal bodies behind the three sockets
    const body = (p, w, h2, d) => {
      const g = new THREE.Group(); g.position.set(-L / 2, 0, 0); g.rotation.y = -Math.PI / 2; pi5.add(g);
      const cy = PT + h2 / 2, s = at(rr(w, h2, 0.016), p.x, cy), f = new THREE.Shape(s.getPoints()); f.holes.push(at(rr(p.w - 0.012, p.h - 0.012, 0.016), p.x, p.y));
      mesh(g, new THREE.ExtrudeGeometry(f, { depth: 0.214, bevelEnabled: false, curveSegments: 6 }), can, 0, 0, -0.226);
      mesh(g, new RoundedBoxGeometry(w - 0.008, h2 - 0.008, d - 0.2, 2, 0.016), can, p.x, cy, -0.2 - (d - 0.2) / 2 + 0.01);
      for (const s2 of [-1, 1]) { const b = mesh(g, new THREE.BoxGeometry(0.05, 0.004, d * 0.42), canS, p.x + s2 * w * 0.22, PT + h2 + 0.001, -d * 0.52); b.castShadow = false; }
    };
    body(PORTS[0], 0.6, 0.5, 0.85); body(PORTS[1], 0.54, 0.6, 0.72); body(PORTS[2], 0.54, 0.6, 0.72);
  }

  await idle();
  /* ---------- the X1004: a black board on brass posts, two drive slots, one of them filled ---------- */
  const hat = new THREE.Group(), HB = 1.0, HT = HB + 0.056, lamps = [];
  {
    const win = new THREE.Path(), wu0 = 34, wu1 = 70, wv0 = 32.4, wv1 = 44.6, wr = 3.2 * U;
    { const a = X(wu1), b = X(wu0), c = -Z(wv1), d = -Z(wv0); win.moveTo(a + wr, c); win.lineTo(b - wr, c); win.absarc(b - wr, c + wr, wr, -Math.PI / 2, 0, false); win.lineTo(b, d - wr); win.absarc(b - wr, d - wr, wr, 0, Math.PI / 2, false); win.lineTo(a + wr, d); win.absarc(a + wr, d - wr, wr, Math.PI / 2, Math.PI, false); win.lineTo(a, c + wr); win.absarc(a + wr, c + wr, wr, Math.PI, Math.PI * 1.5, false); }
    const tex = paint(2048, 1349, (g, w, h) => {
      g.scale(w / 85, h / 56); const q = g.createLinearGradient(0, 0, 85, 56); q.addColorStop(0, '#1b1c21'); q.addColorStop(1, '#121317'); g.fillStyle = q; g.fillRect(0, 0, 85, 56);
      tracks(g, 'rgba(150,156,172,.13)', 0.16, 130, 7); bus(g, [[70, 38.5, 0, 1], [34, 38.5, 0, 1], [28, 32.5, 0.4, 1], [12, 32.5, 0, 1]], 8, 0.62, 'rgba(176,182,198,.2)', 0.2);
      vias(g, 170, '#b98d42', '#0b0b0e');
      g.strokeStyle = '#d3a550'; g.lineWidth = 0.42; g.beginPath(); g.roundRect ? g.roundRect(wu0 - 0.25, 56 - wv1 - 0.25, wu1 - wu0 + 0.5, wv1 - wv0 + 0.5, 3.4) : g.rect(wu0, 56 - wv1, wu1 - wu0, wv1 - wv0); g.stroke();
      g.strokeStyle = 'rgba(214,170,86,.55)'; g.lineWidth = 0.22; g.strokeRect(0.5, 0.5, 84, 55);
      HOLES().forEach(([u, v]) => ringPad(g, u, v));
      g.fillStyle = '#e6e8ee'; g.textBaseline = 'middle'; g.font = '600 2.3px Inter, system-ui, sans-serif'; g.fillText('GEEKWORM X1004', 22, 53.3); g.font = '500 1.4px Inter, system-ui, sans-serif'; g.fillText('DUAL M.2 NVMe · PCIe', 47.6, 53.4); g.fillText('SSD 2', 71.6, 9.4); g.fillText('SSD 1', 71.6, 25.4);
      g.fillStyle = '#d3a550'; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(24.6 + i * 1.02, 15.4 + j * 1.1, 0.33, 0, 7); g.fill(); }
      for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(8.4 + i * 2.54, 56 - 51.2 - j * 2.54, 0.85, 0, 7); g.fill(); }
    });
    const face_ = new THREE.MeshPhysicalMaterial({ map: tex, metalness: 0.15, roughness: 0.56, clearcoat: 0.25, clearcoatRoughness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.06 });
    board(hat, boardShape([...HOLES().map(([u, v]) => round(u, v, 1.35)), win]), 0.056, HB, face_, std(0xb48b45, 0.9, 0.42));
    // the socket for the Pi's pins below, the same forty pins carried on above
    slab(hat, 32.5, 52.5, 50.9, 5.1, 8.4, blackM, HB - 8.4 * U); slab(hat, 32.5, 52.5, 50.9, 5.1, 2.5, blackM, HT); pins(hat, 8.37, 51.23, 20, 2, HT, 8.2, pinS);
    // two M.2 sockets at the far end
    for (const v of [16.4, 38.5]) {
      soft(hat, 80.2, v, 6.4, 21.6, 4.1, blackM, HT, 0.3); slab(hat, 76.9, v, 0.5, 20, 1.1, std(0x26272d, 0.1, 0.6), HT + 1.5 * U);
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5 * U, 0.12 * U, 0.26 * U), pinG, 38), o = new THREE.Object3D(); for (let i = 0; i < 38; i++) { o.position.set(X(83.9), HT + 0.16 * U, Z(v - 9.25 + i * 0.5)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } hat.add(im);
    }
    // the drive: chips under a black and ivory label, held at the card end by one screw
    const drive = new THREE.Group(); hat.add(drive); const DY = HT + 2.1 * U;
    slab(drive, 39.6, 16.4, 77, 22, 0.8, std(0x101216, 0.2, 0.5), DY); slab(drive, 77, 16.4, 2.6, 19.6, 0.84, pinG, DY - 0.01 * U);
    for (const [u, w] of [[17, 18], [38, 18], [58.4, 13]]) soft(drive, u, 16.4, w, 15, 1.15, chipM, DY + 0.8 * U, 0.25);
    soft(drive, 70.4, 16.4, 7, 9, 1, chipM, DY + 0.8 * U, 0.2);
    const DT = DY + 2 * U, label = paint(2048, 620, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#1c1e25'); q.addColorStop(1, '#101116'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8d0be'; g.fillRect(w * 0.63, 0, w * 0.37, h); g.fillStyle = '#c9a45d'; g.fillRect(w * 0.622, 0, w * 0.008, h);
      g.textBaseline = 'alphabetic'; g.fillStyle = '#f5f2ea'; g.font = '600 250px Inter, system-ui, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '-4px'; g.fillText('NVMe', 96, 330);
      g.fillStyle = '#d9b463'; g.font = '500 92px Inter, system-ui, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '5px'; g.fillText('M.2 2280  ·  PCIe', 102, 480);
      g.fillStyle = '#15171d'; g.font = '600 260px Inter, system-ui, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '-4px'; g.fillText('SSD', w * 0.672, 320);
      let x = w * 0.676; while (x < w * 0.955) { const b = 4 + rnd() * 12; g.fillRect(x, 392, b, 120); x += b + 5 + rnd() * 11; }
    });
    const lab = mesh(drive, new THREE.BoxGeometry(66 * U, 0.012, 20 * U), [chipM, chipM, new THREE.MeshPhysicalMaterial({ map: label, metalness: 0.05, roughness: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.45, emissive: 0xffffff, emissiveMap: label, emissiveIntensity: 0.07 }), chipM, chipM, chipM], X(34.5), DT + 0.006, Z(16.4)); lab.rotation.y = Math.PI;
    mesh(drive, new THREE.CylinderGeometry(2.6 * U, 2.6 * U, 1.5 * U, 28), canS, X(1.6), DY + 1.4 * U, Z(16.4)); mesh(drive, new THREE.CylinderGeometry(1.7 * U, 1.7 * U, 2.1 * U, 18), brass, X(1.6), HT + 1.05 * U, Z(16.4));
    for (const t of [0, Math.PI / 2]) { const c = mesh(drive, new THREE.PlaneGeometry(2.6 * U, 0.55 * U), M.holeM, X(1.6), DY + 2.17 * U, Z(16.4)); c.rotation.set(-Math.PI / 2, 0, t + 0.5); }
    smalls(drive, [...row(4.6, 6.6, 30, 2.36, 0, 0, 0), ...row(4.6, 26.2, 30, 2.36, 0, 0, 0)].filter(q => q[0] < 73), DY + 0.8 * U);
    // the free slot's post, a coil, a capacitor, the ribbon socket underneath
    mesh(hat, new THREE.CylinderGeometry(1.8 * U, 1.8 * U, 2.2 * U, 24), brass, X(2.2), HT + 1.1 * U, Z(38.5)); mesh(hat, new THREE.CylinderGeometry(0.8 * U, 0.8 * U, 0.02, 16), M.holeM, X(2.2), HT + 2.2 * U, Z(38.5));
    soft(hat, 24.4, 33.2, 6.6, 6.6, 3.2, std(0x85827c, 0.4, 0.5), HT, 0.5); text(hat, 24.4, 33.2, 5, 2.6, HT + 3.2 * U, say('2R2', '#2b2a28', h => `600 ${h * 0.8}px Inter, system-ui, sans-serif`, 1), 128, 0);
    mesh(hat, new THREE.CylinderGeometry(3 * U, 3 * U, 6.4 * U, 36), can, X(9.4), HT + 3.2 * U, Z(43)); { const c = mesh(hat, new THREE.CircleGeometry(2.7 * U, 30, 0.4, 1.7), std(0x23242a, 0.2, 0.5), X(9.4), HT + 6.42 * U, Z(43)); c.rotation.x = -Math.PI / 2; }
    soft(hat, 17, 42.4, 4.4, 4.4, 1, chipM, HT, 0.2); soft(hat, 26, 42.6, 5, 5, 1, chipM, HT, 0.2); soft(hat, 12, 33, 3.4, 5, 1, chipM, HT, 0.2); soft(hat, 10.4, 33, 2.7, 11.6, 2, cream, HB - 2 * U, 0.15);
    smalls(hat, [...row(14.4, 47.2, 7, 2.2, 0, 1, 0), ...row(19, 37, 3, 0, 2, 0, 0), ...row(30.2, 33.6, 5, 0, 2.2, 0, 2), ...row(73, 32, 7, 0, 2.1, 0, 0), ...row(60.4, 47, 4, 2.2, 0, 1, 1), ...row(36, 47, 8, 2.4, 0, 1, 0), ...row(32, 29.8, 14, 2.6, 0, 1, 0)], HT);
    // posts and their screws
    for (const [u, v] of HOLES()) { mesh(hat, new THREE.CylinderGeometry(0.088, 0.088, HB - PT, 6), brass, X(u), (HB + PT) / 2, Z(v)); mesh(hat, new THREE.CylinderGeometry(0.1, 0.108, 0.06, 28), blackM, X(u), HT + 0.03, Z(v)); for (const t of [0, Math.PI / 2]) { const c = mesh(hat, new THREE.PlaneGeometry(0.1, 0.02), std(0x3b3c44, 0.6, 0.4), X(u), HT + 0.0615, Z(v)); c.rotation.set(-Math.PI / 2, 0, t + u); } }
    // the ribbon: copper-coloured flex from under this board into the Pi
    {
      const tx = paint(256, 64, (g, w, h) => { g.fillStyle = '#b8622a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(255,196,128,.5)' : 'rgba(96,40,10,.35)'; g.fillRect(w * (i + 0.5) / 16 - 3, 0, 6, h); } });
      const cv = new THREE.CatmullRomCurve3([[1.18, 0.965], [1.34, 0.955], [1.5, 0.93], [1.6, 0.84], [1.635, 0.68], [1.61, 0.5], [1.588, 0.38], [1.584, 0.29]].map(p => new THREE.Vector3(p[0], p[1], 0))), n = 40, w = 9.6 * U / 2, z = Z(33), pos = [], uvs = [], ix = [];
      for (let i = 0; i <= n; i++) { const p = cv.getPoint(i / n); pos.push(p.x, p.y, z - w, p.x, p.y, z + w); uvs.push(0, i / n, 1, i / n); if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(ix); g.computeVertexNormals();
      mesh(hat, g, new THREE.MeshPhysicalMaterial({ map: tx, side: THREE.DoubleSide, metalness: 0.25, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: 0x7a3a12, emissiveIntensity: 0.16 }));
    }
    // blue activity lamps
    const glow = paint(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(120,160,255,1)'); q.addColorStop(0.25, 'rgba(50,100,255,.5)'); q.addColorStop(1, 'rgba(10,30,160,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
    for (const [u, v] of [[3.4, 46], [73.4, 45.6]]) {
      const m = std(0x9fb6ff, 0, 0.4, { emissive: 0x3f6dff, emissiveIntensity: 0 }); slab(hat, u, v, 1.8, 1.1, 0.8, m, HT);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(0.62); s.position.set(X(u), HT + 0.05, Z(v)); hat.add(s); lamps.push({ m, s });
    }
  }

  // the pieces of a board never move against each other, so everything made of one material is drawn in one go
  const fuse = g => {
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), m4 = new THREE.Matrix4();
    g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.transparent) { const q = by.get(o.material) || []; q.push(o); by.set(o.material, q); } });
    for (const [mat, list] of by) {
      if (list.length < 2) continue;
      const parts = list.map(o => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); return q.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); }), n = parts.reduce((a, q) => a + q.attributes.position.count, 0), out = new THREE.BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const arr = new Float32Array(n * size); let at_ = 0; for (const q of parts) { arr.set(q.attributes[name].array, at_ * size); at_ += q.attributes.position.count; } out.setAttribute(name, new THREE.BufferAttribute(arr, size)); }
      parts.forEach(q => q.dispose()); list.forEach(o => o.parent.remove(o)); g.add(new THREE.Mesh(out, mat));
    }
  };
  for (const g of [shell, tray, rear, pi5, hat]) { fuse(g); await idle(); }
  for (const g of [shell, plate, tray, rear, pi5, hat]) g.traverse(o => { if (o.isMesh && !(o.material.transparent || o.material.isMeshBasicMaterial)) { o.castShadow = true; o.receiveShadow = true; } });
  return { shell, plate, shanks, tray, rear, pi5, hat, lamps, maps, X, Z, U, PT, HT };
}
