/* sricloud: the Raspberry Pi 5 in its black Geekworm enclosure, with gold data lines to four apps */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';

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
  // a small photo studio: long softboxes in a dark room, so black metal and gold get clean streaks of light
  {
    const st = new THREE.Scene(); st.background = new THREE.Color(0x050506);
    const panel = (x, y, z, w, h, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
    panel(0, 9, 2, 9, 2.4, 0xffffff, 4.5); panel(-9, 3, 4, 1.8, 9, 0xfff0d8, 8); panel(9, 3, 4, 1.6, 9, 0xfff4e4, 5);
    panel(-8, 1.2, 8, 7, 1.6, 0xfff2dc, 5); panel(6, 0.5, 10, 8, 1.1, 0xfff6ea, 3.2); panel(6, 3.4, 10, 9, 0.5, 0xffffff, 4); panel(0, 3.2, -10, 14, 0.5, 0xfff0d8, 3);
    panel(-9, -3.4, -2.6, 8, 3.4, 0xffe9c4, 1.55); panel(-7, -1.2, 3, 3, 1.6, 0xffedd0, 2.4); panel(9, -2.6, 3.4, 7, 1.5, 0xfff4e6, 1.5); panel(9, -5.2, 2, 8, 1.2, 0xfff4e6, 0.5);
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
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x17171b, metalness: 0.9, roughness: 0.66, roughnessMap: grain, bumpMap: grain, bumpScale: 0.2, clearcoat: 0.22, clearcoatRoughness: 0.42 });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xe8ab45, metalness: 1, roughness: 0.26, clearcoat: 0.4, clearcoatRoughness: 0.2 });
  const goldSoft = new THREE.MeshStandardMaterial({ color: 0xc6974a, metalness: 1, roughness: 0.4 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xa88450, metalness: 1, roughness: 0.34 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x101013, metalness: 0.05, roughness: 0.62 });
  const blade = new THREE.MeshPhysicalMaterial({ color: 0x3a3a42, metalness: 0.35, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: 0x15151a, side: THREE.DoubleSide });
  const holeM = new THREE.MeshBasicMaterial({ color: 0x020203 });
  const ember = new THREE.MeshBasicMaterial({ color: 0x1a0f04 }); // the faint warmth inside, seen through the vents
  const usb3 = new THREE.MeshPhysicalMaterial({ color: 0x173f96, roughness: 0.35, clearcoat: 0.5, emissive: 0x0a2460, emissiveIntensity: 0.55 });
  const usb2 = new THREE.MeshPhysicalMaterial({ color: 0x17171b, roughness: 0.4, clearcoat: 0.4 });

  /* ---------- the enclosure: black aluminium box, screwed end plates, staggered slots ---------- */
  const L = 3.6, WD = 2.5, H = 1.95;          // length (x), width (z), height (y)
  const box = new THREE.Group(); box.rotation.y = 0.62; pi.add(box);
  const body = new THREE.Mesh(new RoundedBoxGeometry(L, H, WD, 5, 0.035), alu);
  body.position.y = H / 2; box.add(body);

  // capsule-shaped slots, merged per face
  const capsule = (cx, cy, len, ht) => {
    const r = ht / 2, x0 = cx - len / 2 + r, x1 = cx + len / 2 - r, sh = new THREE.Shape();
    sh.moveTo(x0, cy - r); sh.lineTo(x1, cy - r); sh.absarc(x1, cy, r, -Math.PI / 2, Math.PI / 2, false);
    sh.lineTo(x0, cy + r); sh.absarc(x0, cy, r, Math.PI / 2, Math.PI * 1.5, false); return sh;
  };
  // every slot has a bright machined lip around a dark, faintly warm opening
  const slotFace = (list, place) => {
    const lip = new THREE.Mesh(new THREE.ShapeGeometry(list.map(([x, y, l, h]) => capsule(x, y, l + 0.016, h + 0.016)), 8), bronze);
    const cutM = new THREE.Mesh(new THREE.ShapeGeometry(list.map(a => capsule(...a)), 8), ember);
    place(lip, 0.0015); place(cutM, 0.003); box.add(lip, cutM);
  };
  // top: brick pattern inside a soft rounded field, fan footprint left clear
  const FAN = 1.5, FX = 0.15, FZ = 0;
  const top = [];
  for (let r = 0, z = -WD / 2 + 0.3; z <= WD / 2 - 0.3; z += 0.135, r++) {
    for (let x = -L / 2 + 0.36 + (r % 2) * 0.24; x <= L / 2 - 0.36; x += 0.5) {
      const nx = x / (L / 2 - 0.3), nz = z / (WD / 2 - 0.28);
      if (Math.pow(Math.abs(nx), 4) + Math.pow(Math.abs(nz), 4) > 1) continue;
      if (Math.abs(x - FX) < FAN / 2 + 0.05 && Math.abs(z - FZ) < FAN / 2 + 0.05) continue;
      top.push([x, z, 0.38, 0.062]);
    }
  }
  slotFace(top, (m, e) => { m.rotation.x = -Math.PI / 2; m.position.y = H + e; });
  // long sides: three staggered rows near the top
  const side = [];
  for (let r = 0; r < 3; r++) {
    const y = H - 0.32 - r * 0.15;
    for (let x = -L / 2 + 0.5 + (r % 2) * 0.22; x <= L / 2 - 0.5; x += 0.46) side.push([x, y, 0.34, 0.06]);
  }
  slotFace(side, (m, e) => { m.position.z = WD / 2 + e; });
  slotFace(side, (m, e) => { m.position.z = -WD / 2 - e; m.rotation.y = Math.PI; });
  // the seam where the sliding cover meets the rear section
  const seamX = L / 2 - 0.3, seamG = new THREE.Mesh(new THREE.PlaneGeometry(0.014, WD - 0.08), holeM);
  seamG.rotation.x = -Math.PI / 2; seamG.position.set(seamX, H + 0.002, 0); box.add(seamG);
  for (const z of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.014, H - 0.08), holeM); q.position.set(seamX, H / 2, z * (WD / 2 + 0.002)); if (z < 0) q.rotation.y = Math.PI; box.add(q); }

  // end plates: brushed, framed by a hairline of gold, four gold screws each
  const rr = (w, h, r) => { const p = new THREE.Shape(), x = -w / 2, y = -h / 2; p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); return p; };
  const frameShape = (w, h, r, t) => { const o = rr(w, h, r); o.holes.push(rr(w - 2 * t, h - 2 * t, Math.max(0.005, r - t))); return o; };
  const plateM = alu.clone(); plateM.color.setHex(0x141418);
  const hexGeo = new THREE.CylinderGeometry(0.058, 0.064, 0.03, 32), cross = new THREE.PlaneGeometry(0.062, 0.013);
  const face = (ex) => { const g = new THREE.Group(); g.position.set(ex * L / 2, 0, 0); g.rotation.y = ex * Math.PI / 2; box.add(g); return g; };
  const screwAt = (g, x, y, z) => {
    const sc = new THREE.Mesh(hexGeo, gold); sc.rotation.x = Math.PI / 2; sc.position.set(x, y, z + 0.012); g.add(sc);
    const a = 0.5 + x * 3 + y; for (const k of [0, Math.PI / 2]) { const c = new THREE.Mesh(cross, holeM); c.position.set(x, y, z + 0.0285); c.rotation.z = a + k; g.add(c); }
  };
  const faces = [-1, 1].map(ex => {
    const g = face(ex);
    const pl = new THREE.Mesh(new THREE.ShapeGeometry(rr(WD - 0.05, H - 0.05, 0.03)), plateM); pl.position.set(0, H / 2, 0.003); g.add(pl);
    const hl = new THREE.Mesh(new THREE.ShapeGeometry(frameShape(WD - 0.07, H - 0.07, 0.03, 0.009)), gold); hl.position.set(0, H / 2, 0.005); g.add(hl);
    for (const y of [0.15, H - 0.15]) for (const x of [-WD / 2 + 0.15, WD / 2 - 0.15]) screwAt(g, x, y, 0.004);
    return g;
  });

  // ports, all in gold: drawn facing out of the near end. In this frame x runs along the plate.
  const xE = -L / 2, PY = 0.62, end0 = faces[0];
  const plane = (g, w, h, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); g.add(m); return m; };
  const block = (g, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  const shell = (x, y, w, h, openings) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); end0.add(g);
    const recess = new THREE.Mesh(new THREE.ShapeGeometry(rr(w + 0.1, h + 0.1, 0.035)), holeM); recess.position.z = 0.006; g.add(recess);
    const o = rr(w, h, 0.03); openings.forEach(p => o.holes.push(p));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(o, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 3, curveSegments: 8 }), gold);
    m.position.z = 0.008; g.add(m); return g;
  };
  const at = (p, dx, dy) => { const q = new THREE.Path(); q.setFromPoints(p.getPoints(6).map(v => v.set(v.x + dx, v.y + dy))); return q; };
  // Ethernet: stepped opening, eight contacts, two lights
  {
    const e = new THREE.Path(); [[-0.2, -0.17], [0.2, -0.17], [0.2, 0.08], [0.11, 0.08], [0.11, 0.13], [0.06, 0.13], [0.06, 0.17], [-0.06, 0.17], [-0.06, 0.13], [-0.11, 0.13], [-0.11, 0.08], [-0.2, 0.08]].forEach((p, i) => i ? e.lineTo(...p) : e.moveTo(...p)); e.closePath();
    const g = shell(-0.72, 0.55, 0.54, 0.5, [e]);
    for (let i = 0; i < 8; i++) block(g, 0.018, 0.1, 0.02, gold, -0.133 + i * 0.038, -0.105, 0.03);
    plane(g, 0.42, 0.008, bronze, 0, 0.02, 0.012);
  }
  const eLed = (x, col) => { const m = plane(end0, 0.055, 0.03, new THREE.MeshBasicMaterial({ color: col }), x, 0.755, 0.0885); return m; };
  eLed(-0.92, 0x9dffa0); const actM = eLed(-0.52, 0xffc85a).material;
  // USB: two stacked sockets, coloured tongue, visible contacts, retention springs
  const usb = (x, mat) => {
    const hole = rr(0.4, 0.17, 0.012);
    const g = shell(x, PY, 0.5, 0.64, [at(hole, 0, 0.155), at(hole, 0, -0.155)]);
    for (const dy of [0.155, -0.155]) {
      block(g, 0.35, 0.055, 0.06, mat, 0, dy + 0.028, 0.04);
      for (let i = 0; i < 4; i++) block(g, 0.036, 0.008, 0.05, gold, -0.117 + i * 0.078, dy - 0.003, 0.042);
      for (const sx of [-0.1, 0.1]) block(g, 0.05, 0.012, 0.03, goldSoft, sx, dy - 0.076, 0.05);
    }
    plane(g, 0.3, 0.006, bronze, 0, 0, 0.0885);
  };
  usb(0.02, usb3); usb(0.72, usb2);
  // fine engraving above the ports
  const inkTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const go = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g); t.needsUpdate = true; }; go(); document.fonts && document.fonts.ready.then(go); return t;
  };
  const engrave = tex => new THREE.MeshStandardMaterial({ map: tex, transparent: true, metalness: 0.9, roughness: 0.3, emissive: 0xd9a85a, emissiveMap: tex, emissiveIntensity: 0.62, depthWrite: false });
  const legend = inkTex(1536, 128, g => {
    g.font = '500 44px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e2c480'; if ('letterSpacing' in g) g.letterSpacing = '7px';
    const u = 1536 / 2.1; [[-0.72, 'LAN'], [0.02, 'USB 3'], [0.72, 'USB 2']].forEach(([x, t]) => { const c = (x + 1.05) * u; g.fillText(t, c, 40); g.fillRect(c - 60, 92, 120, 3); });
  });
  plane(end0, 2.1, 0.175, engrave(legend), 0, 1.09, 0.008);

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
  const lipRing = new THREE.Mesh(new THREE.TorusGeometry(throatR + 0.012, 0.0095, 12, 96), gold); lipRing.rotation.x = Math.PI / 2; lipRing.position.y = 0.392; fan.add(lipRing);
  const fanTop = new THREE.Group(); fanTop.rotation.x = -Math.PI / 2; fanTop.position.y = 0.372; fan.add(fanTop);
  for (const x of [-1, 1]) for (const y of [-1, 1]) screwAt(fanTop, x * (S - 0.12), y * (S - 0.12), 0);
  const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.y = 0.235; fan.add(rotor);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.29, 0.28, 64), plastic); rotor.add(hub);
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.007, 10, 72), gold); hubRing.rotation.x = Math.PI / 2; hubRing.position.y = 0.142; rotor.add(hubRing);
  // seven swept, twisted blades
  const bg = new THREE.PlaneGeometry(1, 1, 18, 12), bp = bg.attributes.position;
  for (let k = 0; k < bp.count; k++) {
    const u = bp.getX(k) + 0.5, v = bp.getY(k), r = 0.27 + u * 0.4, a = v * (0.66 + 0.16 * u) + 0.5 * Math.pow(u, 1.5);
    bp.setXYZ(k, Math.cos(a) * r, v * (0.24 - 0.09 * u) + 0.02 * Math.sin((v + 0.5) * Math.PI), -Math.sin(a) * r);
  }
  bg.computeVertexNormals();
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(bg, blade); b.rotation.y = (i / 7) * Math.PI * 2; rotor.add(b); }
  // a gold SS on the hub sticker
  const tl = new THREE.TextureLoader();
  const ss = tl.load('images/brand-ss.png'); ss.colorSpace = THREE.SRGBColorSpace; ss.anisotropy = 8;
  const goldInk = new THREE.MeshStandardMaterial({ map: ss, transparent: true, metalness: 0.95, roughness: 0.22, emissive: 0xc99a4c, emissiveMap: ss, emissiveIntensity: 0.6, depthWrite: false });
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), goldInk); sticker.rotation.x = -Math.PI / 2; sticker.position.y = 0.152; rotor.add(sticker);
  // fan leads disappearing into a slot
  const wire = (dx, col) => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(S - 0.05, 0.25, -S + 0.3 + dx), new THREE.Vector3(S + 0.18, 0.18, -S + 0.32 + dx), new THREE.Vector3(S + 0.34, 0.03, -S + 0.36 + dx), new THREE.Vector3(S + 0.4, -0.005, -S + 0.38 + dx)]);
    fan.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.016, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })));
  };
  wire(0, 0x7d1d18); wire(0.045, 0x141416);

  /* ---------- the gold emblem on the long side ---------- */
  const emb = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), goldInk);
  emb.position.set(-1.05, 0.62, WD / 2 + 0.004); box.add(emb);
  const nameM = engrave(inkTex(1536, 360, c => {
    c.fillStyle = '#ecd092'; c.textBaseline = 'middle'; c.font = 'italic 400 200px "Cormorant Garamond", Georgia, serif'; c.fillText('sricloud', 12, 140);
    c.font = '500 42px Inter, system-ui, sans-serif'; c.fillStyle = 'rgba(226,196,128,.8)'; if ('letterSpacing' in c) c.letterSpacing = '13px';
    c.fillText('RASPBERRY PI 5  ·  1 TB', 18, 296); if ('letterSpacing' in c) c.letterSpacing = '0px';
  }));
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.35), nameM);
  nm.position.set(0.02, 0.6, WD / 2 + 0.004); box.add(nm);
  // a hairline of gold along the foot of the long sides
  for (const z of [-1, 1]) block(box, L - 0.12, 0.011, 0.014, gold, 0, 0.075, z * (WD / 2 + 0.002));
  box.traverse(o => { if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) { o.castShadow = o.material !== blade; o.receiveShadow = o.material !== blade; } });
  box.updateMatrix();
  const inPi = (v) => new THREE.Vector3(...v).applyMatrix4(box.matrix).toArray();
  const dirPi = (v) => new THREE.Vector3(...v).transformDirection(box.matrix).toArray();

  /* ---------- floor glow and contact shadow ---------- */
  const radial = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(201,164,93,.2)'], [0.35, 'rgba(201,164,93,.07)'], [0.7, 'rgba(201,164,93,.014)'], [1, 'rgba(201,164,93,0)']]), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.14; floor.renderOrder = -9; rig.add(floor);

  // plinth: polished black disc, engraved like a watch bezel
  const PR = 2.78;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, 0.13, 160, 1, true), alu); wall.position.y = -0.067; rig.add(wall);
  const discTop = new THREE.Mesh(new THREE.CircleGeometry(PR, 160), new THREE.MeshPhysicalMaterial({ color: 0x060607, metalness: 0.2, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.35, transparent: true, depthWrite: false }));
  discTop.rotation.x = -Math.PI / 2; discTop.renderOrder = -8; discTop.receiveShadow = true; rig.add(discTop);
  for (const [r, y, t] of [[PR, 0, 0.012], [PR, -0.13, 0.007]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 200), gold); q.rotation.x = Math.PI / 2; q.position.y = y; rig.add(q); }
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(PR * 2, PR * 2), engrave(inkTex(2048, 2048, g => {
    g.save(); g.translate(1024, 1024); g.strokeStyle = '#e2c480'; g.lineCap = 'butt';
    for (const [r, w, a] of [[985, 2, .55], [900, 2, .35]]) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 240; i++) { const big = i % 20 === 0, mid = i % 5 === 0; g.globalAlpha = big ? 1 : mid ? .75 : .42; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(0, -975); g.lineTo(0, big ? -915 : mid ? -938 : -955); g.stroke(); g.rotate(Math.PI / 120); }
    g.restore(); g.globalAlpha = 1;
  })));
  dial.rotation.x = -Math.PI / 2; dial.position.y = 0.002; dial.renderOrder = -5; rig.add(dial);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.36, WD * 1.5), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,.8)'], [0.6, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  shadow.rotation.set(-Math.PI / 2, 0, box.rotation.y); shadow.position.y = 0.003; shadow.renderOrder = -4; rig.add(shadow);

  // a true mirror image in the plinth, clipped to the disc and fading with depth
  const uCam = { value: new THREE.Vector3() }, uInv = { value: new THREE.Matrix4() }, seen = new Map();
  const mirrorMat = m => {
    if (seen.has(m)) return seen.get(m);
    const c = m.clone(); c.transparent = true; c.depthWrite = true;
    c.onBeforeCompile = sh => {
      sh.uniforms.uCam = uCam; sh.uniforms.uInv = uInv;
      sh.vertexShader = 'uniform mat4 uInv;varying vec3 vRig;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvRig=(uInv*modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = 'uniform vec3 uCam;varying vec3 vRig;\n' + sh.fragmentShader.replace('void main() {', `void main() {\nvec3 hitP=uCam+(vRig-uCam)*(uCam.y/(uCam.y-vRig.y));if(vRig.y>0.||length(hitP.xz)>${(PR - 0.02).toFixed(3)})discard;`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a*=.34*exp(vRig.y*1.5);');
    };
    c.customProgramCacheKey = () => 'mirror'; seen.set(m, c); return c;
  };
  const mirror = new THREE.Group(); mirror.scale.y = -1; const twin = box.clone(true); mirror.add(twin); rig.add(mirror);
  twin.traverse(o => { if (o.isMesh) { o.material = mirrorMat(o.material); o.castShadow = o.receiveShadow = false; o.renderOrder = o.material.depthTest && engraved(o) ? -6 : -7; } });
  function engraved(o) { return !!(o.material.map && o.material.emissiveMap); }
  const rotor2 = twin.getObjectByName('rotor');

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight(0x3a3a46, 0x0b0906, 0.4));
  const key = new THREE.DirectionalLight(0xfff0d6, 2.1); key.position.set(-3, 8, 5); scene.add(key);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 2, far: 16 });
  const rim = new THREE.DirectionalLight(0xe8cfa0, 1.1); rim.position.set(-5, 3.5, -6); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xe8cfa0, 0.8); rim2.position.set(6, 2, -4); scene.add(rim2);
  const portL = new THREE.DirectionalLight(0xffe6c0, 1.7); portL.position.set(-7, 1.6, 6); scene.add(portL);

  /* ---------- data lines to the apps ---------- */
  const dot = radial([[0, 'rgba(255,240,200,1)'], [0.25, 'rgba(232,196,120,.9)'], [1, 'rgba(232,196,120,0)']]);
  const lineMat = () => new THREE.MeshBasicMaterial({ color: 0xc9a45d, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const P = {
    usb:   [inPi([xE - 0.06, PY - 0.155, 0.02]), dirPi([-1, 0, 0])],
    eth:   [inPi([xE - 0.06, 0.55, -0.72]), dirPi([-1, 0, 0])],
    fan:   [inPi([1.36, H + 0.01, -0.62]), [0, 1, 0]],
    side:  [inPi([1.1, H - 0.47, WD / 2 + 0.01]), dirPi([0, 0, 1])],
    usb2:  [inPi([xE - 0.05, PY - 0.15, 0.72]), dirPi([-1, 0, 0])]
  };
  const LAYOUTS = {
    wide: {
      cam: [0, 5.2, 11.0], look: [0, 0.9, 0],
      immich:    { s: P.eth[0], n: P.eth[1], a: [-3.85, 2.75, 0.4], side: 'l' },
      jellyfin:  { s: P.usb[0], n: P.usb[1], a: [-3.75, 0.25, 1.6], side: 'l' },
      nextcloud: { s: P.fan[0], n: P.fan[1], a: [3.8, 2.9, 0], side: 'r' },
      glances:   { s: P.side[0], n: P.side[1], a: [3.75, 0.35, 1.6], side: 'r' }
    },
    tall: {
      cam: [0, 5.6, 19.5], look: [0, 1.05, 0],
      immich:    { s: P.eth[0], n: P.eth[1], a: [-1.3, 4.0, 0], side: 't' },
      nextcloud: { s: P.fan[0], n: [0, 1, 0], a: [1.3, 4.0, 0], side: 't' },
      jellyfin:  { s: P.usb[0], n: P.usb[1], a: [-1.3, -1.1, 1.8], side: 'b' },
      glances:   { s: P.side[0], n: P.side[1], a: [1.3, -1.1, 1.8], side: 'b' }
    }
  };
  let layout = null, links = [];
  const V = (a) => new THREE.Vector3(...a);
  function buildLinks(name) {
    links.forEach(l => { pi.remove(l.tube, l.plug); l.sparks.forEach(s => pi.remove(s)); pi.remove(l.end); l.tube.geometry.dispose(); });
    links = []; layout = LAYOUTS[name];
    nodes.forEach((el, i) => {
      const L = layout[el.dataset.key]; el.dataset.side = L.side;
      const s = V(L.s), a = V(L.a), n = V(L.n).normalize();
      const c1 = s.clone().add(n.clone().multiplyScalar(name === 'wide' ? 0.9 : 1.1));
      const c2 = new THREE.Vector3(THREE.MathUtils.lerp(a.x, s.x, 0.35), a.y, THREE.MathUtils.lerp(a.z, s.z, 0.35));
      if (name === 'tall') c2.set(a.x, THREE.MathUtils.lerp(a.y, s.y, 0.4), a.z);
      const curve = new THREE.CubicBezierCurve3(s, c1, c2, a);
      const geo = new THREE.TubeGeometry(curve, 160, 0.0095, 8, false);
      const tube = new THREE.Mesh(geo, lineMat()); tube.renderOrder = 2; pi.add(tube);
      const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.038, 0.13, 24), gold); plug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); plug.position.copy(s).addScaledVector(n, 0.05); pi.add(plug);
      const total = geo.index.count; geo.setDrawRange(0, reduce ? total : 0);
      const sparks = [0, 0.33, 0.66].map(o => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffe3a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        sp.scale.setScalar(0.12); sp.userData.o = o; sp.visible = false; sp.renderOrder = 3; pi.add(sp); return sp;
      });
      const end = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xe2c480, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      end.scale.setScalar(0.2); end.position.copy(a); pi.add(end);
      links.push({ el, plug, key: el.dataset.key, curve, tube, total, sparks, end, anchor: a, hover: 0, i });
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
  let acc = 0, cnt = 0, tier = 0, t0 = null, running = true, visible = true, spin = 0;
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
    spin += dt * (reduce ? 0 : 14 * Math.min(1, t / 1.6)); rotor.rotation.y = -spin; rotor2.rotation.y = -spin; ember.color.setRGB(...[0.007, 0.0035, 0.001].map(v => v * (0.75 + 0.35 * Math.sin(t * 1.1))));
    actM.color.setHex(Math.sin(t * 9) + Math.sin(t * 23.7) > 0.9 ? 0xffd88a : 0x6b4a14);

    // lines draw in one after another, then sparks run along them
    rig.updateMatrixWorld(); camera.updateMatrixWorld(); uInv.value.copy(rig.matrixWorld).invert(); uCam.value.copy(camera.position).applyMatrix4(uInv.value);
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
        const k = Math.sin(u * Math.PI); s.scale.setScalar(0.06 + 0.09 * k + 0.07 * l.hover); s.material.opacity = k;
      });
      if (p > 0.92 && !l.el.classList.contains('on')) l.el.classList.add('on');
      // pin each card to the end of its line
      proj.copy(l.anchor).applyMatrix4(pi.matrixWorld).project(camera);
      let px = (proj.x + 1) / 2 * w; const cw = l.cw || (l.cw = l.el.firstElementChild.offsetWidth), sd = l.el.dataset.side, g = 12;
      if (sd === 'l') px = Math.max(px, cw + 14 + g); else if (sd === 'r') px = Math.min(px, w - cw - 14 - g); else px = Math.min(Math.max(px, cw / 2 + g), w - cw / 2 - g);
      l.el.style.transform = `translate3d(${px.toFixed(1)}px,${((1 - proj.y) / 2 * h).toFixed(1)}px,0)`;
    });
    renderer.render(scene, camera);
    // slower devices: soften the resolution first, then drop the reflection
    if (t > 4 && !document.hidden) { acc += dt; if (++cnt === 50) { if (acc / cnt > 0.03 && tier < 2) { tier++; if (tier === 1) { renderer.setPixelRatio(1); resize(); } else mirror.visible = false; } acc = cnt = 0; } }
  }
  requestAnimationFrame(frame);
  stage.classList.add('live');
}

if (stage && canvas) {
  try { init(); } catch (e) { console.warn('sricloud scene:', e); flat(); }
}
