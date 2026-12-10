import { PRESETS, PRESET_NAMES, loadPreset, autoFit, specs, PARTS, FRAME_MATERIALS, BACK_MATERIALS, GLASS, CHIPS, BATTERY_CHEM, newId, inner } from './model.js';
import { PhoneView } from './scene.js';
import { PhoneOS } from './os.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } } };

let p = null, sp = null, undo = [], openCard = null, rebuildReq = false;
const os = new PhoneOS(() => p, () => sp, () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* no vibration */ } });
const view = new PhoneView($('#stage'), os);

function toast(msg, kind = '') { const t = document.createElement('div'); t.className = 'toast glass ' + kind; t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3200); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); }
function snapshot() { undo.push(JSON.stringify(p)); if (undo.length > 80) undo.shift(); }
function doUndo() { if (!undo.length) return toast('Nothing to undo.'); p = JSON.parse(undo.pop()); rebuild(true); }

// any outside change: re-fit internals (keeping parts you placed), rebuild, recompute
function changed(refit = true) { if (refit && p.auto) autoFit(p); rebuildReq = true; }
function rebuild(now) { sp = specs(p); view.build(p); renderSpecs(); if (openCard) renderCard(openCard, true); renderPartCard(); store.set('slab.current', p); if (now) rebuildReq = false; }

// ---------- top: presets ----------
function fillPresets() {
  const mine = store.get('slab.library', []);
  $('#preset').innerHTML = `<optgroup label="Start from">${PRESET_NAMES.map((n, i) => `<option value="p${i}">${esc(n)}</option>`).join('')}</optgroup>${mine.length ? `<optgroup label="My designs">${mine.map((d, i) => `<option value="l${i}">${esc(d.name)}</option>`).join('')}</optgroup>` : ''}`;
}
$('#preset').onchange = e => { snapshot(); const v = e.target.value; p = v[0] === 'p' ? loadPreset(+v.slice(1)) : JSON.parse(JSON.stringify(store.get('slab.library', [])[+v.slice(1)])); view.select(null); rebuild(true); view.setPose(view.mode === 'inside' ? 'back' : 'hero'); toast(`Loaded ${p.name}`); };

// ---------- specs chips ----------
function renderSpecs() {
  const s = sp, warn = s.overlaps.length + s.outside.length;
  const chip = (txt, cls = '', card = 'specs') => `<span class="chip glass ${cls}" data-c="${card}">${txt}</span>`;
  $('#specs').innerHTML = [
    chip(`<b>${Math.round(s.weight)}</b> g`), chip(`<b>${s.mAh.toLocaleString()}</b> mAh`, '', 'parts'), chip(`<b>${s.hours.toFixed(1)}</b> h screen-on`),
    chip(`<b>${s.diag.toFixed(2)}″</b> · ${s.ppi} ppi`, 'opt', 'screen'), chip(`Holds <b>${Math.round(s.throttle * 100)}%</b> speed`, (s.throttle < 0.5 ? 'warn ' : '') + 'opt'),
    chip(`Drop <b>${Math.round(s.dropScore * 100)}</b>/100`, (s.dropScore < 0.5 ? 'warn ' : '') + 'opt'), chip(`Signal <b>${Math.round(s.signal * 100)}%</b>`, (s.signal < 0.5 ? 'bad ' : '') + 'opt', 'body'),
    warn ? chip(`⚠ <b>${warn}</b> fit issue${warn > 1 ? 's' : ''}`, 'bad') : '',
  ].join('');
  $$('#specs .chip').forEach(c => c.onclick = () => toggleCard(c.dataset.c));
}

// ---------- cards ----------
const num = (label, get, set, min, max, step = 0.1, unit = '') => ({ label, get, set, min, max, step, unit, kind: 'num' });
function field(f) {
  const id = 'f' + Math.random().toString(36).slice(2, 8);
  if (f.kind === 'num') return { html: `<label class="f"><span>${f.label}</span><input type="range" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.get()}" data-id="${id}"><input type="number" min="${f.min}" max="${f.max}" step="${f.step}" value="${+(+f.get()).toFixed(2)}" data-id="${id}n"></label>`, bind: () => {
    const r = document.querySelector(`[data-id="${id}"]`), n = document.querySelector(`[data-id="${id}n"]`);
    r.oninput = () => { n.value = r.value; f.set(+r.value); }; n.onchange = () => { snapshot(); r.value = n.value; f.set(+n.value); }; r.onpointerdown = () => snapshot();
  } };
  if (f.kind === 'sel') return { html: `<label class="f wide"><span>${f.label}</span><select data-id="${id}">${Object.entries(f.opts).map(([k, v]) => `<option value="${k}" ${String(f.get()) === String(k) ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`, bind: () => { const s = document.querySelector(`[data-id="${id}"]`); s.onchange = () => { snapshot(); f.set(s.value); }; } };
  if (f.kind === 'color') return { html: `<label class="f wide"><span>${f.label}</span><input type="color" value="${f.get()}" data-id="${id}"></label>`, bind: () => { const s = document.querySelector(`[data-id="${id}"]`); s.onpointerdown = () => snapshot(); s.oninput = () => f.set(s.value); } };
  if (f.kind === 'text') return { html: `<label class="f wide"><span>${f.label}</span><input type="text" value="${esc(f.get())}" data-id="${id}"></label>`, bind: () => { const s = document.querySelector(`[data-id="${id}"]`); s.onchange = () => { snapshot(); f.set(s.value); }; } };
  if (f.kind === 'check') return { html: `<label class="f wide"><span>${f.label}</span><input type="checkbox" ${f.get() ? 'checked' : ''} data-id="${id}" style="width:20px;height:20px;accent-color:#ff9f5a"></label>`, bind: () => { const s = document.querySelector(`[data-id="${id}"]`); s.onchange = () => { snapshot(); f.set(s.checked); }; } };
  return { html: f.html || '', bind: f.bind || (() => {}) };
}
const sel = (label, get, set, opts) => ({ label, get, set, opts, kind: 'sel' });
const col = (label, get, set) => ({ label, get, set, kind: 'color' });
const txt = (label, get, set) => ({ label, get, set, kind: 'text' });
const chk = (label, get, set) => ({ label, get, set, kind: 'check' });
const html = (h, bind) => ({ html: h, bind });
const h4 = t => html(`<h4>${t}</h4>`);
const opt = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.label || v]));
const outside = fn => v => { fn(v); changed(true); };

function cardFields(name) {
  if (name === 'body') return ['Body', [
    txt('Name', () => p.name, v => { p.name = v || p.name; rebuild(); }),
    num('Height', () => p.h, outside(v => scaleBody(p.w, v)), 90, 220, 0.1, 'mm'), num('Width', () => p.w, outside(v => scaleBody(v, p.h)), 45, 120, 0.1),
    num('Thickness', () => p.t, outside(v => p.t = v), 4, 20, 0.05), num('Corner radius', () => p.r, outside(v => p.r = v), 0.5, 30, 0.1),
    num('Edge rounding', () => p.edge, outside(v => p.edge = v), 0.1, 6, 0.05),
    h4('Materials'),
    sel('Frame', () => p.frame, outside(v => { p.frame = v; p.frameColor = FRAME_MATERIALS[v].color; }), opt(FRAME_MATERIALS)), col('Frame colour', () => p.frameColor, v => { p.frameColor = v; rebuildReq = true; }),
    sel('Back', () => p.back, outside(v => p.back = v), opt(BACK_MATERIALS)), col('Back colour', () => p.backColor, v => { p.backColor = v; if (!p.module.colorSet) p.module.color = v; rebuildReq = true; }),
    sel('Front glass', () => p.glass, v => { p.glass = v; rebuild(); }, opt(GLASS)),
    chk('Antenna lines', () => p.antennaLines, v => { p.antennaLines = v; rebuild(); }),
    html('<p class="note">Change anything. The inside re-fits to the new body automatically, and parts you placed yourself stay where you put them.</p>'),
  ]];
  if (name === 'screen') return ['Screen', [
    num('Bezel', () => p.screen.bezel, outside(v => p.screen.bezel = v), 0.4, 12, 0.05), num('Corner radius', () => p.screen.radius, v => { p.screen.radius = v; rebuildReq = true; }, 0, 30, 0.1),
    sel('Front camera', () => p.screen.cutout, outside(v => p.screen.cutout = v), { island: 'Pill (island)', hole: 'Punch hole', notch: 'Notch', none: 'Under the screen' }),
    num('Resolution W', () => p.screen.res[0], v => { p.screen.res[0] = Math.round(v); rebuild(); }, 480, 2160, 2), num('Resolution H', () => p.screen.res[1], v => { p.screen.res[1] = Math.round(v); rebuild(); }, 800, 4000, 2),
    sel('Refresh rate', () => p.screen.hz, v => { p.screen.hz = +v; rebuild(); }, { 60: '60 Hz', 90: '90 Hz', 120: '120 Hz', 144: '144 Hz' }),
    num('Brightness', () => p.screen.brightness, v => { p.screen.brightness = v; sp = specs(p); renderSpecs(); }, 0.05, 1, 0.01),
    sel('Wallpaper', () => p.screen.wallpaper, v => { p.screen.wallpaper = v; os.dirty = true; }, { aurora: 'Aurora', sunset: 'Sunset', ocean: 'Ocean', forest: 'Forest', graphite: 'Graphite' }),
    html('<div class="row"><button class="btn" id="scrPower">Screen on / off</button><button class="btn" id="scrFront">Face the screen</button></div><p class="note">The screen works: tap apps, swipe up from the bottom to go home, press the side power button.</p>', () => { $('#scrPower').onclick = () => os.power(); $('#scrFront').onclick = () => view.setPose('front'); }),
  ]];
  if (name === 'cameras') {
    const M = p.module;
    const list = p.lenses.map((L, i) => html(`<div class="lens"><div class="row" style="margin:0;align-items:center"><b style="flex:1">${esc(L.type)}</b><button class="btn bad" data-rmlens="${i}">Remove</button></div></div>`));
    const lensFields = p.lenses.flatMap((L, i) => [h4(`Lens ${i + 1}`),
      sel('Type', () => L.type, v => { L.type = v; changed(true); }, { 'Main': 'Main', 'Ultra wide': 'Ultra wide', 'Telephoto': 'Telephoto', 'Telephoto 3x': 'Telephoto 3x', 'Periscope 5x': 'Periscope 5x', 'Macro': 'Macro', 'Depth': 'Depth' }),
      num('Megapixels', () => L.mp, v => { L.mp = v; sp = specs(p); renderSpecs(); }, 2, 200, 1), num('Size (mm)', () => L.d, outside(v => L.d = v), 4, 30, 0.1),
      num('Position X', () => L.x, outside(v => L.x = v), -p.w / 2, p.w / 2, 0.1), num('Position Y', () => L.y, outside(v => L.y = v), -p.h / 2, p.h / 2, 0.1),
      html(`<div class="row" style="margin:2px 0 0"><button class="btn bad" data-rmlens="${i}">Remove lens ${i + 1}</button></div>`)]);
    void list;
    return ['Cameras', [
      sel('Camera bump', () => M.shape, outside(v => M.shape = v), { rect: 'Rounded square', circle: 'Circle', bar: 'Full bar', none: 'No bump (separate rings)' }),
      chk('Full width', () => M.full, outside(v => M.full = v)),
      num('Bump X', () => M.x, outside(v => M.x = v), -p.w / 2, p.w / 2, 0.1), num('Bump Y', () => M.y, outside(v => M.y = v), -p.h / 2, p.h / 2, 0.1),
      num('Bump width', () => M.w, outside(v => M.w = v), 6, 130, 0.1), num('Bump height', () => M.h, outside(v => M.h = v), 6, 120, 0.1),
      num('Bump corner', () => M.r, v => { M.r = v; rebuildReq = true; }, 0.5, 40, 0.1), num('Bump thickness', () => M.bump, outside(v => M.bump = v), 0.2, 8, 0.05),
      col('Bump colour', () => M.color, v => { M.color = v; M.colorSet = true; rebuildReq = true; }),
      ...lensFields,
      html('<div class="row"><button class="btn acc" id="addLens">Add a lens</button><button class="btn" id="tglFlash">Flash on / off</button><button class="btn" id="seeBack">Show the back</button></div>', () => {
        $('#addLens').onclick = () => { snapshot(); p.lenses.push({ type: 'Main', mp: 50, sensor: 1.5, x: M.x, y: M.y - 6 * p.lenses.length, d: 11 }); changed(true); renderCard('cameras', true); };
        $('#tglFlash').onclick = () => { snapshot(); p.flash = p.flash ? null : { x: M.x + 10, y: M.y }; changed(true); };
        $('#seeBack').onclick = () => view.setPose('back');
        $$('[data-rmlens]').forEach(b => b.onclick = () => { snapshot(); p.lenses.splice(+b.dataset.rmlens, 1); changed(true); renderCard('cameras', true); });
      }),
    ]];
  }
  if (name === 'buttons') return ['Buttons and ports', [
    ...p.buttons.flatMap((b, i) => [h4(b.name), txt('Name', () => b.name, v => { b.name = v; renderCard('buttons', true); }), sel('Side', () => b.side, v => { b.side = v; changed(true); }, { left: 'Left', right: 'Right' }),
      num('Position', () => b.y, v => { b.y = v; rebuildReq = true; }, -p.h / 2, p.h / 2, 0.1), num('Length', () => b.len, v => { b.len = v; rebuildReq = true; }, 3, 60, 0.1),
      html(`<div class="row" style="margin:2px 0"><button class="btn bad" data-rmbtn="${i}">Remove</button></div>`)]),
    h4('Bottom edge'),
    chk('USB-C port', () => p.port.show, outside(v => p.port.show = v)), num('Port position', () => p.port.x, outside(v => p.port.x = v), -p.w / 2 + 6, p.w / 2 - 6, 0.1),
    num('Speaker holes', () => p.speakerHoles, v => { p.speakerHoles = Math.round(v); rebuildReq = true; }, 0, 14, 1),
    html('<div class="row"><button class="btn acc" id="addBtn">Add a button</button></div>', () => {
      $('#addBtn').onclick = () => { snapshot(); p.buttons.push({ name: 'New button', side: 'right', y: 0, len: 10 }); changed(true); renderCard('buttons', true); };
      $$('[data-rmbtn]').forEach(b => b.onclick = () => { snapshot(); p.buttons.splice(+b.dataset.rmbtn, 1); changed(true); renderCard('buttons', true); });
    }),
  ]];
  if (name === 'parts') return ['Inside', [
    sel('Chip', () => p.chip, v => { p.chip = v; rebuild(); }, opt(CHIPS)),
    sel('Memory', () => p.ram, v => { p.ram = +v; rebuild(); }, { 4: '4 GB', 6: '6 GB', 8: '8 GB', 12: '12 GB', 16: '16 GB', 24: '24 GB' }),
    sel('Storage', () => p.storage, v => { p.storage = +v; rebuild(); }, { 64: '64 GB', 128: '128 GB', 256: '256 GB', 512: '512 GB', 1024: '1 TB', 2048: '2 TB' }),
    sel('Battery type', () => p.chem, v => { p.chem = v; rebuild(); }, opt(BATTERY_CHEM)),
    chk('Auto-fit inside', () => p.auto, v => { p.auto = v; if (v) changed(true); }),
    html(`<div class="row"><button class="btn" id="refit">Re-fit everything</button><select class="btn" id="addType">${Object.entries(PARTS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select><button class="btn acc" id="addPart">Add part</button></div>
      <h4>Parts (${p.parts.length})</h4>${p.parts.map(q => `<div class="item ${view.sel && view.sel.id === q.id ? 'on' : ''}" data-pid="${q.id}"><i style="background:${PARTS[q.type]?.color || '#888'}"></i>${esc(q.name)}${q.locked ? ' · placed by you' : ''}<small>${q.w.toFixed(0)}×${q.h.toFixed(0)}×${q.d.toFixed(1)}</small></div>`).join('')}`, () => {
      $('#refit').onclick = () => { snapshot(); p.parts.forEach(q => q.locked = false); autoFit(p); rebuild(true); toast('Inside re-fitted to your body.', 'ok'); };
      $('#addPart').onclick = () => { snapshot(); const t = $('#addType').value, I = inner(p), d = Math.min(PARTS[t].d, I.depth * 0.9); const q = { id: newId(), type: t, name: PARTS[t].label + ' (added)', x: 0, y: 0, w: t === 'fan' ? 20 : 12, h: t === 'fan' ? 20 : 12, d, z: (I.zFront + I.zBack) / 2, locked: true }; p.parts.push(q); rebuild(true); if (view.mode === 'outside') setMode('xray'); view.select(q); renderPartCard(); toast('Added. Drag the arrows to place it anywhere.', 'ok'); };
      $$('[data-pid]').forEach(el => el.onclick = () => { const q = p.parts.find(x => x.id === el.dataset.pid); if (view.mode === 'outside') setMode('xray'); view.select(q); renderPartCard(); renderCard('parts', true); });
    }),
  ]];
  if (name === 'specs') {
    const s = sp;
    const rows = [['Size', `${p.h} × ${p.w} × ${p.t} mm`], ['Weight', `${Math.round(s.weight)} g`], ['Screen', `${s.diag.toFixed(2)}″ · ${p.screen.res.join(' × ')} · ${s.ppi} ppi · ${p.screen.hz} Hz`], ['Chip', s.chip.label], ['Memory / storage', `${p.ram} GB / ${p.storage >= 1024 ? p.storage / 1024 + ' TB' : p.storage + ' GB'}`], ['Battery', `${s.mAh.toLocaleString()} mAh (${s.batteryWh.toFixed(1)} Wh)`], ['Screen-on time', `about ${s.hours.toFixed(1)} h`], ['Heat', `cools ${s.sustain.toFixed(1)} W, chip needs ${s.chip.tdp} W → holds ${Math.round(s.throttle * 100)}% speed`], ['Drop strength', `${Math.round(s.dropScore * 100)}/100`], ['Signal', `${Math.round(s.signal * 100)}%${s.signal < 0.5 ? ' (metal frame with no antenna lines blocks signal)' : ''}`], ['Cameras', p.lenses.map(L => `${L.mp} MP ${L.type}`).join(', ') || 'none']];
    const issues = [...s.overlaps.map(([a, b]) => `${a.name} overlaps ${b.name}`), ...s.outside.map(q => `${q.name} sticks out of the body`)];
    return ['Specs', [html(`${rows.map(([k, v]) => `<div class="item" style="cursor:default"><span style="color:var(--dim);width:120px;flex:none">${k}</span><span>${esc(v)}</span></div>`).join('')}
      <h4>Fit check</h4>${issues.length ? issues.map(t => `<div class="item" style="cursor:default;color:#ffb0a6">⚠ ${esc(t)}</div>`).join('') : '<p class="note">Everything fits. No overlaps.</p>'}
      <p class="note">Nothing is blocked: parts can overlap or stick out if you want. These are just warnings.</p>
      <div class="row"><button class="btn" id="repair">Repair drop damage</button><button class="btn acc" id="dropBtn">Drop test</button></div>`, () => { $('#repair').onclick = () => { view.clearDamage(); toast('Glass replaced.', 'ok'); }; $('#dropBtn').onclick = runDrop; })]];
  }
  return ['', []];
}
// resizing the body carries the camera bump, lenses, flash, buttons and port along with it
function scaleBody(w, h) {
  const kx = w / p.w, ky = h / p.h, M = p.module;
  M.x *= kx; M.y *= ky; if (!M.full) { M.w *= Math.min(1, kx); M.h *= Math.min(1, ky); }
  p.lenses.forEach(L => { L.x *= kx; L.y *= ky; }); if (p.flash) { p.flash.x *= kx; p.flash.y *= ky; }
  p.buttons.forEach(b => { b.y *= ky; }); p.port.x *= kx;
  p.parts.forEach(q => { if (q.locked) { q.x *= kx; q.y *= ky; } });
  p.w = w; p.h = h;
}
function renderCard(name, keepScroll) {
  const el = $('#card'), st = keepScroll ? el.scrollTop : 0;
  const [title, fields] = cardFields(name);
  const built = fields.map(f => f.kind ? field(f) : { html: f.html, bind: f.bind || (() => {}) });
  el.innerHTML = `<h3>${title}<button class="x" aria-label="Close">✕</button></h3>${built.map(b => b.html).join('')}`;
  built.forEach(b => b.bind()); el.querySelector('.x').onclick = () => toggleCard(null);
  el.scrollTop = st;
}
function toggleCard(name) {
  openCard = openCard === name ? null : name;
  $('#card').classList.toggle('on', !!openCard); if (openCard) renderCard(openCard);
  $$('[data-card]').forEach(b => b.classList.toggle('on', b.dataset.card === openCard));
}

// ---------- part card (floating, only while a part is selected) ----------
function renderPartCard() {
  const q = view.sel, el = $('#partcard');
  if (!q || !p.parts.includes(q)) { el.classList.remove('on'); return; }
  el.classList.add('on');
  const fs = [txt('Name', () => q.name, v => { q.name = v; }), num('Width', () => q.w, v => { q.w = v; q.locked = true; view.refreshPart(q); recalc(); }, 0.5, 140, 0.1), num('Height', () => q.h, v => { q.h = v; q.locked = true; view.refreshPart(q); recalc(); }, 0.5, 220, 0.1), num('Depth', () => q.d, v => { q.d = v; q.locked = true; view.refreshPart(q); recalc(); }, 0.1, 20, 0.05)];
  const built = fs.map(field);
  el.innerHTML = `<h3 style="margin:0 0 6px;font-size:14px;display:flex;gap:6px">${esc(PARTS[q.type]?.label || q.type)}<button class="btn" id="pcClose" style="margin-left:auto;min-height:28px;padding:3px 9px">✕</button></h3>${built.map(b => b.html).join('')}
    <div class="row"><button class="btn" id="pcDup">Duplicate</button><button class="btn" id="pcFree">${q.locked ? 'Let auto-fit place it' : 'Keep it here'}</button><button class="btn bad" id="pcDel">Delete</button></div>
    <p class="note">Drag the arrows to move it in 3D. Nothing stops you, even outside the body.</p>`;
  built.forEach(b => b.bind());
  $('#pcClose').onclick = () => { view.select(null); renderPartCard(); };
  $('#pcDup').onclick = () => { snapshot(); const n = { ...q, id: newId(), name: q.name + ' copy', x: q.x + 4, y: q.y - 4, locked: true }; p.parts.push(n); rebuild(true); view.select(n); renderPartCard(); };
  $('#pcFree').onclick = () => { snapshot(); q.locked = !q.locked; if (!q.locked && p.auto) { autoFit(p); rebuild(true); view.select(null); } renderPartCard(); };
  $('#pcDel').onclick = () => { snapshot(); p.parts = p.parts.filter(x => x !== q); view.select(null); rebuild(true); };
}
function recalc() { sp = specs(p); renderSpecs(); store.set('slab.current', p); }
view.onPartChanging = () => { recalc(); };
view.onPartMoved = () => { snapshot(); recalc(); renderPartCard(); if (openCard === 'parts' || openCard === 'specs') renderCard(openCard, true); };

// ---------- modes + actions ----------
function setMode(m) {
  view.setMode(m); $$('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('#hint').textContent = m === 'outside' ? 'Drag to turn the phone. Tap the screen to use it. Click the side button to sleep or wake it.' : m === 'inside' ? 'Tap any part to select it, then drag its arrows.' : m === 'xray' ? 'X-ray: see through the body and pick parts.' : 'Exploded view: every layer pulled apart.';
  renderPartCard();
}
$$('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
$$('[data-card]').forEach(b => b.onclick = () => toggleCard(b.dataset.card));
$('[data-act="drop"]').onclick = runDrop;
function runDrop() {
  if (view.dropAnim) return; setMode('outside');
  toast('Dropping from 1 metre…');
  view.drop(sp.dropScore, r => { if (r.broke) toast(r.side === 'screen' ? 'The screen cracked. Try tougher glass, a lighter build or rounder corners.' : 'The back glass cracked.', 'bad'); else toast('Survived the drop.', 'ok'); os.dirty = true; });
}

// ---------- pointer: screen touches go to the phone OS, the rest orbits / picks ----------
const cv = view.renderer.domElement; let touch = null, downAt = null;
cv.addEventListener('pointerdown', e => {
  downAt = { x: e.clientX, y: e.clientY };
  if (view.tc.dragging || view.tc.axis) return;
  const btn = view.hitButton(e.clientX, e.clientY);
  if (btn) { view.pressButton(btn); if (/power|side/i.test(btn.userData.button.name)) os.power(); else toast(`${btn.userData.button.name} pressed`); return; }
  const uv = view.mode !== 'inside' ? view.hitScreen(e.clientX, e.clientY) : null;
  if (uv) { touch = e.pointerId; view.controls.enabled = false; os.pointer('down', uv.x, uv.y); cv.setPointerCapture(e.pointerId); }
}, true);
cv.addEventListener('pointermove', e => { if (touch !== e.pointerId) return; const uv = view.hitScreen(e.clientX, e.clientY); if (uv) os.pointer('move', uv.x, uv.y); });
cv.addEventListener('pointerup', e => {
  if (touch === e.pointerId) { const uv = view.hitScreen(e.clientX, e.clientY); os.pointer('up', uv ? uv.x : 0.5, uv ? uv.y : 0); touch = null; view.controls.enabled = true; return; }
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6 || view.tc.dragging) return;
  if (view.mode !== 'outside') { const q = view.hitPart(e.clientX, e.clientY); if (q || !view.tc.axis) { view.select(q); renderPartCard(); if (openCard === 'parts') renderCard('parts', true); } }
});

// ---------- save / files ----------
$('#undoBtn').onclick = doUndo;
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) { e.preventDefault(); doUndo(); } if (e.key === 'Escape') { view.select(null); renderPartCard(); toggleCard(null); } });
$('#saveBtn').onclick = () => { const lib = store.get('slab.library', []); const i = lib.findIndex(d => d.name === p.name); const copy = JSON.parse(JSON.stringify(p)); if (i >= 0) lib[i] = copy; else lib.push(copy); store.set('slab.library', lib); fillPresets(); toast(`Saved "${p.name}".`, 'ok'); };
$('#filesBtn').onclick = () => { $('#jsonBox').value = ''; $('#modal').classList.add('on'); };
$('#mClose').onclick = () => $('#modal').classList.remove('on');
const fname = s => String(s).replace(/[^A-Za-z0-9 _.-]/g, '').trim().replace(/\s+/g, '_') || 'phone';
function download(name, data, type) { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Saved ' + name, 'ok'); } catch (e) { toast('Download blocked here. Use Copy JSON.', 'bad'); } }
$('#exJson').onclick = () => download(fname(p.name) + '.json', JSON.stringify(p, null, 1), 'application/json');
$('#exCopy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(p)); toast('Copied.', 'ok'); } catch (e) { $('#jsonBox').value = JSON.stringify(p); toast('Select and copy the text.'); } };
$('#exStl').onclick = () => { const grp = view.phone.clone(false); grp.add(view.frame.clone(), view.back.clone(true), view.front.children[0].clone()); download(fname(p.name) + '_shell.stl', new STLExporter().parse(grp, { binary: true }), 'model/stl'); };
$('#exGlb').onclick = () => { new GLTFExporter().parse(view.phone, r => download(fname(p.name) + '.glb', r, 'model/gltf-binary'), err => toast('Export failed: ' + err, 'bad'), { binary: true }); };
const openDesign = d => { if (!d || !d.w || !d.h || !Array.isArray(d.parts)) throw new Error('not a Slab design'); snapshot(); p = d; p.wear = p.wear || { screenCrack: 0, backCrack: 0 }; rebuild(true); $('#modal').classList.remove('on'); toast(`Opened ${p.name}.`, 'ok'); };
$('#imJson').onclick = () => { try { openDesign(JSON.parse($('#jsonBox').value)); } catch (e) { toast('Could not open: ' + e.message, 'bad'); } };
$('#fileIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { openDesign(JSON.parse(await f.text())); } catch (err) { toast('Could not open: ' + err.message, 'bad'); } e.target.value = ''; };

// ---------- loop ----------
let last = performance.now();
function tick(dt) {
  if (rebuildReq) { rebuildReq = false; sp = specs(p); view.build(p); renderSpecs(); renderPartCard(); store.set('slab.current', p); }
  os.update(dt); view.update(dt); view.render();
}
function frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; tick(dt); requestAnimationFrame(frame); }

// ---------- start ----------
fillPresets();
const q = new URLSearchParams(location.search);
const saved = store.get('slab.current', null);
if (q.has('preset')) p = loadPreset(+q.get('preset')); else if (saved && saved.parts) { p = saved; p.wear = p.wear || { screenCrack: 0, backCrack: 0 }; } else p = loadPreset(0);
const pi = PRESET_NAMES.indexOf(p.name); if (pi >= 0) $('#preset').value = 'p' + pi;
rebuild(true); setMode('outside');
window.__slab = { get p() { return p; }, view, os, tick, setMode, toggleCard, loadPreset, set(d) { p = d; rebuild(true); }, refit() { autoFit(p); rebuild(true); } };
if (!q.has('record')) requestAnimationFrame(frame); else { view.zoomK = 0.86; view.targetK = -0.14; }
void PRESETS;
