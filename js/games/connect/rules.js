// Vier gewinnt: 7 Spalten, 6 Reihen, Feld = Reihe * 7 + Spalte (Reihe 0 oben).
import { isInt } from '../util.js';
function winLine(b, at) {
  const r0 = Math.floor(at / 7), c0 = at % 7, p = b[at];
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [at];
    for (const d of [1, -1]) {
      for (let r = r0 + dr * d, c = c0 + dc * d; r >= 0 && r < 6 && c >= 0 && c < 7 && b[r * 7 + c] === p; r += dr * d, c += dc * d) line.push(r * 7 + c);
    }
    if (line.length >= 4) return line;
  }
  return null;
}
export default {
  create: ({ starter }) => ({ b: Array(42).fill(-1), turn: starter, last: -1, win: null }),
  action(s, p, a) {
    if (p !== s.turn || !isInt(a.c, 0, 6)) return false;
    let at = 35 + a.c;
    while (at >= 0 && s.b[at] !== -1) at -= 7;
    if (at < 0) return false;
    s.b[at] = p; s.last = at; s.win = winLine(s.b, at); s.turn = 1 - p;
  },
  result: (s) => s.win ? { winner: s.b[s.win[0]], text: 'Vier in einer Reihe' } : s.b.includes(-1) ? null : { winner: -1, text: 'Das Feld ist voll' },
  view: (s) => ({ ...s, turn: s.win ? null : s.turn }),
};
