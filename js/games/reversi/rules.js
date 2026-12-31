// Reversi auf 8 x 8. Wer nicht ziehen kann, setzt automatisch aus.
import { byPoints, count, isInt } from '../util.js';
import { series } from '../series.js';
const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const CORNERS = [0, 7, 56, 63];
export function flips(b, i, p) {
  if (b[i] >= 0) return [];
  const out = [], r0 = Math.floor(i / 8), c0 = i % 8;
  for (const [dr, dc] of DIRS) {
    const line = []; let r = r0 + dr, c = c0 + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === 1 - p) { line.push(r * 8 + c); r += dr; c += dc; }
    if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === p) out.push(...line);
  }
  return out;
}
export const moves = (b, p) => b.map((x, i) => (flips(b, i, p).length ? i : -1)).filter((i) => i >= 0);
export const put = (b, i, p) => { const n = [...b]; for (const k of [i, ...flips(b, i, p)]) n[k] = p; return n; };
const base = {
  create({ starter }) { const b = Array(64).fill(-1); b[28] = b[35] = starter; b[27] = b[36] = 1 - starter; return { b, turn: starter, last: null, pass: -1, n: 0, over: false, top: [0, 0], low: [2, 2] }; },
  action(s, p, a) {
    if (p !== s.turn || s.over || !isInt(a.i, 0, 63)) return false;
    const f = flips(s.b, a.i, p);
    if (!f.length) return false;
    s.b = put(s.b, a.i, p); s.last = { i: a.i, f, p, n: ++s.n }; s.pass = -1;
    s.top[p] = Math.max(s.top[p], f.length); if (s.n > 20) s.low = s.low.map((v, q) => Math.min(s.n === 21 ? 64 : v, count(s.b, q)));
    if (moves(s.b, 1 - p).length) s.turn = 1 - p; else if (moves(s.b, p).length) s.pass = 1 - p; else s.over = true;
  },
  result(s) {
    if (!s.over) return null;
    const q = [count(s.b, 0), count(s.b, 1)], r = byPoints(q, `${q[0]} zu ${q[1]} Steine`);
    return { ...r, best: q, feats: [0, 1].map((p) => [CORNERS.every((c) => s.b[c] === p) && 'ecken', r.winner === p && q[p] >= 50 && 'erdrutsch', s.top[p] >= 10 && 'lawine'].filter(Boolean)), rows: [['Steine', ...q], ['Größter Zug', ...s.top]] };
  },
  view: (s) => ({ ...s, turn: s.over ? null : s.turn, can: s.over ? [] : moves(s.b, s.turn), points: [count(s.b, 0), count(s.b, 1)] }),
};
export default series(base);
