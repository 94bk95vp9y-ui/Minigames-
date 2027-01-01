import { h, fill, stage2d, pc, COL } from '../../ui/kit.js';
import { RING, ORDER, label } from './rules.js';
const R = 215, S = 2 * R;
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, aim = null, sent = -1, fly = null, seen = 0, stuck = [], who = me, hold = 0, clear = 0;
  const s2 = stage2d(S, S, paint), el = s2.el, slots = h('div.dslots'), info = h('p.hint'); el.style.touchAction = 'none'; root.append(slots, h('div.fitbox', el), info);
  // Die Scheibe ändert sich nie, darum wird sie nur einmal gemalt.
  const face = document.createElement('canvas'); face.width = face.height = 1000;
  const board = () => { const g = face.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.scale(1000 / S, 1000 / S); g.translate(R, R); g.fillStyle = '#17130e'; g.beginPath(); g.arc(0, 0, 214, 0, 7); g.fill();
    for (let i = 0; i < 20; i++) { const a = (i * 18 - 99) * Math.PI / 180, b = a + Math.PI / 10, ring = (r0, r1, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r1, a, b); g.arc(0, 0, r0, b, a, true); g.fill(); }; ring(RING[1], RING[4], i % 2 ? '#fff3dc' : '#17130e'); ring(RING[2], RING[3], i % 2 ? '#0c8a5b' : '#f23c22'); ring(RING[4], RING[5], i % 2 ? '#0c8a5b' : '#f23c22'); const m = a + Math.PI / 20; g.fillStyle = '#fff3dc'; g.font = '850 semi-condensed 24px Anybody, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ORDER[i], Math.cos(m) * 190, Math.sin(m) * 190 + 1.5); }
    for (const [r, c] of [[RING[1], '#0c8a5b'], [RING[0], '#f23c22']]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); } };
  board(); document.fonts?.load('850 24px Anybody').then(board).catch(() => {});
  const mine = () => v?.turn === me && !fly && sent !== v.n && performance.now() > clear;
  // Die Hand zittert. Anfangs wird sie ruhiger, wer zu lange zielt, verwackelt.
  const sway = () => { const t = (performance.now() - hold) / 1000, a = t < 0.9 ? 24 - 17 * t / 0.9 : 7 + Math.max(0, t - 2) * 9, w = performance.now() / 1000; return [Math.sin(w * 3.1) * a * 0.8 + Math.sin(w * 7.3) * a * 0.3, Math.cos(w * 2.6) * a * 0.8 + Math.sin(w * 6.1 + 1) * a * 0.3]; };
  function dart(g, x, y, c, k = 1) { g.save(); g.translate(x, y); g.rotate(0.5); g.scale(k, k); g.fillStyle = '#17130e'; g.fillRect(-4.5, 7, 9, 23); g.beginPath(); g.moveTo(0, 20); g.lineTo(-13, 37); g.lineTo(-11, 57); g.lineTo(0, 49); g.lineTo(11, 57); g.lineTo(13, 37); g.fill(); g.fillStyle = '#fff3dc'; g.fillRect(-1.2, 0, 2.4, 14); g.fillStyle = '#ffc81e'; g.fillRect(-2.6, 10, 5.2, 18); g.fillStyle = c; g.beginPath(); g.moveTo(0, 24); g.lineTo(-10, 38); g.lineTo(-8, 51); g.lineTo(0, 44); g.lineTo(8, 51); g.lineTo(10, 38); g.fill(); g.restore(); }
  function paint(g) {
    g.drawImage(face, 0, 0, S, S); g.translate(R, R); if (!v) return; const now = performance.now();
    for (const d of stuck) dart(g, d.x, d.y, COL[who]);
    if (fly) { const k = Math.min(1, (now - fly.t) / 210); dart(g, fly.x * k, fly.y * k + (1 - k) * 330, COL[fly.p], 1 + (1 - k) * 2.2); if (k >= 1) hit(); }
    if (aim && mine()) { const [a, b] = sway(), x = aim[0] + a, y = aim[1] + b; aim[2] = x; aim[3] = y; g.strokeStyle = '#17130e'; for (const [w, c] of [[6, '#17130e'], [3, '#ffc81e']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x, y, 15, 0, 7); g.moveTo(x - 24, y); g.lineTo(x - 8, y); g.moveTo(x + 8, y); g.lineTo(x + 24, y); g.moveTo(x, y - 24); g.lineTo(x, y - 8); g.moveTo(x, y + 8); g.lineTo(x, y + 24); g.stroke(); } g.fillStyle = '#ffc81e'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
  }
  function hit() {
    const l = fly; fly = null; stuck.push(l); const my = l.p === me, w = s2.px(l.x + R, l.y + R); api.play('land'); api.buzz(15); api.shake(el, 0.3);
    if (l.bust) { api.play('bad'); api.pop(w, 'Überworfen!', { p: l.p, lv: 2 }); } else if (l.v) api.hit(w, { p: l.p, mine: my, lv: l.m === 3 || l.v === 50 ? 3 : l.m === 2 || l.v === 25 ? 2 : 1, k: Math.min(9, Math.floor(l.v / 6)), text: `${l.v}` }); else api.play('tock');
    row(stuck, l); if (l.end) { clear = performance.now() + 1300; if (!l.bust && l.sum >= 60) setTimeout(() => api.hit(slots, { p: l.p, mine: my, lv: l.sum >= 100 ? 4 : 3, text: `${l.sum} Punkte!` }), 450); setTimeout(() => { if (!fly) { stuck = [...v.darts]; who = v.turn ?? who; row(stuck); } }, 1300); }
  }
  const row = (list) => fill(slots, h('span', { class: pc(who) }, who === me ? 'Du' : api.names[o]), [0, 1, 2].map((i) => h('b', { class: list[i] ? (list[i].m > 1 ? 'top' : 'in') : '' }, list[i] ? label(list[i]) : '')), h('em', list.reduce((n, d) => n + d.v, 0) || ''));
  const set = (e) => { const [x, y] = s2.at(e); aim = [x - R, y - R - 46]; }; // Fadenkreuz über dem Finger
  el.addEventListener('pointerdown', (e) => { if (!mine()) return; el.setPointerCapture(e.pointerId); hold = performance.now(); set(e); api.play('tap'); });
  el.addEventListener('pointermove', (e) => { if (aim) { const [x, y] = s2.at(e); aim[0] = x - R; aim[1] = y - R - 46; } });
  el.addEventListener('pointerup', () => { if (!aim) return; const a = aim; aim = null; if (!mine() || a[2] === undefined) return; sent = v.n; api.act({ x: Math.max(-300, Math.min(300, a[2])), y: Math.max(-300, Math.min(300, a[3])) }); });
  el.addEventListener('pointercancel', () => { aim = null; });
  s2.loop();
  return {
    destroy: s2.stop, wait: () => (fly ? 1000 : 0),
    update(n, prev) {
      const l = n.last, fresh = prev && l && l.n !== seen; seen = l?.n || 0; v = n;
      if (fresh) { if (who !== l.p || performance.now() < clear) { stuck = l.end ? n.prev.darts.slice(0, -1) : n.darts.slice(0, -1); clear = 0; } who = l.p; fly = { ...l, t: performance.now() }; api.play('shoot'); } else if (!fly && performance.now() > clear) { stuck = [...n.darts]; who = n.turn ?? me; row(stuck); }
      info.textContent = 'Halten zum Zielen, loslassen zum Werfen. Nicht zu lange zögern!';
      return n.turn === null ? undefined : n.turn === me ? `Noch ${n.left[me]}${n.left[me] <= 60 ? ': genau treffen!' : ' Punkte'}` : undefined;
    },
  };
}
