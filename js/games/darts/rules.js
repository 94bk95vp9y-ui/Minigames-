// Dart: 301 oder 501 herunterspielen, drei Pfeile pro Zug. Man muss genau auf null kommen.
import { series } from '../series.js';
export const RING = [6.4, 16, 99, 107, 162, 170], ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export function score(x, y) { // Mitte 0/0, Maße wie auf einer echten Scheibe in Millimetern
  const r = Math.hypot(x, y); if (r <= RING[0]) return { v: 50, m: 2, n: 25 }; if (r <= RING[1]) return { v: 25, m: 1, n: 25 }; if (r > RING[5]) return { v: 0, m: 0, n: 0 };
  const n = ORDER[Math.floor(((Math.atan2(x, -y) * 180 / Math.PI + 369) % 360) / 18)], m = r > RING[2] && r <= RING[3] ? 3 : r > RING[4] ? 2 : 1; return { v: n * m, m, n };
}
export const spot = (n, m) => { if (n === 25) return [0, 0]; const a = ORDER.indexOf(n) * 18 * Math.PI / 180, r = m === 3 ? 103 : m === 2 ? 166 : 130; return [Math.sin(a) * r, -Math.cos(a) * r]; };
export const label = (h) => (!h.v ? 'Daneben' : h.n === 25 ? (h.m === 2 ? 'Bull 50' : 'Bull 25') : `${['', '', 'D', 'T'][h.m]}${h.n}`);
export default series({
  options: { from: { label: 'Spiel', values: [[170, '170, kurz'], [301, '301'], [501, '501']], def: 301 } },
  create: ({ starter, opt }) => ({ left: [opt.from, opt.from], begin: opt.from, turn: starter, darts: [], prev: null, last: null, n: 0, high: [0, 0], t: [0, 0], thrown: [0, 0], win: null }),
  action(s, p, a) {
    if (s.win !== null || s.turn !== p || !Number.isFinite(a.x) || !Number.isFinite(a.y) || Math.abs(a.x) > 400 || Math.abs(a.y) > 400) return false;
    const x = Math.round(a.x * 10) / 10, y = Math.round(a.y * 10) / 10, k = score(x, y), sum = s.darts.reduce((q, d) => q + d.v, 0) + k.v, rest = s.left[p] - k.v;
    s.darts.push({ x, y, ...k }); s.thrown[p]++; if (k.m === 3) s.t[p]++; s.last = { p, n: ++s.n, ...s.darts.at(-1), sum, bust: rest < 0, end: false };
    if (rest < 0) s.left[p] += sum - k.v; else s.left[p] = rest;
    if (!rest) { s.win = p; s.high[p] = Math.max(s.high[p], sum); return; }
    if (rest < 0 || s.darts.length === 3) { if (rest > 0) s.high[p] = Math.max(s.high[p], sum); s.last.end = true; s.prev = { p, darts: s.darts }; s.darts = []; s.turn = 1 - p; }
  },
  result: (s) => (s.win === null ? null : { winner: s.win, text: 'Genau auf null!', best: s.high, rows: [['Übrig', ...s.left], ['Bester Zug', ...s.high], ['Triple', ...s.t], ['Pfeile', ...s.thrown]] }),
  view: (s) => ({ left: s.left, turn: s.win === null ? s.turn : null, darts: s.darts, prev: s.prev, last: s.last, n: s.n, points: s.left }),
});
