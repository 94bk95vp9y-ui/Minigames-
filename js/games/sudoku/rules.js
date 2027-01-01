// Sudoku zu zweit: ein Gitter, vier Hände. Falsches wird sofort gemeldet und nicht eingetragen.
import { isInt, count } from '../util.js';
const ROW = (i) => Math.floor(i / 9), COL = (i) => i % 9, BOX = (i) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
export const UNITS = [ROW, COL, BOX].flatMap((f) => [...Array(9).keys()].map((k) => [...Array(81).keys()].filter((i) => f(i) === k)));
export const same = (a, b) => ROW(a) === ROW(b) || COL(a) === COL(b) || BOX(a) === BOX(b);
// Zählt Lösungen, hört bei zwei auf.
export function solutions(g, stop = 2) {
  const r = Array(9).fill(0), c = Array(9).fill(0), b = Array(9).fill(0), free = []; g.forEach((v, i) => { if (v) { const m = 1 << v; r[ROW(i)] |= m; c[COL(i)] |= m; b[BOX(i)] |= m; } else free.push(i); });
  let n = 0; const go = () => {
    if (!free.length) { n++; return; } let best = -1, few = 10, mask = 0;
    for (let k = 0; k < free.length; k++) { const i = free[k], m = 1022 & ~(r[ROW(i)] | c[COL(i)] | b[BOX(i)]); let q = 0; for (let t = m; t; t &= t - 1) q++; if (q < few) { few = q; best = k; mask = m; if (q < 2) break; } }
    if (!few) return; const i = free[best]; free[best] = free[free.length - 1]; free.pop();
    for (let t = mask; t && n < stop; t &= t - 1) { const m = t & -t; r[ROW(i)] |= m; c[COL(i)] |= m; b[BOX(i)] |= m; go(); r[ROW(i)] &= ~m; c[COL(i)] &= ~m; b[BOX(i)] &= ~m; }
    free.push(i); [free[best], free[free.length - 1]] = [free[free.length - 1], free[best]];
  }; go(); return n;
}
export function make(shuffle, clues) {
  const groups = () => shuffle([0, 1, 2]).flatMap((g) => shuffle([0, 1, 2]).map((k) => g * 3 + k)), r = groups(), c = groups(), d = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const sol = Array.from({ length: 81 }, (_, i) => { const y = r[ROW(i)], x = c[COL(i)]; return d[(y * 3 + Math.floor(y / 3) + x) % 9]; }), g = [...sol]; let n = 81;
  for (const i of shuffle([...Array(81).keys()])) { if (n <= clues) break; const v = g[i]; g[i] = 0; if (solutions(g) > 1) g[i] = v; else n--; }
  return { sol, g };
}
export default {
  options: { clues: { label: 'Schwierigkeit', values: [[44, 'Locker'], [35, 'Mittel'], [28, 'Knackig']], def: 44 } },
  create(x) { const { sol, g } = make(x.shuffle, x.opt.clues); return { sol, g, fix: g.map((v) => +!!v), by: Array(81).fill(-1), err: [0, 0], tips: 3, last: null, n: 0, over: false, deadline: 0 }; },
  action(s, p, a, x) {
    if (s.deadline || s.over) return false; let i = a.i;
    if (a.t === 'tip') { if (!s.tips) return false; const free = s.g.map((v, k) => k).filter((k) => !s.g[k]); if (!free.includes(i)) i = x.shuffle(free)[0]; s.tips--; s.g[i] = s.sol[i]; s.by[i] = 2; }
    else {
      if (a.t !== 'set' || !isInt(i, 0, 80) || !isInt(a.v, 1, 9) || s.g[i]) return false;
      if (a.v !== s.sol[i]) { s.err[p]++; s.n++; s.last = { i, v: a.v, p, bad: true }; return; } s.g[i] = a.v; s.by[i] = p;
    }
    s.n++; s.last = { i, v: s.g[i], p, tip: a.t === 'tip' }; if (!s.g.includes(0)) s.deadline = x.now + 2600;
  },
  timeout(s) { s.over = true; },
  result(s) {
    if (!s.over) return null; const q = [count(s.by, 0), count(s.by, 1)], e = s.err[0] + s.err[1];
    return { co: true, good: true, winner: -1, title: 'Gelöst!', head: ['Gelöst!'], text: !e && s.tips === 3 ? 'Ohne einen einzigen Fehler. Respekt!' : e < 4 ? 'Sauber gelöst.' : 'Umwege inklusive, aber gelöst ist gelöst.', rows: [['Fleißigste Hand', q[0] === q[1] ? 'beide gleich' : q[0] > q[1] ? '@0' : '@1'], ['Felder', `${Math.max(...q)} und ${Math.min(...q)}`], ['Fehler zusammen', String(e)], ['Tipps benutzt', String(3 - s.tips)]] };
  },
  view: (s) => ({ g: s.g, fix: s.fix, by: s.by, err: s.err, tips: s.tips, last: s.last, n: s.n, left: count(s.g, 0), end: !!s.deadline || s.over }),
};
