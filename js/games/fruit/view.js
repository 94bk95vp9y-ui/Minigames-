import { h, stage2d, timer } from '../../ui/kit.js';
import { seeded } from '../util.js';
import { raceText } from '../race.js';
import { FRUITS, BIG, worthOf } from './rules.js';
import { W, H, L, RR, FLOOR, LINE, STONE, radius, ball, advance } from './physics.js';
const K = '#17130e', P = '#fff3dc', TINT = ['#8b1242', '#ff9fca', '#7a3ff0', '#ff8a2b', '#ffe25a', '#8a4320', '#00c27a', '#ffb394', '#ffc81e', '#6b3320', '#0b4435'];
function fruit(g, l, x, y, r, a = 0, mood = 0) {
  g.save(); g.translate(x, y); g.scale(r / 10, r / 10); g.save(); g.rotate(a);
  const c = (X, Y, R, f) => { g.fillStyle = f; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); }, leaf = (f = '#0c8a5b') => { g.fillStyle = f; g.beginPath(); g.ellipse(3.4, -10.6, 3.6, 1.8, -0.5, 0, 7); g.fill(); }, stem = () => { g.strokeStyle = K; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -8.5); g.quadraticCurveTo(0, -12, 2, -13); g.stroke(); };
  if (l === STONE) { g.fillStyle = K; g.beginPath(); for (let i = 0; i < 9; i++) { const q = i / 9 * 6.283; g.lineTo(Math.cos(q) * (i % 2 ? 10 : 9), Math.sin(q) * (i % 2 ? 9.4 : 10)); } g.fill(); }
  else {
    if (l === 8) { g.fillStyle = '#0c8a5b'; for (const k of [-0.5, 0, 0.5]) { g.save(); g.rotate(k); g.beginPath(); g.moveTo(-2.4, -8); g.lineTo(0, -15); g.lineTo(2.4, -8); g.fill(); g.restore(); } }
    if (l === 0 || l === 2 || l === 6 || l === 7) stem();
    c(0, 0, 10, TINT[l]); g.save(); g.beginPath(); g.arc(0, 0, 10, 0, 7); g.clip();
    if (l === 1) { g.fillStyle = P; for (const [X, Y] of [[-5, -3], [5, -3], [-7, 3], [7, 3], [0, -6], [-3, 7], [4, 7.5]]) { g.beginPath(); g.ellipse(X, Y, 0.7, 1.1, 0, 0, 7); g.fill(); } }
    if (l === 3 || l === 4) { g.fillStyle = '#17130e22'; for (const [X, Y] of [[-6, -4], [6, -5], [7, 3], [-7, 3], [0, 8]]) { g.beginPath(); g.arc(X, Y, 0.7, 0, 7); g.fill(); } }
    if (l === 5) { c(0, 0, 8.3, '#a8d64a'); c(0, 0, 2.8, P); g.fillStyle = K; for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283; g.beginPath(); g.ellipse(Math.cos(q) * 4.6, Math.sin(q) * 4.6, 0.45, 0.9, q + 1.57, 0, 7); g.fill(); } }
    if (l === 7) { g.strokeStyle = '#e07a55'; g.lineWidth = 1; g.beginPath(); g.arc(9, 0, 11, 2.3, 4); g.stroke(); }
    if (l === 8) { g.strokeStyle = '#c98a00'; g.lineWidth = 0.7; for (let i = -20; i < 22; i += 5) { g.beginPath(); g.moveTo(i, -10); g.lineTo(i + 20, 10); g.moveTo(i, 10); g.lineTo(i + 20, -10); g.stroke(); } }
    if (l === 9) { g.strokeStyle = '#8a4f2c'; g.lineWidth = 0.9; for (const R of [7.6, 5.2]) { g.beginPath(); g.arc(-4, -4, R, 0, 7); g.stroke(); } }
    if (l === 10) { g.fillStyle = '#17a871'; for (const X of [-7.4, -2.6, 2.6, 7.4]) { g.beginPath(); g.moveTo(X * 0.3, -10); for (let Y = -10; Y <= 10; Y += 2.5) g.lineTo(X * (1 - (Y / 13) ** 2) + (Y / 2.5 % 2 ? 0.7 : -0.7), Y); g.lineTo(X * 0.3 + 0.4, 10); for (let Y = 10; Y >= -10; Y -= 2.5) g.lineTo(X * (1 - (Y / 13) ** 2) + 1.6, Y); g.fill(); } }
    g.restore(); if (l === 2 || l === 6 || l === 7 || l === 1) leaf();
  }
  g.restore(); // Gesicht dreht sich nicht mit, so bleibt es lesbar
  g.rotate(Math.sin(a) * 0.35); const light = l === STONE || l === 0 || l === 2 || l >= 9; g.fillStyle = light ? P : K; for (const X of [-3, 3]) { g.beginPath(); g.arc(X, 0.2, mood ? 1.5 : 1.1, 0, 7); g.fill(); } g.strokeStyle = light ? P : K; g.lineWidth = 0.9; g.beginPath(); if (l === STONE) { g.moveTo(-2.4, 4.6); g.lineTo(2.4, 4.6); } else if (mood) g.arc(0, 3.8, 1.3, 0, 7); else g.arc(0, 1.8, 2.2, 0.3, 2.84); g.stroke(); g.restore();
}
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, list = [], pick = null, cur = 0, next = 0, x = W / 2, hold = false, cool = 0, last = 0, pts = 0, top = 0, k = 0, got = 0, dead = false, send = 0, puffs = [], danger = 0;
  const s = stage2d(W, H, (g) => {
    const n = performance.now(), dt = Math.min(0.033, (n - last) / 1000); last = n; const go = v && !dead && !api.paused() && !api.over();
    if (go) {
      cool = Math.max(0, cool - dt); advance(list, dt, merge);
      while (got < v.junk && list.length < 70) { got++; list.push(ball(STONE, 20 + Math.random() * 60, -4)); api.play('pot'); api.pop(s.px(W / 2, 20), 'Stein für dich!', { lv: 1 }); }
      danger = Math.max(0, ...list.map((b) => b.over)); if (danger > 2) { dead = true; api.act({ t: 'out', n: pts }); api.play('boom'); api.shake(s.el, 3); api.buzz([60, 40, 90]); }
      if (send && n > send) { send = 0; api.act({ t: 'n', n: pts, top, k: Math.min(4, k) }); k = 0; }
    }
    g.fillStyle = K; g.fillRect(0, LINE - 6, L, H); g.fillRect(RR, LINE - 6, W - RR, H); g.fillRect(0, FLOOR, W, H); g.fillStyle = P; g.fillRect(L, LINE - 6, RR - L, FLOOR - LINE + 6);
    g.fillStyle = danger > 0.3 ? (Math.floor(n / 120) % 2 ? '#ff8a2b' : K) : '#17130e40'; for (let i = L; i < RR; i += 6) g.fillRect(i, LINE, 3.4, 0.9);
    if (!dead && v) { const r = radius(cur), X = Math.max(L + r, Math.min(RR - r, x)); if (hold && !cool) { g.fillStyle = '#17130e30'; for (let Y = 20; Y < FLOOR; Y += 5) g.fillRect(X - 0.4, Y, 0.8, 2.6); } g.globalAlpha = cool ? 0.35 : 1; fruit(g, cur, X, Math.max(r + 0.5, 11), r); g.globalAlpha = 1; fruit(g, next, W - 6, 6, 4.2); }
    for (const b of list) { const q = b.grow ? 1 + 0.2 * Math.sin(Math.min(1, b.grow) * 3.14) : 1; if (b.grow) { b.grow += dt * 4.5; if (b.grow > 1) b.grow = 0; } fruit(g, b.l, b.x, b.y, b.r * q, b.a, b.over > 0.6 || b.vy > 90); }
    puffs = puffs.filter((f) => { f.t += dt * 3; if (f.t > 1) return false; g.strokeStyle = f.c; g.lineWidth = 2.4 * (1 - f.t); g.beginPath(); g.arc(f.x, f.y, f.r * (1 + f.t * 0.7), 0, 7); g.stroke(); return true; });
  });
  function merge(a, b) {
    const X = (a.x + b.x) / 2, Y = (a.y + b.y) / 2, l = a.l + 1, r0 = a.r;
    for (let i = list.length; i--;) { const q = list[i]; if (q.l === STONE && Math.hypot(q.x - X, q.y - Y) < r0 * 1.9 + q.r) { puffs.push({ x: q.x, y: q.y, r: q.r, t: 0, c: K }); list.splice(i, 1); pts += 2; } }
    if (l < FRUITS.length) { const c = ball(l, X, Y); c.grow = 0.01; c.vx = (a.vx + b.vx) / 2; c.vy = (a.vy + b.vy) / 2 - 12; c.age = Math.min(a.age, b.age); list.push(c); }
    pts += l < FRUITS.length ? worthOf(l) : 100; top = Math.max(top, Math.min(10, l)); puffs.push({ x: X, y: Y, r: r0, t: 0, c: TINT[a.l] }); if (l >= BIG) k++;
    if (!send) send = performance.now() + 260;
    const lv = l >= 9 ? 4 : l >= 7 ? 3 : l >= 5 ? 2 : 1; if (l >= 4) api.hit(s.px(X, Y), { lv, text: l >= BIG ? (FRUITS[l]?.[0] ?? 'Riesensalat!') : '' }); else api.step();
  }
  const aim = (e) => { x = s.at(e)[0]; };
  s.el.addEventListener('pointerdown', (e) => { if (dead) return; s.el.setPointerCapture(e.pointerId); hold = true; aim(e); });
  s.el.addEventListener('pointermove', (e) => { if (hold) aim(e); });
  s.el.addEventListener('pointercancel', () => { hold = false; });
  s.el.addEventListener('pointerup', (e) => { if (!hold) return; hold = false; if (dead || cool || !v || v.out[me] || api.paused() || api.over()) return; aim(e); const r = radius(cur); list.push(ball(cur, Math.max(L + r, Math.min(RR - r, x)) + (Math.random() - 0.5) * 0.3, Math.max(r + 0.5, 11))); cur = next; next = pick(); cool = 0.42; api.play('drop'); });
  const t = timer(api, 180000); root.append(t.el, h('div.fitbox', s.el)); s.loop();
  return {
    destroy() { s.stop(); t.stop(); }, wait: () => 0,
    update(n, prev) {
      v = n; t.total(n.time);
      if (!pick) { const r = seeded(n.seed + (n.num ? 7 : 0)); pick = () => Math.floor(r() * (r() < 0.5 ? 3 : 5)); cur = pick(); next = pick(); pts = n.num; top = n.top[me]; got = n.junk; dead = n.out[me]; }
      if (prev && n.sent > prev.sent) api.toast(`${api.names[o]} bekommt einen Stein!`, 1300);
      if (prev && n.out[o] && !prev.out[o] && !n.out[me]) { api.play('turn'); api.buzz(30); }
      return raceText(api, n, n.out[o] || n.out[me] ? '' : 'Gleiches zu Gleichem');
    },
  };
}
export { fruit };
