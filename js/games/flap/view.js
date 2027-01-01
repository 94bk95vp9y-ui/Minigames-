import { h, stage2d, COL, DARK } from '../../ui/kit.js';
import { raceText } from '../race.js';
import { W, H, X, R, GROUND, gates, speed, hitsGate } from './rules.js';
const K = '#17130e', P = '#fff3dc', G = 300, UP = -98;
function bird(g, x, y, a, p, flap, ghost) {
  g.save(); g.translate(x, y); g.rotate(a); if (ghost) g.globalAlpha = 0.55;
  g.fillStyle = DARK[p]; g.beginPath(); g.moveTo(-R + 1, -1); g.lineTo(-R - 4, -3.4); g.lineTo(-R - 3, 1.6); g.fill();
  g.fillStyle = COL[p]; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.fillStyle = '#ffc81e'; g.beginPath(); g.moveTo(R - 1.2, -1.2); g.lineTo(R + 3.4, 0.5); g.lineTo(R - 1.2, 2); g.fill();
  g.fillStyle = P; g.beginPath(); g.arc(1.7, -1.5, 1.7, 0, 7); g.fill(); g.fillStyle = K; g.beginPath(); g.arc(2.3, -1.5, 0.8, 0, 7); g.fill();
  g.fillStyle = DARK[p]; g.beginPath(); g.ellipse(-1.6, 0.6, 2.9, 1.6 + flap * 1.4, -0.3 - flap * 0.7, 0, 7); g.fill(); g.restore();
}
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, gate = null, d = 0, y = 62, vy = 0, n = 0, on = false, dead = false, last = 0, flap = 0, sent = 0, foe = null, white = 0;
  const s = stage2d(W, H, (g) => {
    const now = performance.now(), dt = Math.min(0.034, (now - last) / 1000); last = now;
    const go = on && !dead && !api.paused() && gate && !api.over();
    if (go) { d += speed(n) * dt; vy += G * dt; y += vy * dt; if (y < R) { y = R; vy = 0; } }
    else if (dead && y < GROUND - R) { vy += G * dt; y = Math.min(GROUND - R, y + vy * dt); } else if (!on) y = 62 + Math.sin(now / 280) * 3;
    flap = Math.max(0, flap - dt * 5);
    g.fillStyle = '#92c9ff'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffc81e'; g.beginPath(); g.arc(76, 30, 13, 0, 7); g.fill();
    g.fillStyle = P; for (let i = 0; i < 4; i++) { const x = ((i * 43 - d * 0.16) % 172 + 172) % 172 - 20, c = 22 + (i * 29) % 46; g.beginPath(); g.arc(x, c, 4.5, 0, 7); g.arc(x + 6, c - 2.5, 5.5, 0, 7); g.arc(x + 12, c, 4.5, 0, 7); g.rect(x, c, 12, 4.5); g.fill(); }
    g.fillStyle = '#0c8a5b'; for (let i = 0; i < 6; i++) { const x = ((i * 31 - d * 0.4) % 186 + 186) % 186 - 30; g.beginPath(); g.arc(x, GROUND + 6, 19 + (i * 7) % 9, Math.PI, 0); g.fill(); }
    if (gate) for (let i = Math.max(0, n - 1); i < n + 4; i++) { const q = gate(i), x = q.x - d; if (x < -12 || x > W + 12) continue; const a = q.y - q.size / 2, b = q.y + q.size / 2; g.fillStyle = K; g.fillRect(x - 7, 0, 14, a); g.fillRect(x - 7, b, 14, GROUND - b); g.fillStyle = P; g.fillRect(x - 9, a - 6, 18, 6); g.fillRect(x - 9, b, 18, 6);
      if (v && v.points[o] === i + 1 && v.out[o]) { g.fillStyle = COL[o]; g.fillRect(x + 9, a - 6, 26, 6); g.fillStyle = P; g.font = '700 4.4px Familjen'; g.textAlign = 'left'; g.fillText(api.names[o].slice(0, 10), x + 10.5, a - 1.6); } }
    g.fillStyle = K; g.fillRect(0, GROUND, W, H); g.fillStyle = '#ffc81e'; for (let i = 0; i < 9; i++) { const x = ((i * 14 - d) % 126 + 126) % 126 - 14; g.fillRect(x, GROUND + 3, 7, 2); }
    if (foe && !v?.out[o]) { foe.d += speed(v?.points[o] || 0) * (go ? dt : 0); foe.y += (foe.to - foe.y) * Math.min(1, dt * 9); const x = X + foe.d - d; if (x > -8 && x < W + 8) bird(g, x, foe.y, 0, o, 0.5, true); }
    bird(g, X, y, Math.max(-0.5, Math.min(1.2, vy / 150)), me, flap);
    if (!on) { g.fillStyle = K; g.font = '850 semi-condensed 8px Anybody'; g.textAlign = 'center'; g.fillText('Tippen zum Flattern', W / 2, 94); }
    if (white > 0) { white -= dt * 5; g.globalAlpha = Math.max(0, white); g.fillStyle = P; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (!go) return;
    const q = gate(n); if (q.x - d < X - 7) { n++; api.act({ t: 'n', n }); api.step(Math.min(14, n % 15)); if (n % 10 === 0) api.hit(s.px(X, y), { lv: 2, text: `${n} Tore!` }); }
    if (y > GROUND - R || hitsGate(gate(n), X + d, y) || (n && hitsGate(gate(n - 1), X + d, y))) { dead = true; white = 1; vy = -60; api.act({ t: 'out', n }); api.play('bad'); api.shake(s.el, 2); api.buzz(90); }
    if (now - sent > 110) { sent = now; api.fx({ d: Math.round(d * 10) / 10, y: Math.round(y * 10) / 10 }); }
  });
  const tap = () => { if (dead || !v || v.out[me] || api.paused() || api.over()) return; on = true; vy = UP; flap = 1; api.play('tock'); };
  root.append(h('div.fitbox', s.el)); root.addEventListener('pointerdown', tap); s.loop();
  return {
    destroy() { s.stop(); root.removeEventListener('pointerdown', tap); },
    fx(m) { if (typeof m.d !== 'number' || typeof m.y !== 'number') return; if (!foe) foe = { d: m.d, y: m.y }; if (Math.abs(foe.d - m.d) > 9) foe.d = m.d; else foe.d += (m.d - foe.d) * 0.3; foe.to = m.y; },
    update(x, prev) {
      v = x; if (!gate) gate = gates(x.seed);
      if (!prev && x.num > 0) { n = x.num; d = gate(n - 1).x - X + 12; y = gate(n).y; dead = x.out[me]; } // nach Neuladen am letzten Tor weiter
      if (prev && x.out[o] && !prev.out[o] && !x.out[me]) { api.play('turn'); api.buzz(30); }
      return raceText(api, x, 'Flieg durch die Lücken');
    },
  };
}
