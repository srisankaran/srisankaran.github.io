/* Nila: the Raspberry Pi 5 in its black Geekworm enclosure, with four apps around it */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';

const stage = document.querySelector('.stage');
const canvas = stage && stage.querySelector('canvas');
const nodes = stage ? [...stage.querySelectorAll('.node')] : [];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- is the Pi switched on? Any answer at all from it counts; only in the owner's view, and a silent Pi is noticed within five seconds ---------- */
const pi_ = { state: 'wait' };
{
  let URL_ = ''; const EVERY = 1500, line_ = () => document.getElementById('piState');
  const say = (st, text) => { pi_.state = st; document.documentElement.dataset.pi = st; const line = line_(); if (line) { if (line.dataset.st !== st) line.dataset.st = st; if (line.textContent !== text) line.textContent = text; } };
  // on a device with Tailscale, Chrome treats the Pi as a private address and asks once for permission
  const perm = async () => { for (const name of ['local-network-access', 'local-network']) try { return (await navigator.permissions.query({ name })).state; } catch (e) { /* not in this browser */ } return ''; };
  let heard = 0, misses = 0, answered = false, timer = 0, busy = false, beat = '';   // beat: the box's own report, every two seconds
  const ask = async () => {
    clearTimeout(timer); if (!URL_ || busy || document.hidden) return; busy = true;
    const p = await perm(), waiting = p === 'prompt' && !answered;     // leave Chrome's question on screen, do not cancel it
    const ctl = new AbortController(), stop = setTimeout(() => ctl.abort(), waiting ? 30000 : answered ? 1650 : 4500);
    const nudge = waiting ? setTimeout(() => say('wait', 'Choose Allow if your browser asks'), 4000) : 0;
    let ok = false;
    try { await fetch(URL_ + '?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl.signal }); ok = true; } catch (e) { /* no answer */ }
    clearTimeout(stop); clearTimeout(nudge); busy = false;
    if (ok) { misses = 0; answered = true; heard = performance.now(); say('on', 'Pi running'); }
    else if (!document.hidden) {
      misses++;
      if (beat === 'on' && navigator.onLine) { say('on', 'Pi running'); timer = setTimeout(ask, 1000); return; }   // it reports that it is on, only this route to it is slow
      if (!navigator.onLine) say('off', 'You are offline');
      else if (!answered && await perm() === 'denied') say('off', 'Status blocked by browser');
      else if (misses > 1 || !answered) say('off', 'Pi not responding');   // one lost reply is not enough to stop the fan
    }
    timer = setTimeout(ask, ok ? EVERY : misses === 1 ? 0 : 500);   // after a lost reply, ask again quickly
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { heard = performance.now(); ask(); } });
  addEventListener('online', ask);
  // whatever the requests are doing, five seconds of silence is the limit
  setInterval(() => { if (answered && beat !== 'on' && !document.hidden && pi_.state === 'on' && performance.now() - heard > 4200) say('off', navigator.onLine ? 'Pi not responding' : 'You are offline'); }, 150);
  // readers see the box as it looks when it is on; only the owner's view knows where to ask
  const begin = () => { const h = window.__cloud; if (h) { URL_ = 'https://' + h + '/robots.txt'; say('wait', 'Checking Pi'); ask();
    import('./beat.js?v=2').then(b => b.listen(st => { beat = st; if (st === 'on') say('on', 'Pi running'); else if (st === 'off' && performance.now() - heard > 2500) say('off', 'Pi not responding'); })).catch(() => {}); } else pi_.state = window.__box || 'on'; };
  addEventListener('box-state', e => { pi_.state = e.detail; });
  addEventListener('cloud-ready', begin); if (window.__cloud !== undefined) begin();
}

const tell = () => { document.documentElement.dataset.scene = '1'; dispatchEvent(new Event('scene-ready')); };
function flat() { document.documentElement.classList.remove('film-on'); tell(); stage.classList.add('flat'); nodes.forEach(n => n.classList.add('on')); }

function init(startTour) {
  let renderer; const kit = { legacy: [], screws: [] };       // kit: shapes and pieces the build tour needs
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { flat(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) / (window.__k || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  // a small photo studio: long softboxes in a dark room, so black metal and gold get clean streaks of light
  {
    const st = new THREE.Scene(); st.background = new THREE.Color(0x050506);
    const panel = (x, y, z, w, h, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
    panel(0, 9, 2, 9, 2.4, 0xf4f6ff, 4.5); panel(-9, 3, 4, 1.8, 9, 0xf4f6ff, 8); panel(9, 3, 4, 1.6, 9, 0xf4f6ff, 5);
    panel(-8, 1.2, 8, 7, 1.6, 0xf4f6ff, 5); panel(6, 0.5, 10, 8, 1.1, 0xf4f6ff, 3.2); panel(6, 3.4, 10, 9, 0.5, 0xf4f6ff, 4); panel(0, 3.2, -10, 14, 0.5, 0xf4f6ff, 3);
    panel(-9, -3.4, -2.6, 8, 3.4, 0xf4f6ff, 1.55); panel(-7, -1.2, 3, 3, 1.6, 0xf4f6ff, 2.4); panel(9, -2.6, 3.4, 7, 1.5, 0xf4f6ff, 1.5); panel(9, -5.2, 2, 8, 1.2, 0xf4f6ff, 0.5);
    const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(st, 0.025).texture;
  }
  scene.environmentIntensity = 0.62;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const rig = new THREE.Group(); scene.add(rig);
  const pi = new THREE.Group(); rig.add(pi);

  /* ---------- materials ---------- */
  const grain = (() => { // fine brushed grain for the aluminium
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 5200; i++) { const v = 105 + Math.random() * 95 | 0; g.fillStyle = `rgba(${v},${v},${v},.28)`; g.fillRect(Math.random() * 1024 - 100, Math.random() * 512, 60 + Math.random() * 320, 0.7); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  })();
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x222228, metalness: 0.88, roughness: 0.66, roughnessMap: grain, bumpMap: grain, bumpScale: 0.2, clearcoat: 0.22, clearcoatRoughness: 0.42 });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xe8ab45, metalness: 1, roughness: 0.26, clearcoat: 0.4, clearcoatRoughness: 0.2 });
  const titan = new THREE.MeshStandardMaterial({ color: 0x5e626c, metalness: 1, roughness: 0.42 });
  const goldSoft = new THREE.MeshStandardMaterial({ color: 0xc6974a, metalness: 1, roughness: 0.4 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xa88450, metalness: 1, roughness: 0.34 });
  const gun = new THREE.MeshStandardMaterial({ color: 0x3b3b42, metalness: 1, roughness: 0.36 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xa9adb6, metalness: 1, roughness: 0.32 });
  const lipM = new THREE.MeshStandardMaterial({ color: 0x5a5a63, metalness: 0.7, roughness: 0.45, emissive: 0x141418 });
  // blue LEDs on the NVMe board inside: each vent looks along the line of sight into the case, so the light shifts as the box turns
  const vent = { uOn: { value: 0 }, uShut: { value: 1 }, uFlick: { value: 1 }, uCamB: { value: new THREE.Vector3() }, uBoxInv: { value: new THREE.Matrix4() } };
  const ventM = new THREE.ShaderMaterial({ uniforms: vent,
    vertexShader: 'uniform mat4 uBoxInv;varying vec3 vB;void main(){vec4 w=modelMatrix*vec4(position,1.);vB=(uBoxInv*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uOn,uFlick,uShut;uniform vec3 uCamB;varying vec3 vB;
      float led(vec3 L,float k){vec3 d=normalize(vB-uCamB),q=L-vB;float a=max(dot(q,d),0.),r=length(q-d*a),n=length(q);
        return k*(1.05*exp(-r*r/.006)+.3*exp(-r*r/.075)+.17*exp(-n*2.7));}
      void main(){float g=led(vec3(1.18,1.2,-.42),uFlick)+led(vec3(1.05,1.22,.5),1.)+led(vec3(-.35,1.24,.1),.8)+led(vec3(-.95,1.22,-.55),.55*uFlick);
        vec3 c=mix(vec3(.01,.09,.95),vec3(.35,.62,1.),smoothstep(.55,1.5,g))*g;gl_FragColor=vec4(c*uOn*.62+vec3(.0012),uShut);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x101013, metalness: 0.05, roughness: 0.62 });
  const blade = new THREE.MeshPhysicalMaterial({ color: 0x3a3a42, metalness: 0.35, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: 0x15151a, side: THREE.DoubleSide });
  const holeM = new THREE.MeshBasicMaterial({ color: 0x020203 });
  const usb3 = new THREE.MeshPhysicalMaterial({ color: 0x0f2148, roughness: 0.55, clearcoat: 0.1, emissive: 0x08183c, emissiveIntensity: 0.5 });
  const usb2 = new THREE.MeshPhysicalMaterial({ color: 0x17171b, roughness: 0.4, clearcoat: 0.4 });

  /* ---------- the enclosure: black aluminium box, screwed end plates, staggered slots ---------- */
  const L = 3.6, WD = 2.5, H = 1.95;          // length (x), width (z), height (y)
  const CAP = 0.24;                           // depth of the port end, so the sockets are truly recessed
  const box = new THREE.Group(); box.rotation.y = 0.62; box.position.y = 0.075; pi.add(box);
  const body = new THREE.Mesh(new RoundedBoxGeometry(L - CAP * 2, H, WD, 5, 0.035), alu);
  // the parts that come off as one: the cover carries its vents, side openings, emblem and name
  const lid = new THREE.Group(); box.add(lid);
  body.position.set(0, H / 2, 0); lid.add(body);

  // capsule-shaped slots, merged per face
  const capsule = (cx, cy, len, ht) => {
    const r = ht / 2, x0 = cx - len / 2 + r, x1 = cx + len / 2 - r, sh = new THREE.Shape();
    sh.moveTo(x0, cy - r); sh.lineTo(x1, cy - r); sh.absarc(x1, cy, r, -Math.PI / 2, Math.PI / 2, false);
    sh.lineTo(x0, cy + r); sh.absarc(x0, cy, r, Math.PI / 2, Math.PI * 1.5, false); return sh;
  };
  // every slot has a bright machined lip around a dark, faintly warm opening
  const slotFace = (list, place, to = lid) => {
    const lip = new THREE.Mesh(new THREE.ShapeGeometry(list.map(([x, y, l, h]) => capsule(x, y, l + 0.02, h + 0.02)), 8), lipM);
    const cutM = new THREE.Mesh(new THREE.ShapeGeometry(list.map(a => capsule(...a)), 8), ventM);
    place(lip, 0.0015); place(cutM, 0.003); to.add(lip, cutM); kit.legacy.push(lip);
  };
  // vents measured from the real case: every line runs from a round hole through longer and longer slots, neighbours reversed
  const FAN = 1.5, FX = 0.62, FZ = 0;
  const run = (lens, gap, from, flip) => { const l = flip ? lens.slice().reverse() : lens; let x = from; return l.map(v => { const c = [x + v / 2, v]; x += v + gap; return c; }); };
  const TOP = [0.095, 0.27, 0.3575, 0.4525, 0.5275, 0.61], SIDE = [0.105, 0.235, 0.31, 0.39, 0.47, 0.565], BACK = [0.1, 0.215, 0.285, 0.365, 0.46];
  const top = [];                                               // twelve lines across the lid
  for (let c = 0; c < 12; c++) run(TOP, 0.0625, -1.4625, c % 2 === 0).forEach(([x, l]) => top.push([x, (c - 5.5) * 0.1435, l, 0.09]));
  kit.top = top; slotFace(top, (m, e) => { m.rotation.x = -Math.PI / 2; m.position.y = H + e; });
  const sideRows = back => [[H - 0.39, !back], [H - 0.61, back]].flatMap(([y, flip]) => run(SIDE, 0.068, back ? -1.16 : -1.255, flip).map(([x, l]) => [x, y, l, 0.105]));
  kit.sideRows = sideRows; slotFace(sideRows(false), (m, e) => { m.position.z = WD / 2 + e; });
  slotFace(sideRows(true), (m, e) => { m.position.z = -WD / 2 - e; m.rotation.y = Math.PI; });
  // the seam where the sliding cover meets the rear section
  const seams = new THREE.Group(); box.add(seams);
  const seamX = L / 2 - CAP, seamG = new THREE.Mesh(new THREE.PlaneGeometry(0.014, WD - 0.08), holeM);
  seamG.rotation.x = -Math.PI / 2; seamG.position.set(seamX, H + 0.002, 0); seams.add(seamG);
  for (const z of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.014, H - 0.08), holeM); q.position.set(seamX, H / 2, z * (WD / 2 + 0.002)); if (z < 0) q.rotation.y = Math.PI; seams.add(q); }

  // end plates: brushed, framed by a hairline of gold, four gold screws each
  const rr = (w, h, r) => { const p = new THREE.Shape(), x = -w / 2, y = -h / 2; p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); return p; };
  const frameShape = (w, h, r, t) => { const o = rr(w, h, r); o.holes.push(rr(w - 2 * t, h - 2 * t, Math.max(0.005, r - t))); return o; };
  const plateM = alu.clone(); plateM.color.setHex(0x1a1a1f);
  const hexGeo = new THREE.CylinderGeometry(0.058, 0.064, 0.03, 32), cross = new THREE.PlaneGeometry(0.062, 0.013);
  const face = (ex) => { const g = new THREE.Group(); g.position.set(ex * L / 2, 0, 0); g.rotation.y = ex * Math.PI / 2; box.add(g); return g; };
  const screwAt = (g, x, y, z) => {
    const sc = new THREE.Mesh(hexGeo, gun); sc.rotation.x = Math.PI / 2; sc.position.set(x, y, z + 0.012); g.add(sc);
    const a = 0.5 + x * 3 + y; for (const k of [0, Math.PI / 2]) { const c = new THREE.Mesh(cross, holeM); c.position.set(x, y, z + 0.0285); c.rotation.z = a + k; g.add(c); }
  };
  const faces = [-1, 1].map(ex => {
    const g = face(ex);
    if (ex < 0) for (const y of [0.15, H - 0.15]) for (const x of [-WD / 2 + 0.15, WD / 2 - 0.15]) { const s = new THREE.Group(); s.position.set(x, y, 0); s.rotation.z = s.userData.a = x * 3 + y; screwAt(s, 0, 0, 0.004); g.add(s); kit.screws.push(s); }
    return g;
  });

  // the port end: one thick plate with openings cut through it. In this frame x runs along the plate, +z points out.
  const radial = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  let statusM, haloM, lit = 0;
  const end0 = faces[0], socks = face(-1), RIM = 0.018, PB = 0.24;               // rim thickness, common bottom edge
  const plane = (g, w, h, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); g.add(m); return m; };
  const block = (g, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  const at = (p, dx, dy) => { const q = new THREE.Path(); q.setFromPoints(p.getPoints(6).map(v => v.set(v.x + dx, v.y + dy))); return q; };
  const PORTS = [{ x: -0.7, w: 0.46, h: 0.4 }, { x: 0.02, w: 0.45, h: 0.5 }, { x: 0.72, w: 0.45, h: 0.5 }];
  PORTS.forEach(p => { p.y = PB + p.h / 2; });
  const capS = at(rr(WD, H, 0.035), 0, H / 2), capShape = new THREE.Shape(capS.getPoints());
  PORTS.forEach(p => capShape.holes.push(at(rr(p.w, p.h, 0.02), p.x, p.y)));
  const cap = new THREE.Mesh(new THREE.ExtrudeGeometry(capShape, { depth: CAP + 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 3, curveSegments: 8 }), plateM);
  cap.position.z = -CAP - 0.042; end0.add(cap); kit.legacy.push(body, seams, cap); kit.capShape = capShape; kit.PORTS = PORTS;
  const sock = new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.8, roughness: 0.45 });
  // a thin gold liner sits just inside each opening, flush with the plate
  const liner = (p, openings) => {
    const g = new THREE.Group(); g.position.set(p.x, p.y, 0); socks.add(g);
    const o = rr(p.w - 0.004, p.h - 0.004, 0.018); openings.forEach(q => o.holes.push(q));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(o, { depth: 0.03, bevelEnabled: false, curveSegments: 8 }), titan);
    m.position.z = -0.034; g.add(m);
    const inner = new THREE.Mesh(new THREE.ExtrudeGeometry(o, { depth: CAP - 0.05, bevelEnabled: false, curveSegments: 8 }), sock);
    inner.position.z = -CAP + 0.012; g.add(inner);
    plane(g, p.w, p.h, holeM, 0, 0, -CAP + 0.008); return g;
  };
  // Ethernet: stepped opening, eight contacts, two lights either side of the latch
  {
    const e = new THREE.Path(), a = 0.23 - RIM, b = 0.2 - RIM;
    [[-a, -b], [a, -b], [a, 0.07], [0.11, 0.07], [0.11, 0.125], [0.06, 0.125], [0.06, b], [-0.06, b], [-0.06, 0.125], [-0.11, 0.125], [-0.11, 0.07], [-a, 0.07]].forEach((p, i) => i ? e.lineTo(...p) : e.moveTo(...p)); e.closePath();
    const g = liner(PORTS[0], [e]);
    for (let i = 0; i < 8; i++) { const c = block(g, 0.016, 0.012, 0.15, titan, -0.126 + i * 0.036, -0.11, -0.12); c.rotation.x = -0.45; }
  }
  const eLed = (x, col) => plane(socks, 0.06, 0.03, new THREE.MeshBasicMaterial({ color: col }), PORTS[0].x + x, PORTS[0].y + 0.135, -0.006);
  const linkM = eLed(-0.162, 0x7fe088).material; const actM = eLed(0.162, 0xffc85a).material;
  // USB: two stacked sockets, coloured tongue set back inside, four contacts each
  const usb = (p, mat) => {
    const oh = (p.h - RIM * 3) / 2, dy = (oh + RIM) / 2, hole = rr(p.w - RIM * 2, oh, 0.01), g = liner(p, [at(hole, 0, dy), at(hole, 0, -dy)]);
    for (const y of [dy, -dy]) {
      block(g, p.w - 0.1, 0.06, 0.19, mat, 0, y + 0.03, -0.125);
      for (let i = 0; i < 4; i++) block(g, 0.036, 0.008, 0.15, goldSoft, -0.117 + i * 0.078, y - 0.003, -0.11);
    }
  };
  usb(PORTS[1], usb3); usb(PORTS[2], usb2);

  // far long side: USB-C power and two micro HDMI, flush with a thin rim
  const far = new THREE.Group(); far.position.z = -WD / 2; far.rotation.y = Math.PI; lid.add(far);
  const hdmi = (w, h) => { const p = new THREE.Shape(), a = w / 2, b = h / 2, c = 0.045; [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b], [-a, b], [-a, -b + c]].forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); return p; };
  const rimM = new THREE.MeshStandardMaterial({ color: 0x666a74, metalness: 0.8, roughness: 0.4, emissive: 0x2b2d33, emissiveIntensity: 1 });
  const flush = (x, w, h, kind) => {
    const t = 0.016, o = kind ? hdmi(w + t * 2, h + t * 2) : rr(w + t * 2, h + t * 2, h / 2 + t - 0.002), i = kind ? hdmi(w, h) : rr(w, h, h / 2 - 0.002);
    const hole = new THREE.Mesh(new THREE.ShapeGeometry(i, 12), holeM); hole.position.set(x, 0.42, 0.003); far.add(hole);
    o.holes.push(i); const rim = new THREE.Mesh(new THREE.ShapeGeometry(o, 12), rimM); rim.position.set(x, 0.42, 0.004); far.add(rim);
    plane(far, w * 0.64, h * 0.22, gun, x, 0.42, 0.005);
  };
  flush(-1.336, 0.32, 0.12, 0); flush(-0.736, 0.25, 0.13, 1); flush(-0.204, 0.25, 0.13, 1);
  kit.sideHoles = [[rr(0.32, 0.12, 0.058), -1.336], [hdmi(0.25, 0.13), -0.736], [hdmi(0.25, 0.13), -0.204]];

  // the back: open, as on the real case. Slots, a line of ten round holes, the microSD notch and a window onto the board
  {
    const end1 = faces[1], N0 = -0.096, N1 = 0.374, NH = 0.25, r = 0.035, a = WD / 2;
    const o = new THREE.Shape(); o.moveTo(-a + r, 0); o.lineTo(N0, 0); o.lineTo(N0, NH - 0.03); o.quadraticCurveTo(N0, NH, N0 + 0.03, NH); o.lineTo(N1 - 0.03, NH); o.quadraticCurveTo(N1, NH, N1, NH - 0.03); o.lineTo(N1, 0); o.lineTo(a - r, 0);
    o.quadraticCurveTo(a, 0, a, r); o.lineTo(a, H - r); o.quadraticCurveTo(a, H, a - r, H); o.lineTo(-a + r, H); o.quadraticCurveTo(-a, H, -a, H - r); o.lineTo(-a, r); o.quadraticCurveTo(-a, 0, -a + r, 0);
    const WX = 0.564, WY = 0.394, WW = 0.34, WH = 0.2;
    o.holes.push(at(rr(WW, WH, 0.09), WX, WY));
    const back = new THREE.Mesh(new THREE.ExtrudeGeometry(o, { depth: CAP + 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 3, curveSegments: 10 }), plateM);
    back.position.z = -CAP - 0.042; end1.add(back);
    const rows = [[1.5, false], [1.3, true]].flatMap(([y, flip]) => run(BACK, 0.07, -0.95, flip).map(([x, l]) => [x, y, l, 0.1])), dots = Array.from({ length: 10 }, (_, i) => [-0.906 + i * 0.175, 0.61, 0.09, 0.09]);
    slotFace(rows, (m, e) => { m.position.z = e; }, end1);
    slotFace(dots, (m, e) => { m.position.z = e; }, end1); kit.backShape = o; kit.backSlots = [...rows, ...dots]; kit.legacy.push(back);
    // inside the notch: the card slot, with a card in it
    const mid = (N0 + N1) / 2;
    kit.legacy.push(plane(end1, N1 - N0, NH, holeM, mid, NH / 2, -CAP + 0.006),
      block(end1, N1 - N0 - 0.06, 0.022, 0.2, new THREE.MeshStandardMaterial({ color: 0x0f3d2a, roughness: 0.5, metalness: 0.2 }), mid, 0.19, -0.13),
      block(end1, 0.38, 0.06, 0.17, steel, mid, 0.14, -0.14), block(end1, 0.32, 0.03, 0.1, plastic, mid, 0.135, -0.07));
    // the window is closed by a frosted cover: the board's green light only diffuses through it
    const tex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 286; const g = c.getContext('2d');
      g.fillStyle = '#04150c'; g.fillRect(0, 0, 512, 286);
      const spot = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 286); };
      spot(300, 143, 330, 'rgba(20,150,80,.85)'); spot(350, 135, 150, 'rgba(70,235,135,.9)'); spot(356, 132, 58, 'rgba(215,255,228,.95)'); spot(150, 150, 95, 'rgba(0,14,8,.6)');
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / WW, 1 / WH); t.offset.set(0.5, 0.5); return t;
    })();
    statusM = new THREE.MeshPhysicalMaterial({ color: 0x2a3a32, roughness: 0.42, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.18, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
    const cover = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(WW - 0.012, WH - 0.012, 0.086), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelOffset: -0.014, bevelSegments: 5, curveSegments: 16 }), statusM);
    cover.position.set(WX, WY, -0.034); end1.add(cover);
    haloM = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(70,235,135,.5)'], [0.35, 'rgba(40,190,100,.16)'], [1, 'rgba(20,120,60,0)']]), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    plane(end1, 0.95, 0.72, haloM, WX + 0.03, WY, 0.012);
  }

  // fine engraving above the ports
  const inkTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const go = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g); t.needsUpdate = true; }; go(); document.fonts && document.fonts.ready.then(go); return t;
  };
  const engrave = (k, tex) => new THREE.MeshStandardMaterial({ map: tex, transparent: true, metalness: 0.4, roughness: 0.4, emissive: 0xd2cfc7, emissiveMap: tex, emissiveIntensity: k, depthWrite: false });
  const labels = (list, half) => inkTex(1536, 160, g => {
    g.font = '600 68px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#74747b'; if ('letterSpacing' in g) g.letterSpacing = '6px';
    list.forEach(([x, t]) => g.fillText(t, (x + half) * 1536 / 2.1, 82));
  });
  plane(end0, 2.1, 0.21875, engrave(0.3, labels([[-0.7, 'LAN'], [0.02, 'USB 3'], [0.72, 'USB 2']], 1.05)), 0, 0.87, 0.004);
  plane(far, 2.1, 0.21875, engrave(0.3, labels([[-1.336, 'POWER'], [-0.736, 'HDMI 0'], [-0.204, 'HDMI 1']], 1.68)), -0.63, 0.64, 0.004);

  /* ---------- the underside, as on the real case: feet, screws, wall-mount keyholes, vents onto the green board ---------- */
  {
    const und = new THREE.Group(); und.rotation.x = Math.PI / 2; box.add(und);     // here x runs along the case, y across it, +z points down
    const pS = new THREE.Shape(), X = L / 2 - 0.02, Y = WD / 2 - 0.03, n = CAP + 0.03;   // satin base plate with the card notch cut out
    pS.moveTo(-X, -Y); pS.lineTo(X, -Y); pS.lineTo(X, -0.374); pS.lineTo(X - n + 0.02, -0.374); pS.lineTo(X - n + 0.02, 0.096); pS.lineTo(X, 0.096); pS.lineTo(X, Y); pS.lineTo(-X, Y); pS.closePath();
    const plate = new THREE.Mesh(new THREE.ShapeGeometry(pS), new THREE.MeshStandardMaterial({ color: 0x26262b, metalness: 0.35, roughness: 0.62, bumpMap: grain, bumpScale: 0.12 })); plate.position.z = 0.001; und.add(plate);
    const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 712; const g = pc.getContext('2d');
    g.fillStyle = '#0d3a27'; g.fillRect(0, 0, 1024, 712);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.strokeStyle = '#1a5a3e'; g.lineWidth = 2; for (let i = 0; i < 260; i++) { let x = rnd() * 1024, y = rnd() * 712; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (rnd() > 0.5) x += (rnd() - 0.5) * 150; else y += (rnd() - 0.5) * 110; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 520; i++) { g.fillStyle = ['#b9a05a', '#c9cdc9', '#0a2017', '#8d9a92'][rnd() * 4 | 0]; const k = 2 + rnd() * 7; g.fillRect(rnd() * 1024, rnd() * 712, k, 2 + rnd() * 6); }
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.repeat.set(1 / 3.6, 1 / 2.5); pt.offset.set(0.5, 0.5); pt.anisotropy = 8;
    const pcb = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.6, metalness: 0.15, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: 0.1 });
    const open = (shapes, lips) => { const a = new THREE.Mesh(new THREE.ShapeGeometry(lips, 14), lipM), b = new THREE.Mesh(new THREE.ShapeGeometry(shapes, 14), pcb); a.position.z = 0.002; b.position.z = 0.004; und.add(a, b); };
    const slots = []; for (let c = 0; c < 8; c++) run([0.0785, 0.226, 0.305, 0.415, 0.478], 0.0785, -0.905, c % 2 === 0).forEach(([x, l]) => slots.push([x, (c - 3.5) * 0.153, l, 0.074]));
    kit.floorSlots = slots; open(slots.map(a => capsule(...a)), slots.map(([x, y, l, h]) => capsule(x, y, l + 0.02, h + 0.02)));
    const key = (y, d) => { const k = new THREE.Shape(), h = 0.065 + d, R = 0.1225 + d, a = Math.asin(h / R), L2 = 0.425 + d; k.moveTo(-L2 + h, y - h); k.lineTo(-R * Math.cos(a) + 0.03, y - h); k.absarc(0.03, y, R, Math.PI + a, -a, false); k.lineTo(L2 - h + 0.03, y - h); k.absarc(L2 - h + 0.03, y, h, -Math.PI / 2, Math.PI / 2, false); k.lineTo(R * Math.cos(a) + 0.03, y + h); k.absarc(0.03, y, R, a, Math.PI - a, false); k.lineTo(-L2 + h, y + h); k.absarc(-L2 + h, y, h, Math.PI / 2, Math.PI * 1.5, false); return k; };
    kit.keyhole = key; open([key(-0.95, 0), key(0.95, 0)], [key(-0.95, 0.011), key(0.95, 0.011)]);
    const rubberM = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
    const dome = new THREE.SphereGeometry(0.185, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2); dome.rotateX(Math.PI / 2); dome.scale(1, 1, 0.42);
    for (const x of [-1.3, 1.3]) for (const y of [-0.7, 0.7]) { const f = new THREE.Mesh(dome, rubberM); f.position.set(x, y, 0); und.add(f); const r = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.008, 8, 48), gun); r.position.set(x, y, 0.004); und.add(r); }
    for (const x of [-0.64, 1.56]) for (const y of [-1.12, 0.74]) { screwAt(und, x, y, -0.012); const r = new THREE.Mesh(new THREE.RingGeometry(0.062, 0.092, 36), steel); r.position.set(x, y, 0.003); und.add(r); }
  }

  /* ---------- the black DC fan on top ---------- */
  const fan = new THREE.Group(); fan.position.set(FX, H, FZ); box.add(fan);
  const sq = new THREE.Shape(); const S = FAN / 2, R = 0.13;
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
  // gold ring around the throat, gold screws in the corners
  const lipRing = new THREE.Mesh(new THREE.TorusGeometry(throatR + 0.012, 0.0095, 12, 96), gun); lipRing.rotation.x = Math.PI / 2; lipRing.position.y = 0.392; fan.add(lipRing);
  const fanTop = new THREE.Group(); fanTop.rotation.x = -Math.PI / 2; fanTop.position.y = 0.372; fan.add(fanTop);
  for (const x of [-1, 1]) for (const y of [-1, 1]) screwAt(fanTop, x * (S - 0.12), y * (S - 0.12), 0);
  const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.y = 0.235; fan.add(rotor);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.29, 0.28, 64), plastic); rotor.add(hub);
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.005, 10, 72), gun); hubRing.rotation.x = Math.PI / 2; hubRing.position.y = 0.142; rotor.add(hubRing);
  // seven swept, twisted blades
  const bg = new THREE.PlaneGeometry(1, 1, 18, 12), bp = bg.attributes.position;
  for (let k = 0; k < bp.count; k++) {
    const u = bp.getX(k) + 0.5, v = bp.getY(k), r = 0.27 + u * 0.4, a = v * (0.66 + 0.16 * u) + 0.5 * Math.pow(u, 1.5);
    bp.setXYZ(k, Math.cos(a) * r, v * (0.24 - 0.09 * u) + 0.02 * Math.sin((v + 0.5) * Math.PI), -Math.sin(a) * r);
  }
  bg.computeVertexNormals();
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(bg, blade); b.rotation.y = (i / 7) * Math.PI * 2; rotor.add(b); }
  const tl = new THREE.TextureLoader();
  const ss = tl.load('images/brand-ss.png'); ss.colorSpace = THREE.SRGBColorSpace; ss.anisotropy = 8;
  const goldInk = new THREE.MeshStandardMaterial({ map: ss, transparent: true, metalness: 0.95, roughness: 0.22, emissive: 0xc99a4c, emissiveMap: ss, emissiveIntensity: 0.6, depthWrite: false });
  /* ---------- the gold emblem on the long side ---------- */
  const emb = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), goldInk);
  emb.position.set(-1.05, 0.62, WD / 2 + 0.004); lid.add(emb);
  const nameM = engrave(0.82, inkTex(1536, 360, c => {
    c.fillStyle = '#e9e4d8'; c.textBaseline = 'middle'; c.font = 'italic 400 200px "Cormorant Garamond", Georgia, serif'; c.fillText('Nila', 12, 128);
    c.font = '600 64px Inter, system-ui, sans-serif'; c.fillStyle = '#e6e3dc'; if ('letterSpacing' in c) c.letterSpacing = '9px';
    c.fillText('RASPBERRY PI 5', 16, 294); if ('letterSpacing' in c) c.letterSpacing = '0px';
  }));
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.4219), nameM);
  nm.position.set(0.17, 0.6, WD / 2 + 0.004); lid.add(nm);
  box.traverse(o => { if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial && !o.material.isShaderMaterial) { o.castShadow = o.material !== blade; o.receiveShadow = o.material !== blade; } });

  /* ---------- floor glow and contact shadow ---------- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(190,190,205,.12)'], [0.35, 'rgba(190,190,205,.045)'], [0.7, 'rgba(190,190,205,.01)'], [1, 'rgba(190,190,205,0)']]), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; floor.renderOrder = -9; rig.add(floor);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.36, WD * 1.5), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,.8)'], [0.6, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  shadow.rotation.set(-Math.PI / 2, 0, box.rotation.y); shadow.position.y = 0.003; shadow.renderOrder = -4; rig.add(shadow);

  const cast = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.4, depthWrite: false })); cast.rotation.x = -Math.PI / 2; cast.position.y = 0.001; cast.renderOrder = -8; cast.receiveShadow = true; rig.add(cast);

  // a faint mirror image on the floor that dissolves with depth
  const uFade = { value: 1 }, uCam = { value: new THREE.Vector3() }, uInv = { value: new THREE.Matrix4() }, seen = new Map();
  const mirrorMat = m => {
    if (m === ventM) m = holeM;
    if (seen.has(m)) return seen.get(m);
    const c = m.clone(); c.transparent = true; c.depthWrite = true;
    c.onBeforeCompile = sh => {
      sh.uniforms.uFade = uFade; sh.uniforms.uCam = uCam; sh.uniforms.uInv = uInv;
      sh.vertexShader = 'uniform mat4 uInv;varying vec3 vRig;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvRig=(uInv*modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = 'uniform float uFade;uniform vec3 uCam;varying vec3 vRig;\n' + sh.fragmentShader.replace('void main() {', `void main() {\nif(vRig.y>0.)discard;`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a*=uFade*.2*exp(vRig.y*2.6);');
    };
    c.customProgramCacheKey = () => 'mirror'; seen.set(m, c); return c;
  };
  const mirror = new THREE.Group(); mirror.scale.y = -1; const twin = box.clone(true); mirror.add(twin); rig.add(mirror);
  twin.traverse(o => { if (o.isMesh) { o.material = mirrorMat(o.material); o.castShadow = o.receiveShadow = false; o.renderOrder = o.material.depthTest && engraved(o) ? -6 : -7; } });
  function engraved(o) { return !!(o.material.map && o.material.emissiveMap); }
  const rotor2 = twin.getObjectByName('rotor');

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight(0x3c3e48, 0x08080a, 0.45));
  const key = new THREE.DirectionalLight(0xf2f4ff, 2.1); key.position.set(-3, 8, 5); scene.add(key);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 2, far: 16 });
  const rim = new THREE.DirectionalLight(0xf2f4ff, 1.1); rim.position.set(-5, 3.5, -6); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xf2f4ff, 0.8); rim2.position.set(6, 2, -4); scene.add(rim2);
  const portL = new THREE.DirectionalLight(0xf2f4ff, 1.7); portL.position.set(-7, 1.6, 6); scene.add(portL);

  /* ---------- where the app cards sit around the box ---------- */
  const LAYOUTS = {
    wide: { cam: [0, 4.9, 10.1], look: [0, 0.98, 0],
      immich: { a: [-3.1, 2.3, 0], side: 'l' }, jellyfin: { a: [-3.1, 0.35, 0.6], side: 'l' },
      nextcloud: { a: [3.1, 2.3, 0], side: 'r' }, glances: { a: [3.1, 0.35, 0.6], side: 'r' } },
    tall: { cam: [0, 5.6, 19.5], look: [0, 1.05, 0],
      immich: { a: [-1.32, 3.75, 0], side: 't' }, nextcloud: { a: [1.32, 3.75, 0], side: 't' },
      jellyfin: { a: [-1.32, -0.95, 1.8], side: 'b' }, glances: { a: [1.32, -0.95, 1.8], side: 'b' } }
  };
  const homeCam = new THREE.PerspectiveCamera(); // the cards stay still while the box turns
  let layout = null, links = [];
  function buildLinks(name) {
    layout = LAYOUTS[name];
    links = nodes.map((el, i) => { const L = layout[el.dataset.key]; el.dataset.side = L.side; return { el, i, anchor: new THREE.Vector3(...L.a) }; });
    camera.position.set(...layout.cam); camTarget.set(...layout.look); camHome.set(...layout.cam);
  }
  const camTarget = new THREE.Vector3(), camHome = new THREE.Vector3();

  // the box turns a little towards the app you are looking at
  let lean = 0, leanT = 0;
  nodes.forEach(el => { const s = () => { leanT = el.dataset.side === 'l' ? 0.3 : el.dataset.side === 'r' ? -0.3 : 0; }, o = () => { leanT = 0; }; el.addEventListener('pointerenter', s); el.addEventListener('focus', s); el.addEventListener('pointerleave', o); el.addEventListener('blur', o); });

  /* ---------- size ---------- */
  let w = 0, h = 0, gutter = 12; const corner = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function resize() {
    w = Math.max(1, stage.clientWidth); h = Math.max(1, stage.clientHeight);   // layout pixels, so page zoom on large screens cannot shift the cards
    if (!tour) renderer.setSize(w, h, false); camera.aspect = w / h;
    const want = w / h < 0.95 ? 'tall' : 'wide';
    if (!layout || layout !== LAYOUTS[want]) buildLinks(want);
    if (!nodes.length && want === 'tall') { const z = Math.min(19, Math.max(11, 11.6 * h / w)); camHome.set(0, z * 0.315, z); }   // on its own, the box fills the width
    // keep everything in frame on narrow-wide screens
    camera.fov = want === 'wide' ? Math.max(30, 30 * (1.75 / Math.min(1.75, w / h))) : 30;
    homeCam.aspect = camera.aspect; gutter = 12;
    const side = document.querySelector('.apl'), beside = side && getComputedStyle(side).position === 'absolute';
    if (want === 'wide' && (nodes.length || beside)) {
      // page margin, card, breathing space, device: the cards line up with the header where they can, and the device yields up to 16% of its size for it
      const cw = beside ? side.offsetWidth : nodes[0].firstElementChild.offsetWidth, air = Math.min(48, w * 0.028), G = beside ? Math.max((w - 1280) / 2, 28) : Math.max((w - 1280) / 2, w * 0.055);
      const span = () => { homeCam.fov = camera.fov; homeCam.updateProjectionMatrix(); homeCam.position.copy(camHome); homeCam.lookAt(camTarget); homeCam.updateMatrixWorld(); let m = 0;
        for (const x of [-1.8, 1.8]) for (const y of [0.08, 2.05]) for (const z of [-1.25, 1.25]) { corner.set(x, y, z).applyAxisAngle(up, 0.62).project(homeCam); m = Math.max(m, Math.abs(corner.x)); } return m * w / 2; };
      const half = span(), k = Math.min(1, Math.max(0.84, (w / 2 - G - cw - air) / half));
      camera.fov = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) / k) * 180 / Math.PI;
      gutter = Math.max(12, Math.min(G, w / 2 - half * k - air - cw));
    } else if (want === 'wide') {
      // nothing beside it, so it is drawn as large as the space allows
      homeCam.fov = camera.fov; homeCam.updateProjectionMatrix(); homeCam.position.copy(camHome); homeCam.lookAt(camTarget); homeCam.updateMatrixWorld(); let mx = 0, lo = 1, hi = -1;
      for (const x of [-1.8, 1.8]) for (const y of [0.08, 2.05]) for (const z of [-1.25, 1.25]) { corner.set(x, y, z).applyAxisAngle(up, 0.62).project(homeCam); mx = Math.max(mx, Math.abs(corner.x)); lo = Math.min(lo, corner.y); hi = Math.max(hi, corner.y); }
      const k = Math.min(w * 0.78, 640) / (mx * w), v = h * 0.74 / ((hi - lo) / 2 * h);
      camera.fov = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) / Math.min(k, v)) * 180 / Math.PI;
    }
    links.forEach(l => { l.cw = 0; });
    camera.updateProjectionMatrix(); homeCam.fov = camera.fov; homeCam.updateProjectionMatrix();
    if (tour) { renderer.setSize(...tour.size(), false); tour.arrange(); }
  }
  // the page that shows how the box is built passes a tour in; everywhere else the box is on its own
  const film = document.querySelector('.film'), tour = startTour ? startTour({ ...kit, floor, stage, canvas, renderer, scene, camera, box, lid, fan, socks, faces, seams, vent, ventM, L, WD, H, CAP, capsule, rr, at, run, face, screwAt, M: { alu, plateM, holeM, lipM }, resize, settle }) : null;
  new ResizeObserver(resize).observe(stage); resize();

  /* ---------- hold it and turn it any way: round, over, and upside down ----------
     Sideways turns it about the upright, up and down tips it towards or away from you, from whatever pose it is in.
     It stays as you leave it; only a slight tilt sits back down on the floor. */
  const AY = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), HOME = new THREE.Quaternion(), qT = new THREE.Quaternion(), qC = new THREE.Quaternion(), dq = new THREE.Quaternion(), dv = new THREE.Vector3(), upV = new THREE.Vector3();
  const tiltOf = q => AY.angleTo(upV.copy(AY).applyQuaternion(q));
  const roll = (y, x) => { if (y) qT.premultiply(dq.setFromAxisAngle(AY, y)); if (x) qT.premultiply(dq.setFromAxisAngle(AX, x)); qT.normalize(); };
  const TURN = 0.0085, SLACK = 12, free = () => !tour || tour.t < 0;
  let fanV = 0, base = 0, vy = 0, vx = 0, drag = null, homing = false, inTour = false, lastInput = -1e9, letGo = Infinity, back = 0;
  const REST = 5000;   // left alone this long, the box turns itself back to the front
  const pads = tour ? [stage, film] : [canvas];
  pads.forEach(pad => {
  pad.addEventListener('pointerdown', e => { if (e.target.closest('button,a') || drag || e.button) return; vy = vx = 0; homing = false; back = 0; letGo = Infinity; drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, at: 0, on: e.pointerType !== 'touch', tip: false }; pad.setPointerCapture(e.pointerId); if (drag.on) { pads.forEach(p => p.classList.add('grab')); stage.classList.add('grab'); } });
  pad.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    // a finger that sets off sideways takes hold of the box; one that sets off up or down is moving the page
    if (!drag.on) { const x = Math.abs(e.clientX - drag.x0), y = Math.abs(e.clientY - drag.y0); if (Math.hypot(x, y) < 8) return; if (x <= y * 1.1) { drag = null; letGo = performance.now(); return; } drag.on = true; drag.x = e.clientX; drag.y0 = drag.y = e.clientY; }
    lastInput = performance.now();
    const dx = e.clientX - drag.x; let dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    // a hand never moves perfectly level, so the box starts to tip only once that is clearly meant
    if (!drag.tip) { const over = e.clientY - drag.y0; if (free() && (Math.abs(over) > SLACK || tiltOf(qT) > 0.4)) { drag.tip = true; dy = Math.abs(over) > SLACK ? over - Math.sign(over) * SLACK : dy; } else dy = 0; }
    if (!free()) dy = 0;
    const k = Math.min(0.05, Math.max(0.004, (lastInput - drag.at) / 1000)) * 60; drag.at = lastInput;
    roll(dx * TURN, dy * TURN); const lim = v => THREE.MathUtils.clamp(v * TURN / k, -0.2, 0.2); vy += (lim(dx) - vy) * 0.5; vx += (lim(dy) - vx) * 0.5;
  });
  });
  // a double click brings it home
  pads.forEach(pad => pad.addEventListener('dblclick', () => { vy = vx = 0; back = 0; homing = true; }));
  const end = e => { if (drag && e && e.pointerId !== drag.id) return; if (!drag || performance.now() - lastInput > 70 || reduce) vy = vx = 0; if (drag) letGo = performance.now(); drag = null; stage.classList.remove('grab'); pads.forEach(p => p.classList.remove('grab')); };
  pads.forEach(pad => { pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); });
  // scrolling on into the tour brings the box back to the pose the tour expects
  function settle(k, at) { if (drag || at <= 0.12) return; vy = vx = 0; homing = false; qT.slerp(HOME, k >= 1 ? 1 : Math.min(0.5, k)); }

  /* ---------- loop ---------- */
  const proj = new THREE.Vector3(), clock = new THREE.Clock();
  // the blades are graphite at rest and pick up a little of the drive's blue as they spin
  const still_ = { c: blade.color.clone(), e: blade.emissive.clone(), s: new THREE.Color(0xffffff) }, moving = { c: new THREE.Color(0x222b4a), e: new THREE.Color(0x0a1026), s: new THREE.Color(0x7f98ec) };
  const tint = v => { v = Math.min(1, v); blade.color.copy(still_.c).lerp(moving.c, v); blade.emissive.copy(still_.e).lerp(moving.e, v); blade.specularColor.copy(still_.s).lerp(moving.s, v); blade.clearcoat = 0.6 - 0.5 * v; };
  let acc = 0, cnt = 0, tier = 0, t0 = null, running = true, visible = true, spin = 0;
  // it runs only while a place where the box can be seen is on screen, or just about to be
  const near = new Set(), eye = new IntersectionObserver(es => { for (const e of es) near[e.isIntersecting ? 'add' : 'delete'](e.target); const was = visible; visible = near.size > 0; if (visible && !was) clock.getDelta(); }, { rootMargin: '160px 0px' });
  pads.forEach(p => eye.observe(p));
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) clock.getDelta(); });
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  let warm = false; const root_ = document.documentElement, quick = 'quick' in root_.dataset; // quick: no entrance, the box is simply there
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running || !visible) return;
    const dt = Math.min(0.05, clock.getDelta());
    // while the seal is on screen, draw one hidden frame so everything is loaded, then wait
    if (root_.classList.contains('hold')) { t0 = null; if (!warm) { warm = true; renderer.render(scene, camera); tell(); } return; }
    if (t0 === null) t0 = now;
    const t = (now - t0) / 1000, intro = reduce || quick ? 1 : ease(t / 2.4), act = tour ? tour.step(dt) : null;

    // camera glides in, enclosure settles
    const off = 1 - intro; { const u = reduce || quick ? 1 : Math.min(1, t / 2.2); renderer.toneMappingExposure = 1.05 * u * u * (3 - 2 * u); }
    if (act) act.aim(off); else { camera.position.set(camHome.x + off * 2.2, camHome.y + off * 1.6, camHome.z + off * 4); camera.lookAt(camTarget); }
    const idle = reduce || drag || now - lastInput < 2500 ? 0 : Math.sin(Math.max(0, t - (quick ? 1.7 : 0)) * 0.32) * (act ? 0.06 : 0.16);
    const f = dt * 60;
    if (!drag) {
      if (Math.abs(vy) + Math.abs(vx) > 1e-5) { roll(vy * f, vx * f); const q = Math.pow(0.94, f); vy *= q; vx *= q; }
      if (free()) inTour = false; else if (!inTour) { inTour = true; vy = vx = 0; back = 0; homing = true; }   // it straightens up before it comes apart
      if (!homing && now - letGo > REST) { letGo = Infinity; vy = vx = 0; if (qT.angleTo(HOME) > 0.002) { homing = true; back = 0.001; } }
      if (back) back = Math.min(1, back + dt / 1.1);   // on its own it sets off slowly; asked by a double click it goes at once
      if (homing) { qT.slerp(HOME, reduce ? 1 : 1 - Math.pow(back ? 1 - 0.055 * back * back : 0.9, f)); if (qT.angleTo(HOME) < 0.002) { qT.copy(HOME); homing = false; back = 0; } }
      else if (Math.abs(vx) < 0.004 && now - lastInput > 350) { const a = tiltOf(qT); if (a > 1e-4 && (a < 0.4 || !free())) { dq.setFromUnitVectors(dv.copy(AY).applyQuaternion(qT), AY); dq.slerp(HOME, Math.pow(0.93, f)); qT.premultiply(dq).normalize(); } }
    }
    lean += (leanT - lean) * (reduce ? 0 : 0.05); base += ((lean + idle - off * 0.7) - base) * (1 - Math.pow(0.88, f));
    qC.slerp(qT, reduce ? 1 : 1 - Math.pow(drag ? 0.74 : 0.86, f));
    rig.quaternion.copy(qC).multiply(dq.setFromAxisAngle(AY, base + (act ? act.yaw : 0)));
    // the floor only makes sense while the case stands on it
    const step = THREE.MathUtils.smoothstep, tilt = tiltOf(qC), stand = 1 - step(tilt, 0.05, 0.38);
    // it turns about its own middle, and leans back a little as it tips, so that no corner reaches the words around it
    const mid = H / 2 + 0.075, size = 1 - 0.15 * step(tilt, 0.15, 1.1) * (1 - 0.7 * step(tilt, 2.3, 3)); rig.scale.setScalar(size);
    rig.position.set(0, mid, 0).sub(dv.set(0, mid * size, 0).applyQuaternion(rig.quaternion));
    floor.material.opacity = shadow.material.opacity = stand; cast.material.opacity = 0.4 * stand; uFade.value = stand * (act ? act.floor : 1); mirror.visible = tier < 2 && uFade.value > 0.01;

    // fan, activity light
    const on = act ? act.power(pi_.state === 'on') : pi_.state === 'on'; fanV += ((on ? 14 : 0) - fanV) * (1 - Math.exp(-dt / (on ? 0.9 : 1.3))); if (!on && fanV < 0.05) fanV = 0; tint(fanV / 14); spin += dt * (reduce ? 0 : fanV); linkM.color.setHex(on ? 0x7fe088 : 0x0e1a10); rotor.rotation.y = -spin; rotor2.rotation.y = -spin;
    lit += ((on ? 1 : 0) - lit) * (1 - Math.exp(-dt / 0.7));
    actM.color.setHex(!on ? 0x1a1306 : Math.sin(t * 9) + Math.sin(t * 23.7) > 0.9 ? 0xffd88a : 0x6b4a14);
    const blink = 0.86 + 0.14 * (Math.sin(t * 7.3) + Math.sin(t * 19.1) > 0.7 ? 1 : -0.4);
    statusM.emissiveIntensity = lit * blink * 1.15 + 0.03; haloM.opacity = lit * blink * 0.8;
    const sm = seen.get(statusM), hm = seen.get(haloM); if (sm) sm.emissiveIntensity = statusM.emissiveIntensity; if (hm) hm.opacity = haloM.opacity;
    vent.uOn.value = lit; vent.uFlick.value = Math.sin(t * 11) + Math.sin(t * 27.1) + Math.sin(t * 4.3) > 1.1 ? 0.45 : 1; // drive activity

    rig.updateMatrixWorld(); camera.updateMatrixWorld(); uInv.value.copy(rig.matrixWorld).invert(); uCam.value.copy(camera.position).applyMatrix4(uInv.value); vent.uBoxInv.value.copy(box.matrixWorld).invert(); vent.uCamB.value.copy(camera.position).applyMatrix4(vent.uBoxInv.value);
    if (act) act.after();
    homeCam.position.copy(camHome); homeCam.lookAt(camTarget); homeCam.updateMatrixWorld();
    links.forEach(l => {
      if ((reduce || t > (quick ? 0.05 : 1.2) + l.i * 0.13) && !l.el.classList.contains('on')) l.el.classList.add('on');
      proj.set(l.anchor.x, 1.4, 0).project(homeCam); const ax = proj.x; proj.copy(l.anchor).project(homeCam); proj.x = ax; // one shared column per side
      let px = (proj.x + 1) / 2 * w; const cw = l.cw || (l.cw = l.el.firstElementChild.offsetWidth), sd = l.el.dataset.side, g = gutter;
      if (sd === 'l') px = Math.max(px, cw + 14 + g); else if (sd === 'r') px = Math.min(px, w - cw - 14 - g); else px = Math.min(Math.max(px, cw / 2 + g), w - cw / 2 - g);
      l.el.style.transform = `translate3d(${px.toFixed(1)}px,${((1 - proj.y) / 2 * h).toFixed(1)}px,0)`;
    });
    renderer.render(scene, camera);
    // slower devices: soften the resolution first, then drop the reflection
    if (t > 4 && !document.hidden) { acc += dt; if (++cnt === 50) { if (acc / cnt > 0.03 && tier < 2) { tier++; if (tier === 1) { renderer.setPixelRatio(1 / (window.__k || 1)); resize(); if (act) act.aim(off); renderer.render(scene, camera); } } acc = cnt = 0; } }
  }
  requestAnimationFrame(frame);
  stage.classList.add('live'); film && film.classList.add('live');
}

if (stage && canvas) {
  const root = document.documentElement, go = m => { try { init(m && m.startTour); } catch (e) { console.warn('Nila scene:', e); flat(); } };
  if (root.classList.contains('film-on')) import('./nila-tour.js?v=5').then(go, e => { console.warn('Nila tour:', e); root.classList.remove('film-on'); go(); }); else go();
}
