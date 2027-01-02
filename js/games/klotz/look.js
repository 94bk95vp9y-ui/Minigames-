// Aussehen der Steine und Zeichen von Klotzen. Flache Druckfarben, Rot und Blau nur für Steine, die einer Person gehören.
import { SHAPES, STAR, JUNK } from './engine.js';
export const K = '#17130e', P = '#fff3dc', SUN = '#ffc81e';
export const INKS = { 1: ['#92c9ff', '#4f8fd8'], 2: ['#ffc81e', '#cc8f00'], 3: ['#c5b0ff', '#8a70e0'], 4: ['#ff8a2b', '#c4560a'], 5: ['#ff9fca', '#d9558f'], 6: ['#35cf90', '#0a7f53'], 7: ['#fff3dc', '#c3ad80'], [JUNK]: ['#75695a', '#4c4338'], 9: ['#c98a5a', '#8a4320'], [STAR]: ['#17130e', '#ffc81e'], 11: ['#f23c22', '#a81f0a'], 12: ['#2b55f5', '#142c9c'] };
const star = (x, y, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
// Ein Kästchen, 10 × 10 groß
export function block(g, x, y, c, dim = false) {
  const [a, b] = dim ? INKS[JUNK] : INKS[c]; if (c === STAR && !dim) { g.fillStyle = SUN; g.fillRect(x + 0.3, y + 0.3, 9.4, 9.4); g.fillStyle = K; g.beginPath(); for (const [u, v] of star(x + 5, y + 5.2, 4.1)) g.lineTo(u, v); g.fill(); return; }
  g.fillStyle = b; g.fillRect(x + 0.3, y + 0.3, 9.4, 9.4); g.fillStyle = a; g.fillRect(x + 0.3, y + 0.3, 9.4, 7.3); g.fillStyle = b; g.fillRect(x + 3.4, y + 2.6, 3.2, 2.6);
}
const num = (n) => Math.round(n * 100) / 100;
// Ein ganzer Stein als Bild für „Gleich“ und „Ablage“
export function piece(t, mark = -1, tint = 0) {
  const c = SHAPES[t][0], xs = c.map((q) => q[0]), ys = c.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1, [a, b] = INKS[tint || t];
  return `<svg viewBox="${-(4 - w) * 5} ${-(2 - Math.min(2, h)) * 5} 40 ${Math.max(20, h * 10)}" aria-hidden="true">${c.map(([x, y], i) => { const X = (x - x0) * 10, Y = (y - y0) * 10; return i === mark ? `<rect x="${X + 0.3}" y="${Y + 0.3}" width="9.400" height="9.400" fill="${SUN}"/><path d="M${star(X + 5, Y + 5.2, 4.1).map((q) => q.map(num).join(' ')).join('L')}z" fill="${K}"/>` : `<rect x="${X + 0.3}" y="${Y + 0.3}" width="9.400" height="9.400" fill="${b}"/><rect x="${X + 0.3}" y="${Y + 0.3}" width="9.400" height="7.300" fill="${a}"/><rect x="${X + 3.4}" y="${Y + 2.6}" width="3.200" height="2.600" fill="${b}"/>`; }).join('')}</svg>`;
}
const ico = (x) => `<svg viewBox="0 0 40 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" aria-hidden="true">${x}</svg>`;
// Gemeinheiten: Zeichen, Name, was der andere sieht
export const TRICKS = {
  fog: [ico('<path d="M11 26a7 7 0 0 1 0-14 9 9 0 0 1 17-2 8 8 0 0 1 1 16z" fill="currentColor"/>'), 'Nebel'],
  flip: [ico('<path d="M14 4 5 11l9 7M5 11h22M26 14l9 7-9 7M35 21H13"/>'), 'Verkehrt'],
  fast: [ico('<path d="M23 2 9 18h9l-3 12 15-17h-9z" fill="currentColor" stroke-width="2"/>'), 'Turbo'],
  fat: [ico('<path d="M8 4h24v24H8zM16 4v24M24 4v24M8 12h24M8 20h24" stroke-width="3"/>'), 'Klotz'],
  quake: [ico('<path d="M3 17h6l4-11 6 20 5-16 4 10 2-3h7"/>'), 'Beben'],
  broom: [ico('<path d="M31 3 20 15" /><path d="M14 13l12 11-5 6H6z" fill="currentColor" stroke-width="2"/>'), 'Besen'],
};
export const STAR_ICON = ico(`<path d="M${star(20, 17, 13).map((q) => q.map(num).join(' ')).join('L')}z" stroke-width="3"/>`);
