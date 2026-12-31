// Käsekästchen mit n x n Kästchen. h[r*n+c] waagerecht (n+1 Reihen), v[r*(n+1)+c] senkrecht.
// Modus "schatz": Goldkästchen zählen 3, Fallen ziehen 2 ab.
import { byPoints, count, isInt } from '../util.js';
import { series } from '../series.js';
export const sides = (n, r, c) => [['h', r * n + c], ['h', (r + 1) * n + c], ['v', r * (n + 1) + c], ['v', r * (n + 1) + c + 1]];
const pts = (s) => [0, 1].map((p) => s.box.reduce((a, x, i) => a + (x === p ? s.val[i] : 0), 0));
const base = {
  options: {
    size: { label: 'Feld', values: [[5, '5 × 5'], [7, '7 × 7'], [9, '9 × 9']], def: 7 },
    mode: { label: 'Modus', values: [['classic', 'Klassisch'], ['gold', 'Gold & Fallen']], def: 'classic' },
  },
  create(x) {
    const n = x.opt.size, val = Array(n * n).fill(1);
    if (x.opt.mode === 'gold') { const spots = x.shuffle([...val.keys()]), k = Math.round(n * n / 8); spots.slice(0, k).forEach((i) => { val[i] = 3; }); spots.slice(k, 2 * k).forEach((i) => { val[i] = -2; }); }
    return { size: n, h: Array(n * (n + 1)).fill(-1), v: Array(n * (n + 1)).fill(-1), box: Array(n * n).fill(-1), val, turn: x.starter, last: null, run: 0, top: [0, 0] };
  },
  action(s, p, a) {
    const n = s.size;
    if (p !== s.turn || !['h', 'v'].includes(a.d) || !isInt(a.i, 0, n * (n + 1) - 1) || s[a.d][a.i] !== -1) return false;
    s[a.d][a.i] = p;
    let made = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (s.box[r * n + c] === -1 && sides(n, r, c).every(([d, i]) => s[d][i] !== -1)) { s.box[r * n + c] = p; made++; }
    s.run = made ? s.run + made : 0;
    s.top[p] = Math.max(s.top[p], s.run);
    s.last = { d: a.d, i: a.i, made, run: s.run };
    if (!made) s.turn = 1 - p;
  },
  result(s) {
    if (s.box.includes(-1)) return null;
    const q = pts(s), feats = [0, 1].map((p) => [s.top[p] >= 8 && 'kette', q[p] >= 2 * q[1 - p] && 'doppelt'].filter(Boolean));
    return { ...byPoints(q, 'Alle Kästchen sind vergeben'), feats, best: s.top, rows: [['Punkte', ...q], ['Kästchen', count(s.box, 0), count(s.box, 1)], ['Längste Kette', ...s.top]] };
  },
  view: (s) => ({ ...s, points: pts(s), turn: s.box.includes(-1) ? s.turn : null }),
};
export default series(base);
