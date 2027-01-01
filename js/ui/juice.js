// Belohnendes Feedback: Funken, Ringe, aufsteigende Töne, Wackeln, schwebende Texte.
// Grundsatz: Nur echter Erfolg wird gefeiert, und je größer die Leistung, desto größer der Effekt.
import { h, pc } from './dom.js';
import { play, note, buzz } from './sound.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TONE = [['#f23c22', '#ff9fca', '#fff3dc', '#ffc81e'], ['#2b55f5', '#92c9ff', '#fff3dc', '#ffc81e']], PARTY = ['#f23c22', '#2b55f5', '#ffc81e', '#ff9fca', '#fff3dc', '#0a7f53'];
let cv, g, bits = [], run = 0, last = 0;
const center = (t) => { if (Array.isArray(t)) return t; const b = t.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
function frame(now) {
  const dt = Math.min(0.04, (now - last) / 1000), k = cv.width / innerWidth; last = now;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter((b) => {
    b.t += dt; if (b.t >= b.d) return false; if (b.t < 0) return true;
    const q = b.t / b.d; g.globalAlpha = Math.min(1, (1 - q) * 2);
    if (b.ring) { g.strokeStyle = b.c; g.lineWidth = 7 * (1 - q); g.beginPath(); g.arc(b.x, b.y, b.ring * (1 - (1 - q) ** 3), 0, 7); g.stroke(); return true; }
    b.vx *= 1 - b.drag * dt; b.vy = b.vy * (1 - b.drag * dt) + b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
    g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c;
    if (b.paper) { g.scale(1, Math.cos(b.a * 1.7)); g.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2); } else if (b.star) { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? b.r * 0.42 : b.r * 1.35; g.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r); } g.fill(); } else { g.beginPath(); g.arc(0, 0, b.r * (1 - q * 0.6), 0, 7); g.fill(); }
    g.restore(); return true;
  });
  g.globalAlpha = 1; if (bits.length) run = requestAnimationFrame(frame); else { run = 0; g.clearRect(0, 0, innerWidth, innerHeight); }
}
function wake() {
  if (!cv) { cv = h('canvas.juice', { 'aria-hidden': 'true' }); document.body.append(cv); g = cv.getContext('2d'); }
  const k = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * k), t = Math.round(innerHeight * k); if (cv.width !== w || cv.height !== t) { cv.width = w; cv.height = t; }
  if (!run) { last = performance.now(); run = requestAnimationFrame(frame); }
}
const R = (a, b) => a + Math.random() * (b - a);
export function burst(t, { colors = PARTY, lv = 1 } = {}) {
  if (calm.matches) return;
  const [x, y] = center(t), n = [0, 9, 18, 34, 60][lv];
  for (let i = 0; i < n && bits.length < 420; i++) { const a = R(0, 6.283), v = R(60, 150 + lv * 95); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 - lv * 25, t: 0, d: R(0.45, 0.6 + lv * 0.17), r: R(2, 3.6 + lv * 0.7), c: colors[i % colors.length], star: i % 3 === 0, drag: 1.6, fall: 620, a, w: R(-7, 7) }); }
  bits.push({ ring: 26 + lv * 24, x, y, t: 0, d: 0.42 + lv * 0.05, c: colors[0] }); if (lv > 2) bits.push({ ring: 60 + lv * 40, x, y, t: -0.1, d: 0.6, c: colors.at(-1) });
  wake();
}
// Zwei Konfettikanonen von unten, für gewonnene Partien
export function party() {
  if (calm.matches) return;
  for (let k = 0; k < 3; k++) for (const s of [0, 1]) for (let i = 0; i < 34; i++) { const a = -Math.PI / 2 + (s ? -1 : 1) * R(0.08, 0.62), v = R(620, 1250) * Math.min(1, innerHeight / 760 + 0.1); bits.push({ x: s ? innerWidth + 8 : -8, y: innerHeight * 0.86, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: -k * 0.32, d: R(1.7, 3), r: R(4, 7), c: PARTY[(i + k) % 6], paper: i % 4 > 0, star: true, drag: 1.1, fall: 560, a, w: R(-9, 9) }); }
  wake();
}
export function pop(t, text, { p, lv = 1 } = {}) {
  const [x, y] = center(t), el = h('div.pop', { class: `lv${lv}${p === 0 || p === 1 ? ' ' + pc(p) : ''}` }, text); el.style.top = `${Math.max(70, y)}px`;
  document.body.append(el); const w = el.offsetWidth / 2; el.style.left = `${Math.max(w + 6, Math.min(innerWidth - w - 6, x))}px`; setTimeout(() => el.remove(), 900 + lv * 150);
}
export function shake(el, lv = 1) { if (!calm.matches && el?.animate) { const a = 2 + lv * 2.5; el.animate([0, 1, -1, 0.7, -0.6, 0.3, 0].map((k, i) => ({ translate: `${k * a}px ${i % 2 ? -k * a * 0.6 : k * a * 0.5}px`, rotate: `${k * lv * 0.35}deg` })), { duration: 190 + lv * 75 }); } }
export function bump(el, k = 1.3) { if (!calm.matches) el?.animate?.([{ scale: 1 }, { scale: k, offset: 0.35 }, { scale: 0.94, offset: 0.7 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); }
// Serien: Folgen Erfolge dicht aufeinander, steigt der Ton.
let chain = 0, until = 0;
export function step(k) { const now = performance.now(); chain = k ?? (now < until ? chain + 1 : 0); until = now + 1900; note(chain); buzz(8); return chain; }
export function snap() { chain = 0; until = 0; }
// Der Erfolgsmoment. lv 1 klein (Alltag) bis 4 riesig (selten). Gegnerische Erfolge bleiben leise.
export function hit(t, { lv = 1, text, p, mine = true, k } = {}) {
  if (!mine) lv = Math.min(lv, 2);
  burst(t, { colors: TONE[p] || PARTY, lv }); if (text) pop(t, text, { p, lv });
  if (!mine) { note(k ?? 0, 0.5); return; }
  step(k); if (lv === 2) { play('good'); buzz(22); } if (lv === 3) { play('great'); buzz([25, 30, 45]); } if (lv > 3) { play('epic'); buzz([35, 30, 35, 30, 90]); }
}
// Zahl hochzählen statt springen
export function roll(el, a, b) {
  if (calm.matches || a === b || !Number.isInteger(a) || !Number.isInteger(b)) { el.textContent = b; return; }
  const t0 = performance.now(), d = Math.min(750, 220 + Math.abs(b - a) * 28), id = (el.dataset.roll = String(t0)), go = () => { if (el.dataset.roll !== id) return; const q = Math.min(1, (performance.now() - t0) / d); el.textContent = Math.round(a + (b - a) * (1 - (1 - q) ** 3)); if (q < 1) requestAnimationFrame(go); }; go();
}
