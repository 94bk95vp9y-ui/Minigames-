// Neunmalklug: Tic-Tac-Toe im Tic-Tac-Toe. Wohin du im kleinen Feld setzt, dort muss der andere weiterspielen.
import { isInt, count } from '../util.js';
import { series } from '../series.js';
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const line = (a, off = 0) => LINES.find(([x, y, z]) => a[off + x] >= 0 && a[off + x] < 2 && a[off + x] === a[off + y] && a[off + x] === a[off + z]);
// Feld i = 9 * kleines Brett + Stelle. w: -1 offen, 0/1 gewonnen, 2 voll ohne Sieger
export const can = (s) => s.c.map((_, i) => i).filter((i) => s.c[i] < 0 && s.w[Math.floor(i / 9)] < 0 && (s.go < 0 || Math.floor(i / 9) === s.go));
export function put(s, i, p) {
  const b = Math.floor(i / 9), k = i % 9; s.c[i] = p;
  if (line(s.c, b * 9)) s.w[b] = p; else if (!s.c.slice(b * 9, b * 9 + 9).includes(-1)) s.w[b] = 2;
  s.go = s.w[k] < 0 ? k : -1;
}
export const ended = (s) => { const l = line(s.w); if (l) return { winner: s.w[l[0]], line: l }; if (s.w.includes(-1)) return null; const [a, b] = [count(s.w, 0), count(s.w, 1)]; return { winner: a === b ? -1 : a > b ? 0 : 1, line: [] }; };
const base = {
  create: (x) => ({ c: Array(81).fill(-1), w: Array(9).fill(-1), go: -1, turn: x.starter, last: null, n: 0, deadline: 0 }),
  action(s, p, a) { if (s.turn !== p || !isInt(a.i, 0, 80) || ended(s) || !can(s).includes(a.i)) return false; put(s, a.i, p); s.last = a.i; s.n++; s.turn = 1 - p; },
  result(s) { const e = ended(s); return e && { winner: e.winner, text: e.line.length ? 'Drei große Felder in einer Reihe' : e.winner < 0 ? 'Alles voll, gleich viele Felder' : 'Alles voll, es zählen die meisten Felder', rows: [['Große Felder', count(s.w, 0), count(s.w, 1)]] }; },
  view(s) { const e = ended(s); return { c: s.c, w: s.w, go: s.go, turn: e ? null : s.turn, last: s.last, n: s.n, points: [count(s.w, 0), count(s.w, 1)], line: e?.line || [] }; },
};
export default series(base);
