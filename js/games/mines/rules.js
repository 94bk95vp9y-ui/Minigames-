// Minensucher zu zweit: Hier will man die Minen finden. Treffer = Flagge und nochmal dran.
import { count, isInt } from '../util.js';
import { series } from '../series.js';
export const COLS = 9, SIZES = { 90: 17, 117: 23 }; // Felder: Minen (immer ungerade, also nie unentschieden)
export const around = (i, n) => { const x = i % COLS, y = Math.floor(i / COLS), out = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b; if ((a || b) && X >= 0 && X < COLS && Y >= 0 && Y * COLS < n) out.push(Y * COLS + X); } return out; };
const num = (s, i) => around(i, s.open.length).filter((k) => s.mine.includes(k)).length;
const pts = (s) => [count(s.open, 9), count(s.open, 10)];
// open: -1 verdeckt, 0 bis 8 Zahl, 9/10 Flagge von Spieler 0/1
function reveal(s, i, p, x) {
  if (s.open[i] >= 0) return false;
  if (s.mine.includes(i)) { s.open[i] = 9 + p; s.fresh.push(i); return true; }
  const todo = [i]; while (todo.length) { const k = todo.pop(); if (s.open[k] >= 0) continue; s.open[k] = num(s, k); s.fresh.push(k); if (!s.open[k]) todo.push(...around(k, s.open.length).filter((q) => s.open[q] < 0)); }
  return false;
}
const base = {
  options: { size: { label: 'Feld', values: [[90, '17 Minen'], [117, '23 Minen']], def: 90 } },
  create(x) { const n = x.opt.size; return { mine: x.shuffle([...Array(n).keys()]).slice(0, SIZES[n]), open: Array(n).fill(-1), turn: x.starter, radar: [1, 1], run: 0, top: [0, 0], fresh: [], last: null, by: null, n: 0, deadline: 0 }; },
  action(s, p, a) {
    if (s.turn !== p || !isInt(a.i, 0, s.open.length - 1)) return false;
    if (a.radar) { // deckt 3 x 3 Felder auf, nur wer hinten liegt
      const q = pts(s); if (!s.radar[p] || q[p] >= q[1 - p]) return false;
      const zone = [a.i, ...around(a.i, s.open.length)]; if (zone.every((k) => s.open[k] >= 0)) return false;
      s.radar[p] = 0; s.fresh = []; let got = 0; for (const k of zone.filter((k) => s.mine.includes(k))) if (reveal(s, k, p)) got++; for (const k of zone) reveal(s, k, p);
      s.last = a.i; s.by = p; s.n++; s.zone = true; s.run = got; s.top[p] = Math.max(s.top[p], got); s.turn = 1 - p; return;
    }
    if (s.open[a.i] >= 0) return false;
    s.fresh = []; s.last = a.i; s.by = p; s.n++; s.zone = false;
    if (reveal(s, a.i, p)) { s.run++; s.top[p] = Math.max(s.top[p], s.run); } else { s.run = 0; s.turn = 1 - p; }
  },
  result(s) { const q = pts(s), need = (s.mine.length + 1) / 2, w = q.findIndex((n) => n >= need); return w < 0 ? null : { winner: w, text: `${need} von ${s.mine.length} Minen reichen`, best: s.top, rows: [['Minen', ...q], ['Längste Serie', ...s.top]] }; },
  view(s, p) { const q = pts(s), end = Math.max(...q) * 2 > s.mine.length; return { open: s.open, turn: end ? null : s.turn, points: q, left: s.mine.length - q[0] - q[1], need: (s.mine.length + 1) / 2, run: s.run, last: s.last, by: s.by, fresh: s.fresh, zone: !!s.zone, n: s.n, radar: s.radar[p], may: !!s.radar[p] && q[p] < q[1 - p], rest: end ? s.mine.filter((i) => s.open[i] < 0) : [] }; },
};
export default series(base);
