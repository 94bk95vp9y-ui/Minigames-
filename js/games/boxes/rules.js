// Käsekästchen: 5 x 5 Kästchen. h[r*5+c] waagerecht (6 Reihen), v[r*6+c] senkrecht.
import { byPoints, isInt } from '../util.js';
export const N = 5;
const pts = (s) => [0, 1].map((p) => s.box.filter((x) => x === p).length);
export default {
  create: ({ starter }) => ({ h: Array(30).fill(-1), v: Array(30).fill(-1), box: Array(25).fill(-1), turn: starter, last: null }),
  action(s, p, a) {
    if (p !== s.turn || !['h', 'v'].includes(a.d) || !isInt(a.i, 0, 29) || s[a.d][a.i] !== -1) return false;
    s[a.d][a.i] = p; s.last = { d: a.d, i: a.i };
    let made = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (s.box[r * N + c] !== -1) continue;
      if ([s.h[r * N + c], s.h[(r + 1) * N + c], s.v[r * 6 + c], s.v[r * 6 + c + 1]].every((x) => x !== -1)) { s.box[r * N + c] = p; made++; }
    }
    if (!made) s.turn = 1 - p;
  },
  result: (s) => s.box.includes(-1) ? null : byPoints(pts(s), 'Alle Kästchen sind vergeben'),
  view: (s) => ({ ...s, points: pts(s), turn: s.box.includes(-1) ? s.turn : null }),
};
