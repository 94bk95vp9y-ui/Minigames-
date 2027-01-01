import { h, stage2d, COL } from '../../ui/kit.js';
import { STAGES, W, H, R, goal } from './rules.js';
const K = '#17130e', P = '#fff3dc', Y = '#ffc81e';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, mine = null, foe = null, seen = 0, prog = 0, last = 0, sent = 0, told = -1, was = false, glow = 0, said = '';
  const q = (p) => (v.first === p ? 0 : 1), bar = h('i'), dots = h('div.tdots', STAGES.map(() => h('i'))), sub = h('p.hint');
  const ring = (g, x, y, r, c, w = 2.4) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  const heart = (g, x, y, k, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40 * 6.2832; g.lineTo(x + 16 * Math.sin(u) ** 3 * k, y - (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * k); } g.fill(); };
  const s = stage2d(W, H, (g) => {
    const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n; g.fillStyle = P; g.fillRect(0, 0, W, H); if (!v) return;
    const [kind, need, , lead] = STAGES[v.i], t = Math.max(0, (v.at - api.left()) / 1000), here = foe && n - seen < 900, go = !api.paused() && !api.over();
    const my = goal(v.i, q(me), t, prog, v.speed), his = goal(v.i, q(o), t, prog, v.speed), blind = kind === 'follow' && lead !== q(me), on = !!mine && Math.hypot(mine[0] - my[0], mine[1] - my[1]) < R + (blind ? 5 : 2), both = on && here && foe.on;
    if (go) { prog = Math.max(0, Math.min(1, prog + (both ? dt / need : -dt * 0.12))); if (prog >= 1 && told !== v.i) { told = v.i; api.act({ t: 'done', n: v.i }); } }
    if (go && n - sent > 60) { sent = n; api.fx(mine ? { x: Math.round(mine[0] * 10) / 10, y: Math.round(mine[1] * 10) / 10, on } : { x: -1 }); }
    if (both !== was) { was = both; if (both) { api.play('good'); api.buzz([25, 30, 25]); } } glow += ((both ? 1 : 0) - glow) * Math.min(1, dt * 8);
    if (glow > 0.02) { g.globalAlpha = glow; g.fillStyle = Y; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (kind === 'heart') { g.strokeStyle = '#17130e22'; g.lineWidth = 3; for (const p of [0, 1]) { g.beginPath(); for (let i = 0; i <= 30; i++) g.lineTo(...goal(v.i, p, t, i / 30)); g.stroke(); } g.lineWidth = 4.5; g.lineCap = 'round'; for (const p of [me, o]) { g.strokeStyle = COL[p]; g.beginPath(); for (let i = 0; i <= 30 * prog; i++) g.lineTo(...goal(v.i, q(p), t, i / 30)); g.stroke(); } }
    const one = kind === 'meet' || kind === 'walk' || kind === 'follow', pulse = 1 + Math.sin(n / 200) * 0.05;
    if (one) { if (!blind) { ring(g, my[0], my[1], R * pulse, K, 2.6); g.fillStyle = '#17130e14'; g.beginPath(); g.arc(my[0], my[1], R, 0, 7); g.fill(); } } else { ring(g, his[0], his[1], R * 0.8, COL[o], 1.6); ring(g, my[0], my[1], R * pulse, COL[me], 3); }
    if (foe && here) { foe.x += (foe.tx - foe.x) * Math.min(1, dt * 14); foe.y += (foe.ty - foe.y) * Math.min(1, dt * 14); g.fillStyle = COL[o]; g.beginPath(); g.arc(foe.x, foe.y, 7.5, 0, 7); g.fill(); if (foe.on) ring(g, foe.x, foe.y, 10, COL[o], 1.5); }
    if (mine) { g.fillStyle = COL[me]; g.beginPath(); g.arc(mine[0], mine[1], 7.5, 0, 7); g.fill(); if (on) ring(g, mine[0], mine[1], 10.5, COL[me], 1.8); }
    if (both && foe) heart(g, (mine[0] + foe.x) / 2, (mine[1] + foe.y) / 2 - 15, 0.35 + Math.sin(n / 130) * 0.05, COL[0]);
    bar.style.transform = `scaleX(${prog})`; const say = !mine ? 'Leg einen Finger auf die Fläche' : !here ? `${them} hat keinen Finger drauf` : both ? 'Genau so, halten!' : blind ? `Folge dem Finger von ${them}` : !on ? 'Auf deinen Kreis!' : `${them} sucht noch`; if (say !== said) { said = say; sub.textContent = say; }
  });
  const put = (e) => { const [x, y] = s.at(e); mine = [Math.max(2, Math.min(W - 2, x)), Math.max(2, Math.min(H - 2, y))]; };
  s.el.addEventListener('pointerdown', (e) => { s.el.setPointerCapture(e.pointerId); put(e); }); s.el.addEventListener('pointermove', (e) => { if (mine) put(e); });
  for (const t of ['pointerup', 'pointercancel']) s.el.addEventListener(t, () => { mine = null; });
  root.append(h('div.tprog', bar), h('div.fitbox', s.el), sub, dots); s.loop();
  return {
    destroy: s.stop,
    fx(d) { seen = performance.now(); if (!(d.x >= 0 && d.y >= 0)) { foe = null; return; } if (!foe) foe = { x: d.x, y: d.y }; foe.tx = d.x; foe.ty = d.y; foe.on = !!d.on; },
    update(n, prev) {
      v = n; [...dots.children].forEach((d, i) => { d.className = i < n.i ? 'done' : i === n.i ? 'on' : ''; });
      if (!prev || prev.i !== n.i) { prog = 0; was = false; if (prev) api.hit(s.el, { lv: 3, text: 'Geschafft!' }); }
      const [kind, , text, lead] = STAGES[n.i]; return kind === 'follow' ? (lead === q(me) ? `Führe ${them}` : 'Folge blind') : text;
    },
  };
}
