import { h, fill, stage2d, nextButton, pc, COL } from '../../ui/kit.js';
import { COURSES } from './courses.js';
import { W, H, R, HOLE, MAX } from './rules.js';
const M = 5, TICK = 25;
export default function mount(root, api) {
  const me = api.me, o = 1 - me;
  let v = null, c = null, pull = null, anim = [null, null], seen = [0, 0], over = null, sent = 0, fx = [], timer = 0, shown = '';
  const s2 = stage2d(W + 2 * M, H + 2 * M, paint), el = s2.el, head = h('div.golfhead'), foot = h('div.golffoot');
  root.append(head, h('div.fitbox', el), foot);
  const can = () => v?.phase === 'play' && !v.done[me] && !anim[me] && sent !== v.hits[me] + 1;
  const pos = (p) => {
    const a = anim[p]; if (!a) return v.ball[p];
    const k = (performance.now() - a.t) / TICK, i = Math.floor(k), n = a.path.length / 2;
    if (i >= n - 1) { done(p); return v.ball[p]; }
    const f = a.jumps.includes(i + 1) ? 0 : k - i;
    return [(a.path[2 * i] * (1 - f) + a.path[2 * i + 2] * f) / 10, (a.path[2 * i + 1] * (1 - f) + a.path[2 * i + 3] * f) / 10];
  };
  function done(p) {
    const a = anim[p]; anim[p] = null;
    const [x, y] = a.path.slice(-2).map((k) => k / 10);
    if (a.state === 'in') { api.play('cup'); { const n = v.hits[p], d = c.par - n; setTimeout(() => api.hit(s2.px(c.hole[0] + M, c.hole[1] + M), { p, mine: p === me, lv: n === 1 ? 4 : d > 0 ? 3 : 2, text: n === 1 ? 'ASS!' : d > 0 ? `${d} unter Par!` : d === 0 ? 'Par!' : 'Drin!' }), 120); } fx.push({ k: 'cup', x, y, t: performance.now(), p }); } else if (a.state === 'water') { api.play('splash'); fx.push({ k: 'ring', x, y, t: performance.now() }); if (p === me) api.toast('Platsch! Ein Strafschlag.', 1500); }
    layout();
  }
  const box = (g, b, r = 2.5) => { g.beginPath(); g.roundRect(b[0], b[1], b[2], b[3], r); };
  function paint(g) {
    if (!c) return;
    const now = performance.now();
    s2.layer('grass', v.i, (g) => {
    g.translate(M, M);
    g.fillStyle = '#17130e'; g.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    for (let y = 0; y < H; y += 12.5) { g.fillStyle = (y / 12.5) % 2 ? '#17a871' : '#109a65'; g.fillRect(0, y, W, 13); }
    for (const b of c.sand || []) { g.fillStyle = '#ffd866'; box(g, b, 6); g.fill(); g.fillStyle = '#17130e55'; for (let k = 0; k < 16; k++) { g.beginPath(); g.arc(b[0] + 3 + (k * 37 % 97) / 97 * (b[2] - 6), b[1] + 3 + (k * 61 % 89) / 89 * (b[3] - 6), 0.5, 0, 7); g.fill(); } }
    });
    g.translate(M, M); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    for (const b of c.water || []) { g.fillStyle = '#92c9ff'; box(g, b, 6); g.fill(); g.save(); g.clip(); g.strokeStyle = '#fff3dc'; g.lineWidth = 1.1; for (let y = b[1] + 5; y < b[1] + b[3]; y += 7) { g.beginPath(); for (let x = b[0]; x <= b[0] + b[2]; x += 2) g.lineTo(x, y + Math.sin(x / 4 + now / 500 + y) * 0.9); g.stroke(); } g.restore(); }
    for (const b of c.push || []) { g.fillStyle = '#0b4435'; box(g, b, 0); g.fill(); g.save(); g.clip(); g.translate(b[0] + b[2] / 2, b[1] + b[3] / 2); g.rotate(Math.atan2(b[5], b[4])); g.strokeStyle = '#ffc81e'; g.lineWidth = 1.7; g.lineCap = 'butt'; const off = (now / 40) % 10; for (let x = -50; x < 50; x += 10) for (let y = -45; y <= 45; y += 15) { g.beginPath(); g.moveTo(x + off - 2, y - 3); g.lineTo(x + off + 1, y); g.lineTo(x + off - 2, y + 3); g.stroke(); } g.restore(); }
    g.fillStyle = '#0b4435'; g.fillRect(c.tee[0] - 6, c.tee[1] - 4, 12, 8);
    for (const a of c.port || []) for (const [x, y] of [[a[0], a[1]], [a[2], a[3]]]) { g.fillStyle = '#17130e'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.lineWidth = 1.2; for (let k = 0; k < 3; k++) { g.strokeStyle = ['#c5b0ff', '#ff9fca', '#ffc81e'][k]; g.beginPath(); g.arc(x, y, 4.6 - k * 1.3, now / 300 + k * 2, now / 300 + k * 2 + 3.6); g.stroke(); } }
    const [hx, hy] = c.hole; g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(hx, hy, HOLE + 1, 0, 7); g.fill(); g.fillStyle = '#17130e'; g.beginPath(); g.arc(hx, hy, HOLE, 0, 7); g.fill();
    g.lineCap = 'round';
    for (const [dy, w, col] of [[1.5, 3.2, '#17130e'], [0, 2.8, '#fff3dc']]) { g.strokeStyle = col; g.lineWidth = w; for (const [a, b, d, e] of c.w) { g.beginPath(); g.moveTo(a, b + dy); g.lineTo(d, e + dy); g.stroke(); } }
    for (const [x, y, r] of c.bump || []) { g.fillStyle = '#17130e'; g.beginPath(); g.arc(x, y + 1.6, r, 0, 7); g.fill(); g.fillStyle = '#ff9fca'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(x, y, r * 0.66, 0, 7); g.fill(); g.fillStyle = '#ff9fca'; g.beginPath(); g.arc(x, y, r * 0.38, 0, 7); g.fill(); }
    const list = [o, me].filter((p) => !(v.done[p] && !anim[p]));
    for (const p of list) {
      const [x, y] = pos(p); if (anim[p]) { const a = anim[p]; a.trail = [...(a.trail || []), [x, y]].slice(-14); a.trail.forEach((q, i) => { g.fillStyle = COL[p] + (20 + i * 5).toString(16); g.beginPath(); g.arc(q[0], q[1], R * (0.3 + i / 20), 0, 7); g.fill(); }); }
      g.globalAlpha = p === me ? 1 : 0.75; g.fillStyle = '#17130e66'; g.beginPath(); g.arc(x + 0.5, y + 1, R + 0.5, 0, 7); g.fill(); g.fillStyle = COL[p]; g.beginPath(); g.arc(x, y, R + 0.7, 0, 7); g.fill(); g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(x, y, R - 0.5, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    // Fahne, weht im Wind
    g.strokeStyle = '#17130e'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx, hy - 17); g.stroke(); g.fillStyle = '#ffc81e'; g.beginPath(); g.moveTo(hx, hy - 17); g.quadraticCurveTo(hx + 5, hy - 18 + Math.sin(now / 250), hx + 10, hy - 13.500 + Math.sin(now / 250)); g.lineTo(hx, hy - 10); g.fill();
    if (pull && can()) {
      const [x, y] = v.ball[me], a = Math.atan2(pull.dy, pull.dx), l = 6 + pull.pw * 0.34; g.save(); g.translate(x, y); g.rotate(a);
      const col = pull.pw > 70 ? '#ff8a2b' : pull.pw > 35 ? '#ffc81e' : '#fff3dc'; g.strokeStyle = col; g.lineWidth = 1.7; g.setLineDash([0.1, 3]); g.beginPath(); g.moveTo(4, 0); g.lineTo(l, 0); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.beginPath(); g.moveTo(l + 5, 0); g.lineTo(l, -3); g.lineTo(l, 3); g.fill(); g.strokeStyle = '#fff3dc88'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-3 - pull.pw * 0.2, 0); g.stroke(); g.restore();
    } else if (can() && !v.hits[me]) { const [x, y] = v.ball[me], k = 3.5 + (now / 500 % 1) * 5; g.strokeStyle = `rgba(255,255,255,${1 - (k - 3.5) / 5})`; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, k, 0, 7); g.stroke(); }
    fx = fx.filter((f) => { const k = (now - f.t) / 900; if (k > 1) return false; if (f.k === 'ring') { for (const d of [0, 0.25]) if (k > d) { g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 1; g.beginPath(); g.arc(f.x, f.y, (k - d) * 14, 0, 7); g.stroke(); } } else for (let i = 0; i < 14; i++) { const a = i * 0.45, d = k * 24; g.globalAlpha = 1 - k; g.fillStyle = i % 2 ? COL[f.p] : '#ffc81e'; g.beginPath(); g.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d + k * k * 9, 1.2, 0, 7); g.fill(); g.globalAlpha = 1; } return true; });
    g.restore();
  }
  let from = null;
  el.addEventListener('pointerdown', (e) => { if (!can()) return; el.setPointerCapture(e.pointerId); from = s2.at(e); pull = null; });
  el.addEventListener('pointermove', (e) => { if (!from) return; const p = s2.at(e), dx = from[0] - p[0], dy = from[1] - p[1], l = Math.hypot(dx, dy); pull = l < 3 ? null : { dx, dy, pw: Math.max(1, Math.min(100, Math.round((l - 3) * 1.9))) }; });
  el.addEventListener('pointerup', () => { if (from && pull && can()) { const l = Math.hypot(pull.dx, pull.dy); sent = v.hits[me] + 1; api.act({ t: 'hit', dx: Math.round(pull.dx / l * 10000), dy: Math.round(pull.dy / l * 10000), pw: pull.pw }); } from = pull = null; });
  el.addEventListener('pointercancel', () => { from = pull = null; });
  const word = (n, par) => (n >= MAX ? 'Maximum' : n === 1 ? 'Hole-in-one!' : ['Albatros!', 'Eagle!', 'Birdie!', 'Par', 'Bogey', 'Doppel-Bogey'][n - par + 3] || `${n - par} über Par`);
  function layout() {
    fill(head, h('b', `Bahn ${v.i + 1}/${v.total}`), h('span', c.name), h('small', `Par ${c.par}`));
    const busy = anim[0] || anim[1], show = v.phase === 'show' && !busy;
    over?.remove(); over = null;
    if (show) {
      over = h('div.card', h('h2', v.hits[me] === v.hits[o] ? 'Gleichstand' : v.hits[me] < v.hits[o] ? 'Bahn für dich!' : `Bahn für ${api.names[o]}`), h('div.duel', [me, o].map((p) => h('div', { class: pc(p) + (v.hits[p] < v.hits[1 - p] ? ' best' : '') }, h('div.who', p === me ? 'Du' : api.names[p]), h('div.bigres', v.hits[p]), h('small', word(v.hits[p], c.par))))),
        h('div.scorecard', v.card.map((x, i) => h('div', h('small', i + 1), h('b.p' + me, x[me]), h('b.p' + o, x[o])))), nextButton(api, v.ok, { t: 'next' }, v.i === v.total - 1 ? 'Zum Ergebnis' : 'Nächste Bahn'));
      root.append(over);
      if (shown !== v.i) { shown = v.i; api.play(v.hits[me] <= v.hits[o] ? 'good' : 'bad'); }
    }
    fill(foot, [me, o].map((p) => h('div', { class: pc(p) }, h('span', p === me ? 'Du' : api.names[p]), h('i', Array.from({ length: MAX }, (_, i) => h('u', { class: i < v.hits[p] ? 'on' : i === c.par ? 'par' : '' }))), h('b', v.done[p] ? '✓' : v.hits[p]))));
  }
  s2.loop(() => !!(anim[0] || anim[1] || from) || fx.length > 0 || 'slow');
  return {
    destroy() { s2.stop(); clearTimeout(timer); }, wait: () => Math.max(0, ...[0, 1].map((p) => (anim[p] ? anim[p].t + anim[p].path.length / 2 * TICK - performance.now() + 50 : 0))),
    update(n, prev) {
      if (!prev || prev.i !== n.i) { c = COURSES[n.c]; anim = [null, null]; sent = 0; }
      v = n;
      for (const p of [0, 1]) if (n.last[p] && n.last[p].n !== seen[p]) { seen[p] = n.last[p].n; if (prev) { anim[p] = { ...n.last[p], t: performance.now() }; api.play('putt'); } }
      layout();
      return n.phase === 'show' ? '' : n.done[me] ? `Drin! ${api.names[o]} spielt noch` : !n.hits[me] ? 'Ziehen und loslassen' : '';
    },
  };
}
