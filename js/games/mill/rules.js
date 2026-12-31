// Mühle: 24 Punkte, je neun Steine. Drei in einer Linie sind eine Mühle, dann darf man einen gegnerischen Stein nehmen.
import { count, isInt } from '../util.js';
import { series } from '../series.js';
// Punkte im 7er-Raster [Spalte, Zeile]
export const SPOTS = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23], [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23]];
export const NEXT = SPOTS.map((_, i) => LINES.flatMap((l) => { const k = l.indexOf(i); return k < 0 ? [] : [l[k - 1], l[k + 1]].filter((x) => x !== undefined); }));
const OF = SPOTS.map((_, i) => LINES.filter((l) => l.includes(i)));
export const mills = (b, i) => OF[i].filter((l) => l.every((k) => b[k] === b[i]));
export const takeable = (b, p) => { const all = b.map((x, i) => (x === p ? i : -1)).filter((i) => i >= 0), free = all.filter((i) => !mills(b, i).length); return free.length ? free : all; };
export function moves(s, p) { // [{ a, b }], a = -1 beim Setzen
  const open = s.b.map((x, i) => (x < 0 ? i : -1)).filter((i) => i >= 0);
  if (s.left[p]) return open.map((b) => ({ a: -1, b }));
  const own = s.b.map((x, i) => (x === p ? i : -1)).filter((i) => i >= 0);
  return own.flatMap((a) => (own.length === 3 ? open : NEXT[a].filter((b) => s.b[b] < 0)).map((b) => ({ a, b })));
}
const lost = (s, p) => !s.left[p] && (count(s.b, p) < 3 || !moves(s, p).length);
export default series({
  create: ({ starter }) => ({ b: Array(24).fill(-1), left: [9, 9], turn: starter, take: false, last: null, mill: [], n: 0, calm: 0, got: [0, 0], win: null }),
  action(s, p, a) {
    if (s.win !== null || s.turn !== p) return false;
    if (s.take) {
      if (a.t !== 'take' || !takeable(s.b, 1 - p).includes(a.i)) return false;
      s.b[a.i] = -1; s.got[p]++; s.take = false; s.mill = []; s.last = { k: 'take', p, i: a.i }; s.calm = 0;
    } else {
      if (a.t !== 'move' || !isInt(a.b, 0, 23) || !moves(s, p).some((m) => m.a === a.a && m.b === a.b)) return false;
      if (a.a >= 0) { s.b[a.a] = -1; s.calm++; } else s.left[p]--;
      s.b[a.b] = p; s.last = { k: 'move', p, a: a.a, b: a.b }; s.mill = [...new Set(mills(s.b, a.b).flat())];
      if (s.mill.length) { s.take = true; s.n++; return; }
    }
    s.n++; s.turn = 1 - p; if (lost(s, s.turn)) s.win = p; else if (s.calm >= 60) s.win = -1;
  },
  result: (s) => (s.win === null ? null : { winner: s.win, text: s.win < 0 ? '60 Züge ohne Mühle' : count(s.b, 1 - s.win) < 3 ? 'Nur noch zwei Steine übrig' : 'Kein Zug mehr möglich', best: s.got, rows: [['Geraubte Steine', ...s.got], ['Steine übrig', count(s.b, 0), count(s.b, 1)]] }),
  view: (s, p) => ({ b: s.b, left: s.left, turn: s.win === null ? s.turn : null, take: s.take, mill: s.mill, last: s.last, n: s.n, points: s.got, can: s.win !== null || s.turn !== p ? [] : s.take ? takeable(s.b, 1 - p) : moves(s, p) }),
});
