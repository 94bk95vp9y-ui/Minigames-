import { h, fill, stage2d, COL } from '../../ui/kit.js';
import { W, H, R, POCKETS, start, step, run, freeSpot } from './physics.js';
const TINT = ['#fffdf5', '#f6c324', '#2f6fe0', '#e2412f', '#7b46c9', '#f08227', '#23935a', '#8e2a35', '#20202a'];
const M = 9; // Rahmenbreite
export function ball(g, i, x, y, r = R, spin = 0) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#0005'; g.beginPath(); g.arc(r * 0.28, r * 0.42, r, 0, 7); g.fill();
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = i > 8 ? '#fffdf5' : TINT[i]; g.fill(); g.clip();
  g.rotate(spin);
  if (i > 8) { g.fillStyle = TINT[i - 8]; g.fillRect(-r, -r * 0.56, 2 * r, r * 1.12); }
  if (i) { g.fillStyle = '#fffdf5'; g.beginPath(); g.arc(0, 0, r * 0.5, 0, 7); g.fill(); g.fillStyle = '#1b1222'; g.font = `700 ${r * 0.72}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i, 0, r * 0.05); }
  g.rotate(-spin);
  const s = g.createRadialGradient(-r * 0.35, -r * 0.45, 0, 0, 0, r * 1.05); s.addColorStop(0, '#fffc'); s.addColorStop(0.28, '#fff2'); s.addColorStop(0.7, '#0000'); s.addColorStop(1, '#0007');
  g.fillStyle = s; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
}
export default function mount(root, api) {
  const me = api.me, o = 1 - me;
  let v = null, aim = [0, -1], power = 0, spin = 0, cue = null, drag = null, sim = null, simEnd = 0, simT = 0, rot = [], seen = 0, theirs = null, sentAim = 0, sent = 0, falls = [];
  const s2 = stage2d(W + 2 * M, H + 2 * M, paint), el = s2.el;
  const knob = h('i'), rail = h('div.power', { role: 'slider', 'aria-label': 'Kraft', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, h('span'), knob);
  const spins = [[1, 'Nachläufer', '↑'], [0, 'Normal', '•'], [-1, 'Rückläufer', '↓']].map(([k, n, t]) => h('button', { 'aria-label': n, onclick: () => { spin = k; api.play('tap'); api.toast(n, 900); tools(); } }, t));
  const trays = [h('div.tray'), h('div.tray')], pit = h('div.pit', trays[0], trays[1]);
  root.append(pit, h('div.poolrow', h('div.spin', spins), h('div.fitbox', el), rail));
  const mine = () => v?.turn === me && !sim && sent !== v.n + 1 && !api.over();
  const tools = () => { spins.forEach((b, i) => b.classList.toggle('on', [1, 0, -1][i] === spin)); rail.classList.toggle('off', !mine()); rail.style.setProperty('--p', power); };
  const balls = () => { const b = v.balls.map((q) => q); if (cue && v.hand && v.turn === me) b[0] = cue; return b; };

  // Zielhilfe: erster Kontakt der Weißen auf gerader Linie
  function trace(b, [dx, dy]) {
    const [x, y] = b[0]; let t = 1e9, hit = -1;
    if (dx) t = Math.min(t, ((dx > 0 ? W - R : R) - x) / dx); if (dy) t = Math.min(t, ((dy > 0 ? H - R : R) - y) / dy);
    b.forEach((q, i) => { if (!q || !i) return; const ex = q[0] - x, ey = q[1] - y, k = ex * dx + ey * dy, d2 = ex * ex + ey * ey - k * k; if (k <= 0 || d2 >= 4 * R * R) return; const n = k - Math.sqrt(4 * R * R - d2); if (n < t) { t = n; hit = i; } });
    return { x: x + dx * t, y: y + dy * t, hit };
  }
  function table(g) {
    const wood = g.createLinearGradient(-M, 0, W + M, 0); wood.addColorStop(0, '#7a4526'); wood.addColorStop(0.5, '#9c5c34'); wood.addColorStop(1, '#6b3a1f');
    g.fillStyle = wood; g.beginPath(); g.roundRect(-M, -M, W + 2 * M, H + 2 * M, 8); g.fill();
    g.fillStyle = '#0d5a43'; g.beginPath(); g.roundRect(-3.6, -3.6, W + 7.2, H + 7.2, 3); g.fill();
    const felt = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 130); felt.addColorStop(0, '#23936c'); felt.addColorStop(1, '#136048'); g.fillStyle = felt; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#ffffff24'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, 150); g.lineTo(W, 150); g.stroke(); g.beginPath(); g.arc(W / 2, 150, 14, 0, Math.PI); g.stroke(); g.fillStyle = '#ffffff40'; g.beginPath(); g.arc(W / 2, 56, 0.9, 0, 7); g.fill();
    for (const [x, y, r] of POCKETS) { g.fillStyle = '#c9a15a'; g.beginPath(); g.arc(x, y, r + 0.9, 0, 7); g.fill(); const p = g.createRadialGradient(x, y, r * 0.3, x, y, r); p.addColorStop(0, '#000'); p.addColorStop(1, '#15120f'); g.fillStyle = p; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#ffe9b8'; for (let k = 1; k < 8; k++) if (k !== 4) for (const x of [-6.3, W + 6.3]) { g.beginPath(); g.arc(x, k * 25, 0.75, 0, 7); g.fill(); } for (let k = 1; k < 4; k++) for (const y of [-6.3, H + 6.3]) { g.beginPath(); g.arc(k * 25, y, 0.75, 0, 7); g.fill(); }
  }
  function line(g, b, dir, col, pull) {
    const t = trace(b, dir), [x, y] = b[0];
    g.strokeStyle = col; g.lineWidth = 0.6; g.setLineDash([2, 1.6]); g.beginPath(); g.moveTo(x + dir[0] * R, y + dir[1] * R); g.lineTo(t.x, t.y); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(t.x, t.y, R, 0, 7); g.stroke();
    if (t.hit > 0) {
      const q = b[t.hit], nx = (q[0] - t.x) / (2 * R), ny = (q[1] - t.y) / (2 * R), k = dir[0] * nx + dir[1] * ny, tx = dir[0] - k * nx, ty = dir[1] - k * ny;
      g.lineWidth = 0.9; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + nx * (5 + 16 * k), q[1] + ny * (5 + 16 * k)); g.stroke();
      g.lineWidth = 0.5; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x + tx * 14, t.y + ty * 14); g.stroke();
      if (v.turn === me && !v.aims.includes(t.hit)) { g.strokeStyle = '#ff5a5a'; g.lineWidth = 1; g.beginPath(); g.moveTo(q[0] - 2, q[1] - 2); g.lineTo(q[0] + 2, q[1] + 2); g.moveTo(q[0] + 2, q[1] - 2); g.lineTo(q[0] - 2, q[1] + 2); g.stroke(); }
    }
    const a = 4 + pull * 0.16; g.save(); g.translate(x, y); g.rotate(Math.atan2(dir[1], dir[0])); g.fillStyle = '#0004'; g.fillRect(-a - 78, 0.8, 78, 1.8);
    const c = g.createLinearGradient(-a - 78, 0, -a, 0); c.addColorStop(0, '#3a1f14'); c.addColorStop(0.45, '#7c3f22'); c.addColorStop(0.5, '#e8c48b'); c.addColorStop(1, '#f7e3bd');
    g.fillStyle = c; g.beginPath(); g.moveTo(-a - 78, -1.3); g.lineTo(-a, -0.6); g.lineTo(-a, 0.6); g.lineTo(-a - 78, 1.3); g.fill(); g.fillStyle = '#3d8fe0'; g.fillRect(-a - 0.4, -0.6, 0.9, 1.2); g.restore();
  }
  function paint(g) {
    g.translate(M, M); table(g);
    if (!v) return;
    if (sim) {
      const want = Math.min(simEnd, Math.floor((performance.now() - simT) / 1000 * 240)), before = sim.b.map((q) => q && [q.x, q.y]);
      while (sim.steps < want) { sim.hits = 0; sim.bank = 0; const n = sim.potted.length, go = step(sim); if (sim.hits > 6 && performance.now() - (sim.noise || 0) > 35) { sim.noise = performance.now(); api.play('click'); } if (sim.potted.length > n) { api.play('pot'); api.buzz(25); const f = sim.fall.at(-1); falls.push({ i: f[0], k: f[1], t: performance.now() }); const w = v.last.p, i = f[0], ok = i && (v.nine || (i !== 8 && (!v.groups || v.groups[w] === +(i > 8)))); if (ok) { sim.good = (sim.good || 0) + 1; api.hit(s2.px(POCKETS[f[1]][0] + M, POCKETS[f[1]][1] + M), { p: w, mine: w === me, lv: v.nine && i === 9 ? 3 : sim.good > 1 ? 2 : 1, text: sim.good > 1 ? `${sim.good} auf einmal!` : '' }); } } if (!go) break; }
      sim.b.forEach((q, i) => { if (q && before[i]) rot[i] = (rot[i] || 0) + (q.x - before[i][0] + q.y - before[i][1]) / R * 0.5; });
      if (want >= simEnd) { sim = null; tools(); trayPaint(); }
    }
    falls = falls.filter((f) => { const k = (performance.now() - f.t) / 220; if (k > 1) return false; const p = POCKETS[f.k]; g.globalAlpha = 1 - k; ball(g, f.i, p[0], p[1], R * (1 - k * 0.6)); g.globalAlpha = 1; return true; });
    const b = sim ? sim.b.map((q) => q && [q.x, q.y]) : balls();
    if (!sim && v.turn !== null) for (const i of v.aims) if (b[i] && v.turn === me && v.aims.length < 8) { g.strokeStyle = '#fff7'; g.lineWidth = 0.5; g.beginPath(); g.arc(b[i][0], b[i][1], R + 1 + Math.sin(performance.now() / 260) * 0.35, 0, 7); g.stroke(); }
    if (mine()) line(g, b, aim, '#ffffffd0', power); else if (!sim && theirs && v.turn === o && theirs.n === v.n) { if (theirs.at) b[0] = theirs.at; line(g, b, theirs.d, COL[o], theirs.p); }
    b.forEach((q, i) => { if (q) ball(g, i, q[0], q[1], R, rot[i] || 0); });
    if (mine() && v.hand && b[0]) { g.strokeStyle = '#ffc65c'; g.lineWidth = 0.7; g.setLineDash([1.6, 1.2]); g.beginPath(); g.arc(b[0][0], b[0][1], R + 2.4, performance.now() / 700, performance.now() / 700 + 6.28); g.stroke(); g.setLineDash([]); }
  }
  const tell = (force) => { const n = Date.now(); if (!force && n - sentAim < 160) return; sentAim = n; api.fx({ n: v.n, d: aim, p: power, at: v.hand ? balls()[0] : null }); };
  el.addEventListener('pointerdown', (e) => {
    if (!mine()) return;
    el.setPointerCapture(e.pointerId);
    const [x, y] = s2.at(e).map((k) => k - M), b = balls()[0], near = Math.hypot(b[0] - x, b[1] - y) < 9;
    drag = v.hand && near ? 'cue' : 'aim';
    if (drag === 'aim') { const l = Math.hypot(x - b[0], y - b[1]); if (l > 4) aim = [(x - b[0]) / l, (y - b[1]) / l]; tell(); }
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || !mine()) return;
    const [x, y] = s2.at(e).map((k) => k - M), b = balls()[0];
    if (drag === 'cue') { const nx = Math.max(R, Math.min(W - R, x)), ny = Math.max(v.brk ? 150 : R, Math.min(H - R, y)); if (freeSpot(v.balls, nx, ny)) cue = [Math.round(nx * 100) / 100, Math.round(ny * 100) / 100]; } else { const l = Math.hypot(x - b[0], y - b[1]); if (l > 4) aim = [(x - b[0]) / l, (y - b[1]) / l]; }
    tell();
  });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { if (drag) { drag = null; if (v) tell(true); } });
  let y0 = null;
  rail.addEventListener('pointerdown', (e) => { if (!mine()) return; rail.setPointerCapture(e.pointerId); y0 = e.clientY; });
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
  s2.loop();
  return {
    destroy: s2.stop, wait: () => (sim ? Math.max(0, simEnd / 240 * 1000 - (performance.now() - simT)) + 60 : 0),
    fx(d) { if (Array.isArray(d.d) && d.d.every(Number.isFinite)) theirs = d; },
    update(n, prev) {
      const fresh = prev && n.last && n.last.n !== seen;
      v = n; seen = n.last?.n || 0;
      if (fresh) { const l = n.last, dry = start(l.from, l.shot); while (step(dry)); simEnd = dry.steps; sim = start(l.from, l.shot); simT = performance.now(); rot = []; cue = null; theirs = null; spin = 0; api.play('putt'); setTimeout(() => { if (v !== n || api.over()) return; if (l.foul) { api.toast(l.p === me ? `Foul: ${l.foul}` : `Foul von ${api.names[o]}! Leg die Weiße frei hin.`, 2600); api.play('bad'); } else if (l.msg === 'group') api.toast(n.groups[me] ? 'Du spielst die Halben (9 bis 15)' : 'Du spielst die Vollen (1 bis 7)', 2600); }, simEnd / 240 * 1000 + 80); } else trayPaint();
      if (n.turn === me && n.balls[0]) { const t = n.aims.map((i) => n.balls[i]).filter(Boolean)[0], b = n.balls[0]; if (t && !drag) { const l = Math.hypot(t[0] - b[0], t[1] - b[1]) || 1; aim = [(t[0] - b[0]) / l, (t[1] - b[1]) / l]; } }
      tools();
      if (n.turn !== me) return;
      return n.brk ? 'Anstoß! Zielen, dann rechts ziehen' : n.hand ? 'Freie Weiße: Verschieb sie mit dem Finger' : n.nine ? `Triff zuerst die ${n.aims[0]}` : n.aims[0] === 8 && n.aims.length === 1 ? 'Jetzt die Acht!' : undefined;
    },
  };
}
export { run };
