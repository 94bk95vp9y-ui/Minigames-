import { h, fill, stage2d, COL } from '../../ui/kit.js';
import { W, H, R, POCKETS, start, step, run, freeSpot } from './physics.js';
const TINT = ['#fff3dc', '#ffc81e', '#2b55f5', '#f23c22', '#7a3ff0', '#ff8a2b', '#00c27a', '#8b1242', '#17130e'], PAPER = '#fff3dc', INK = '#17130e', PI = Math.PI;
const M = 9; // Rahmenbreite
export function ball(g, i, x, y, r = R, spin = 0) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#17130e66'; g.beginPath(); g.arc(r * 0.24, r * 0.34, r, 0, 7); g.fill();
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = i > 8 ? PAPER : TINT[i]; g.fill(); g.clip();
  g.rotate(spin);
  if (i > 8) { g.fillStyle = TINT[i - 8]; g.fillRect(-r, -r * 0.56, 2 * r, r * 1.12); }
  if (i) { g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, r * 0.54, 0, 7); g.fill(); g.fillStyle = INK; g.font = `850 condensed ${r * 0.82}px Anybody`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i, 0, r * 0.1); }
  g.restore();
}
export default function mount(root, api) {
  const me = api.me, o = 1 - me;
  let v = null, aim = [0, -1], power = 0, spin = 0, cue = null, drag = null, sim = null, simEnd = 0, simT = 0, rot = [], seen = 0, theirs = null, sentAim = 0, sent = 0, falls = [];
  let y0 = null;
  const s2 = stage2d(W + 2 * M, H + 2 * M, paint), el = s2.el;
  const knob = h('i'), rail = h('div.power', { role: 'slider', 'aria-label': 'Kraft', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, h('span'), knob);
  const spins = [[1, 'Nachläufer', '↑'], [0, 'Normal', '•'], [-1, 'Rückläufer', '↓']].map(([k, n, t]) => h('button', { 'aria-label': n, onclick: () => { spin = k; api.play('tap'); api.toast(n, 900); tools(); } }, t));
  const wheel = h('div.finewheel', { 'aria-label': 'Fein zielen', role: 'slider', 'aria-valuenow': 0 });
  const trays = [h('div.tray'), h('div.tray')], pit = h('div.pit', trays[0], trays[1]);
  root.append(pit, h('div.poolrow', h('div.cuetools', h('div.spin', spins), wheel), h('div.fitbox', el), rail));
  const mine = () => v?.turn === me && !sim && sent !== v.n + 1 && !api.over();
  const tools = () => { spins.forEach((b, i) => b.classList.toggle('on', [1, 0, -1][i] === spin)); for (const q of [rail, wheel]) q.classList.toggle('off', !mine()); rail.style.setProperty('--p', power); };
  const balls = () => { const b = v.balls.map((q) => q); if (cue && v.hand && v.turn === me) b[0] = cue; return b; };

  // Zielhilfe: erster Kontakt der Weißen auf gerader Linie
  function trace(b, [dx, dy]) {
    const [x, y] = b[0]; let t = 1e9, hit = -1;
    if (dx) t = Math.min(t, ((dx > 0 ? W - R : R) - x) / dx); if (dy) t = Math.min(t, ((dy > 0 ? H - R : R) - y) / dy);
    b.forEach((q, i) => { if (!q || !i) return; const ex = q[0] - x, ey = q[1] - y, k = ex * dx + ey * dy, d2 = ex * ex + ey * ey - k * k; if (k <= 0 || d2 >= 4 * R * R) return; const n = k - Math.sqrt(4 * R * R - d2); if (n < t) { t = n; hit = i; } });
    return { x: x + dx * t, y: y + dy * t, hit };
  }
  function table(g) {
    g.fillStyle = INK; g.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    g.fillStyle = '#0b4435'; g.fillRect(-3.6, -3.6, W + 7.2, H + 7.2); g.fillStyle = '#17a871'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#fff3dc66'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 150); g.lineTo(W, 150); g.stroke(); g.beginPath(); g.arc(W / 2, 150, 14, 0, PI); g.stroke(); g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(W / 2, 56, 0.9, 0, 7); g.fill();
    g.fillStyle = INK; for (const [x, y, r] of POCKETS) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#ffc81e'; for (let k = 1; k < 8; k++) if (k !== 4) for (const x of [-6.3, W + 6.3]) { g.beginPath(); g.arc(x, k * 25, 0.9, 0, 7); g.fill(); } for (let k = 1; k < 4; k++) for (const y of [-6.3, H + 6.3]) { g.beginPath(); g.arc(k * 25, y, 0.9, 0, 7); g.fill(); }
  }
  function line(g, b, dir, col, pull) {
    const t = trace(b, dir), [x, y] = b[0];
    g.strokeStyle = col; g.lineWidth = 0.6; g.setLineDash([2, 1.6]); g.beginPath(); g.moveTo(x + dir[0] * R, y + dir[1] * R); g.lineTo(t.x, t.y); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(t.x, t.y, R, 0, 7); g.stroke();
    if (t.hit > 0) {
      const q = b[t.hit], nx = (q[0] - t.x) / (2 * R), ny = (q[1] - t.y) / (2 * R), k = dir[0] * nx + dir[1] * ny, tx = dir[0] - k * nx, ty = dir[1] - k * ny;
      g.lineWidth = 0.9; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + nx * (5 + 16 * k), q[1] + ny * (5 + 16 * k)); g.stroke();
      g.lineWidth = 0.5; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x + tx * 14, t.y + ty * 14); g.stroke();
      if (v.turn === me && !v.aims.includes(t.hit)) { g.strokeStyle = '#17130e'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(q[0] - 2, q[1] - 2); g.lineTo(q[0] + 2, q[1] + 2); g.moveTo(q[0] + 2, q[1] - 2); g.lineTo(q[0] - 2, q[1] + 2); g.stroke(); }
    }
    const a = 4 + pull * 0.16; g.save(); g.translate(x, y); g.rotate(Math.atan2(dir[1], dir[0])); const stick = (x0, x1, c) => { const w = (x) => 0.7 + (-x - a) / 78 * 0.9; g.fillStyle = c; g.beginPath(); g.moveTo(x0, -w(x0)); g.lineTo(x1, -w(x1)); g.lineTo(x1, w(x1)); g.lineTo(x0, w(x0)); g.fill(); };
    stick(-a - 78, -a - 42, '#8a4320'); stick(-a - 42, -a - 3, '#ffc81e'); stick(-a - 3, -a, PAPER); g.restore();
  }
  function paint(g) {
    s2.layer('table', 0, (q) => { q.translate(M, M); table(q); }); g.translate(M, M);
    if (!v) return;
    if (sim) {
      const want = Math.min(simEnd, Math.floor((performance.now() - simT) / 1000 * 240)), before = sim.b.map((q) => q && [q.x, q.y]);
      while (sim.steps < want) { sim.hits = 0; sim.bank = 0; const n = sim.potted.length, go = step(sim); if (sim.hits > 6 && performance.now() - (sim.noise || 0) > 35) { sim.noise = performance.now(); api.play('click'); } if (sim.potted.length > n) { api.play('pot'); api.buzz(25); const f = sim.fall.at(-1); falls.push({ i: f[0], k: f[1], t: performance.now() }); const w = v.last.p, i = f[0], ok = i && (v.nine || (i !== 8 && (!v.groups || v.groups[w] === +(i > 8)))); if (ok) { sim.good = (sim.good || 0) + 1; api.hit(s2.px(POCKETS[f[1]][0] + M, POCKETS[f[1]][1] + M), { p: w, mine: w === me, lv: v.nine && i === 9 ? 3 : sim.good > 1 ? 2 : 1, text: sim.good > 1 ? `${sim.good} auf einmal!` : '' }); } } if (!go) break; }
      sim.b.forEach((q, i) => { if (q && before[i]) rot[i] = (rot[i] || 0) + (q.x - before[i][0] + q.y - before[i][1]) / R * 0.5; });
      if (want >= simEnd) { sim = null; tools(); trayPaint(); }
    }
    falls = falls.filter((f) => { const k = (performance.now() - f.t) / 220; if (k > 1) return false; const p = POCKETS[f.k]; g.globalAlpha = 1 - k; ball(g, f.i, p[0], p[1], R * (1 - k * 0.6)); g.globalAlpha = 1; return true; });
    const b = sim ? sim.b.map((q) => q && [q.x, q.y]) : balls();
    if (!sim && v.turn !== null) for (const i of v.aims) if (b[i] && v.turn === me && v.aims.length < 8) { g.strokeStyle = '#fff3dccc'; g.lineWidth = 0.5; g.beginPath(); g.arc(b[i][0], b[i][1], R + 1 + Math.sin(performance.now() / 260) * 0.35, 0, 7); g.stroke(); }
    if (mine()) line(g, b, aim, '#fff3dc', power); else if (!sim && theirs && v.turn === o && theirs.n === v.n) { if (theirs.at) b[0] = theirs.at; line(g, b, theirs.d, COL[o], theirs.p); }
    b.forEach((q, i) => { if (q) ball(g, i, q[0], q[1], R, rot[i] || 0); });
    if (mine() && v.hand && b[0]) { g.strokeStyle = '#ffc81e'; g.lineWidth = 0.7; g.setLineDash([1.6, 1.2]); g.beginPath(); g.arc(b[0][0], b[0][1], R + 2.4, performance.now() / 700, performance.now() / 700 + 6.28); g.stroke(); g.setLineDash([]); }
  }
  const tell = (force) => { const n = Date.now(); if (!force && n - sentAim < 160) return; sentAim = n; api.fx({ n: v.n, d: aim, p: power, at: v.hand ? balls()[0] : null }); };
  // Zielen: Der Queue springt nie zum Finger, er dreht sich mit der Wischbewegung um die Weiße. Langsam gewischt dreht er feiner.
  let last = null;
  const turn = (a) => { const c = Math.cos(a), n = Math.sin(a), [x, y] = aim, l = Math.hypot(x, y); aim = [(x * c - y * n) / l, (x * n + y * c) / l]; tell(); };
  const spot = (e) => s2.at(e).map((k) => k - M);
  el.addEventListener('pointerdown', (e) => {
    if (!mine() || drag || y0 !== null) return;
    el.setPointerCapture(e.pointerId);
    const [x, y] = spot(e), b = balls()[0];
    drag = v.hand && Math.hypot(b[0] - x, b[1] - y) < 12 ? 'cue' : 'aim'; last = { id: e.pointerId, x, y, px: e.clientX, py: e.clientY, t: e.timeStamp, ox: b[0] - x, oy: b[1] - y };
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== last.id || !mine()) return;
    const [x, y] = spot(e), b = balls()[0];
    if (drag === 'cue') { const nx = Math.max(R, Math.min(W - R, x + last.ox)), ny = Math.max(v.brk ? 150 : R, Math.min(H - R, y + last.oy)); if (freeSpot(v.balls, nx, ny)) cue = [Math.round(nx * 100) / 100, Math.round(ny * 100) / 100]; tell(); return; }
    const rx = (x + last.x) / 2 - b[0], ry = (y + last.y) / 2 - b[1], l = Math.max(34, Math.hypot(rx, ry)), speed = Math.hypot(e.clientX - last.px, e.clientY - last.py) / Math.max(4, e.timeStamp - last.t);
    const a = (rx * (y - last.y) - ry * (x - last.x)) / (l * l) * Math.min(1, 0.35 + speed * 2.2);
    Object.assign(last, { x, y, px: e.clientX, py: e.clientY, t: e.timeStamp }); if (a) turn(a);
  });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => { if (drag && e.pointerId === last.id) { drag = null; if (v) tell(true); } });
  // Rädchen für die letzten Millimeter
  let w0 = null, roll = 0;
  wheel.addEventListener('pointerdown', (e) => { if (!mine()) return; wheel.setPointerCapture(e.pointerId); w0 = e.clientY; });
  wheel.addEventListener('pointermove', (e) => { if (w0 === null || !mine()) return; const d = e.clientY - w0, was = Math.round(roll / 12); w0 = e.clientY; roll += d; wheel.style.setProperty('--r', `${roll}px`); if (Math.round(roll / 12) !== was) api.play('tick'); turn(-d * 0.0011); });
  for (const t of ['pointerup', 'pointercancel']) wheel.addEventListener(t, () => { if (w0 !== null) { w0 = null; if (v) tell(true); } });
  wheel.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  rail.addEventListener('pointerdown', (e) => { if (!mine() || drag) return; rail.setPointerCapture(e.pointerId); y0 = e.clientY; });
  rail.addEventListener('pointermove', (e) => { if (y0 === null) return; power = Math.round(Math.max(0, Math.min(1, (e.clientY - y0) / (rail.clientHeight * 0.72))) * 100); tools(); tell(); });
  rail.addEventListener('pointerup', () => {
    if (y0 === null) return; y0 = null;
    if (power > 2 && mine()) { sent = v.n + 1; api.act({ t: 'shot', dx: Math.round(aim[0] * 10000), dy: Math.round(aim[1] * 10000), pw: power, sp: spin, at: v.hand ? balls()[0] : undefined }); }
    power = 0; tools();
  });
  rail.addEventListener('pointercancel', () => { y0 = null; power = 0; tools(); });
  rail.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  function trayPaint() {
    [me, o].forEach((p, k) => {
      if (v.nine) { fill(trays[k], k ? '' : v.balls.map((q, i) => (i ? h('i', { class: `mb b${i}${q ? '' : ' out'}` }, i) : null))); return; }
      const g = v.groups?.[p]; fill(trays[k], g === undefined ? h('small', k ? '' : 'Noch offen: Versenke eine Kugel') : [1, 2, 3, 4, 5, 6, 7].map((n) => n + g * 8).concat(8).map((i) => h('i', { class: `mb b${i}${v.balls[i] ? '' : ' out'}` }, i)));
    });
  }
  s2.loop(() => !!sim || falls.length > 0 || (mine() && (v.hand || v.aims.length < 8) ? 'slow' : false));
  return {
    destroy: s2.stop, wait: () => (sim ? Math.max(0, simEnd / 240 * 1000 - (performance.now() - simT)) + 60 : 0),
    fx(d) { if (Array.isArray(d.d) && d.d.every(Number.isFinite)) theirs = d; },
    update(n, prev) {
      const fresh = prev && n.last && n.last.n !== seen;
      v = n; seen = n.last?.n || 0;
      if (fresh) { const l = n.last, dry = start(l.from, l.shot); while (step(dry)); simEnd = dry.steps; sim = start(l.from, l.shot); simT = performance.now(); rot = []; cue = null; theirs = null; spin = 0; api.play('putt'); setTimeout(() => { if (v !== n || api.over()) return; if (l.foul) { api.toast(l.p === me ? `Foul: ${l.foul}` : `Foul von ${api.names[o]}! Leg die Weiße frei hin.`, 2600); api.play('bad'); } else if (l.msg === 'group') api.toast(n.groups[me] ? 'Du spielst die Halben (9 bis 15)' : 'Du spielst die Vollen (1 bis 7)', 2600); }, simEnd / 240 * 1000 + 80); } else trayPaint();
      if (n.turn === me && n.balls[0]) { const b = n.balls[0], to = (i) => { const t = n.balls[i], l = Math.hypot(t[0] - b[0], t[1] - b[1]) || 1; return [(t[0] - b[0]) / l, (t[1] - b[1]) / l]; }, l = n.aims.filter((i) => n.balls[i]), free = l.find((i) => trace(n.balls, to(i)).hit === i) ?? l[0]; if (free && !drag) aim = to(free); } // zeigt zu Beginn auf eine Kugel, die frei liegt
      tools();
      if (n.turn !== me) return;
      return n.brk ? 'Anstoß! Wischen zum Drehen' : n.hand ? 'Freie Weiße: Verschieb sie mit dem Finger' : n.nine ? `Triff zuerst die ${n.aims[0]}` : n.aims[0] === 8 && n.aims.length === 1 ? 'Jetzt die Acht!' : undefined;
    },
  };
}
export { run };
