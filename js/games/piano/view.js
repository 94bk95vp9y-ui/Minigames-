import { h, stage2d, COL, pc } from '../../ui/kit.js';
import { piano } from '../../ui/sound.js';
import { LEN, READY, TOTAL, SONGS, lanes } from './rules.js';
const W = 100, H = 140, RH = 28, K = '#17130e', P = '#fff3dc', Y = '#ffc81e';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, bars = [me, o].map((p) => h('i', { class: pc(p) })); let v = null, lane = null, tune = null, n = 0, shown = 0, t0 = 0, last = 0, lock = 0, bad = -1, done = false, count = 9; const lit = new Map();
  const time = () => performance.now() - t0 - READY;
  const s = stage2d(W, H, (g) => {
    const now = performance.now(), dt = Math.min(50, now - last); last = now; if (api.paused()) t0 += dt;
    shown += (n - shown) * (1 - Math.exp(-dt / 38)); if (n - shown < 0.004) shown = n;
    g.fillStyle = P; g.fillRect(0, 0, W, H); const y = (i) => H - (i - shown + 1) * RH - 6;
    for (let i = Math.max(0, n - 2); i < Math.min(LEN, n + 6); i++) {
      const Y0 = y(i), x = lane[i] * 25; if (i >= n) { g.fillStyle = K; g.fillRect(x + 0.5, Y0 + 0.5, 24, RH - 1); if (i === n && !done) { g.fillStyle = Y; g.fillRect(x + 0.5, Y0 + RH - 4.5, 24, 4); } } else { const a = Math.min(1, (now - (lit.get(i) || 0)) / 200), q = a * 3; g.fillStyle = COL[me]; g.fillRect(x + 0.5 + q, Y0 + 0.5 + q, 24 - q * 2, RH - 1 - q * 2); }
    }
    g.fillStyle = '#17130e2e'; for (let k = 1; k < 4; k++) g.fillRect(k * 25 - 0.2, 0, 0.4, H);
    if (n >= LEN) { g.fillStyle = COL[me]; g.fillRect(0, 0, W, Math.max(0, y(LEN) + RH)); }
    const end = y(LEN - 1); if (end > -8 && n < LEN) { g.fillStyle = K; for (let k = 0; k < 20; k++) g.fillRect(k * 5, end - 5 + (k % 2) * 2.5, 5, 2.5); } // Ziellinie
    const q = v.points[o]; if (q > 0 && q < LEN) { const Y0 = y(q) + RH; if (Y0 > 2 && Y0 < H + 2) { g.fillStyle = COL[o]; g.fillRect(0, Y0 - 0.8, W, 1.6); g.font = '700 5px Familjen'; const w = g.measureText(api.names[o]).width + 4; g.fillRect(W - w, Y0 - 7, w, 7); g.fillStyle = P; g.textAlign = 'left'; g.fillText(api.names[o], W - w + 2, Y0 - 1.9); } }
    if (bad >= 0) { const k = Math.max(0, (lock - now) / 700); if (!k) bad = -1; else { g.globalAlpha = k; g.fillStyle = '#ff8a2b'; g.fillRect(bad * 25, 0, 25, H); g.globalAlpha = 1; } }
    const left = Math.ceil(-time() / 800); if (left > 0 && left < 4) { if (left !== count) { count = left; api.play('tick'); } g.fillStyle = Y; g.beginPath(); g.arc(W / 2, H / 2, 20, 0, 7); g.fill(); g.fillStyle = K; g.font = '900 28px Anybody'; g.textAlign = 'center'; g.fillText(left, W / 2, H / 2 + 10); } else if (left < 1 && count !== 0) { count = 0; api.play('good'); }
  });
  function press(e) {
    e.preventDefault(); const now = performance.now(); if (!v || done || v.over || api.paused() || api.over() || time() < 0 || now < lock) return;
    const k = Math.floor(s.at(e)[0] / 25); if (k < 0 || k > 3) return;
    if (k !== lane[n]) { bad = k; lock = now + 700; api.play('bad'); api.shake(s.el, 1); api.buzz(60); return; }
    lit.set(n, now); piano(tune[n], n % 4 === 0); api.buzz(6); n++; bars[0].style.setProperty('--x', n / LEN);
    if (n === LEN) { done = true; const ms = Math.round(time()); api.act({ t: 'done', ms }); api.hit(s.el, { lv: 3, text: `${(ms / 1000).toFixed(1).replace('.', ',')} s` }); } else if (n % 4 === 0) api.act({ t: 'n', n });
  }
  s.el.addEventListener('pointerdown', press); s.el.classList.add('keysbed');
  root.append(h('div.lane2', bars.map((b) => h('div', b))), h('div.fitbox', s.el));
  return {
    destroy: () => s.stop(), wait: () => 0,
    update(x, prev) {
      v = x; if (!lane) { lane = lanes(x.seed, x.song); tune = SONGS[x.song][1]; n = shown = x.num; done = x.t[me] !== null; t0 = performance.now() - Math.max(0, TOTAL + READY - api.left()); if (x.t[o] !== null) t0 = performance.now() - READY - x.t[o]; last = performance.now(); s.loop(() => shown !== n || bad >= 0 || time() < 300 || api.paused() || performance.now() - (lit.get(n - 1) || 0) < 260); }
      bars[0].style.setProperty('--x', n / LEN); bars[1].style.setProperty('--x', x.points[o] / LEN);
      if (prev && x.t[o] !== null && prev.t[o] === null && !done) api.play('turn');
      return done ? 'Geschafft!' : x.t[o] !== null ? `${api.names[o]} ist durch!` : SONGS[x.song][0];
    },
  };
}
