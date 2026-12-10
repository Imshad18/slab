// Phone design model: outside shape, screen, cameras, buttons, internals, and the maths behind specs.
// All sizes in millimetres. Origin = centre of the phone. +x right, +y up (toward the top edge), +z out of the screen.

export const FRAME_MATERIALS = {
  aluminium: { label: 'Aluminium', density: 2.7, conduct: 1.0, rf: 'metal', color: '#c9ccd2', metal: 1, rough: 0.32 },
  titanium:  { label: 'Titanium', density: 4.5, conduct: 0.7, rf: 'metal', color: '#9a9a96', metal: 1, rough: 0.42 },
  steel:     { label: 'Stainless steel', density: 7.9, conduct: 0.6, rf: 'metal', color: '#e6e6ea', metal: 1, rough: 0.12 },
  plastic:   { label: 'Plastic', density: 1.2, conduct: 0.35, rf: 'clear', color: '#2a2a2e', metal: 0, rough: 0.5 },
  ceramic:   { label: 'Ceramic', density: 3.9, conduct: 0.45, rf: 'clear', color: '#f2f0ea', metal: 0, rough: 0.15 },
};
export const BACK_MATERIALS = {
  glass:     { label: 'Glossy glass', density: 2.5, rough: 0.05, clearcoat: 1, strength: 0.55 },
  matte:     { label: 'Matte glass', density: 2.5, rough: 0.55, clearcoat: 0.3, strength: 0.6 },
  ceramic:   { label: 'Ceramic', density: 3.9, rough: 0.12, clearcoat: 1, strength: 0.75 },
  aluminium: { label: 'Aluminium (unibody)', density: 2.7, rough: 0.38, clearcoat: 0, strength: 0.95, metal: 0.55 },
  leather:   { label: 'Vegan leather', density: 1.1, rough: 0.85, clearcoat: 0, strength: 1 },
  plastic:   { label: 'Plastic', density: 1.2, rough: 0.45, clearcoat: 0.2, strength: 0.9 },
};
export const GLASS = { gorilla: { label: 'Standard toughened glass', strength: 0.55 }, ceramic: { label: 'Ceramic-crystal glass', strength: 0.75 }, sapphire: { label: 'Sapphire', strength: 0.85 } };
export const CHIPS = {
  a20pro: { label: 'A20 Pro class (2 nm)', tdp: 9, score: 4200, multi: 11200, npu: 1 },
  flagship: { label: 'Snapdragon 8 Elite class', tdp: 10, score: 3300, multi: 10500, npu: 0.9 },
  tensor: { label: 'Tensor G-class', tdp: 7, score: 2500, multi: 7200, npu: 1 },
  mid: { label: 'Mid-range (4 nm)', tdp: 5, score: 1500, multi: 4600, npu: 0.5 },
  budget: { label: 'Budget (6 nm)', tdp: 3.5, score: 900, multi: 2700, npu: 0.2 },
};
export const BATTERY_CHEM = { liion: { label: 'Li-ion', whPerCc: 0.72, gPerWh: 4.3 }, sic: { label: 'Silicon-carbon', whPerCc: 0.88, gPerWh: 3.6 } };

// Part catalogue: what you can add inside the phone
export const PARTS = {
  board:   { label: 'Logic board', color: '#1d3b2c', d: 1.6, density: 2.2 },
  soc:     { label: 'Chip (SoC + RAM)', color: '#2a2a30', d: 1.1, density: 2.4 },
  storage: { label: 'Storage chip', color: '#2d2d33', d: 1.0, density: 2.4 },
  modem:   { label: '5G modem', color: '#2d2d33', d: 0.9, density: 2.4 },
  battery: { label: 'Battery', color: '#cfd2d6', d: 5, density: 0 },
  camera:  { label: 'Rear camera module', color: '#26262b', d: 6, density: 2.6 },
  frontcam:{ label: 'Front camera', color: '#26262b', d: 3.2, density: 2.6 },
  faceid:  { label: '3D face sensor', color: '#26262b', d: 3, density: 2.6 },
  speaker: { label: 'Speaker', color: '#3a3a40', d: 3.5, density: 2.0 },
  earpiece:{ label: 'Earpiece speaker', color: '#3a3a40', d: 2.2, density: 2.0 },
  taptic:  { label: 'Vibration motor', color: '#9a9ca2', d: 3.2, density: 5.0 },
  usbc:    { label: 'USB-C port', color: '#b8bac0', d: 3.4, density: 4.0 },
  coil:    { label: 'Wireless charging coil', color: '#c07a3e', d: 0.6, density: 3.0 },
  vapor:   { label: 'Vapor chamber', color: '#c88a55', d: 0.4, density: 6.0 },
  sim:     { label: 'SIM tray', color: '#c8cad0', d: 1.2, density: 4.0 },
  fan:     { label: 'Cooling fan', color: '#2a2a2e', d: 4, density: 1.4 },
  flash:   { label: 'Flash LED', color: '#e8e2c8', d: 1.2, density: 2.0 },
  sensor:  { label: 'Sensor (custom)', color: '#3a3a40', d: 1.5, density: 2.0 },
};

let pid = 1;
export const newId = () => 'p' + (pid++) + Math.random().toString(36).slice(2, 5);

// ---------- presets ----------
const base = () => ({
  name: 'Slab One', w: 72, h: 150, t: 8.2, r: 10, edge: 1.4, frame: 'aluminium', frameColor: '#bfc3c9',
  back: 'matte', backColor: '#2b2d33', glass: 'ceramic', antennaLines: true,
  screen: { bezel: 1.6, radius: 9.5, cutout: 'island', res: [1206, 2622], hz: 120, brightness: 0.8, aod: true, wallpaper: 'aurora' },
  module: { shape: 'rect', x: -17, y: 52, w: 32, h: 34, r: 8, bump: 2.2, color: '#2b2d33', full: false },
  lenses: [
    { type: 'Main', mp: 48, sensor: 1.28, x: -25, y: 60, d: 12 },
    { type: 'Ultra wide', mp: 48, sensor: 2.5, x: -9, y: 60, d: 11 },
    { type: 'Telephoto', mp: 12, sensor: 3.6, x: -25, y: 44, d: 11 },
  ],
  flash: { x: -9, y: 44 },
  buttons: [
    { name: 'Power', side: 'right', y: 22, len: 18 },
    { name: 'Volume up', side: 'left', y: 30, len: 11 },
    { name: 'Volume down', side: 'left', y: 16, len: 11 },
    { name: 'Camera button', side: 'right', y: -22, len: 14 },
  ],
  port: { show: true, x: 0, w: 9 },
  speakerHoles: 6, chip: 'a20pro', ram: 12, storage: 256, chem: 'sic',
  parts: [], auto: true, wear: { screenCrack: 0, backCrack: 0 },
});

export const PRESETS = [
  () => base(),
  () => ({ ...base(), name: 'iPhone 18 Pro (approx.)', w: 71.9, h: 150, t: 8.75, r: 11, edge: 1.2, frame: 'aluminium', frameColor: '#c9c3bb', back: 'aluminium', backColor: '#c9c3bb', chem: 'liion',
    module: { shape: 'rect', x: 0, y: 55, w: 71.9, h: 34, r: 10, bump: 2.6, color: '#c3bdb4', full: true },
    lenses: [{ type: 'Main', mp: 48, sensor: 1.28, x: -25, y: 62, d: 13 }, { type: 'Ultra wide', mp: 48, sensor: 2.5, x: -9, y: 54, d: 12 }, { type: 'Telephoto', mp: 48, sensor: 2.5, x: -25, y: 46, d: 12 }],
    flash: { x: 6, y: 62 }, screen: { ...base().screen, cutout: 'island', res: [1206, 2622] } }),
  () => ({ ...base(), name: 'Galaxy S26 Ultra (approx.)', w: 78.1, h: 163.6, t: 7.9, r: 3.5, edge: 0.7, frame: 'titanium', frameColor: '#7f8287', back: 'glass', backColor: '#2a2c32', chip: 'flagship', ram: 12, chem: 'liion',
    module: { shape: 'none', x: -26, y: 55, w: 18, h: 60, r: 8, bump: 1.6, color: '#2a2c32', full: false },
    lenses: [{ type: 'Main', mp: 200, sensor: 1.3, x: -26, y: 67, d: 13 }, { type: 'Ultra wide', mp: 50, sensor: 2.5, x: -26, y: 52, d: 12 }, { type: 'Telephoto 3x', mp: 10, sensor: 3.5, x: -26, y: 37, d: 11 }, { type: 'Periscope 5x', mp: 50, sensor: 2.5, x: -12, y: 67, d: 11 }],
    flash: { x: -12, y: 55 }, buttons: [{ name: 'Volume', side: 'right', y: 38, len: 22 }, { name: 'Power', side: 'right', y: 14, len: 12 }],
    screen: { ...base().screen, bezel: 1.4, radius: 3, cutout: 'hole', res: [1440, 3120] } }),
  () => ({ ...base(), name: 'Pixel 11 Pro XL (approx.)', w: 76.5, h: 162.7, t: 8.5, r: 12, edge: 2.2, frame: 'aluminium', frameColor: '#d4d0c8', back: 'matte', backColor: '#e9e5dc', chip: 'tensor', ram: 16,
    module: { shape: 'bar', x: 0, y: 58, w: 70, h: 20, r: 10, bump: 3.2, color: '#d4d0c8', full: false },
    lenses: [{ type: 'Main', mp: 50, sensor: 1.31, x: -21, y: 58, d: 12 }, { type: 'Ultra wide', mp: 48, sensor: 2.5, x: -7, y: 58, d: 11 }, { type: 'Periscope 5x', mp: 48, sensor: 2.5, x: 9, y: 58, d: 12 }],
    flash: { x: 24, y: 58 }, screen: { ...base().screen, bezel: 1.8, radius: 11, cutout: 'hole', res: [1344, 2992] } }),
  () => ({ ...base(), name: 'Galaxy S26 (approx.)', w: 71.7, h: 149.6, t: 7.2, r: 9, edge: 0.8, frame: 'aluminium', frameColor: '#a8b6c8', back: 'glass', backColor: '#9fb2c9', chip: 'flagship', chem: 'liion',
    module: { shape: 'none', x: -24, y: 50, w: 16, h: 44, r: 8, bump: 1.4, color: '#9fb2c9', full: false },
    lenses: [{ type: 'Main', mp: 50, sensor: 1.56, x: -24, y: 62, d: 11 }, { type: 'Ultra wide', mp: 12, sensor: 3, x: -24, y: 49, d: 10 }, { type: 'Telephoto 3x', mp: 10, sensor: 3.9, x: -24, y: 36, d: 10 }],
    flash: { x: -12, y: 62 }, buttons: [{ name: 'Volume', side: 'right', y: 36, len: 20 }, { name: 'Power', side: 'right', y: 14, len: 11 }],
    screen: { ...base().screen, bezel: 1.5, radius: 8, cutout: 'hole', res: [1080, 2340] } }),
  () => ({ ...base(), name: 'Pocket Mini', w: 62, h: 124, t: 9.6, r: 14, edge: 3.5, frame: 'plastic', frameColor: '#ff7a59', back: 'plastic', backColor: '#ff7a59', chip: 'mid', ram: 8, storage: 128, chem: 'liion',
    module: { shape: 'circle', x: 0, y: 36, w: 30, h: 30, r: 15, bump: 2, color: '#1e1e22', full: false },
    lenses: [{ type: 'Main', mp: 50, sensor: 1.56, x: 0, y: 36, d: 16 }], flash: { x: 13, y: 48 },
    buttons: [{ name: 'Power', side: 'right', y: 18, len: 12 }, { name: 'Volume', side: 'right', y: 34, len: 16 }],
    screen: { ...base().screen, bezel: 2.6, radius: 12, cutout: 'notch', res: [1080, 2160], hz: 90, wallpaper: 'sunset' } }),
];
export const PRESET_NAMES = PRESETS.map(f => f().name);
export function loadPreset(i) { const p = JSON.parse(JSON.stringify(PRESETS[i]())); autoFit(p, true); return p; }

// ---------- geometry helpers ----------
export const inner = p => {
  const wall = Math.max(1.2, Math.min(p.edge, p.t / 2 - 0.3) + 0.35); const glassF = 0.6, display = 1.1, glassB = p.back === 'aluminium' ? 0.8 : 0.6;
  const zFront = p.t / 2 - glassF - display, zBack = -p.t / 2 + glassB;
  return { w: p.w - wall * 2, h: p.h - wall * 2, r: Math.max(0.5, p.r - wall), zFront, zBack, depth: zFront - zBack };
};
export const screenRect = p => ({ w: p.w - p.screen.bezel * 2 - 0.6, h: p.h - p.screen.bezel * 2 - 0.6, r: Math.max(0.5, Math.min(p.screen.radius, p.r - p.screen.bezel)) });
export const cutoutPos = p => { const s = screenRect(p); return { x: 0, y: s.h / 2 - (p.screen.cutout === 'notch' ? 3 : 6.5) }; };

// ---------- auto fit: lay the internals out around YOUR outside design ----------
// Parts you moved yourself are 'locked' and stay where you put them. Everything else re-flows.
export function autoFit(p, fresh = false) {
  const I = inner(p), left = -I.w / 2, right = I.w / 2, top = I.h / 2, bottom = -I.h / 2;
  const keep = fresh ? [] : p.parts.filter(q => q.locked);
  const auto = [];
  const add = (type, name, x, y, w, h, d, z, extra = {}) => { if (keep.some(k => k.type === type && k.name === name)) return; auto.push({ id: newId(), type, name, x, y, w, h, d, z, locked: false, ...extra }); };
  const depth = I.depth;
  // rear cameras sit right under each lens on the outside
  let camBottom = top - 18, camTop = top;
  p.lenses.forEach((L, i) => {
    const s = Math.max(6, L.d * 0.95), d = Math.min(depth * 0.95, 4 + L.d * 0.32 + (/peri/i.test(L.type) ? 0 : 0));
    const peri = /peri/i.test(L.type);
    add('camera', `${L.type} camera`, L.x + (peri ? 4 : 0), L.y - (peri ? 6 : 0), peri ? s * 1.2 : s, peri ? s * 2.2 : s, d, I.zBack + d / 2, { lens: i, mp: L.mp });
    camBottom = Math.min(camBottom, L.y - s / 2 - (peri ? 12 : 0)); camTop = Math.max(camTop, L.y + s / 2);
  });
  if (p.flash) add('flash', 'Flash LED', p.flash.x, p.flash.y, 4, 4, 1.2, I.zBack + 0.6);
  // logic board covers the top of the phone down past the cameras
  const boardBottom = Math.max(bottom + 30, Math.min(camBottom - 4, top - I.h * 0.38));
  const boardH = top - boardBottom - 1;
  const bz = I.zBack + depth * 0.42;
  add('board', 'Logic board', 0, boardBottom + boardH / 2 + 0.5, I.w - 2, boardH, 1.0, bz);
  const camSide = p.lenses.length ? Math.sign(p.lenses.reduce((a, L) => a + L.x, 0) || -1) : -1;
  const chipX = -camSide * I.w * 0.2, chipY = boardBottom + boardH * 0.45;
  add('soc', 'Chip (SoC + RAM)', chipX, chipY, 13, 13, 1.4, bz + 1.2);
  add('storage', 'Storage chip', chipX, chipY - 13, 11, 9, 1.0, bz + 1.0);
  add('modem', '5G modem', chipX, chipY + 13, 10, 9, 0.9, bz + 1.0);
  add('vapor', 'Vapor chamber', chipX, chipY, Math.min(I.w * 0.55, 40), Math.min(boardH * 0.9, 42), 0.4, I.zFront - 0.25);
  // front side: camera under the cutout, face sensor, earpiece
  const c = cutoutPos(p);
  add('frontcam', 'Front camera', c.x + (p.screen.cutout === 'island' ? 5 : 0), c.y, 5, 5, 3, I.zFront - 1.6);
  if (p.screen.cutout === 'island' || p.screen.cutout === 'notch') add('faceid', '3D face sensor', c.x - 7, c.y, 8, 5, 3, I.zFront - 1.6);
  add('earpiece', 'Earpiece speaker', 0, top - 1.8, 14, 2.6, 2.2, I.zFront - 1.2);
  // bottom: port, speaker, vibration motor
  const by = bottom + 5;
  if (p.port.show) add('usbc', 'USB-C port', p.port.x, by, 12, 7.5, 3.4, 0);
  add('speaker', 'Bottom speaker', I.w * 0.27, by + 1, I.w * 0.32, 11, 3.6, 0);
  add('taptic', 'Vibration motor', -I.w * 0.27, by + 2, I.w * 0.3, 10, 3.4, 0);
  // battery fills what's left between board and bottom parts
  const batTop = boardBottom - 1.5, batBot = by + 7.5;
  const bh = Math.max(8, batTop - batBot), bw = I.w - (p.buttons.length ? 9 : 4), bd = Math.max(1.5, depth - 0.9);
  add('battery', 'Battery', 0, (batTop + batBot) / 2, bw, bh, bd, I.zBack + bd / 2 + 0.2);
  add('coil', 'Wireless charging coil', 0, Math.min(batTop - 26, (batTop + batBot) / 2 + bh * 0.15), Math.min(54, I.w * 0.75), Math.min(54, I.w * 0.75), 0.6, I.zBack + 0.3);
  if (p.buttons.length) add('sim', 'SIM tray', left + 2.2, Math.max(batBot + 8, -20), 3, 17, 1.2, 0);
  p.parts = [...keep, ...auto];
  // nudge small parts off cameras and each other, staying inside the board area
  const small = ['soc', 'storage', 'modem', 'frontcam', 'faceid', 'flash', 'earpiece'];
  const hit = (a, b) => Math.abs(a.x - b.x) * 2 < a.w + b.w - 0.2 && Math.abs(a.y - b.y) * 2 < a.h + b.h - 0.2 && Math.abs(a.z - b.z) * 2 < a.d + b.d - 0.2;
  for (const q of auto) {
    if (!small.includes(q.type)) continue;
    const others = () => p.parts.filter(o => o !== q && !['board', 'vapor', 'coil'].includes(o.type));
    for (let k = 0; k < 160 && others().some(o => hit(q, o)); k++) {
      const dir = k % 2 ? 1 : -1, step = 1 + (k >> 1) * 0.5;
      q.x = Math.max(left + q.w / 2, Math.min(right - q.w / 2, q.x + dir * step * (k % 4 < 2 ? 1 : 0)));
      if (k % 4 >= 2) q.y = Math.max(boardBottom + q.h / 2, q.y - 1);
    }
  }
  return p;
}

// ---------- specs: everything computed from the design ----------
export function specs(p) {
  const I = inner(p), F = FRAME_MATERIALS[p.frame], B = BACK_MATERIALS[p.back];
  const area = rrArea(p.w, p.h, p.r) / 100; // cm²
  const vol = area * p.t / 10; // cm³
  const shellCc = Math.max(0.1, area * (p.t / 10) - rrArea(I.w, I.h, I.r) / 100 * (I.depth / 10)) * 0.32;
  const glassF = area * 0.06 * 2.5, glassB = area * 0.06 * B.density;
  let partsG = 0, batteryWh = 0;
  const chem = BATTERY_CHEM[p.chem] || BATTERY_CHEM.liion;
  for (const q of p.parts) {
    const cc = q.w * q.h * q.d / 1000;
    if (q.type === 'battery') { const wh = cc * chem.whPerCc * 0.95; batteryWh += wh; partsG += wh * chem.gPerWh; }
    else partsG += cc * (PARTS[q.type]?.density || 2) * 0.55;
  }
  const module = p.module.shape !== 'none' ? p.module.w * p.module.h * p.module.bump / 1000 * 2.4 : 0;
  const lensG = p.lenses.length * 1.2;
  const display = area * 0.12 * 1.5;
  const weight = shellCc * F.density + glassF + glassB + partsG + module + lensG + display + 6;
  const mAh = Math.round(batteryWh / 3.87 * 1000);
  const S = screenRect(p), diag = Math.hypot(S.w, S.h) / 25.4;
  const ppi = Math.round(Math.hypot(...p.screen.res) / diag);
  const chip = CHIPS[p.chip] || CHIPS.mid;
  const screenW = (S.w * S.h / 100) * 0.0042 * (0.3 + p.screen.brightness) * (p.screen.hz >= 120 ? 1.12 : 1);
  const avgW = 0.32 + screenW + chip.tdp * 0.09 + 0.18;
  const hours = batteryWh / avgW;
  const surface = (area * 2 + (2 * (p.w + p.h) * p.t) / 100);
  const hasVapor = p.parts.some(q => q.type === 'vapor'), fan = p.parts.filter(q => q.type === 'fan').length;
  const sustain = surface * 0.016 * (0.55 + 0.45 * F.conduct) * (hasVapor ? 1.3 : 1) * (1 + fan * 0.6);
  const throttle = Math.min(1, sustain / chip.tdp);
  const glassS = (GLASS[p.glass] || GLASS.gorilla).strength;
  const dropScore = Math.max(0, Math.min(1, (glassS * 0.55 + B.strength * 0.25 + Math.min(1, p.r / 14) * 0.1 + Math.min(1, p.edge / 3) * 0.05 + (F.metal ? 0.08 : 0.12)) * (200 / Math.max(120, weight)) * 1.05));
  const metalFrame = F.rf === 'metal', antennas = p.antennaLines;
  const signal = metalFrame && !antennas ? 0.25 : metalFrame ? 0.85 : 1;
  const camScore = p.lenses.reduce((a, L) => a + Math.min(40, L.mp * 0.25) / L.sensor * 3, 0);
  const overlaps = findOverlaps(p);
  const outside = p.parts.filter(q => Math.abs(q.x) + q.w / 2 > p.w / 2 + 0.01 || Math.abs(q.y) + q.h / 2 > p.h / 2 + 0.01 || q.z + q.d / 2 > p.t / 2 + 0.01 || q.z - q.d / 2 < -p.t / 2 - 0.01);
  return { weight, mAh, batteryWh, hours, diag, ppi, throttle, sustain, chip, dropScore, signal, camScore, overlaps, outside, volume: vol };
}
function rrArea(w, h, r) { r = Math.min(r, w / 2, h / 2); return w * h - (4 - Math.PI) * r * r; }
export function findOverlaps(p) {
  const out = [], ps = p.parts.filter(q => !['board', 'vapor', 'coil'].includes(q.type));
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const a = ps[i], b = ps[j];
    if (Math.abs(a.x - b.x) * 2 < a.w + b.w - 0.2 && Math.abs(a.y - b.y) * 2 < a.h + b.h - 0.2 && Math.abs(a.z - b.z) * 2 < a.d + b.d - 0.2) out.push([a, b]);
  }
  return out;
}
