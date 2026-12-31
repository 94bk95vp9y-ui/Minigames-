import { h, fill, stage2d, COL } from '../../ui/kit.js';
import { CUP } from './rules.js';
const W = 100, VH = 132, FLY = 640, BALL0 = [50, 117];
const DARK = ['#b8402f', '#158477'];
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, side = me, drag = null, anim = null, seen = 0, sent = -1, drops = [], shown = null, wob = 0;
  // Blick des Werfers: nahe Dinge groß, ferne klein. z ist die Höhe über dem Tisch.
  const at = (x, y, z = 0) => { const s = 1 / (0.92 + y * 0.0088); return [50 + x * s * 0.92, 24 + 90 * (s - 0.555) / 0.53 * 0.98 - z * s, s]; };
  const s2 = stage2d(W, VH, paint), el = s2.el, foot = h('div.cupfoot'); el.style.touchAction = 'none'; root.append(h('div.fitbox', el), foot);
  const mine = () => v?.turn === me && !anim && sent !== v.n;
  const land = (d) => ({ x: d.dx * 1.15, y: Math.max(5, Math.min(130, -d.dy * 1.55)) }); // Wischweg -> Ziel auf dem Tisch
  function cup(g, x, y, p, sink = 0) {
    const [X, Y, s] = at(x, y), r = CUP * s * 0.92, hgt = 13 * s; g.save(); g.globalAlpha = 1 - sink; g.translate(X, Y - sink * 22); g.fillStyle = '#0004'; g.beginPath(); g.ellipse(1.5 * s, 0.5, r * 0.95, r * 0.42, 0, 0, 7); g.fill();
    const f = g.createLinearGradient(-r, 0, r, 0); f.addColorStop(0, DARK[p]); f.addColorStop(0.35, COL[p]); f.addColorStop(1, DARK[p]); g.fillStyle = f; g.beginPath(); g.moveTo(-r, -hgt); g.lineTo(-r * 0.72, 0); g.quadraticCurveTo(0, r * 0.5, r * 0.72, 0); g.lineTo(r, -hgt); g.fill();
    g.strokeStyle = '#ffffff30'; g.lineWidth = 0.6 * s; g.beginPath(); g.moveTo(-r * 0.86, -hgt * 0.5); g.quadraticCurveTo(0, -hgt * 0.5 + r * 0.5, r * 0.86, -hgt * 0.5); g.stroke();
    g.fillStyle = '#2a0f14'; g.beginPath(); g.ellipse(0, -hgt, r, r * 0.42, 0, 0, 7); g.fill(); g.fillStyle = '#ffc65c'; g.beginPath(); g.ellipse(0, -hgt + r * 0.13, r * 0.84, r * 0.28, 0, 0, 7); g.fill(); g.strokeStyle = '#fff4ea'; g.lineWidth = 1.1 * s; g.beginPath(); g.ellipse(0, -hgt, r, r * 0.42, 0, 0, 7); g.stroke(); g.restore();
  }
  const ball = (g, X, Y, r) => { const f = g.createRadialGradient(X - r * 0.4, Y - r * 0.4, r * 0.1, X, Y, r); f.addColorStop(0, '#fff'); f.addColorStop(1, '#d8cfc4'); g.fillStyle = f; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); };
  function finish() {
    const l = anim.l; anim = null; const [X, Y] = l.hit >= 0 ? at(l.cup[0], l.cup[1], 13) : at(l.x, l.y), my = l.p === me, w = s2.px(X, Y);
    if (l.hit >= 0) { drops.push({ c: l.cup, p: 1 - l.p, t: performance.now() }); api.play('splash'); api.hit(w, { p: l.p, mine: my, lv: l.back || l.run > 3 ? 3 : 2, k: (l.run - 1) * 2, text: l.back ? 'Bälle zurück!' : l.run > 2 ? `${l.run} in Folge!` : l.run > 1 ? 'Nochmal drin!' : 'Drin!' }); } else { api.play('click'); if (l.rim && my) { api.pop(w, 'Knapp!', { p: l.p }); api.shake(el, 0.6); } }
    shown = v.cups; setTimeout(() => { if (!anim) { side = v.turn ?? side; tell(); } }, 750);
  }
  function paint(g) {
    const now = performance.now(); if (!v) return;
    const p = side, target = 1 - p, bg = g.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, '#1d1033'); bg.addColorStop(1, '#4a1f45'); g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, W, VH, 5); g.fill();
    for (let i = 0; i < 9; i++) { g.fillStyle = ['#ffc65c30', '#ff7b6730', '#35cdbd30'][i % 3]; g.beginPath(); g.arc(6 + i * 11, 9 + Math.sin(i * 2 + now / 900) * 2, 2.6, 0, 7); g.fill(); }
    const q = [[-52, 0], [52, 0], [52, 104], [-52, 104]].map(([x, y]) => at(x, y)), t = g.createLinearGradient(0, 20, 0, 118); t.addColorStop(0, '#2d6fb0'); t.addColorStop(1, '#1b4c86'); g.fillStyle = '#0c2138'; g.beginPath(); q.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y + 4)); g.fill(); g.fillStyle = t; g.beginPath(); q.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); g.strokeStyle = '#fff4ea'; g.lineWidth = 1.2; g.stroke(); g.lineWidth = 0.7; g.beginPath(); g.moveTo(...at(0, 0).slice(0, 2)); g.lineTo(...at(0, 104).slice(0, 2)); g.strokeStyle = '#fff4ea66'; g.stroke();
    const list = (shown || v.cups)[target].filter(Boolean).sort((a, b) => b[1] - a[1]), B = anim && (now - anim.t) / FLY;
    drops = drops.filter((d) => now - d.t < 380 && d.p === target); for (const d of drops) cup(g, ...d.c, d.p, (now - d.t) / 380);
    let drawn = !anim; const fly = () => { const l = anim.l, k = Math.min(1, B), z = Math.sin(k * Math.PI) * 46 + (1 - k) * 4 + (l.hit >= 0 ? k * 13 : 0), tx = l.hit >= 0 ? l.cup[0] : l.x, ty = l.hit >= 0 ? l.cup[1] : l.y, [X, Y, s] = at(tx * k, ty * k, z), [SX, SY, ss] = at(tx * k, ty * k); g.fillStyle = '#0005'; g.beginPath(); g.ellipse(SX, SY, 3 * ss, 1.3 * ss, 0, 0, 7); g.fill(); ball(g, X, Y, 3.7 * s); drawn = true; };
    for (const c of list) { if (!drawn && anim.l.y * Math.min(1, B) > c[1] + 4) fly(); cup(g, c[0] + Math.sin(now / 90) * wob, c[1], target); }
    if (!drawn) fly(); if (anim && B >= 1) finish();
    if (!anim && v.turn === p) for (let i = 0; i < v.balls - 1; i++) ball(g, 86, 121 - i * 8, 3.6);
    if (mine() && side === me) { const y = BALL0[1] + Math.sin(now / 300) * 0.8, X = BALL0[0] + (drag ? drag.dx * 0.28 : 0), Y = y + (drag ? Math.max(-12, drag.dy * 0.2) : 0); ball(g, X, Y, 4.6); if (!drag) { g.strokeStyle = '#ffffff80'; g.lineWidth = 1.1; g.lineCap = 'round'; const u = now / 700 % 1; g.globalAlpha = 1 - u; g.beginPath(); g.moveTo(X - 4, Y - 9 - u * 9); g.lineTo(X, Y - 13 - u * 9); g.lineTo(X + 4, Y - 9 - u * 9); g.stroke(); g.globalAlpha = 1; } else { const l = land(drag), a = Math.atan2(drag.dy, drag.dx); g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = `hsl(${140 - l.y} 90% 62%)`; for (let i = 1; i < 2 + l.y / 16; i++) { g.beginPath(); g.arc(5 + i * 4, 0, 0.9, 0, 7); g.fill(); } g.restore(); } }
  }
  el.addEventListener('pointerdown', (e) => { if (!mine() || side !== me) return; el.setPointerCapture(e.pointerId); const [x, y] = s2.at(e); drag = { x, y, dx: 0, dy: 0 }; });
  el.addEventListener('pointermove', (e) => { if (!drag) return; const [x, y] = s2.at(e); drag.dx = x - drag.x; drag.dy = y - drag.y; });
  el.addEventListener('pointerup', () => { if (!drag) return; const d = drag, l = land(d); drag = null; if (d.dy > -9 || !mine()) return; sent = v.n; api.act({ x: Math.round(l.x * 10) / 10, y: Math.round(l.y * 10) / 10 }); });
  el.addEventListener('pointercancel', () => { drag = null; });
  const tell = () => fill(foot, h('p.hint', side === me && v.turn === me ? 'Wisch vom Ball nach oben: Je länger, desto weiter' : side === me ? '\u00a0' : `${api.names[o]} wirft auf deine Becher`)), left = (p) => v.cups[1 - p].filter(Boolean).length;
  s2.loop();
  return {
    destroy: s2.stop, wait: () => (anim ? Math.max(0, FLY + 700 - (performance.now() - anim.t)) : 0),
    update(n, prev) {
      const fresh = prev && n.last && n.last.n !== seen; seen = n.last?.n || 0;
      if (fresh) { shown = v.cups; side = n.last.p; anim = { l: n.last, t: performance.now() }; api.play('putt'); } else if (!anim) { shown = n.cups; side = n.turn ?? me; }
      v = n; tell(); return n.turn === null ? undefined : n.turn === me ? `Du bist dran: noch ${left(me)} Becher` : undefined;
    },
  };
}
