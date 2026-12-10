// 3D phone: studio render, working screen, internals, exploded and x-ray views, drop test.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FRAME_MATERIALS, BACK_MATERIALS, PARTS, inner, screenRect } from './model.js';

function studioEnv(renderer) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x030304);
  const box = (w, h, x, y, z, ry, rx, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); sc.add(m); };
  box(16, 2.4, 0, 9, -1, 0, Math.PI / 2, 0xffffff, 3.0);
  box(3, 11, -9, 4, 0, Math.PI / 2, 0, 0xfff0e0, 2.0);
  box(2, 11, 9, 3, 1, -Math.PI / 2, 0, 0xd6e4ff, 1.6);
  box(12, 1.2, 0, 2.5, -9, 0, 0, 0xffffff, 1.2);
  box(5, 5, 3, 6, 8, Math.PI, -0.5, 0xffe6d0, 1.2);
  box(40, 40, 0, -6, 0, 0, -Math.PI / 2, 0x8a8a90, 0.22);  // soft grey floor bounce
  box(40, 14, 0, 2, -14, 0, 0, 0x5a5a62, 0.25);             // back wall
  box(40, 14, 0, 2, 14, Math.PI, 0, 0x4a4a52, 0.2);         // front wall
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(sc, 0.02).texture; pm.dispose(); return t;
}
function bgTexture() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(256, 230, 10, 256, 280, 400); gr.addColorStop(0, '#2b2b31'); gr.addColorStop(0.5, '#101013'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const rrShape = (w, h, r, cx = 0, cy = 0) => {
  r = Math.max(0.01, Math.min(r, w / 2 - 0.01, h / 2 - 0.01)); const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};
// smoother corners (continuous curvature look) using bezier "squircle" corners
const sqShape = (w, h, r, cx = 0, cy = 0) => {
  r = Math.max(0.01, Math.min(r, w / 2 - 0.01, h / 2 - 0.01)); const k = 0.18 * r; const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2, R = r * 1.28;
  const rr = Math.min(R, w / 2, h / 2);
  s.moveTo(x + rr, y); s.lineTo(x + w - rr, y); s.bezierCurveTo(x + w - k, y, x + w, y + k, x + w, y + rr); s.lineTo(x + w, y + h - rr); s.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h); s.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - rr); s.lineTo(x, y + rr); s.bezierCurveTo(x, y + k, x + k, y, x + rr, y); return s;
};
function shapeUV(geo) { // map shape UVs to 0..1 over its bounding box
  geo.computeBoundingBox(); const b = geo.boundingBox, uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - b.min.x) / (b.max.x - b.min.x), (pos.getY(i) - b.min.y) / (b.max.y - b.min.y));
  uv.needsUpdate = true; return geo;
}
// hollow frame: a rounded side profile swept around the outline
function frameGeometry(w, h, r, T, e, wall) {
  const pts = sqShape(w, h, r).getSpacedPoints(260); pts.pop();
  if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
  const N = pts.length, prof = [];
  prof.push([-wall, -T / 2]);
  const seg = 8;
  for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + (i / seg) * Math.PI / 2; prof.push([-e + Math.cos(a) * e, -T / 2 + e + Math.sin(a) * e]); }
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI / 2; prof.push([-e + Math.cos(a) * e, T / 2 - e + Math.sin(a) * e]); }
  prof.push([-wall, T / 2]);
  const P = prof.length, pos = [], idx = [];
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N], c = pts[i];
    let nx = b.y - a.y, ny = -(b.x - a.x); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    for (const [o, z] of prof) pos.push(c.x + nx * o, c.y + ny * o, z);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < P; j++) {
    const a = i * P + j, b = ((i + 1) % N) * P + j, c2 = ((i + 1) % N) * P + (j + 1) % P, d = i * P + (j + 1) % P;
    idx.push(a, b, d, b, c2, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export class PhoneView {
  constructor(el, os) {
    this.el = el; this.os = os;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 1.75)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(r.domElement);
    this.scene = new THREE.Scene(); this.scene.background = bgTexture(); this.scene.environment = studioEnv(r); this.scene.environmentIntensity = 1;
    this.camera = new THREE.PerspectiveCamera(26, 1, 40, 4000);
    this.controls = new OrbitControls(this.camera, r.domElement); Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, minDistance: 80, maxDistance: 1400 });
    const key = new THREE.DirectionalLight(0xfff4e8, 1.4); key.position.set(-200, 400, 300); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 10, far: 1500 }); key.shadow.bias = -0.0005; this.scene.add(key);
    this.scene.add(new THREE.HemisphereLight(0xe8eeff, 0x0a0806, 0.35));
    const rim = new THREE.DirectionalLight(0x9fbaff, 0.7); rim.position.set(300, 120, -300); this.scene.add(rim);
    // floor catches a soft shadow
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.45 }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -110; this.floor.receiveShadow = true; this.scene.add(this.floor);
    this.stage = new THREE.Group(); this.scene.add(this.stage);   // tilt/pose
    this.phone = new THREE.Group(); this.stage.add(this.phone);
    this.composer = new EffectComposer(r); this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.28, 0.5, 0.9)); this.composer.addPass(new OutputPass());
    this.tc = new TransformControls(this.camera, r.domElement); this.tc.setSize(0.8);
    this.tc.addEventListener('dragging-changed', e => { this.controls.enabled = !e.value; if (!e.value && this.onPartMoved) this.onPartMoved(); });
    this.tc.addEventListener('objectChange', () => this.syncPartFromMesh());
    this.scene.add(this.tc.getHelper ? this.tc.getHelper() : this.tc);
    this.mode = 'outside'; this.explode = 0; this.explodeTarget = 0; this.xray = 0; this.xrayTarget = 0; this.sel = null; this.partMeshes = new Map();
    this.screenTex = new THREE.CanvasTexture(os.cv); this.screenTex.colorSpace = THREE.SRGBColorSpace; this.screenTex.anisotropy = 8;
    this.resize(); new ResizeObserver(() => this.resize()).observe(el);
    this.setPose('hero', true);
  }
  resize() { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.renderer.setSize(w, h); this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  setPose(which, instant) {
    const p = this.p, H = p ? p.h : 150;
    const dist = H * (this.camera.aspect < 1 ? 5.2 : 3.6) * (this.zoomK || 1);
    const poses = { hero: [new THREE.Vector3(dist * 0.18, H * 0.32, dist * 0.98), new THREE.Euler(-0.12, 0.62, 0.1)], front: [new THREE.Vector3(0, 0, dist), new THREE.Euler(0, 0, 0)], back: [new THREE.Vector3(dist * 0.12, H * 0.18, dist), new THREE.Euler(-0.08, Math.PI - 0.35, -0.04)], side: [new THREE.Vector3(dist * 0.05, H * 0.3, dist * 1.2), new THREE.Euler(-0.32, -0.72, -0.05)] };
    const [pos, rot] = poses[which] || poses.hero;
    this.poseT = { pos, rot: new THREE.Quaternion().setFromEuler(rot), t: instant ? 1 : 0, fromPos: this.camera.position.clone(), fromRot: this.stage.quaternion.clone() };
    this.poseT.target = new THREE.Vector3(0, (this.targetK || 0) * H, 0); pos.y += (this.targetK || 0) * H;
    if (instant) { this.camera.position.copy(pos); this.stage.quaternion.copy(this.poseT.rot); this.controls.target.copy(this.poseT.target); this.controls.update(); }
  }

  // ---------- build the phone from the design ----------
  build(p) {
    this.p = p; const keepSel = this.sel && this.sel.id;
    this.tc.detach();
    this.phone.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.phone.clear(); this.partMeshes.clear();
    const F = FRAME_MATERIALS[p.frame], B = BACK_MATERIALS[p.back], T = p.t, e = Math.min(p.edge, T / 2 - 0.3, p.r - 0.2);
    const frameMat = new THREE.MeshPhysicalMaterial({ color: p.frameColor, metalness: F.metal, roughness: F.rough, clearcoat: F.metal ? 0.2 : 0.6, clearcoatRoughness: 0.2, transparent: true });
    // frame: hollow ring with rounded edges
    const I = inner(p), wall = (p.w - I.w) / 2;
    const fg = frameGeometry(p.w, p.h, p.r, T, Math.max(0.05, e), wall);
    this.frame = new THREE.Mesh(fg, frameMat); this.frame.castShadow = true; this.phone.add(this.frame);
    // antenna lines
    if (p.antennaLines && F.metal) {
      const am = new THREE.MeshPhysicalMaterial({ color: 0x2a2a2e, roughness: 0.6 });
      for (const sy of [1, -1]) for (const sx of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, T * 0.86), am); b.position.set(sx * (p.w / 2 - 0.15), sy * (p.h / 2 - Math.max(14, p.r + 4)), 0); this.phone.add(b); }
      for (const sy of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, T * 0.86), am); b.position.set(p.w * 0.22, sy * (p.h / 2 - 0.15), 0); this.phone.add(b); }
    }
    // front: black glass, live screen, glossy coat
    this.front = new THREE.Group(); this.phone.add(this.front);
    const glassShape = sqShape(p.w - e * 1.3, p.h - e * 1.3, Math.max(0.3, p.r - e * 0.65));
    const fgl = new THREE.Mesh(new THREE.ExtrudeGeometry(glassShape, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3, curveSegments: 40 }), new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true }));
    fgl.position.z = T / 2 - 0.69; this.front.add(fgl);
    const S = screenRect(p);
    const sg = shapeUV(new THREE.ShapeGeometry(sqShape(S.w, S.h, S.r), 32));
    this.os.setSize(S.w, S.h);
    this.screen = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: this.screenTex, toneMapped: false, transparent: true }));
    this.screen.position.z = T / 2 + 0.04; this.screen.name = 'screen'; this.front.add(this.screen);
    const coat = new THREE.Mesh(new THREE.ShapeGeometry(glassShape, 40), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 1.4 }));
    coat.position.z = T / 2 + 0.09; this.front.add(coat);
    // back panel + camera module
    this.back = new THREE.Group(); this.phone.add(this.back);
    const backMat = new THREE.MeshPhysicalMaterial({ color: p.backColor, roughness: B.rough, metalness: B.metal || 0, clearcoat: B.clearcoat, clearcoatRoughness: 0.08, transparent: true, sheen: p.back === 'leather' ? 0.6 : 0 });
    if (p.back === 'leather') backMat.roughnessMap = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    this.backMat = backMat;
    const bp = new THREE.Mesh(new THREE.ExtrudeGeometry(glassShape, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3, curveSegments: 40 }), backMat);
    bp.position.z = -T / 2 + 0.07; bp.castShadow = true; this.back.add(bp);
    this.backCrack = new THREE.Mesh(new THREE.ShapeGeometry(glassShape, 30), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    this.backCrack.position.z = -T / 2 - 0.02; this.backCrack.rotation.y = Math.PI; this.back.add(this.backCrack);
    const M = p.module, bz = -T / 2;
    const modMat = new THREE.MeshPhysicalMaterial({ color: M.color, roughness: Math.min(0.4, B.rough), metalness: B.metal ? 0.9 : 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
    if (M.shape !== 'none') {
      const mw = M.full ? p.w - e * 1.4 : M.w, mx = M.full ? 0 : M.x;
      const shp = M.shape === 'circle' ? (() => { const s = new THREE.Shape(); s.absarc(mx, M.y, M.w / 2, 0, Math.PI * 2, false); return s; })() : sqShape(mw, M.h, M.shape === 'bar' ? M.h / 2 : M.r, mx, M.y);
      const mg = new THREE.ExtrudeGeometry(shp, { depth: Math.max(0.05, M.bump - 0.4), bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 5, curveSegments: 40 });
      const mm = new THREE.Mesh(mg, modMat); mm.rotation.y = Math.PI; mm.scale.x = -1; mm.position.z = bz - 0.02; mm.castShadow = true; this.back.add(mm);
    }
    const lensTop = bz - (M.shape !== 'none' ? M.bump : 0);
    const ringMat = new THREE.MeshPhysicalMaterial({ color: M.shape === 'none' ? p.frameColor : M.color, metalness: 1, roughness: 0.18 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x07080c, roughness: 0.02, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [220, 680] });
    const eleMat = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.1, metalness: 0.5, iridescence: 0.8, iridescenceThicknessRange: [300, 800] });
    for (const L of p.lenses) {
      const rad = L.d / 2, hgt = 1.4 + (M.shape === 'none' ? 0.6 : 0);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hgt, 48), ringMat); ring.rotation.x = Math.PI / 2; ring.position.set(L.x, L.y, lensTop - hgt / 2 + 0.4); ring.castShadow = true; this.back.add(ring);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.82, rad * 0.82, 0.3, 48), glassMat); gl.rotation.x = Math.PI / 2; gl.position.set(L.x, L.y, lensTop - hgt + 0.3); this.back.add(gl);
      const el = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.42, rad * 0.42, 0.3, 40), eleMat); el.rotation.x = Math.PI / 2; el.position.set(L.x, L.y, lensTop - hgt + 0.2); this.back.add(el);
      if (/peri/i.test(L.type)) { const sq = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.9, rad * 0.9, 0.2), eleMat); sq.position.set(L.x, L.y, lensTop - hgt + 0.15); this.back.add(sq); }
    }
    if (p.flash) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.6, 32), new THREE.MeshPhysicalMaterial({ color: 0xf4ecd0, roughness: 0.3, emissive: 0x332a10 })); fl.rotation.x = Math.PI / 2; fl.position.set(p.flash.x, p.flash.y, lensTop - 0.1); this.back.add(fl); }
    // buttons
    this.buttonMeshes = [];
    for (const b of p.buttons) {
      const bm = new THREE.Mesh(new RoundedBoxGeometry(1.5, b.len, T * 0.42, 3, 0.6), new THREE.MeshPhysicalMaterial({ color: p.frameColor, metalness: F.metal, roughness: F.rough * 0.8 }));
      bm.position.set((b.side === 'left' ? -1 : 1) * (p.w / 2 + 0.25), b.y, 0); bm.userData.button = b; bm.castShadow = true; this.phone.add(bm); this.buttonMeshes.push(bm);
    }
    // port + speaker holes
    const dark = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.6 });
    if (p.port.show) { const pm = new THREE.Mesh(new RoundedBoxGeometry(p.port.w, 3.2, Math.min(3.2, T * 0.42), 3, 1.2), dark); pm.position.set(p.port.x, -p.h / 2 + 0.6, 0); this.phone.add(pm); }
    for (let i = 0; i < p.speakerHoles; i++) for (const side of [1, -1]) { const hm = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2, 12), dark); hm.position.set(side * (p.port.w / 2 + 3 + i * 1.9), -p.h / 2 + 0.6, 0); this.phone.add(hm); }
    // internals
    this.internals = new THREE.Group(); this.phone.add(this.internals);
    for (const q of p.parts) this.addPartMesh(q);
    this.applyMode(true);
    if (keepSel) { const q = p.parts.find(x => x.id === keepSel); if (q) this.select(q); }
    this.floor.position.y = -p.h * 0.72;
  }
  partTexture(q) {
    const t = q.type, W = 256, H = Math.max(32, Math.round(256 * q.h / Math.max(q.w, 0.1)));
    if (t === 'battery') return canvasTex(512, Math.max(64, Math.round(512 * q.h / q.w)), (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d9dbdf'); gr.addColorStop(1, '#a9adb3'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1f'; g.font = `600 ${Math.min(h * 0.12, 40)}px Inter, Arial`; g.textAlign = 'center'; g.fillText('Li-ion battery', w / 2, h * 0.45); g.font = `500 ${Math.min(h * 0.08, 28)}px Inter, Arial`; g.fillText(q.label || '', w / 2, h * 0.58); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); });
    if (t === 'board') return canvasTex(512, Math.max(64, Math.round(512 * q.h / q.w)), (g, w, h) => { g.fillStyle = '#123224'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,170,90,0.55)'; g.lineWidth = 1.5; for (let i = 0; i < 220; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let s = 0; s < 4; s++) { if (s % 2) x += (Math.random() - 0.5) * 120; else y += (Math.random() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 260; i++) { g.fillStyle = Math.random() > 0.5 ? '#c9b37a' : '#1a1a1a'; g.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 8, 3 + Math.random() * 5); } for (let i = 0; i < 5; i++) { const x = Math.random() * w * 0.8, y = Math.random() * h * 0.8, cw = w * (0.12 + Math.random() * 0.15), ch = h * (0.12 + Math.random() * 0.2); const gr = g.createLinearGradient(x, y, x + cw, y + ch); gr.addColorStop(0, '#d8dade'); gr.addColorStop(1, '#9ea2a8'); g.fillStyle = gr; g.fillRect(x, y, cw, ch); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 6; k < cw; k += 10) for (let j = 6; j < ch; j += 10) g.fillRect(x + k, y + j, 3, 3); } });
    if (t === 'soc' || t === 'storage' || t === 'modem') return canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2c2c33'); gr.addColorStop(1, '#141418'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#c9ccd2'; g.font = '600 30px Inter, Arial'; g.textAlign = 'center'; g.fillText(t === 'soc' ? (q.label || 'SoC') : t === 'storage' ? 'NAND' : '5G', w / 2, h / 2 + 10); g.strokeStyle = '#555'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28); });
    if (t === 'coil') return canvasTex(512, 512, (g, w) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, w); g.strokeStyle = '#c9773a'; g.lineWidth = 5; for (let r = 40; r < w / 2 - 6; r += 9) { g.beginPath(); g.arc(w / 2, w / 2, r, 0, 7); g.stroke(); } });
    if (t === 'vapor') return canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#e0a070'); gr.addColorStop(1, '#a8673a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    if (t === 'speaker' || t === 'earpiece') return canvasTex(256, Math.max(32, H), (g, w, h) => { g.fillStyle = '#26262b'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let y = 6; y < h; y += 8) for (let x = 6; x < w; x += 8) g.fillRect(x, y, 4, 4); });
    if (t === 'fan') return canvasTex(256, 256, (g, w) => { g.fillStyle = '#1a1a1e'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); for (let i = 0; i < 11; i++) { g.rotate(Math.PI * 2 / 11); g.fillStyle = '#3a3a40'; g.beginPath(); g.ellipse(50, 0, 50, 12, 0.4, 0, 7); g.fill(); } });
    return null;
  }
  addPartMesh(q) {
    const info = PARTS[q.type] || PARTS.sensor;
    const map = this.partTexture(q);
    const mat = new THREE.MeshPhysicalMaterial({ color: map ? 0xffffff : info.color, map, roughness: q.type === 'taptic' || q.type === 'usbc' || q.type === 'sim' ? 0.25 : 0.5, metalness: ['taptic', 'usbc', 'sim', 'vapor', 'battery'].includes(q.type) ? 0.8 : 0.15, transparent: true });
    let geo;
    if (q.type === 'coil' || q.type === 'fan') { geo = new THREE.CylinderGeometry(Math.min(q.w, q.h) / 2, Math.min(q.w, q.h) / 2, q.d, 48); geo.rotateX(Math.PI / 2); }
    else geo = new RoundedBoxGeometry(Math.max(0.2, q.w), Math.max(0.2, q.h), Math.max(0.1, q.d), 2, Math.min(0.5, q.d / 2.2, q.w / 3, q.h / 3));
    const m = new THREE.Mesh(geo, mat); m.position.set(q.x, q.y, q.z); m.castShadow = true; m.userData.part = q;
    if (q.type === 'camera' || q.type === 'frontcam') { // lens on the module
      const lr = Math.min(q.w, q.h) * 0.36; const lens = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr, 0.4, 32), new THREE.MeshPhysicalMaterial({ color: 0x000, roughness: 0.05, metalness: 0.5, iridescence: 1 }));
      lens.rotation.x = Math.PI / 2; lens.position.z = (q.type === 'camera' ? -1 : 1) * (q.d / 2 + 0.1); m.add(lens);
    }
    this.internals.add(m); this.partMeshes.set(q.id, m);
    return m;
  }
  refreshPart(q) { const m = this.partMeshes.get(q.id); if (m) { this.internals.remove(m); m.geometry.dispose(); } const n = this.addPartMesh(q); if (this.sel && this.sel.id === q.id) this.tc.attach(n); this.applyMode(true); }

  setMode(m) { this.mode = m; this.explodeTarget = m === 'exploded' ? 1 : 0; this.xrayTarget = m === 'xray' ? 1 : 0; this.applyMode(); if (m === 'inside') this.setPose('back'); if (m === 'outside') this.setPose('hero'); if (m === 'exploded') this.setPose('side'); if (m !== 'inside' && m !== 'xray' && m !== 'exploded') this.select(null); }
  applyMode() {
    if (!this.frame) return;
    const m = this.mode, e = this.explode, x = this.xray, T = this.p.t;
    const showInside = m === 'inside' || m === 'xray' || m === 'exploded';
    this.internals.visible = showInside || e > 0.01;
    this.back.visible = m !== 'inside';
    this.back.position.z = -e * T * 7;
    this.front.position.z = e * T * 7;
    // spread internal layers in exploded view
    for (const [, mesh] of this.partMeshes) { const q = mesh.userData.part; const rank = q.z / Math.max(1, T) + (q.type === 'board' || q.type === 'soc' || q.type === 'storage' || q.type === 'modem' ? 0.35 : q.type === 'coil' ? -0.6 : q.type === 'vapor' ? 0.3 : 0); mesh.position.z = q.z + e * rank * T * 8; }
    const op = 1 - x * 0.82;
    this.frame.material.opacity = m === 'inside' ? 1 : op; this.frame.material.depthWrite = op > 0.95;
    this.backMat.opacity = op; this.backMat.depthWrite = op > 0.95;
    this.front.children[0].material.opacity = Math.max(0.15, op);
  }

  select(q) {
    this.sel = q;
    if (!q) { this.tc.detach(); this.partMeshes.forEach(m => { m.material.emissive && m.material.emissive.setHex(0); }); return; }
    const m = this.partMeshes.get(q.id); if (!m) return;
    this.partMeshes.forEach(mm => mm.material.emissive.setHex(0)); m.material.emissive.setHex(0x3a2412);
    this.tc.attach(m);
  }
  syncPartFromMesh() {
    const m = this.tc.object; if (!m) return; const q = m.userData.part; if (!q) return;
    const e = this.explode, T = this.p.t, rank = q.z / Math.max(1, T) + (q.type === 'board' || q.type === 'soc' || q.type === 'storage' || q.type === 'modem' ? 0.35 : q.type === 'coil' ? -0.6 : q.type === 'vapor' ? 0.3 : 0);
    q.x = +m.position.x.toFixed(2); q.y = +m.position.y.toFixed(2); q.z = +(m.position.z - e * rank * T * 8).toFixed(2); q.locked = true;
    this.onPartChanging && this.onPartChanging(q);
  }

  ray(cx, cy) { const r = this.renderer.domElement.getBoundingClientRect(); const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera); return rc; }
  hitScreen(cx, cy) { if (!this.screen || !this.front.visible) return null; const h = this.ray(cx, cy).intersectObject(this.screen, false)[0]; if (!h) return null; const all = this.ray(cx, cy).intersectObjects([this.screen, ...this.internals.children.filter(() => this.internals.visible), this.back], true); return all[0] && all[0].object === this.screen ? h.uv : null; }
  hitPart(cx, cy) { if (!this.internals.visible) return null; const h = this.ray(cx, cy).intersectObjects(this.internals.children, true)[0]; if (!h) return null; let o = h.object; while (o && !o.userData.part) o = o.parent; return o ? o.userData.part : null; }
  hitButton(cx, cy) { const h = this.ray(cx, cy).intersectObjects(this.buttonMeshes, false)[0]; return h ? h.object : null; }
  pressButton(mesh) { mesh.userData.press = 1; }

  // ---------- drop test ----------
  drop(score, done) { this.dropAnim = { t: 0, score, done, spin: (Math.random() - 0.5) * 2, broke: Math.random() > score, side: Math.random() > 0.5 ? 'screen' : 'back' }; this.setPose('hero'); }

  update(dt) {
    // OS screen
    if (this.os.draw(this.p && this.p.wear.screenCrack)) this.screenTex.needsUpdate = true;
    const p = this.p; if (!p) return;
    this.screen.material.color.setScalar(this.os.on ? 0.35 + p.screen.brightness * 0.75 : 1);
    if (Math.abs(this.explode - this.explodeTarget) > 0.001 || Math.abs(this.xray - this.xrayTarget) > 0.001) {
      this.explode += (this.explodeTarget - this.explode) * Math.min(1, dt * 5); this.xray += (this.xrayTarget - this.xray) * Math.min(1, dt * 6); this.applyMode();
    }
    for (const b of this.buttonMeshes) if (b.userData.press) { b.userData.press = Math.max(0, b.userData.press - dt * 5); b.position.x = (b.userData.button.side === 'left' ? -1 : 1) * (p.w / 2 + 0.25 - 0.6 * Math.sin(b.userData.press * Math.PI)); }
    if (this.poseT && this.poseT.t < 1) {
      this.poseT.t = Math.min(1, this.poseT.t + dt * 2.2); const k = 1 - Math.pow(1 - this.poseT.t, 3);
      this.camera.position.lerpVectors(this.poseT.fromPos, this.poseT.pos, k); this.stage.quaternion.slerpQuaternions(this.poseT.fromRot, this.poseT.rot, k); this.controls.target.lerp(this.poseT.target, k);
    }
    if (this.dropAnim) {
      const d = this.dropAnim; d.t += dt; const fall = Math.min(1, d.t / 0.55), y0 = p.h * 1.6, floorY = this.floor.position.y + p.w * 0.1;
      if (d.t < 0.55) { this.phone.position.y = y0 - (y0 - floorY) * fall * fall; this.phone.rotation.x = d.spin * fall * 2.5; this.phone.rotation.z = d.spin * fall; }
      else if (d.t < 1.1) { const b = (d.t - 0.55) / 0.55; this.phone.position.y = floorY + Math.sin(b * Math.PI) * p.h * 0.12 * (1 - b); if (!d.hit) { d.hit = true; if (d.broke) { if (d.side === 'screen') p.wear.screenCrack = Math.min(1, p.wear.screenCrack + 0.7); else this.crackBack(); this.os.dirty = true; } } }
      else if (d.t < 1.9) { const b = (d.t - 1.1) / 0.8, k = b * b * (3 - 2 * b); this.phone.position.y = floorY * (1 - k); this.phone.rotation.x *= (1 - k); this.phone.rotation.z *= (1 - k); }
      else { this.phone.position.set(0, 0, 0); this.phone.rotation.set(0, 0, 0); const r = this.dropAnim; this.dropAnim = null; r.done(r); }
    }
    this.controls.update();
  }
  crackBack() {
    const p = this.p; p.wear.backCrack = 1;
    this.backCrack.material.map = canvasTex(512, Math.round(512 * p.h / p.w), (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; const cx = w * 0.3, cy = h * 0.8; for (let i = 0; i < 22; i++) { let a = Math.random() * 6.28, x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 9; s++) { a += (Math.random() - 0.5) * 0.6; x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y); } g.stroke(); } });
    this.backCrack.material.opacity = 1; this.backCrack.material.needsUpdate = true;
  }
  clearDamage() { if (!this.p) return; this.p.wear.screenCrack = 0; this.p.wear.backCrack = 0; this.backCrack.material.opacity = 0; this.os.dirty = true; }
  render() { this.composer.render(); }
}
