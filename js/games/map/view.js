// Fernweh: Karte zum Tippen, Schieben und Vergrößern. Bei der Auflösung fährt die Karte zum Ziel, und die Linien zählen Kilometer.
import { h, fill, timer, COL } from '../../ui/kit.js';
import { strip, goOn, judge, thinks } from '../party.js';
import { MAPS, toMap } from './geo.js';
import { SHAPES } from './shapes.js';
import { TIME, SHOW, FULL } from './rules.js';
const INK = '#17130e', LAND = '#fff3dc', SEA = '#92c9ff', TABLE = '#5f9fd6', SUN = '#ffc81e', FAR = '#e9dcc0';
const PATHS = {}, paths = (k) => (PATHS[k] ||= Object.entries(SHAPES[k]).map(([id, d]) => [id, new Path2D(d)]));
const ease = (q) => 1 - (1 - Math.max(0, Math.min(1, q))) ** 3, num = (n) => n.toLocaleString('de-DE');
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, TIME), duel = strip(api), head = h('div.mapq'), foot = h('div.foot'), cv = h('canvas.mapcv'), g = cv.getContext('2d');
  const zoom = (f) => h('button', { 'aria-label': f > 1 ? 'Näher ran' : 'Weiter weg', onclick: () => { const p = pin && f > 1 ? toPx(pin) : [W / 2, H / 2]; glide(f, p); api.play('tap'); } }, f > 1 ? '+' : '−');
  const box = h('div.mapbox', cv, h('div.mapzoom', zoom(2), zoom(0.5))); root.append(t.el, head, box, duel.el, foot);
  let v = null, key = '', W = 1, H = 1, dpr = 1, cam = { x: 0, y: 0, z: 1 }, move = null, raf = 0, pin = null, t0 = 0, home = null, count = -1, dead = false, sent = false;
  // ----- Blick auf die Karte: cam.x/y ist die Mitte, z die Vergrößerung gegenüber „alles sichtbar“ -----
  const M = () => MAPS[v.k], base = () => Math.min(W / M().w, H / M().h), sc = (c = cam) => base() * c.z;
  const toPx = ([x, y], c = cam) => [(x - c.x) * sc(c) + W / 2, (y - c.y) * sc(c) + H / 2], toW = (x, y) => [(x - W / 2) / sc() + cam.x, (y - H / 2) / sc() + cam.y];
  const clamp = (c) => { c.z = Math.max(1, Math.min(v.k === 'wo' ? 14 : 8, c.z)); const s = base() * c.z, hx = W / 2 / s, hy = H / 2 / s, m = M(), lim = (q, half, full) => (half * 2 >= full ? full / 2 : Math.max(half, Math.min(full - half, q))); c.x = lim(c.x, hx, m.w); c.y = lim(c.y, hy, m.h); return c; };
  const around = (f, [px, py]) => { const a = toW(px, py), z = Math.max(1, Math.min(v.k === 'wo' ? 14 : 8, cam.z * f)), s = base() * z; return clamp({ z, x: a[0] - (px - W / 2) / s, y: a[1] - (py - H / 2) / s }); };
  const go = (to, ms) => { move = { a: { ...cam }, b: to, t: performance.now(), ms }; wake(); }, glide = (f, p) => go(around(f, p), 260);
  function wake() { if (!raf && !dead) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0; if (dead || !v) return; let busy = false;
    if (move) { const q = ease((now - move.t) / move.ms), { a, b } = move; cam = { z: a.z * (b.z / a.z) ** q, x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q }; if (q >= 1) { cam = { ...b }; move = null; } else busy = true; }
    if (paint(now)) busy = true; if (busy) wake();
  }
  // ----- Malen -----
  function mark([x, y], col, name, drop = 1) {
    const [px, py] = toPx([x, y]), s = 1.15, y0 = py - (1 - drop) * 60; g.save(); g.translate(px, y0); g.scale(s, s); g.globalAlpha = Math.min(1, drop * 2);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-4, -10, -12, -14, -12, -23); g.arc(0, -23, 12, Math.PI, 0); g.bezierCurveTo(12, -14, 4, -10, 0, 0); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = LAND; g.stroke(); g.fillStyle = LAND; g.beginPath(); g.arc(0, -23, 4.5, 0, 7); g.fill(); g.restore();
    if (name) tag(px, y0 - 46, name, col, LAND); g.globalAlpha = 1;
  }
  function tag(x, y, text, bg, fg) { g.font = '700 13px Familjen'; const w = g.measureText(text).width + 12, X = Math.max(2, Math.min(W - w - 2, x - w / 2)), Y = Math.max(2, Math.min(H - 21, y - 10)); g.fillStyle = bg; g.fillRect(X, Y, w, 20); g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, X + 6, Y + 11); }
  function paint(now) {
    const s = sc(), sh = v.phase === 'show', list = paths(v.k), e = now - t0; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = TABLE; g.fillRect(0, 0, W, H); { const [x0, y0] = toPx([0, 0]); g.fillStyle = SEA; g.fillRect(x0, y0, M().w * s, M().h * s); }
    g.save(); g.translate(W / 2 - cam.x * s, H / 2 - cam.y * s); g.scale(s, s); g.beginPath(); g.rect(0, 0, M().w, M().h); g.clip(); g.lineJoin = 'round'; g.lineWidth = Math.max(0.6, 1.1 - 0.05 * cam.z) / s; g.strokeStyle = '#17130e';
    for (const [id, q] of list) { g.fillStyle = id === '_' ? FAR : sh && id === home && e > 450 ? SUN : LAND; g.fill(q, 'evenodd'); g.stroke(q); }
    g.restore(); if (!sh) { if (pin) mark(pin, COL[me], '', Math.min(1, (now - (pin.t || 0)) / 140)); return pin && now - (pin.t || 0) < 160; }
    const to = toMap(v.k, ...v.at), T = toPx(to), q = ease((e - 750) / 900);
    if (v.area) { const r = Math.abs(toPx(toMap(v.k, v.at[0] + v.area / 111, v.at[1]))[1] - T[1]); g.beginPath(); g.arc(T[0], T[1], Math.max(6, r), 0, 7); g.fillStyle = '#ffc81e88'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); }
    for (const p of [o, me]) if (v.pin[p] && e > 750) { const a = toPx(v.pin[p]); g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + (T[0] - a[0]) * q, a[1] + (T[1] - a[1]) * q); g.lineWidth = 3; g.setLineDash([7, 5]); g.strokeStyle = COL[p]; g.stroke(); g.setLineDash([]); }
    for (const p of [o, me]) if (v.pin[p]) mark(v.pin[p], COL[p], p === me ? 'Du' : them);
    if (e > 300) { const d = Math.min(1, (e - 300) / 240), y = T[1] - (1 - d) * 90; g.globalAlpha = d; g.fillStyle = INK; g.fillRect(T[0] - 1.5, y - 34, 3, 34); g.fillStyle = '#0b8050'; g.beginPath(); g.moveTo(T[0] + 1.5, y - 34); g.lineTo(T[0] + 27, y - 26); g.lineTo(T[0] + 1.5, y - 17); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(T[0], y, 4, 0, 7); g.fill(); g.globalAlpha = 1; }
    const k = Math.floor(q * 12); if (k !== count && e > 750) { count = k; for (const p of [0, 1]) if (v.d[p] !== null) duel.set(p, 'done', `${num(Math.round(v.d[p] * q))} km`); if (q < 1 && k % 3 === 0) api.play('tick'); }
    if (e > 1700 && count !== 99) { count = 99; score(); } return e < 1750;
  }
  // Ausschnitt, in dem Ziel und beide Nadeln gut zu sehen sind
  function framed() {
    const pts = [toMap(v.k, ...v.at), ...v.pin.filter(Boolean)], xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), w = Math.max(M().w / 7, (Math.max(...xs) - Math.min(...xs)) * 1.5), t2 = Math.max(M().h / 7, (Math.max(...ys) - Math.min(...ys)) * 1.9); return clamp({ x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 - t2 * 0.06, z: Math.min(W / w, H / t2) / base() });
  }
  // ----- Finger: tippen setzt die Nadel, schieben bewegt die Karte, zwei Finger vergrößern -----
  const fingers = new Map(); let far = 0, pinch = 0;
  const at = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } fingers.set(e.pointerId, at(e)); if (fingers.size === 1) { far = 0; pinch = 0; } else { far = 99; const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId); if (!was || !v) return; const q = at(e); move = null;
    if (fingers.size === 2) { fingers.set(e.pointerId, q); const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 0) cam = around(d / pinch, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); pinch = d; wake(); return; }
    far += Math.hypot(q[0] - was[0], q[1] - was[1]); fingers.set(e.pointerId, q); if (far > 9) { cam = clamp({ ...cam, x: cam.x - (q[0] - was[0]) / sc(), y: cam.y - (q[1] - was[1]) / sc() }); wake(); }
  });
  const up = (e) => { const q = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (e.type === 'pointerup' && q && far <= 9 && !fingers.size) put(toW(...q)); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!v) return; move = null; cam = around(e.deltaY < 0 ? 1.18 : 1 / 1.18, at(e)); wake(); }, { passive: false });
  function put([x, y]) {
    if (v.phase !== 'aim' || sent || api.paused() || api.over()) return; const m = M(); if (x < 0 || y < 0 || x > m.w || y > m.h) return;
    pin = [x, y]; pin.t = performance.now(); api.play('tock'); api.buzz(12); api.act({ t: 'pin', n: v.i, x, y }); wake(); setTimeout(wake, 150); button();
  }
  const ro = new ResizeObserver(() => { const b = box.getBoundingClientRect(); if (!b.width) return; W = b.width; H = b.height; dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (v) { clamp(cam); wake(); } }); ro.observe(box);
  function button() {
    if (v.phase === 'show') { fill(foot, goOn(api, v.ok, { t: 'next', n: v.i }, SHOW)); return; }
    fill(foot, h('button.btn.main', { disabled: !pin || sent, onclick: () => { sent = true; api.act({ t: 'done', n: v.i }); api.play('turn'); api.buzz(15); button(); strips(); } }, sent ? `Warte auf ${them} …` : pin ? 'Genau hier!' : 'Tippe auf die Karte'));
  }
  const strips = () => { for (const p of [0, 1]) { const done = p === me ? sent : v.done[p]; duel.set(p, done ? 'done' : 'wait', done ? (p === me ? 'hast getippt' : 'hat getippt') : thinks(api, p, 'sucht …')); } };
  function score() { // erst wenn die Linien da sind, gibt es Punkte
    const a = v.gain[me], b = v.gain[o]; for (const p of [0, 1]) duel.set(p, v.gain[p] >= v.gain[1 - p] && v.gain[p] ? 'win' : 'miss', `+${v.gain[p]}`, v.d[p] === null ? 'kein Tipp' : `${num(v.d[p])} km`);
    const top = a / (v.last ? 2 : 1); judge(root, a > b || top >= FULL ? 'good' : 'bad'); if (a >= b && a) api.hit(duel.of(me), { lv: top >= FULL ? 4 : top > 75 ? 3 : 2, text: top >= FULL ? 'Volltreffer!' : '' }); else { api.play('bad'); api.buzz(40); }
  }
  return {
    destroy() { dead = true; t.stop(); ro.disconnect(); cancelAnimationFrame(raf); },
    wait: () => (v?.phase === 'show' && count !== 99 && !api.over() ? Math.max(0, 1750 - (performance.now() - t0)) : 0),
    update(n, prev) {
      const fresh = key !== n.i + n.phase, sh = n.phase === 'show', turned = !v || v.k !== n.k || v.i !== n.i; v = n; key = n.i + n.phase;
      if (fresh) {
        judge(root, ''); fill(head, h('b', n.e), h('div', h('h2', n.q), h('small', sh ? n.info : n.last ? `${MAPS[n.k].name} · letzter Ort, zählt doppelt` : `${MAPS[n.k].name} · Ort ${n.i + 1} von ${n.total}`)));
        if (!sh) { pin = n.pin[me] && [...n.pin[me]]; sent = n.done[me]; count = -1; if (turned) { const { w, h: q } = MAPS[n.k]; move = null; cam = { x: w / 2, y: q / 2, z: 1 }; if (prev) api.play('radar'); } } else {
          count = -1; t0 = prev && prev.phase === 'aim' ? performance.now() : performance.now() - 5000; const [x, y] = toMap(n.k, ...n.at); home = null; g.setTransform(1, 0, 0, 1, 0, 0); for (const [id, q] of paths(n.k)) if (id !== '_' && g.isPointInPath(q, x, y, 'evenodd')) home = id; if (W > 1) go(framed(), 620);
        }
        wake();
      }
      t.total(TIME); t.el.style.opacity = sh ? 0 : 1; box.classList.toggle('still', sh); if (!sh) strips(); button();
      if (!sh) return n.done[o] && !sent ? `Schnell, ${them} ist fertig!` : n.last && fresh ? 'Zählt doppelt!' : n.last ? 'Zählt doppelt!' : 'Wo ist das?';
      const [a, b] = [n.gain[me], n.gain[o]], top = a / (n.last ? 2 : 1); return top >= FULL ? 'Volltreffer!' : a === b ? (a ? 'Gleich nah dran!' : 'Beide daneben!') : a > b ? 'Du bist näher dran!' : `${them} ist näher dran!`;
    },
  };
}
