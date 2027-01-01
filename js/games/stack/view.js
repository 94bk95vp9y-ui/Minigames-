import { h, stage2d, COL, DARK } from '../../ui/kit.js';
import { seeded } from '../util.js';
import { raceText } from '../race.js';
import { START, swing, place } from './rules.js';
const W = 100, H = 138, F = 9, K = '#17130e', P = '#fff3dc', Y = '#ffc81e';
const SKY = [[0, '#ff9fca'], [14, '#92c9ff'], [28, '#c5b0ff'], [44, '#6b1233'], [62, '#17130e']]; // je höher, desto später am Tag
export default function mount(root, api) {
  const me = api.me, o = 1 - me, r = seeded(1), stars = Array.from({ length: 40 }, () => [r() * W, r() * 900, 0.3 + r() * 0.5]), clouds = Array.from({ length: 9 }, (_, i) => [r() * W, 60 + i * 34, 0.7 + r() * 0.6]);
  let v = null, tower = [{ x: W / 2, w: START }], bits = [], t = 0, last = 0, cam = 0, chain = 0, dead = false, flash = 0, dir = 1, lock = 0;
  const y = (i) => H - 14 - i * F + cam, mark = () => (v ? v.points[o] : 0);
  const now = () => tower[tower.length - 1], cur = () => W / 2 + swing(t, tower.length) * dir * (W / 2 + now().w * 0.2);
  function floor(g, f, i, dx = 0, dy = 0) {
    const Y0 = y(i) + dy, x0 = f.x - f.w / 2 + dx; g.fillStyle = i % 2 ? DARK[me] : COL[me]; g.fillRect(x0, Y0, f.w, F + 0.15); g.fillStyle = f.perfect ? Y : P;
    const n = Math.floor((f.w - 2) / 6); for (let k = 0; k < n; k++) g.fillRect(f.x + dx - n * 3 + k * 6 + 1.3, Y0 + 2.6, 3.4, 4);
  }
  const s = stage2d(W, H, (g) => {
    const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n;
    if (!api.paused() && !dead) t += dt;
    const top = tower.length, want = Math.max(0, (top - 7) * F); cam += (want - cam) * Math.min(1, dt * 7);
    const q = top; let bg = SKY[0][1]; for (const [a, c] of SKY) if (q >= a) bg = c; g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (q > 36) { g.fillStyle = P; for (const [x, h0, r0] of stars) { const Y0 = H - h0 + cam * 0.5; if (Y0 > 0 && Y0 < H) { g.beginPath(); g.arc(x, Y0, r0, 0, 7); g.fill(); } } }
    g.fillStyle = P; if (q <= 44) for (const [x, h0, k] of clouds) { const Y0 = H - h0 + cam * 0.7, X = (x + n / 1600 * k) % 130 - 15; if (Y0 > -10 && Y0 < H + 10) { g.beginPath(); g.arc(X, Y0, 4 * k, 0, 7); g.arc(X + 5 * k, Y0 - 2 * k, 5 * k, 0, 7); g.arc(X + 11 * k, Y0, 4 * k, 0, 7); g.rect(X, Y0, 11 * k, 4 * k); g.fill(); } }
    g.fillStyle = K; g.fillRect(0, y(0) + F, W, 400); // Boden
    for (const [x, hh] of [[-2, 20], [9, 13], [20, 26], [76, 17], [87, 30], [97, 12]]) g.fillRect(x, y(0) + F - hh + cam * -0.25, 10, hh + 1);
    // Marke des anderen
    const m = mark(); if (m > 0) { const Y0 = Math.max(5, y(m)); g.fillStyle = COL[o]; for (let x = 0; x < W; x += 5) g.fillRect(x, Y0 - 0.5, 3, 1); const text = `${api.names[o]} ${m}`; g.font = '700 4.6px Familjen'; const tw = g.measureText(text).width + 4; g.fillRect(W - tw, Y0 - 7.5, tw, 7); g.fillStyle = P; g.textAlign = 'left'; g.fillText(text, W - tw + 2, Y0 - 2.7); }
    for (let i = Math.max(0, Math.floor((cam - 20) / F)); i < top; i++) floor(g, tower[i], i);
    if (flash > 0) { flash -= dt * 2.6; g.globalAlpha = Math.max(0, flash); g.strokeStyle = P; g.lineWidth = 1.6; const f = now(), e = (1 - flash) * 7; g.strokeRect(f.x - f.w / 2 - e, y(top - 1) - e * 0.6, f.w + e * 2, F + e * 1.2); g.globalAlpha = 1; }
    if (!dead) { const x = cur(), f = { x, w: now().w }; g.fillStyle = q > 43 ? P : K; g.fillRect(x - 0.5, 0, 1, y(top) - 9); g.beginPath(); g.moveTo(x - f.w / 2 + 1, y(top) - 3.4); g.lineTo(x, y(top) - 12); g.lineTo(x + f.w / 2 - 1, y(top) - 3.4); g.lineTo(x, y(top) - 10); g.fill(); floor(g, f, top, 0, -4); }
    bits = bits.filter((b) => { b.v += 260 * dt; b.y += b.v * dt; b.x += b.vx * dt; b.a += b.w0 * dt; g.save(); g.translate(b.x, b.y + cam); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.w / 2, -F / 2, b.w, F); g.restore(); return b.y + cam < H + 30; });
  });
  function drop() {
    if (dead || !v || v.out[me] || api.paused() || api.over() || performance.now() < lock) return;
    const i = tower.length, x = cur(), under = now(), f = place(under, x), base = y(i) - cam + F / 2; lock = performance.now() + 110;
    if (!f) { dead = true; bits.push({ x, y: base, v: 0, vx: 0, a: 0, w0: Math.sign(x - under.x) * 2.4, w: under.w, c: COL[me] }); api.act({ t: 'out', n: i - 1 }); api.play('lose'); api.shake(s.el, 2); api.buzz(90); return; }
    if (f.perfect) { chain++; if (chain >= 3) f.w = Math.min(START, f.w + 2.6); flash = 1; api.hit(s.px(f.x, y(i)), { lv: chain > 7 ? 3 : chain > 2 ? 2 : 1, k: chain, text: chain > 1 ? `${chain}× perfekt` : 'Perfekt' }); }
    else { chain = 0; const w = Math.abs(f.cut), side = Math.sign(f.cut); bits.push({ x: f.x + side * (f.w / 2 + w / 2), y: base, v: 0, vx: side * 14, a: 0, w0: side * 3, w, c: i % 2 ? DARK[me] : COL[me] }); api.play('land'); api.buzz(12); }
    tower.push(f); t = 0; dir = tower.length % 2 ? 1 : -1; api.act({ t: 'n', n: tower.length - 1 });
  }
  root.append(h('div.fitbox', s.el), h('p.hint', 'Tippe, um die Etage fallen zu lassen'));
  root.addEventListener('pointerdown', drop); s.loop();
  return {
    destroy() { s.stop(); root.removeEventListener('pointerdown', drop); }, wait: () => 0,
    update(n, prev) {
      v = n;
      if (!prev && n.num > 0) { tower = [tower[0], ...Array.from({ length: n.num }, () => ({ x: W / 2, w: 20 }))]; dead = n.out[me]; } // nach Neuladen: schmaler weiterbauen
      if (prev && n.out[o] && !prev.out[o] && !n.out[me]) { api.play('turn'); api.buzz(30); }
      return raceText(api, n, mark() > n.points[me] ? `${api.names[o]} liegt vorn` : 'Genau treffen!');
    },
  };
}
