// SlabOS: the working software on the phone's 3D screen. Drawn to a canvas, touched through the 3D model.
const WALL = {
  aurora: ['#0b1d3a', '#3d1f6b', '#0f7a7a'], sunset: ['#2b1036', '#c4456b', '#ffb36b'], graphite: ['#111214', '#2a2c31', '#4a4d55'],
  ocean: ['#04233b', '#0a5a8a', '#3fc2d6'], forest: ['#0d1f14', '#1f5134', '#9cc08a'],
};
const APPS = [
  { id: 'camera', name: 'Camera', c: ['#3a3a40', '#16161a'], g: '◉' }, { id: 'photos', name: 'Photos', c: ['#ffcf5a', '#ff7a59'], g: '✿' },
  { id: 'clock', name: 'Clock', c: ['#1b1b1f', '#000'], g: '◷' }, { id: 'calc', name: 'Calculator', c: ['#ff9f0a', '#e0700a'], g: '±' },
  { id: 'snake', name: 'Snake', c: ['#34c759', '#1a8a3a'], g: '≈' }, { id: 'bench', name: 'Benchmark', c: ['#5e5ce6', '#3634a3'], g: '⚡' },
  { id: 'battery', name: 'Battery', c: ['#30d158', '#0a7a2a'], g: '▮' }, { id: 'settings', name: 'Settings', c: ['#8e8e93', '#48484a'], g: '⚙' },
];
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

export class PhoneOS {
  constructor(getPhone, getSpecs, onHaptic) {
    this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d');
    this.getPhone = getPhone; this.getSpecs = getSpecs; this.haptic = onHaptic || (() => {});
    this.state = 'lock'; this.app = null; this.on = true; this.battery = 87; this.t = 0; this.dirty = true;
    this.photos = []; this.calc = { cur: '0', prev: null, op: null }; this.snake = null; this.bench = null; this.zoom = 0; this.down = null; this.anim = 0;
  }
  setSize(w, h) { const s = 1100 / Math.max(w, h); const W = Math.round(w * s), H = Math.round(h * s); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.dirty = true; }
  get W() { return this.cv.width; } get H() { return this.cv.height; }
  power() { this.on = !this.on; if (this.on) { this.state = 'lock'; this.app = null; } this.dirty = true; this.haptic(); }

  // ---- input (u,v from the screen mesh: 0..1, v up) ----
  pointer(type, u, v) {
    if (!this.on) { if (type === 'down') { this.on = true; this.state = 'lock'; this.dirty = true; } return; }
    const x = u * this.W, y = (1 - v) * this.H;
    if (type === 'down') { this.down = { x, y, t: this.t }; return; }
    if (type === 'move') { if (this.down) this.down.cur = { x, y }; return; }
    if (type !== 'up' || !this.down) return;
    const dx = x - this.down.x, dy = y - this.down.y; const start = this.down; this.down = null;
    const swipeUp = dy < -this.H * 0.12 && start.y > this.H * 0.75;
    if (this.state === 'lock') { if (swipeUp || Math.abs(dy) < 20) { this.state = 'home'; this.anim = 1; this.haptic(); } this.dirty = true; return; }
    if (this.state === 'app' && (swipeUp || (start.y > this.H - this.H * 0.035 && Math.abs(dx) < 60))) { this.state = 'home'; this.app = null; this.anim = 1; this.dirty = true; return; }
    if (Math.hypot(dx, dy) > 30) { this.swipe(dx, dy); return; }
    this.tap(x, y);
  }
  swipe(dx, dy) { if (this.app === 'snake' && this.snake) { const s = this.snake; if (Math.abs(dx) > Math.abs(dy)) s.nd = dx > 0 ? [1, 0] : [-1, 0]; else s.nd = dy > 0 ? [0, 1] : [0, -1]; } }
  tap(x, y) {
    this.dirty = true;
    if (this.state === 'home') {
      const hit = this.iconRects().find(r => x > r.x && x < r.x + r.s && y > r.y && y < r.y + r.s);
      if (hit) { this.open(hit.app.id); this.haptic(); }
      return;
    }
    if (this.state === 'app') (this['tap_' + this.app] || (() => {})).call(this, x, y);
  }
  open(id) { this.state = 'app'; this.app = id; this.anim = 1; if (id === 'snake') this.snakeReset(); if (id === 'bench') this.bench = null; }

  // ---- layout helpers ----
  safeTop() { const p = this.getPhone(); return this.H * (p.screen.cutout === 'notch' ? 0.06 : 0.055); }
  iconRects() {
    const cols = 4, pad = this.W * 0.07, s = (this.W - pad * 2) / cols * 0.68, gap = (this.W - pad * 2) / cols;
    return APPS.map((app, i) => ({ app, s, x: pad + (i % cols) * gap + (gap - s) / 2, y: this.safeTop() + this.H * 0.06 + Math.floor(i / cols) * (s + this.H * 0.06) }));
  }

  update(dt) {
    this.t += dt;
    const sp = this.getSpecs(), hrs = Math.max(0.5, sp.hours);
    if (this.on) this.battery = Math.max(1, this.battery - dt * 100 / (hrs * 3600) * 20);
    if (this.anim > 0) { this.anim = Math.max(0, this.anim - dt * 4); this.dirty = true; }
    if (this.app === 'snake' && this.snake && !this.snake.over) { this.snake.acc += dt; if (this.snake.acc > 0.14) { this.snake.acc = 0; this.snakeStep(); this.dirty = true; } }
    if (this.app === 'bench' && this.bench && this.bench.t < 1) { this.bench.t = Math.min(1, this.bench.t + dt / 4); this.dirty = true; }
    if (this.app === 'camera' || this.app === 'clock') this.dirty = true;
    const sec = Math.floor(this.t); if (sec !== this.lastSec) { this.lastSec = sec; this.dirty = true; }
  }

  draw(cracks) {
    if (!this.dirty) return false; this.dirty = false;
    const g = this.g, W = this.W, H = this.H, p = this.getPhone();
    if (!this.on) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); if (cracks) this.drawCracks(cracks); return true; }
    const wl = WALL[p.screen.wallpaper] || WALL.aurora;
    const gr = g.createLinearGradient(0, 0, W * 0.4, H); gr.addColorStop(0, wl[0]); gr.addColorStop(0.55, wl[1]); gr.addColorStop(1, wl[2]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // soft glows
    for (let i = 0; i < 3; i++) { const rg = g.createRadialGradient(W * (0.2 + i * 0.35), H * (0.3 + i * 0.2), 0, W * (0.2 + i * 0.35), H * (0.3 + i * 0.2), W * 0.7); rg.addColorStop(0, 'rgba(255,255,255,0.10)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    if (this.state === 'lock') this.drawLock();
    else if (this.state === 'home') this.drawHome();
    else { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); (this['draw_' + this.app] || (() => {})).call(this); }
    this.drawStatus(); this.drawCutout(p);
    // home bar
    g.fillStyle = this.state === 'app' && ['calc', 'clock', 'camera', 'snake', 'bench'].includes(this.app) ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.9)';
    rr(g, W * 0.35, H - H * 0.018, W * 0.3, H * 0.006, H * 0.003); g.fill();
    if (this.anim > 0) { g.fillStyle = `rgba(0,0,0,${this.anim * 0.5})`; g.fillRect(0, 0, W, H); }
    if (cracks) this.drawCracks(cracks);
    return true;
  }
  font(px, w = 600) { return `${w} ${px}px Inter, -apple-system, system-ui, sans-serif`; }
  drawStatus() {
    const g = this.g, W = this.W, H = this.H, y = this.safeTop() * 0.62, now = new Date(), sp = this.getSpecs();
    g.fillStyle = '#fff'; g.font = this.font(H * 0.019); g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText(now.toTimeString().slice(0, 5), W * 0.1, y);
    // signal bars from antenna design
    const bars = Math.max(1, Math.round(sp.signal * 4));
    for (let i = 0; i < 4; i++) { g.fillStyle = i < bars ? '#fff' : 'rgba(255,255,255,0.3)'; const bh = H * 0.004 * (i + 2); g.fillRect(W * 0.72 + i * W * 0.016, y + H * 0.008 - bh, W * 0.011, bh); }
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; rr(g, W * 0.81, y - H * 0.0075, W * 0.07, H * 0.015, 4); g.stroke();
    g.fillStyle = this.battery < 20 ? '#ff453a' : '#fff'; rr(g, W * 0.814, y - H * 0.0055, W * 0.062 * this.battery / 100, H * 0.011, 3); g.fill();
  }
  drawCutout(p) {
    const g = this.g, W = this.W, H = this.H; g.fillStyle = '#000';
    const c = p.screen.cutout;
    if (c === 'island') { rr(g, W * 0.36, H * 0.012, W * 0.28, H * 0.034, H * 0.017); g.fill(); g.fillStyle = '#0d0f1a'; g.beginPath(); g.arc(W * 0.6, H * 0.029, H * 0.008, 0, 7); g.fill(); }
    else if (c === 'hole') { g.beginPath(); g.arc(W / 2, H * 0.028, H * 0.012, 0, 7); g.fill(); }
    else if (c === 'notch') { rr(g, W * 0.3, -H * 0.02, W * 0.4, H * 0.055, H * 0.02); g.fill(); }
  }
  drawLock() {
    const g = this.g, W = this.W, H = this.H, now = new Date();
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = this.font(H * 0.028, 500); g.fillText(now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }), W / 2, H * 0.16);
    g.font = this.font(H * 0.115, 700); g.fillText(now.toTimeString().slice(0, 5), W / 2, H * 0.28);
    g.font = this.font(H * 0.02, 500); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(this.getPhone().name, W / 2, H * 0.32);
    g.fillText('Tap or swipe up to open', W / 2, H * 0.93);
  }
  drawHome() {
    const g = this.g;
    for (const r of this.iconRects()) {
      const ig = g.createLinearGradient(r.x, r.y, r.x, r.y + r.s); ig.addColorStop(0, r.app.c[0]); ig.addColorStop(1, r.app.c[1]);
      g.fillStyle = ig; rr(g, r.x, r.y, r.s, r.s, r.s * 0.23); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = this.font(r.s * 0.5, 500); g.fillText(r.app.g, r.x + r.s / 2, r.y + r.s / 2 + 2);
      g.font = this.font(r.s * 0.17, 500); g.fillText(r.app.name, r.x + r.s / 2, r.y + r.s + r.s * 0.2);
    }
    // dock
    const W = this.W, H = this.H; g.fillStyle = 'rgba(255,255,255,0.18)'; rr(g, W * 0.05, H * 0.86, W * 0.9, H * 0.1, H * 0.035); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = this.font(H * 0.017, 500); g.textAlign = 'center'; g.fillText('SlabOS · ' + Math.round(this.battery) + '% battery', W / 2, H * 0.91);
  }
  header(title) { const g = this.g; g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = this.font(this.H * 0.04, 700); g.fillText(title, this.W * 0.07, this.safeTop() + this.H * 0.07); }

  // ---- apps ----
  draw_settings() {
    const g = this.g, p = this.getPhone(), s = this.getSpecs(), W = this.W, H = this.H; this.header('About');
    const rows = [['Name', p.name], ['Chip', s.chip.label], ['Memory', p.ram + ' GB'], ['Storage', p.storage + ' GB'], ['Display', s.diag.toFixed(2) + '″ · ' + p.screen.res.join(' × ') + ' · ' + p.screen.hz + ' Hz'], ['Pixel density', s.ppi + ' ppi'], ['Battery', s.mAh.toLocaleString() + ' mAh'], ['Size', `${p.h} × ${p.w} × ${p.t} mm`], ['Weight', Math.round(s.weight) + ' g'], ['Cameras', p.lenses.map(L => L.mp + ' MP').join(' + ') || 'none']];
    g.fillStyle = '#1c1c1e'; rr(g, W * 0.05, this.safeTop() + H * 0.1, W * 0.9, rows.length * H * 0.052, H * 0.02); g.fill();
    rows.forEach(([k, v], i) => { const y = this.safeTop() + H * 0.1 + i * H * 0.052 + H * 0.032; g.font = this.font(H * 0.019, 500); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(k, W * 0.09, y); g.fillStyle = '#8e8e93'; g.textAlign = 'right'; g.fillText(String(v).slice(0, 34), W * 0.91, y); });
  }
  draw_battery() {
    const g = this.g, s = this.getSpecs(), W = this.W, H = this.H; this.header('Battery');
    g.fillStyle = '#30d158'; g.font = this.font(H * 0.08, 700); g.textAlign = 'center'; g.fillText(Math.round(this.battery) + '%', W / 2, H * 0.3);
    g.fillStyle = '#ccc'; g.font = this.font(H * 0.021, 500);
    [`${s.mAh.toLocaleString()} mAh · ${s.batteryWh.toFixed(1)} Wh`, `About ${s.hours.toFixed(1)} h of screen-on time`, `Chip holds ${Math.round(s.throttle * 100)}% speed under long load`].forEach((t, i) => g.fillText(t, W / 2, H * (0.38 + i * 0.045)));
    const bw = W * 0.8, x = W * 0.1, y = H * 0.55; g.fillStyle = '#1c1c1e'; rr(g, x, y, bw, H * 0.18, 20); g.fill();
    for (let i = 0; i < 24; i++) { const h = H * 0.12 * (0.3 + 0.7 * Math.abs(Math.sin(i * 0.7 + 1))); g.fillStyle = '#30d158'; g.fillRect(x + 12 + i * (bw - 24) / 24, y + H * 0.15 - h, (bw - 24) / 24 - 4, h); }
  }
  draw_clock() {
    const g = this.g, W = this.W, H = this.H, now = new Date(), cx = W / 2, cy = H * 0.4, R = W * 0.36;
    g.strokeStyle = '#333'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.strokeStyle = i % 5 ? '#555' : '#fff'; g.lineWidth = i % 5 ? 2 : 4; g.beginPath(); g.moveTo(cx + Math.sin(a) * R * 0.9, cy - Math.cos(a) * R * 0.9); g.lineTo(cx + Math.sin(a) * R * (i % 5 ? 0.95 : 0.84), cy - Math.cos(a) * R * (i % 5 ? 0.95 : 0.84)); g.stroke(); }
    const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = now.getHours() % 12 + m / 60;
    const hand = (a, l, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); g.stroke(); };
    hand(h / 12 * Math.PI * 2, R * 0.5, 10, '#fff'); hand(m / 60 * Math.PI * 2, R * 0.75, 7, '#fff'); hand(s / 60 * Math.PI * 2, R * 0.85, 3, '#ff9f0a');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = this.font(H * 0.06, 300); g.fillText(now.toTimeString().slice(0, 8), W / 2, H * 0.75);
  }
  calcKeys() { const W = this.W, H = this.H, k = ['C', '±', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '⌫', '=']; const s = W * 0.2, gap = W * 0.033; return k.map((t, i) => ({ t, x: gap + (i % 4) * (s + gap), y: H * 0.4 + Math.floor(i / 4) * (s + gap), s })); }
  draw_calc() {
    const g = this.g, W = this.W, H = this.H, c = this.calc;
    g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = this.font(H * (c.cur.length > 9 ? 0.05 : 0.08), 300); g.fillText(c.cur, W * 0.93, H * 0.36);
    for (const k of this.calcKeys()) { g.fillStyle = '÷×−+='.includes(k.t) ? '#ff9f0a' : 'C±%'.includes(k.t) ? '#a5a5a5' : '#333'; g.beginPath(); g.arc(k.x + k.s / 2, k.y + k.s / 2, k.s / 2, 0, 7); g.fill(); g.fillStyle = 'C±%'.includes(k.t) ? '#000' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = this.font(k.s * 0.38, 500); g.fillText(k.t, k.x + k.s / 2, k.y + k.s / 2); }
  }
  tap_calc(x, y) {
    const k = this.calcKeys().find(k => Math.hypot(x - k.x - k.s / 2, y - k.y - k.s / 2) < k.s / 2); if (!k) return; this.haptic();
    const c = this.calc, t = k.t, num = v => parseFloat(v), fmt = v => (Math.abs(v) > 1e12 || (Math.abs(v) < 1e-6 && v)) ? v.toExponential(4) : String(+v.toFixed(9));
    const run = () => { if (c.op == null) return; const a = c.prev, b = num(c.cur); c.cur = fmt(c.op === '+' ? a + b : c.op === '−' ? a - b : c.op === '×' ? a * b : b === 0 ? NaN : a / b); c.op = null; c.prev = null; };
    if (/[0-9]/.test(t)) c.cur = c.fresh || c.cur === '0' ? t : c.cur + t, c.fresh = false;
    else if (t === '.') { if (!c.cur.includes('.')) c.cur += '.'; c.fresh = false; }
    else if (t === 'C') Object.assign(c, { cur: '0', prev: null, op: null });
    else if (t === '⌫') c.cur = c.cur.length > 1 ? c.cur.slice(0, -1) : '0';
    else if (t === '±') c.cur = fmt(-num(c.cur));
    else if (t === '%') c.cur = fmt(num(c.cur) / 100);
    else if (t === '=') { run(); c.fresh = true; }
    else { if (c.op) run(); c.prev = num(c.cur); c.op = t; c.fresh = true; }
  }
  draw_camera() {
    const g = this.g, W = this.W, H = this.H, p = this.getPhone(), L = p.lenses[this.zoom] || p.lenses[0];
    const z = L ? (/ultra/i.test(L.type) ? 0.6 : /peri|5x/i.test(L.type) ? 2.6 : /tele|3x/i.test(L.type) ? 1.7 : 1) : 1;
    g.save(); g.beginPath(); g.rect(0, H * 0.1, W, H * 0.65); g.clip();
    g.translate(W / 2, H * 0.43); g.scale(z, z); g.translate(-W / 2, -H * 0.43);
    const sky = g.createLinearGradient(0, H * 0.1, 0, H * 0.6); sky.addColorStop(0, '#5ea8e8'); sky.addColorStop(1, '#f6c98a'); g.fillStyle = sky; g.fillRect(-W, 0, W * 3, H);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(W * 0.7, H * 0.3, W * 0.06, 0, 7); g.fill();
    const hill = (yb, amp, col, ph) => { g.fillStyle = col; g.beginPath(); g.moveTo(-W, H); for (let x = -W; x <= W * 2; x += 10) g.lineTo(x, yb + Math.sin(x * 0.01 + ph + this.t * 0.05) * amp); g.lineTo(W * 2, H); g.fill(); };
    hill(H * 0.5, 30, '#6b7fa0', 0); hill(H * 0.56, 22, '#3f6b4f', 2); hill(H * 0.64, 16, '#244a33', 4);
    g.restore();
    const sens = L ? L.mp + ' MP · ' + L.type : 'No camera';
    g.fillStyle = '#ffd60a'; g.font = this.font(H * 0.018); g.textAlign = 'center'; g.fillText(sens, W / 2, H * 0.08);
    p.lenses.forEach((Ln, i) => { const x = W / 2 + (i - (p.lenses.length - 1) / 2) * W * 0.14, y = H * 0.79; g.fillStyle = i === this.zoom ? '#ffd60a' : 'rgba(255,255,255,0.2)'; g.beginPath(); g.arc(x, y, W * 0.045, 0, 7); g.fill(); g.fillStyle = i === this.zoom ? '#000' : '#fff'; g.font = this.font(W * 0.03); g.textBaseline = 'middle'; g.fillText(/ultra/i.test(Ln.type) ? '.5' : /peri|5x/i.test(Ln.type) ? '5' : /tele|3x/i.test(Ln.type) ? '3' : '1', x, y); });
    g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, H * 0.89, W * 0.09, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, H * 0.89, W * 0.075, 0, 7); g.stroke();
    if (this.flashT && this.t - this.flashT < 0.15) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
  }
  tap_camera(x, y) {
    const p = this.getPhone(), W = this.W, H = this.H;
    p.lenses.forEach((Ln, i) => { const lx = W / 2 + (i - (p.lenses.length - 1) / 2) * W * 0.14; if (Math.hypot(x - lx, y - H * 0.79) < W * 0.05) this.zoom = i; });
    if (Math.hypot(x - W / 2, y - H * 0.89) < W * 0.1) { const c = document.createElement('canvas'); c.width = 180; c.height = 240; c.getContext('2d').drawImage(this.cv, 0, H * 0.1, W, H * 0.65, 0, 0, 180, 240); this.photos.unshift(c); this.photos.length = Math.min(this.photos.length, 24); this.flashT = this.t; this.haptic(); }
  }
  draw_photos() {
    const g = this.g, W = this.W; this.header('Photos');
    if (!this.photos.length) { g.fillStyle = '#8e8e93'; g.font = this.font(this.H * 0.022, 500); g.textAlign = 'center'; g.fillText('Take a photo in Camera', W / 2, this.H * 0.4); return; }
    const s = W / 3 - 4; this.photos.forEach((c, i) => g.drawImage(c, (i % 3) * (s + 6), this.safeTop() + this.H * 0.1 + Math.floor(i / 3) * (s * 1.33 + 6), s, s * 1.33));
  }
  snakeReset() { this.snake = { body: [[8, 12], [7, 12], [6, 12]], d: [1, 0], nd: [1, 0], food: [14, 12], acc: 0, score: 0, over: false }; }
  snakeStep() {
    const s = this.snake, N = 18, M = 26; s.d = s.nd; const h = [(s.body[0][0] + s.d[0] + N) % N, (s.body[0][1] + s.d[1] + M) % M];
    if (s.body.some(b => b[0] === h[0] && b[1] === h[1])) { s.over = true; this.haptic(); return; }
    s.body.unshift(h); if (h[0] === s.food[0] && h[1] === s.food[1]) { s.score++; s.food = [Math.floor(Math.random() * N), Math.floor(Math.random() * M)]; this.haptic(); } else s.body.pop();
  }
  draw_snake() {
    const g = this.g, W = this.W, H = this.H, s = this.snake, N = 18, M = 26, c = W / N, oy = this.safeTop() + H * 0.06;
    g.fillStyle = '#0c1a10'; g.fillRect(0, oy, W, c * M);
    g.fillStyle = '#ff453a'; g.fillRect(s.food[0] * c + 2, oy + s.food[1] * c + 2, c - 4, c - 4);
    s.body.forEach((b, i) => { g.fillStyle = i ? '#30d158' : '#a6ffb4'; g.fillRect(b[0] * c + 1, oy + b[1] * c + 1, c - 2, c - 2); });
    g.fillStyle = '#fff'; g.font = this.font(H * 0.022); g.textAlign = 'center'; g.fillText(s.over ? `Game over · ${s.score} · tap to restart` : `Score ${s.score} · swipe to steer`, W / 2, oy + c * M + H * 0.04);
  }
  tap_snake() { if (this.snake.over) this.snakeReset(); }
  draw_bench() {
    const g = this.g, W = this.W, H = this.H, s = this.getSpecs(); this.header('Benchmark');
    g.textAlign = 'center'; g.fillStyle = '#fff';
    if (!this.bench) { g.fillStyle = '#5e5ce6'; rr(g, W * 0.25, H * 0.45, W * 0.5, H * 0.07, H * 0.035); g.fill(); g.fillStyle = '#fff'; g.font = this.font(H * 0.024); g.textBaseline = 'middle'; g.fillText('Run test', W / 2, H * 0.485); g.font = this.font(H * 0.018, 500); g.fillStyle = '#aaa'; g.fillText(s.chip.label, W / 2, H * 0.4); return; }
    const t = this.bench.t, thr = 1 - (1 - s.throttle) * Math.min(1, t * 1.6);
    const single = Math.round(s.chip.score * Math.min(1, t * 2)), multi = Math.round(s.chip.multi * thr * Math.min(1, t * 1.3));
    g.font = this.font(H * 0.022, 500); g.fillStyle = '#aaa'; g.fillText(t < 1 ? 'Running…' : 'Done', W / 2, H * 0.22);
    [['Single-core', single], ['Multi-core (sustained)', multi]].forEach(([k, v], i) => { g.fillStyle = '#fff'; g.font = this.font(H * 0.06, 700); g.fillText(v.toLocaleString(), W / 2, H * (0.34 + i * 0.16)); g.fillStyle = '#8e8e93'; g.font = this.font(H * 0.02, 500); g.fillText(k, W / 2, H * (0.38 + i * 0.16)); });
    g.fillStyle = '#ff9f0a'; g.fillText(`Thermal limit: holds ${Math.round(s.throttle * 100)}% of peak`, W / 2, H * 0.7);
  }
  tap_bench(x, y) { if (!this.bench || this.bench.t >= 1) this.bench = { t: 0 }; }

  drawCracks(k) { // k: 0..1 shattered screen
    const g = this.g, W = this.W, H = this.H; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cx = W * 0.62, cy = H * 0.7; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2;
    const n = Math.round(8 + k * 18);
    for (let i = 0; i < n; i++) { let a = r() * 6.28, x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 8; s++) { a += (r() - 0.5) * 0.6; x += Math.cos(a) * W * 0.08 * k; y += Math.sin(a) * W * 0.08 * k; g.lineTo(x, y); } g.stroke(); }
    for (let ring = 1; ring < 4; ring++) { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.28, rr2 = ring * W * 0.07 * k * (0.8 + r() * 0.4); const x = cx + Math.cos(a) * rr2, y = cy + Math.sin(a) * rr2; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }
}
