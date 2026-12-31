import { h, fill, stage2d, COL } from '../../ui/kit.js';
import { W, SKY, N, ARMS, heightAt, muzzle } from './rules.js';
const VH = 214, ICON = { shell: '●', triple: '⁂', drill: '▼', big: '✹', wall: '▲', heal: '✚' };
export default function mount(root, api) {
  const me = api.me, o = 1 - me;
  let v = null, vis = null, deg = 50, pw = 60, arm = 'shell', anim = null, parts = [], pops = [], shake = 0, sent = 0, theirs = null, tx = null, seen = 0, told = 0, clouds = [[30, 18, 1], [120, 34, 0.7], [200, 12, 0.85]];
  const s2 = stage2d(W, VH, paint), el = s2.el, Y = (y) => VH - y;
  const rack = h('div.arms'), info = h('p.hint.armtext');
  const range = (label, min, max, get, set) => { const i = h('input', { type: 'range', min, max, 'aria-label': label, oninput: () => { set(+i.value); sync(); tell(); } }), b = h('b'); const step = (d) => () => { set(Math.max(min, Math.min(max, get() + d))); api.play('tap'); sync(); tell(); }; return { i, b, el: h('div.slider', h('small', label), h('button', { 'aria-label': `${label} weniger`, onclick: step(-1) }, '−'), i, h('button', { 'aria-label': `${label} mehr`, onclick: step(1) }, '+'), b), sync() { i.value = get(); b.textContent = get(); } }; };
  const A = range('Winkel', 5, 175, () => deg, (x) => { deg = x; }), P = range('Kraft', 10, 100, () => pw, (x) => { pw = x; });
  const drive = (d) => { let n = 0; const go = () => { if (!mine() || n++ > 40) return; api.act({ t: 'move', d: d * 2 }); }; return go; };
  const lft = h('button.btn.mv', { 'aria-label': 'Nach links fahren', onclick: drive(-1) }, '◀'), rgt = h('button.btn.mv', { 'aria-label': 'Nach rechts fahren', onclick: drive(1) }, '▶');
  const fire = h('button.btn.main', { onclick: () => { if (!mine()) return; sent = v.n + 1; sync(); api.act({ t: 'fire', w: arm, deg, pw }); } }, 'Feuer!');
  const panel = h('div.tankpanel', rack, info, A.el, P.el, h('div.driverow', lft, rgt, fire));
  root.append(h('div.fitbox', el), panel);
  const mine = () => v?.turn === me && !anim && sent !== v.n + 1;
  function sync() {
    A.sync(); P.sync(); const m = mine();
    panel.classList.toggle('off', !m); [lft, rgt].forEach((b) => { b.disabled = !m || v.fuel[me] < 2; }); fire.disabled = !m; info.textContent = `${ARMS[arm].name}: ${ARMS[arm].text}${m ? ` · Sprit ${v.fuel[me]}` : ''}`;
    fill(rack, Object.keys(ARMS).map((k) => { const n = k === 'shell' ? '∞' : v.arms[k]; return h('button', { class: `${k === arm ? 'on' : ''} w-${k}`, disabled: !n, 'aria-label': `${ARMS[k].name}, ${n}`, onclick: () => { arm = k; api.play('tap'); sync(); } }, h('i', ICON[k]), h('small', n)); }));
  }
  const tell = () => { const n = Date.now(); if (mine() && n - told > 150) { told = n; api.fx({ n: v.n, a: deg, p: pw }); } };

  function boom(x, y, r, dirt) {
    api.play('boom'); api.buzz(r > 20 ? 90 : 45); shake = Math.min(9, r / 3);
    for (let k = 0; k < r * 3; k++) { const a = Math.random() * 6.3, s = Math.random() * r * 3.4; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 24, t: 0, d: 0.5 + Math.random() * 0.7, r: 0.8 + Math.random() * r * 0.13, c: dirt ? ['#8a5a3b', '#5d3a2c', '#b07a4f'][k % 3] : ['#ffe27a', '#ff9d2e', '#ff5a3c', '#fff4ea', '#5b4a55'][k % 5] }); }
    if (!dirt) parts.push({ ring: r, x, y, t: 0, d: 0.42 });
  }
  function tank(g, p, x, a, hp) {
    const y = heightAt(vis.h, x), sl = Math.atan2(heightAt(vis.h, x + 5) - heightAt(vis.h, x - 5), 10), d = p ? -1 : 1, col = COL[p], dark = p ? '#1f9489' : '#c94f41';
    g.save(); g.translate(x, Y(y)); g.rotate(-sl);
    g.fillStyle = '#0004'; g.beginPath(); g.ellipse(0, 0.6, 10, 1.8, 0, 0, 7); g.fill();
    if (!hp) { g.fillStyle = '#2c2430'; g.beginPath(); g.roundRect(-8, -5, 16, 5, 2); g.fill(); g.beginPath(); g.arc(2, -5, 4, Math.PI, 0); g.fill(); g.restore(); if (Math.random() < 0.3) parts.push({ x, y: y + 6, vx: Math.random() * 4 - 2, vy: 13, t: 0, d: 1.4, r: 2.6, c: '#40343f99', up: 1 }); return; }
    g.save(); g.translate(0, -6); g.rotate(sl - d * a * Math.PI / 180); g.fillStyle = '#26202b'; g.beginPath(); g.roundRect(d > 0 ? 0 : -11, -1.3, 11, 2.600, 1); g.fill(); g.fillStyle = dark; g.fillRect(d > 0 ? 8.500 : -11, -1.700, 2.500, 3.400); g.restore();
    g.fillStyle = dark; g.beginPath(); g.arc(0, -5.500, 4.600, Math.PI, 0); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(-0.3, -5.800, 4, Math.PI, 0); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(-9, -3); g.lineTo(-7, -6.200); g.lineTo(7, -6.200); g.lineTo(9, -3); g.fill(); g.fillStyle = '#ffffff45'; g.fillRect(-6.500, -6, 13, 0.8);
    g.fillStyle = '#26202b'; g.beginPath(); g.roundRect(-9.500, -3.700, 19, 4, 2); g.fill(); g.fillStyle = '#8d8390'; for (let k = -3; k <= 3; k++) { g.beginPath(); g.arc(k * 2.600, -1.700, 1.05, 0, 7); g.fill(); }
    g.restore();
  }
  function bar(g, p, x) {
    const y = Y(heightAt(vis.h, x)) - 25, hp = vis.hp[p]; g.fillStyle = '#0008'; g.beginPath(); g.roundRect(x - 12, y, 24, 4, 2); g.fill(); g.fillStyle = hp > 50 ? '#5fd47a' : hp > 25 ? '#ffc65c' : '#ff5a4e'; if (hp) { g.beginPath(); g.roundRect(x - 11.4, y + 0.6, 22.8 * hp / 100, 2.8, 1.4); g.fill(); }
    g.font = '600 6px Fredoka'; g.textAlign = 'center'; g.fillStyle = '#fff4ea'; g.fillText(p === me ? 'Du' : api.names[p], x, y - 2);
  }
  let last = performance.now();
  function paint(g) {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!vis) return;
    const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, '#33204f'); sky.addColorStop(0.45, '#a5486a'); sky.addColorStop(0.8, '#ffae6b'); g.fillStyle = sky; g.fillRect(0, 0, W, VH);
    if (shake > 0.2) { g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.88; }
    const sun = g.createRadialGradient(168, 118, 4, 168, 118, 60); sun.addColorStop(0, '#fff3c4'); sun.addColorStop(0.22, '#ffd98a'); sun.addColorStop(0.26, '#ffd98a40'); sun.addColorStop(1, '#ffd98a00'); g.fillStyle = sun; g.fillRect(90, 40, 150, 150);
    g.fillStyle = '#ffffff33'; for (const k of clouds) { k[0] = (k[0] + (vis.wind * 0.2 + 1) * dt + 300) % 300; const x = k[0] - 30, s = k[2]; for (const [a, b, r] of [[0, 0, 7], [8, -3, 9], [18, 0, 7]]) { g.beginPath(); g.ellipse(x + a * s, 30 + k[1] + b * s, r * s * 1.3, r * s * 0.7, 0, 0, 7); g.fill(); } }
    for (const [col, b, a, f] of [['#7b3a63', 96, 17, 0.028], ['#5a2c56', 72, 13, 0.043]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, VH); for (let x = 0; x <= W; x += 6) g.lineTo(x, Y(b + Math.sin(x * f + b) * a + Math.sin(x * f * 2.3) * a * 0.4)); g.lineTo(W, VH); g.fill(); }
    const land = () => { g.beginPath(); g.moveTo(0, VH); for (let i = 0; i < N; i++) g.lineTo(i * 2, Y(vis.h[i])); g.lineTo(W, VH); g.closePath(); };
    const earth = g.createLinearGradient(0, 90, 0, VH); earth.addColorStop(0, '#7a4a38'); earth.addColorStop(1, '#2e1a28'); g.fillStyle = earth; land(); g.fill(); g.save(); g.clip(); g.lineJoin = 'round';
    for (const [w, c] of [[9, '#3f7d46'], [4.5, '#62ab58'], [1.4, '#a6df7c']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < N; i++) g.lineTo(i * 2, Y(vis.h[i])); g.stroke(); }
    g.fillStyle = '#0000001c'; for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse((k * 53) % W, VH - (k * 29) % 90, 3 + k % 4, 1.6, 0, 0, 7); g.fill(); } g.restore();
    if (vis.crate !== null) { const x = vis.crate, y = Y(heightAt(vis.h, x)) - 4 + Math.sin(now / 400) * 0.6; g.fillStyle = '#0003'; g.fillRect(x - 5, y + 4, 10, 1); g.fillStyle = '#d99a4a'; g.fillRect(x - 5, y - 5, 10, 9); g.strokeStyle = '#7c4a1f'; g.lineWidth = 1; g.strokeRect(x - 5, y - 5, 10, 9); g.beginPath(); g.moveTo(x - 5, y - 0.5); g.lineTo(x + 5, y - 0.5); g.stroke(); g.fillStyle = '#fff4ea'; g.font = '700 7px Fredoka'; g.textAlign = 'center'; g.fillText('?', x, y + 2.2); }
    tx = tx.map((x, p) => (Math.abs(vis.x[p] - x) < 0.3 ? vis.x[p] : x + Math.sign(vis.x[p] - x) * Math.min(Math.abs(vis.x[p] - x), 34 * dt)));
    const ang = [0, 1].map((p) => (p === me ? deg : theirs?.a ?? vis.aim[p][0]));
    for (const p of [0, 1]) tank(g, p, tx[p], ang[p], vis.hp[p]);
    for (const p of [0, 1]) if (vis.hp[p]) bar(g, p, tx[p]);
    if (!anim && v.turn !== null && (mine() || theirs)) { // Zielpunkte: nur das erste Stück der Bahn
      const p = v.turn, a = ang[p], k = p === me ? pw : theirs.p; let [x, y, dx, dy] = muzzle({ h: vis.h, x: tx }, p, a), vx = dx * k * 1.62, vy = dy * k * 1.62; g.fillStyle = p === me ? '#fff4ea' : COL[p];
      for (let i = 0; i < 9; i++) { for (let q = 0; q < 4; q++) { vx += vis.wind * 0.55 / 60; vy -= 62 / 60; x += vx / 60; y += vy / 60; } g.globalAlpha = 1 - i / 10; g.beginPath(); g.arc(x, Y(y), 1.5 - i * 0.09, 0, 7); g.fill(); } g.globalAlpha = 1;
    }
    if (anim) {
      let left = false;
      for (const s of anim.shells) {
        if (s.done) continue;
        const k = (now - anim.t) / 1000 * 30, i = Math.floor(k), n = s.pts.length / 2; left = true;
        if (i >= n - 1) { s.done = true; if (s.hit) { boom(s.hit[0], s.hit[1], s.r, anim.w === 'wall'); } continue; }
        const f = k - i, x = (s.pts[2 * i] * (1 - f) + s.pts[2 * i + 2] * f) / 10, y = (s.pts[2 * i + 1] * (1 - f) + s.pts[2 * i + 3] * f) / 10;
        parts.push({ x, y, vx: 0, vy: 0, t: 0, d: 0.5, r: 1.7, c: '#fff4ea77', up: 1 }); g.fillStyle = '#26202b'; g.beginPath(); g.arc(x, Y(y), anim.w === 'big' ? 3.4 : 2.2, 0, 7); g.fill(); g.fillStyle = '#ffc65c'; g.beginPath(); g.arc(x - 0.5, Y(y) - 0.6, 0.9, 0, 7); g.fill();
        if (y > VH) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, 3); g.lineTo(x - 3, 8); g.lineTo(x + 3, 8); g.fill(); }
      }
      if (!left) { const a = anim; anim = null; vis = v; a.dmg.forEach((d, p) => { if (d) pops.push({ x: v.x[p], y: heightAt(v.h, v.x[p]) + 30, t: 0, s: d < 0 ? `+${-d}` : `−${d}`, c: d < 0 ? '#7df09a' : '#ffe27a' }); }); { const p = 1 - a.p, d = a.dmg[p]; if (d > 0) { if (a.p === me) api.hit(s2.px(v.x[p], Y(heightAt(v.h, v.x[p]) + 8)), { lv: d >= 50 ? 4 : d >= 25 ? 3 : 2, text: d >= 50 ? 'Volltreffer!' : d >= 25 ? 'Treffer!' : '' }); else api.shake(el, Math.min(4, d / 14)); } } if (a.w === 'heal') api.play('good'); if (a.gift && !api.over()) api.toast(`${a.p === me ? 'Du bekommst' : `${api.names[a.p]} bekommt`}: ${ARMS[a.gift].name}`, 1800); if (!a.dmg[1 - a.p] && a.shells.length && a.p === me && !a.gift && a.w !== 'wall') api.toast('Daneben!', 1000); sync(); }
    }
    parts = parts.filter((q) => { q.t += dt; if (q.t > q.d) return false; const k = q.t / q.d; if (q.ring) { const r = q.ring * (0.4 + k * 0.8), s = g.createRadialGradient(q.x, Y(q.y), 0, q.x, Y(q.y), r); s.addColorStop(0, '#fff'); s.addColorStop(0.4, '#ffd35c'); s.addColorStop(0.8, '#ff6a3caa'); s.addColorStop(1, '#ff6a3c00'); g.globalAlpha = 1 - k; g.fillStyle = s; g.beginPath(); g.arc(q.x, Y(q.y), r, 0, 7); g.fill(); g.globalAlpha = 1; return true; } if (!q.up) q.vy -= 90 * dt; q.x += q.vx * dt; q.y += q.vy * dt; g.globalAlpha = 1 - k; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, Y(q.y), q.r * (q.up ? 1 + k : 1), 0, 7); g.fill(); g.globalAlpha = 1; return true; });
    pops = pops.filter((q) => { q.t += dt; if (q.t > 1.5) return false; g.globalAlpha = Math.min(1, 3 - q.t * 2); g.font = '700 14px Fredoka'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#1b1222'; g.strokeText(q.s, q.x, Y(q.y + q.t * 14)); g.fillStyle = q.c; g.fillText(q.s, q.x, Y(q.y + q.t * 14)); g.globalAlpha = 1; return true; });
    // Windanzeige
    const w = vis.wind; g.fillStyle = '#1b1222a0'; g.beginPath(); g.roundRect(W / 2 - 27, 5, 54, 15, 7); g.fill(); g.fillStyle = '#fff4ea'; g.font = '600 7px Fredoka'; g.textAlign = 'center'; g.fillText(w ? `Wind ${Math.abs(w)}` : 'Windstill', W / 2, 15); if (w) { const d = Math.sign(w), x = W / 2 + d * 33; g.fillStyle = '#ffe27a'; for (let i = 0; i < 1 + Math.floor(Math.abs(w) / 12); i++) { g.beginPath(); g.moveTo(x + d * (6 + i * 6), 12.5); g.lineTo(x + d * i * 6, 8.500); g.lineTo(x + d * i * 6, 16.500); g.fill(); } }
  }
  let aiming = false;
  const aimAt = (e) => { const [x, y] = s2.at(e), px = vis.x[me], py = Y(heightAt(vis.h, px) + 6), d = me ? -1 : 1, a = Math.round(Math.atan2(py - y, (x - px) * d) * 180 / Math.PI); deg = Math.max(5, Math.min(175, a < -90 ? 175 : a)); pw = Math.max(10, Math.min(100, Math.round(Math.hypot(x - px, y - py) * 0.95))); sync(); tell(); };
  el.addEventListener('pointerdown', (e) => { if (!mine()) return; el.setPointerCapture(e.pointerId); aiming = true; aimAt(e); });
  el.addEventListener('pointermove', (e) => { if (aiming && mine()) aimAt(e); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { aiming = false; });
  s2.loop();
  return {
    destroy: s2.stop, wait: () => (anim ? Math.max(0, ...anim.shells.map((s) => s.pts.length / 2 / 30 * 1000 - (performance.now() - anim.t))) + 250 : 0),
    fx(d) { if (Number.isFinite(d.a) && Number.isFinite(d.p) && d.n === v?.n) theirs = { a: d.a, p: d.p }; },
    update(n, prev) {
      const shot = prev && n.last && n.last.n !== seen; seen = n.last?.n || 0;
      if (!prev) { [deg, pw] = n.aim[me]; tx = [...n.x]; vis = n; }
      v = n;
      if (shot) { theirs = null; vis = { ...vis, aim: n.aim, x: n.x }; anim = { ...n.last, shells: n.last.shells.map((s) => ({ ...s })), t: performance.now() }; if (n.last.shells.length) api.play('shoot'); if (n.last.p !== me) vis.aim = n.aim; } else if (!anim) vis = n;
      if (arm !== 'shell' && !n.arms[arm]) arm = 'shell';
      if (anim && n.last.p === me) deg = n.aim[me][0];
      sync();
      return n.turn === me ? 'Ziehen zum Zielen, dann Feuer!' : undefined;
    },
  };
}
export { SKY };
