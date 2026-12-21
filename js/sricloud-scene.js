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
  const blade = new THREE.MeshStandardMaterial({ color: 0x18181d, metalness: 0.1, roughness: 0.55, side: THREE.DoubleSide });
  const holeM = new THREE.MeshBasicMaterial({ color: 0x010102 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc3c8d0, metalness: 1, roughness: 0.28 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x24242a, metalness: 0.9, roughness: 0.35 });
  const usb3 = new THREE.MeshStandardMaterial({ color: 0x2a6be0, roughness: 0.45, emissive: 0x0a2a6a, emissiveIntensity: 0.4 });
  const usb2 = new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: 0.6 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.95 });

  /* ---------- the enclosure ---------- */
  const W = 3.3, H = 1.05, D = 2.25, FEET = 0.08, topY = H + FEET;
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 6, 0.14), alu);
  body.position.y = H / 2 + FEET; pi.add(body);


  // feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, FEET, 20), rubber);
    f.position.set(sx * (W / 2 - 0.32), FEET / 2, sz * (D / 2 - 0.3)); pi.add(f);
  }

  // top vent holes (honeycomb), leaving room for the fan and the emblem
  const FX = 0.62, FZ = -0.02, FR = 0.66;
  const holes = [];
  for (let r = 0, z = -0.95; z <= 0.95; z += 0.105, r++) {
    for (let x = -1.46 + (r % 2) * 0.06; x <= 1.46; x += 0.12) {
      if (Math.hypot(x - FX, z - FZ) < FR) continue;
      if (x < -0.42 && z > -0.42) continue; // emblem panel
      holes.push([x, z]);
    }
  }
  const holeGeo = new THREE.CircleGeometry(0.03, 14); holeGeo.rotateX(-Math.PI / 2);
  const holeInst = new THREE.InstancedMesh(holeGeo, holeM, holes.length);
  const m4 = new THREE.Matrix4();
  holes.forEach(([x, z], i) => { m4.makeTranslation(x, topY + 0.002, z); holeInst.setMatrixAt(i, m4); });
  pi.add(holeInst);

  // side vent slots on both long faces
  const slotGeo = new THREE.PlaneGeometry(0.2, 0.045);
  for (const side of [1, -1]) {
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(slotGeo, holeM);
      s.position.set(-1.35 + i * 0.26, FEET + H * 0.8, side * (D / 2 + 0.002));
      if (side < 0) s.rotation.y = Math.PI;
      pi.add(s);
    }
  }

  /* ---------- the fan on top ---------- */
  const fan = new THREE.Group(); fan.position.set(FX, topY, FZ); pi.add(fan);
  const fanFrame = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.24, 1.18, 4, 0.07), plastic);
  fanFrame.position.y = 0.12; fan.add(fanFrame);
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.02, 64), holeM);
  throat.position.y = 0.241; fan.add(throat);
  const rotor = new THREE.Group(); rotor.position.y = 0.16; fan.add(rotor);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 40), plastic);
  hub.position.y = 0.03; rotor.add(hub);
  const hubCap = new THREE.Mesh(new THREE.CircleGeometry(0.11, 40), darkMetal);
  hubCap.rotation.x = -Math.PI / 2; hubCap.position.y = 0.076; rotor.add(hubCap);
  const bShape = new THREE.Shape();
  bShape.moveTo(0.17, -0.05); bShape.quadraticCurveTo(0.34, -0.13, 0.5, -0.06);
  bShape.quadraticCurveTo(0.47, 0.06, 0.4, 0.1); bShape.quadraticCurveTo(0.28, 0.05, 0.17, 0.06); bShape.closePath();
  const bGeo = new THREE.ShapeGeometry(bShape, 10); bGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(bGeo, blade);
    b.rotation.y = (i / 7) * Math.PI * 2; b.rotation.z = 0.1; b.position.y = 0.03; rotor.add(b);
  }
  // finger guard
  for (const r of [0.2, 0.33, 0.46]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 8, 72), darkMetal);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.26; fan.add(ring);
  }
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.014, 0.022), darkMetal);
    sp.rotation.y = i * Math.PI / 4; sp.position.y = 0.26; fan.add(sp);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), steel);
    sc.position.set(sx * 0.48, 0.245, sz * 0.48); fan.add(sc);
  }

  /* ---------- emblem: gold SS and the name ---------- */
  const tl = new THREE.TextureLoader();
  const ss = tl.load('images/brand-ss.png'); ss.colorSpace = THREE.SRGBColorSpace; ss.anisotropy = 8;
  const goldInk = new THREE.MeshStandardMaterial({ map: ss, transparent: true, metalness: 0.95, roughness: 0.22, emissive: 0x6b4c18, emissiveMap: ss, emissiveIntensity: 0.55, depthWrite: false });
  const emb = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), goldInk);
  emb.rotation.x = -Math.PI / 2; emb.position.set(-0.98, topY + 0.004, 0.18); pi.add(emb);
  const nameCv = document.createElement('canvas'); nameCv.width = 1024; nameCv.height = 200;
  const nameTex = new THREE.CanvasTexture(nameCv); nameTex.colorSpace = THREE.SRGBColorSpace; nameTex.anisotropy = 8;
  const drawName = () => {
    const c = nameCv.getContext('2d'); c.clearRect(0, 0, 1024, 200);
    c.fillStyle = '#e2c480'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'italic 400 120px "Cormorant Garamond", Georgia, serif'; c.fillText('sricloud', 512, 92);
    c.font = '500 30px Inter, system-ui, sans-serif'; c.fillStyle = 'rgba(226,196,128,.7)';
    c.fillText('R A S P B E R R Y   P I   5', 512, 172); nameTex.needsUpdate = true;
  };
  drawName(); document.fonts && document.fonts.ready.then(drawName);
  const nameM = new THREE.MeshStandardMaterial({ map: nameTex, transparent: true, metalness: 0.9, roughness: 0.25, emissive: 0x6b4c18, emissiveMap: nameTex, emissiveIntensity: 0.6, depthWrite: false });
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.2), nameM);
  nm.rotation.x = -Math.PI / 2; nm.position.set(-0.98, topY + 0.004, 0.66); pi.add(nm);

  /* ---------- ports ---------- */
  const xE = W / 2;
  const jack = (z, y, w, h, inner) => {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, w), steel);
    shell.position.set(xE + 0.012, y, z); pi.add(shell);
    inner.forEach(([dz, dy, iw, ih, mat]) => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(iw, ih), holeM);
      o.rotation.y = Math.PI / 2; o.position.set(xE + 0.039, y + dy, z + dz); pi.add(o);
      if (mat) { const t = new THREE.Mesh(new THREE.PlaneGeometry(iw * 0.8, ih * 0.28), mat); t.rotation.y = Math.PI / 2; t.position.set(xE + 0.041, y + dy, z + dz); pi.add(t); }
    });
  };
  const py = FEET + 0.46;
  jack(-0.66, py, 0.52, 0.44, [[0, 0, 0.38, 0.26, null]]);              // ethernet
  jack(0.02, py, 0.48, 0.5, [[0, 0.11, 0.38, 0.13, usb3], [0, -0.11, 0.38, 0.13, usb3]]); // USB 3
  jack(0.62, py, 0.48, 0.5, [[0, 0.11, 0.38, 0.13, usb2], [0, -0.11, 0.38, 0.13, usb2]]); // USB 2
  // ethernet LEDs
  const ledA = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.035), new THREE.MeshBasicMaterial({ color: 0x8dff8a }));
  ledA.rotation.y = Math.PI / 2; ledA.position.set(xE + 0.04, py + 0.17, -0.82); pi.add(ledA);
  const ledB = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.035), new THREE.MeshBasicMaterial({ color: 0xffc85a }));
  ledB.rotation.y = Math.PI / 2; ledB.position.set(xE + 0.04, py + 0.17, -0.5); pi.add(ledB);

  // front face: power, two micro HDMI, status LEDs
  const zF = D / 2;
  const slot = (x, w) => {
    const rim = new THREE.Mesh(new RoundedBoxGeometry(w + 0.05, 0.12, 0.03, 3, 0.03), steel);
    rim.position.set(x, FEET + 0.4, zF + 0.008); pi.add(rim);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.06), holeM); o.position.set(x, FEET + 0.4, zF + 0.025); pi.add(o);
  };
  slot(-1.15, 0.2); slot(-0.72, 0.16); slot(-0.36, 0.16);
  const pwr = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), new THREE.MeshBasicMaterial({ color: 0xff3b2f }));
  pwr.position.set(1.38, FEET + 0.42, zF + 0.003); pi.add(pwr);
  const actM = new THREE.MeshBasicMaterial({ color: 0x5dff7a });
  const act = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), actM);
  act.position.set(1.26, FEET + 0.42, zF + 0.003); pi.add(act);

  /* ---------- floor glow and contact shadow ---------- */
  const radial = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(201,164,93,.22)'], [0.35, 'rgba(201,164,93,.07)'], [1, 'rgba(201,164,93,0)']]), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; rig.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.7, D * 1.9), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,.85)'], [0.55, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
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
  const LAYOUTS = {
    wide: {
      cam: [0, 2.9, 9.5], look: [0, 0.6, 0],
      immich:    { s: [-W / 2, 0.86, -0.2], n: [-1, 0, 0], a: [-3.35, 2.05, -0.1], side: 'l' },
      jellyfin:  { s: [-W / 2, 0.42, 0.45], n: [-1, 0, 0], a: [-3.15, 0.15, 1.3], side: 'l' },
      nextcloud: { s: [W / 2 + 0.03, py, -0.66], n: [1, 0, 0], a: [3.35, 2.05, -0.1], side: 'r' },
      glances:   { s: [W / 2 + 0.03, py, 0.62], n: [1, 0, 0], a: [3.15, 0.15, 1.3], side: 'r' }
    },
    tall: {
      cam: [0, 2.6, 15.2], look: [0, 0.75, 0],
      immich:    { s: [-1.2, topY, -0.6], n: [0, 1, 0], a: [-1.15, 2.85, 0], side: 't' },
      nextcloud: { s: [FX, topY + 0.27, FZ], n: [0, 1, 0], a: [1.15, 2.85, 0], side: 't' },
      jellyfin:  { s: [-0.72, FEET + 0.4, zF + 0.03], n: [0, 0, 1], a: [-1.15, -1.25, 1.4], side: 'b' },
      glances:   { s: [1.26, FEET + 0.42, zF + 0.03], n: [0, 0, 1], a: [1.15, -1.25, 1.4], side: 'b' }
    }
  };
  let layout = null, links = [];
  const V = (a) => new THREE.Vector3(...a);
  function buildLinks(name) {
    links.forEach(l => { pi.remove(l.tube); l.sparks.forEach(s => pi.remove(s)); pi.remove(l.end); l.tube.geometry.dispose(); });
    links = []; layout = LAYOUTS[name];
    nodes.forEach((el, i) => {
      const L = layout[el.dataset.key]; el.dataset.side = L.side;
      const s = V(L.s), a = V(L.a), n = V(L.n);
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
    actM.color.setHex(Math.sin(t * 9) + Math.sin(t * 23.7) > 0.9 ? 0x9dffaa : 0x1d6b2c);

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
