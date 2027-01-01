// Beide spielen dieselbe Aufgabe gleichzeitig am eigenen Handy und melden nur ihren Stand.
// Wer ausscheidet, legt die Marke fest. Wer sie danach überbietet, gewinnt sofort, so wartet niemand lange.
import { isInt } from './util.js';
const IDLE = 40000; // so lange ohne Lebenszeichen, dann zählt der bisherige Stand
export const race = ({ text, row, max = 9999 }) => ({
  create: (x) => ({ seed: x.int(1e9), n: [0, 0], out: [false, false], deadline: x.now + IDLE }),
  action(s, p, a, x) {
    if (s.out[p] || !isInt(a.n, s.n[p], max)) return false;
    if (a.t === 'n') { if (a.n === s.n[p]) return false; s.n[p] = a.n; } else if (a.t === 'out') { s.n[p] = a.n; s.out[p] = true; } else return false;
    s.deadline = x.now + IDLE;
  },
  timeout(s) { s.out = [true, true]; },
  result({ out, n }) {
    const p = [0, 1].find((q) => out[1 - q] && n[q] > n[1 - q]);
    if (p === undefined && !(out[0] && out[1])) return null;
    return { winner: p ?? -1, text: text(n), best: n, rows: [[row, ...n]] };
  },
  view: (s, p) => ({ seed: s.seed, points: s.n, num: s.n[p], out: s.out }),
});
// Was oben steht, solange beide noch spielen oder einer schon raus ist
export const raceText = (api, v, go) => { const me = api.me, o = 1 - me; return v.out[me] ? `Raus! ${api.names[o]} spielt noch` : v.out[o] ? `Noch ${v.points[o] - v.points[me] + 1} bis zum Sieg!` : go; };
