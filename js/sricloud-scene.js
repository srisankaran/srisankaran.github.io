/* sricloud: the Raspberry Pi 5 in its black Geekworm enclosure, with gold data lines to four apps */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

const stage = document.querySelector('.stage');
const canvas = stage && stage.querySelector('canvas');
const nodes = stage ? [...stage.querySelectorAll('.node')] : [];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function flat() { stage.classList.add('flat'); nodes.forEach(n => n.classList.add('on')); }

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { flat(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const rig = new THREE.Group(); scene.add(rig);
  const pi = new THREE.Group(); rig.add(pi);

  /* ---------- materials ---------- */
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0f, metalness: 0.88, roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.32 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x101013, metalness: 0.05, roughness: 0.72 });
  const blade = new THREE.MeshStandardMaterial({ color: 0x2b2b31, metalness: 0.25, roughness: 0.38, side: THREE.DoubleSide });
  const holeM = new THREE.MeshBasicMaterial({ color: 0x010102 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc3c8d0, metalness: 1, roughness: 0.28 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x24242a, metalness: 0.9, roughness: 0.35 });
  const usb3 = new THREE.MeshStandardMaterial({ color: 0x2a6be0, roughness: 0.45, emissive: 0x0a2a6a, emissiveIntensity: 0.4 });
  const usb2 = new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: 0.6 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.95 });

  /* ---------- the enclosure: black aluminium box, screwed end plates, staggered slots ---------- */
  const L = 3.6, WD = 2.5, H = 1.95;          // length (x), width (z), height (y)
  const box = new THREE.Group(); box.rotation.y = 0.62; pi.add(box);
  const body = new THREE.Mesh(new RoundedBoxGeometry(L, H, WD, 4, 0.05), alu);
  body.position.y = H / 2; box.add(body);

  // capsule-shaped slots, merged per face
  const capsule = (cx, cy, len, ht) => {
    const r = ht / 2, x0 = cx - len / 2 + r, x1 = cx + len / 2 - r, sh = new THREE.Shape();
    sh.moveTo(x0, cy - r); sh.lineTo(x1, cy - r); sh.absarc(x1, cy, r, -Math.PI / 2, Math.PI / 2, false);
    sh.lineTo(x0, cy + r); sh.absarc(x0, cy, r, Math.PI / 2, Math.PI * 1.5, false); return sh;
  };
  const slotFace = (shapes, place) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shapes, 6), holeM); place(m); box.add(m); };
  // top: brick pattern inside a soft rounded field, fan footprint left clear
  const FAN = 1.5, FX = 0.15, FZ = 0;
  const top = [];
  for (let r = 0, z = -WD / 2 + 0.3; z <= WD / 2 - 0.3; z += 0.135, r++) {
    for (let x = -L / 2 + 0.36 + (r % 2) * 0.24; x <= L / 2 - 0.36; x += 0.5) {
      const nx = x / (L / 2 - 0.3), nz = z / (WD / 2 - 0.28);
      if (Math.pow(Math.abs(nx), 4) + Math.pow(Math.abs(nz), 4) > 1) continue;
      if (Math.abs(x - FX) < FAN / 2 + 0.05 && Math.abs(z - FZ) < FAN / 2 + 0.05) continue;
      top.push(capsule(x, z, 0.38, 0.062));
    }
  }
  slotFace(top, m => { m.rotation.x = -Math.PI / 2; m.scale.y = -1; m.position.y = H + 0.002; });
  // long sides: three staggered rows near the top
  const side = [];
  for (let r = 0; r < 3; r++) {
    const y = H - 0.32 - r * 0.15;
    for (let x = -L / 2 + 0.5 + (r % 2) * 0.22; x <= L / 2 - 0.5; x += 0.46) side.push(capsule(x, y, 0.34, 0.06));
  }
  slotFace(side, m => { m.position.z = WD / 2 + 0.002; });
  slotFace(side, m => { m.position.z = -WD / 2 - 0.002; m.rotation.y = Math.PI; });

  // end plates: a fine border and four Phillips screws each
  const screwHead = new THREE.CylinderGeometry(0.055, 0.055, 0.02, 20);
  const cross = new THREE.BoxGeometry(0.07, 0.012, 0.014);
  for (const ex of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(WD - 0.04, H - 0.04), new THREE.MeshPhysicalMaterial({ color: 0x0e0e11, metalness: 0.85, roughness: 0.46, clearcoat: 0.3 }));
    plate.position.set(ex * (L / 2 + 0.003), H / 2, 0); plate.rotation.y = ex * Math.PI / 2; box.add(plate);
    for (const sy of [0.13, H - 0.13]) for (const sz of [-WD / 2 + 0.13, WD / 2 - 0.13]) {
      const g = new THREE.Group(); g.position.set(ex * (L / 2 + 0.008), sy, sz); g.rotation.z = Math.PI / 2; box.add(g);
      g.add(new THREE.Mesh(screwHead, darkMetal));
      const c1 = new THREE.Mesh(cross, holeM); c1.position.y = -ex * 0.011; g.add(c1);
      const c2 = c1.clone(); c2.rotation.y = Math.PI / 2; g.add(c2);
    }
  }

  // ports on the near end (x = -L/2): ethernet, blue USB 3, black USB 2
  const xE = -L / 2;
  const port = (z, y, w, h, inner) => {
    const cut = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.12, h + 0.12), holeM);
    cut.position.set(xE - 0.005, y, z); cut.rotation.y = -Math.PI / 2; box.add(cut);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, w), steel);
    shell.position.set(xE - 0.01, y, z); box.add(shell);
    inner.forEach(([dz, dy, iw, ih, mat]) => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(iw, ih), holeM);
      o.rotation.y = -Math.PI / 2; o.position.set(xE - 0.042, y + dy, z + dz); box.add(o);
      if (mat) { const t = new THREE.Mesh(new THREE.PlaneGeometry(iw * 0.82, ih * 0.3), mat); t.rotation.y = -Math.PI / 2; t.position.set(xE - 0.044, y + dy - ih * 0.12, z + dz); box.add(t); }
    });
  };
  const PY = 0.6;
  port(-0.72, 0.52, 0.56, 0.5, [[0, -0.02, 0.42, 0.3, null]]);
  port(0.02, PY, 0.5, 0.64, [[0, 0.15, 0.4, 0.15, usb3], [0, -0.15, 0.4, 0.15, usb3]]);
  port(0.72, PY, 0.5, 0.64, [[0, 0.15, 0.4, 0.15, usb2], [0, -0.15, 0.4, 0.15, usb2]]);
  const eLed = (z, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.04), new THREE.MeshBasicMaterial({ color: col })); m.rotation.y = -Math.PI / 2; m.position.set(xE - 0.043, 0.71, z); box.add(m); return m; };
  eLed(-0.9, 0x8dff8a); const lnk = eLed(-0.54, 0xffc85a);
  const actM = lnk.material;

  /* ---------- the black DC fan on top ---------- */
  const fan = new THREE.Group(); fan.position.set(FX, H, FZ); box.add(fan);
  const sq = new THREE.Shape(); const S = FAN / 2, R = 0.12;
  sq.moveTo(-S + R, -S); sq.lineTo(S - R, -S); sq.quadraticCurveTo(S, -S, S, -S + R); sq.lineTo(S, S - R); sq.quadraticCurveTo(S, S, S - R, S);
  sq.lineTo(-S + R, S); sq.quadraticCurveTo(-S, S, -S, S - R); sq.lineTo(-S, -S + R); sq.quadraticCurveTo(-S, -S, -S + R, -S);
  const throatR = 0.69; const th = new THREE.Path(); th.absarc(0, 0, throatR, 0, Math.PI * 2, true); sq.holes.push(th);
  for (const hx of [-1, 1]) for (const hz of [-1, 1]) { const p = new THREE.Path(); p.absarc(hx * (S - 0.12), hz * (S - 0.12), 0.05, 0, Math.PI * 2, true); sq.holes.push(p); }
  const fanGeo = new THREE.ExtrudeGeometry(sq, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 48 });
  fanGeo.rotateX(-Math.PI / 2);
  const fanBody = new THREE.Mesh(fanGeo, new THREE.MeshStandardMaterial({ color: 0x0f0f12, metalness: 0.15, roughness: 0.5 }));
  fanBody.position.y = 0.015; fan.add(fanBody);
  const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(throatR, 64), new THREE.MeshBasicMaterial({ color: 0x040405 })); floorDisc.rotation.x = -Math.PI / 2; floorDisc.position.y = 0.01; fan.add(floorDisc);
  // struts under the rotor
  for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(throatR * 2, 0.03, 0.05), plastic); st.rotation.y = i * Math.PI / 4 + Math.PI / 8; st.position.y = 0.05; fan.add(st); }
  const rotor = new THREE.Group(); rotor.position.y = 0.2; fan.add(rotor);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0x131316, metalness: 0.2, roughness: 0.45 }));
  rotor.add(hub);
  const bShape = new THREE.Shape();
  bShape.moveTo(0.28, -0.1); bShape.quadraticCurveTo(0.48, -0.26, 0.67, -0.17);
  bShape.quadraticCurveTo(0.68, 0.06, 0.58, 0.2); bShape.quadraticCurveTo(0.42, 0.13, 0.28, 0.12); bShape.closePath();
  const bGeo = new THREE.ShapeGeometry(bShape, 12); bGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(bGeo, blade);
    const g = new THREE.Group(); g.rotation.y = (i / 7) * Math.PI * 2; b.rotation.z = 0.22; b.position.y = 0.04; g.add(b); rotor.add(g);
  }
  // a gold SS on the hub sticker
  const tl = new THREE.TextureLoader();
  const ss = tl.load('images/brand-ss.png'); ss.colorSpace = THREE.SRGBColorSpace; ss.anisotropy = 8;
  const goldInk = new THREE.MeshStandardMaterial({ map: ss, transparent: true, metalness: 0.95, roughness: 0.22, emissive: 0x6b4c18, emissiveMap: ss, emissiveIntensity: 0.6, depthWrite: false });
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), goldInk); sticker.rotation.x = -Math.PI / 2; sticker.position.y = 0.152; rotor.add(sticker);
  // fan leads disappearing into a slot
  const wire = (dx, col) => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(S - 0.05, 0.25, -S + 0.3 + dx), new THREE.Vector3(S + 0.18, 0.18, -S + 0.32 + dx), new THREE.Vector3(S + 0.34, 0.03, -S + 0.36 + dx), new THREE.Vector3(S + 0.4, -0.005, -S + 0.38 + dx)]);
    fan.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.016, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })));
  };
  wire(0, 0xb3261e); wire(0.045, 0x111111);

  /* ---------- the gold emblem on the long side ---------- */
  const emb = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), goldInk);
  emb.position.set(-1.05, 0.62, WD / 2 + 0.004); box.add(emb);
  const nameCv = document.createElement('canvas'); nameCv.width = 1024; nameCv.height = 240;
  const nameTex = new THREE.CanvasTexture(nameCv); nameTex.colorSpace = THREE.SRGBColorSpace; nameTex.anisotropy = 8;
  const drawName = () => {
    const c = nameCv.getContext('2d'); c.clearRect(0, 0, 1024, 240);
    c.fillStyle = '#e2c480'; c.textBaseline = 'middle';
    c.font = 'italic 400 132px "Cormorant Garamond", Georgia, serif'; c.fillText('sricloud', 8, 96);
    c.font = '500 30px Inter, system-ui, sans-serif'; c.fillStyle = 'rgba(226,196,128,.72)';
    c.fillText('R A S P B E R R Y   P I   5   ·   1  T B', 12, 196); nameTex.needsUpdate = true;
  };
  drawName(); document.fonts && document.fonts.ready.then(drawName);
  const nameM = new THREE.MeshStandardMaterial({ map: nameTex, transparent: true, metalness: 0.9, roughness: 0.25, emissive: 0x6b4c18, emissiveMap: nameTex, emissiveIntensity: 0.65, depthWrite: false });
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.35), nameM);
  nm.position.set(-0.0, 0.6, WD / 2 + 0.004); box.add(nm);
  box.updateMatrix();
  const inPi = (v) => new THREE.Vector3(...v).applyMatrix4(box.matrix).toArray();
  const dirPi = (v) => new THREE.Vector3(...v).transformDirection(box.matrix).toArray();

  /* ---------- floor glow and contact shadow ---------- */
  const radial = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(201,164,93,.22)'], [0.35, 'rgba(201,164,93,.07)'], [1, 'rgba(201,164,93,0)']]), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; rig.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.75, L * 1.45), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,.85)'], [0.55, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; rig.add(shadow);

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight(0x39394a, 0x0b0906, 0.5));
  const key = new THREE.DirectionalLight(0xfff0d6, 2.4); key.position.set(4, 7, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xe2b46a, 3.2); rim.position.set(-5, 3.5, -6); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xe2b46a, 1.6); rim2.position.set(6, 2, -4); scene.add(rim2);
  const fill = new THREE.DirectionalLight(0x7088c8, 0.55); fill.position.set(-4, 1.5, 5); scene.add(fill);

  /* ---------- data lines to the apps ---------- */
  const dot = radial([[0, 'rgba(255,240,200,1)'], [0.25, 'rgba(232,196,120,.9)'], [1, 'rgba(232,196,120,0)']]);
  const lineMat = () => new THREE.MeshBasicMaterial({ color: 0xc9a45d, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const P = {
    usb:   [inPi([xE - 0.05, PY + 0.15, 0.02]), dirPi([-1, 0, 0])],
    eth:   [inPi([xE - 0.05, 0.52, -0.72]), dirPi([-1, 0, 0])],
    fan:   [inPi([FX + 0.3, H + 0.38, FZ - 0.3]), [0, 1, 0]],
    side:  [inPi([1.1, H - 0.47, WD / 2 + 0.01]), dirPi([0, 0, 1])],
    usb2:  [inPi([xE - 0.05, PY - 0.15, 0.72]), dirPi([-1, 0, 0])]
  };
  const LAYOUTS = {
    wide: {
      cam: [0, 5.2, 11.0], look: [0, 0.9, 0],
      immich:    { s: P.usb[0], n: P.usb[1], a: [-3.85, 2.75, 0.4], side: 'l' },
      jellyfin:  { s: P.eth[0], n: P.eth[1], a: [-3.75, 0.25, 1.6], side: 'l' },
      nextcloud: { s: P.fan[0], n: P.fan[1], a: [3.8, 2.9, 0], side: 'r' },
      glances:   { s: P.side[0], n: P.side[1], a: [3.75, 0.35, 1.6], side: 'r' }
    },
    tall: {
      cam: [0, 5.6, 19.5], look: [0, 1.05, 0],
      immich:    { s: P.usb[0], n: P.usb[1], a: [-1.3, 4.0, 0], side: 't' },
      nextcloud: { s: P.fan[0], n: [0, 1, 0], a: [1.3, 4.0, 0], side: 't' },
      jellyfin:  { s: P.eth[0], n: P.eth[1], a: [-1.3, -1.1, 1.8], side: 'b' },
      glances:   { s: P.side[0], n: P.side[1], a: [1.3, -1.1, 1.8], side: 'b' }
    }
  };
  let layout = null, links = [];
  const V = (a) => new THREE.Vector3(...a);
  function buildLinks(name) {
    links.forEach(l => { pi.remove(l.tube); l.sparks.forEach(s => pi.remove(s)); pi.remove(l.end); l.tube.geometry.dispose(); });
    links = []; layout = LAYOUTS[name];
    nodes.forEach((el, i) => {
      const L = layout[el.dataset.key]; el.dataset.side = L.side;
      const s = V(L.s), a = V(L.a), n = V(L.n).normalize();
      const c1 = s.clone().add(n.clone().multiplyScalar(name === 'wide' ? 0.9 : 1.1));
      const c2 = new THREE.Vector3(THREE.MathUtils.lerp(a.x, s.x, 0.35), a.y, THREE.MathUtils.lerp(a.z, s.z, 0.35));
      if (name === 'tall') c2.set(a.x, THREE.MathUtils.lerp(a.y, s.y, 0.4), a.z);
      const curve = new THREE.CubicBezierCurve3(s, c1, c2, a);
      const geo = new THREE.TubeGeometry(curve, 140, 0.012, 6, false);
      const tube = new THREE.Mesh(geo, lineMat()); tube.renderOrder = 2; pi.add(tube);
      const total = geo.index.count; geo.setDrawRange(0, reduce ? total : 0);
      const sparks = [0, 0.33, 0.66].map(o => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffe3a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        sp.scale.setScalar(0.16); sp.userData.o = o; sp.visible = false; sp.renderOrder = 3; pi.add(sp); return sp;
      });
      const end = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xe2c480, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      end.scale.setScalar(0.36); end.position.copy(a); pi.add(end);
      links.push({ el, key: el.dataset.key, curve, tube, total, sparks, end, anchor: a, hover: 0, i });
    });
    camera.position.set(...layout.cam); camTarget.set(...layout.look); camHome.set(...layout.cam);
  }
  const camTarget = new THREE.Vector3(), camHome = new THREE.Vector3();

  nodes.forEach(el => {
    el.addEventListener('pointerenter', () => { const l = links.find(x => x.el === el); if (l) l.hot = true; });
    el.addEventListener('pointerleave', () => { const l = links.find(x => x.el === el); if (l) l.hot = false; });
    el.addEventListener('focus', () => { const l = links.find(x => x.el === el); if (l) l.hot = true; });
    el.addEventListener('blur', () => { const l = links.find(x => x.el === el); if (l) l.hot = false; });
  });

  /* ---------- size ---------- */
  let w = 0, h = 0;
  function resize() {
    const r = stage.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const want = w / h < 0.95 ? 'tall' : 'wide';
    if (!layout || layout !== LAYOUTS[want]) buildLinks(want);
    // keep everything in frame on narrow-wide screens
    camera.fov = want === 'wide' ? Math.max(30, 30 * (1.75 / Math.min(1.75, w / h))) : 30;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage); resize();

  /* ---------- drag to turn ---------- */
  let yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, drag = null, lastInput = -1e9;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: tYaw, pitch: tPitch }; canvas.setPointerCapture(e.pointerId); stage.classList.add('grab'); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return; lastInput = performance.now();
    tYaw = THREE.MathUtils.clamp(drag.yaw + (e.clientX - drag.x) * 0.006, -0.75, 0.75);
    tPitch = THREE.MathUtils.clamp(drag.pitch + (e.clientY - drag.y) * 0.003, -0.12, 0.2);
  });
  const end = () => { drag = null; stage.classList.remove('grab'); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  /* ---------- loop ---------- */
  const proj = new THREE.Vector3(), clock = new THREE.Clock();
  let t0 = null, running = true, visible = true, spin = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) clock.getDelta(); });
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!running || !visible) return;
    const dt = Math.min(0.05, clock.getDelta());
    if (t0 === null) t0 = now;
    const t = (now - t0) / 1000, intro = reduce ? 1 : ease(t / 2.4);

    // camera glides in, enclosure settles
    const off = 1 - intro;
    camera.position.set(camHome.x + off * 2.2, camHome.y + off * 1.6, camHome.z + off * 4);
    camera.lookAt(camTarget);
    const idle = reduce || drag || now - lastInput < 2500 ? 0 : Math.sin(t * 0.32) * 0.16;
    if (!drag && now - lastInput > 2500) { tYaw *= 0.985; tPitch *= 0.985; }
    yaw += ((tYaw + idle - off * 0.7) - yaw) * 0.07; pitch += (tPitch - pitch) * 0.07;
    rig.rotation.y = yaw; rig.rotation.x = pitch;

    // fan, activity light
    spin += dt * (reduce ? 0 : 14 * Math.min(1, t / 1.6)); rotor.rotation.y = -spin;
    actM.color.setHex(Math.sin(t * 9) + Math.sin(t * 23.7) > 0.9 ? 0xffd88a : 0x6b4a14);

    // lines draw in one after another, then sparks run along them
    rig.updateMatrixWorld();
    links.forEach(l => {
      const p = reduce ? 1 : ease((t - 1.1 - l.i * 0.22) / 1.1);
      l.tube.geometry.setDrawRange(0, Math.floor(l.total * p / 6) * 6);
      l.hover += ((l.hot ? 1 : 0) - l.hover) * 0.12;
      l.tube.material.opacity = 0.32 + 0.2 * p + 0.48 * l.hover;
      l.end.material.opacity = p * (0.55 + 0.45 * l.hover + 0.15 * Math.sin(t * 3 + l.i));
      const sp = 0.22 + 0.5 * l.hover;
      l.sparks.forEach(s => {
        s.visible = p >= 1 && !reduce;
        if (!s.visible) return;
        const u = (t * sp + s.userData.o) % 1; s.position.copy(l.curve.getPointAt(u));
        const k = Math.sin(u * Math.PI); s.scale.setScalar(0.1 + 0.12 * k + 0.08 * l.hover); s.material.opacity = k;
      });
      if (p > 0.92 && !l.el.classList.contains('on')) l.el.classList.add('on');
      // pin each card to the end of its line
      proj.copy(l.anchor).applyMatrix4(pi.matrixWorld).project(camera);
      l.el.style.transform = `translate3d(${((proj.x + 1) / 2 * w).toFixed(1)}px,${((1 - proj.y) / 2 * h).toFixed(1)}px,0)`;
    });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  stage.classList.add('live');
}

if (stage && canvas) {
  try { init(); } catch (e) { console.warn('sricloud scene:', e); flat(); }
}
