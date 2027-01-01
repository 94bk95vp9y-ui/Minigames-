import { h, stage2d, COL } from '../../ui/kit.js';
import { picture } from './scenes.js';
import { COLS } from './rules.js';
const W = 120, H = 180, K = '#17130e', P = '#fff3dc';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, img = null, cols = 6, t = 20, sel = -1, foe = -1, drag = null, show = [], flash = [], alive = 0, last = 0, done = 0, sent = -2;
  const xy = (i) => [i % cols * t, Math.floor(i / cols) * t], wake = (ms = 500) => { alive = Math.max(alive, performance.now() + ms); if (!last) { last = performance.now(); requestAnimationFrame(loop); } };
  const s = stage2d(W, H, (g) => {
    g.fillStyle = K; g.fillRect(0, 0, W, H); if (!v || !img) return; const n = performance.now(), k = 720 / W, held = drag?.moved ? drag.i : -1, gap = v.end ? 0 : 0.35;
    const tile = (i, x, y, z = 1) => { const [u, w] = xy(v.at[i]), e = v.at[i] === i ? 0 : gap; g.drawImage(img, (u + e) * k, (w + e) * k, (t - 2 * e) * k, (t - 2 * e) * k, x + e - (z - 1) * t / 2, y + e - (z - 1) * t / 2, (t - 2 * e) * z, (t - 2 * e) * z); };
    const frame = (x, y, c, w = 1.4) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(x + w / 2, y + w / 2, t - w, t - w); };
    for (let i = 0; i < v.n; i++) if (i !== held && !show[i]) tile(i, ...xy(i));
    for (let i = 0; i < v.n; i++) if (show[i]) { const q = Math.min(1, (n - show[i].t) / 210), e = 1 - (1 - q) ** 3, [x, y] = xy(i), [a, b] = show[i].from; tile(i, a + (x - a) * e, b + (y - b) * e, 1 + Math.sin(q * 3.14) * 0.14); if (q >= 1) show[i] = null; }
    flash = flash.filter((f) => { const q = (n - f.t) / 420; if (q > 1) return false; if (q > 0.35) { g.globalAlpha = 1 - q; g.fillStyle = P; g.fillRect(...xy(f.i), t, t); g.globalAlpha = 1; } return true; });
    if (!v.end) { if (foe >= 0) frame(...xy(foe), COL[o]); if (sel >= 0 && held < 0) { frame(...xy(sel), P, 2.4); frame(...xy(sel), COL[me], 1.5); } }
    if (held >= 0) { const to = at(drag.x, drag.y); if (to >= 0 && to !== held && v.at[to] !== to) frame(...xy(to), P, 1.6); g.fillStyle = '#17130e66'; g.fillRect(drag.x - t / 2 + 1.5, drag.y - t / 2 + 2.5, t, t); tile(held, drag.x - t / 2, drag.y - t / 2, 1.1); }
    if (v.end && done) { const q = (n - done) / 900; if (q > 0 && q < 1) { g.globalAlpha = 0.5; g.fillStyle = P; g.beginPath(); const x = q * (W + 90) - 60; g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x - 10, H); g.lineTo(x - 36, H); g.fill(); g.globalAlpha = 1; } }
  });
  function loop() { s.paint(); if (performance.now() < alive || drag) requestAnimationFrame(loop); else last = 0; }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : Math.floor(y / t) * cols + Math.floor(x / t));
  const hold = (i) => { if (i === sent) return; sent = i; api.fx({ h: i }); };
  const swap = (a, b) => { if (a === b || v.at[a] === a || v.at[b] === b) return false; api.act({ t: 'swap', a, b }); return true; };
  s.el.addEventListener('pointerdown', (e) => { if (!v || v.end || drag) return; const [x, y] = s.at(e), i = at(x, y); if (i < 0) return; s.el.setPointerCapture(e.pointerId); if (v.at[i] === i) { sel = -1; hold(-1); wake(50); return; } drag = { id: e.pointerId, i, x, y, x0: e.clientX, y0: e.clientY, moved: false }; hold(i); wake(); });
  s.el.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; [drag.x, drag.y] = s.at(e); if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 9) { drag.moved = true; sel = -1; api.play('tock'); } });
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (e.type === 'pointercancel') { wake(); hold(-1); return; }
    if (d.moved) { const to = at(d.x, d.y); if (to >= 0 && swap(d.i, to)) { show[d.i] = null; d.to = to; drop = d; } else show[d.i] = { from: [d.x - t / 2, d.y - t / 2], t: performance.now() }; hold(-1); }
    else if (sel >= 0 && sel !== d.i) { swap(sel, d.i); sel = -1; hold(-1); } else if (sel === d.i) { sel = -1; hold(-1); } else { sel = d.i; api.play('tap'); } wake();
  }; let drop = null;
  s.el.addEventListener('pointerup', up); s.el.addEventListener('pointercancel', up);
  const bar = h('i'), num = h('b'), low = h('div.pzbar', h('div.track', bar), num); root.append(h('div.fitbox', s.el), low);
  return {
    destroy: s.stop, fx(d) { if (Number.isInteger(d.h) && d.h < (v?.n || 0)) { foe = d.h; wake(60); } },
    picture: () => { const c = h('canvas', { width: 720, height: 1080 }); c.getContext('2d').drawImage(img, 0, 0); return c; },
    update(n, prev) {
      v = n; cols = COLS[n.n]; t = W / cols; if (!prev) picture(n.pic).then((c) => { img = c; wake(80); });
      const good = n.at.filter((k, i) => k === i).length; num.textContent = `${good}/${n.n}`; bar.style.transform = `scaleX(${good / n.n})`;
      if (prev && n.k !== prev.k && n.last) {
        const { a, b, p, got } = n.last, now = performance.now(); if (drag && (drag.i === a || drag.i === b) && p !== me) drag = null; if (sel === a || sel === b) sel = -1; if (p === o) foe = -1;
        const dropped = drop && p === me && [drop.i, drop.to].includes(a) && [drop.i, drop.to].includes(b) ? drop : null; drop = null;
        show[a] = { from: xy(b), t: now }; show[b] = { from: xy(a), t: now }; if (dropped) show[dropped.to] = { from: [dropped.x - t / 2, dropped.y - t / 2], t: now - 90 };
        for (const i of got) { flash.push({ i, t: now + 120 }); } if (got.length) { const [x, y] = xy(got[0]); api.hit(s.px(x + t / 2, y + t / 2), { p, mine: p === me, lv: got.length > 1 ? 2 : 1, text: got.length > 1 && p === me ? 'Doppelt!' : '' }); } else if (p === me) api.play('flip');
        if (n.end) { done = now + 300; setTimeout(() => api.hit(s.el, { lv: 4, text: 'Fertig!' }), 350); } wake(1400);
      }
      return n.end ? 'Geschafft!' : good < 1 ? 'Tausche zwei Teile' : n.n - good <= 6 ? `Nur noch ${n.n - good} Teile!` : 'Weiter so';
    },
  };
}
