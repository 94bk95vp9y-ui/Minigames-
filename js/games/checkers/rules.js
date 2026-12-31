// Dame auf 8 x 8: Steine ziehen und schlagen vorwärts, Damen beliebig weit. Schlagen ist Pflicht.
// Feld: -1 leer, 0/1 Stein, 2/3 Dame (Rest bei 2 = Spieler). Spieler 0 zieht nach oben.
import { isInt } from '../util.js';
import { series } from '../series.js';
const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
export const mine = (v, p) => v >= 0 && v % 2 === p;
// Alle erlaubten Teilzüge [{ a, b, x }], x = geschlagenes Feld oder -1. must: Dieser Stein muss weiterschlagen.
export function steps(b, p, must = -1) {
  const hit = [], go = [], up = p ? 1 : -1;
  for (let a = 0; a < 64; a++) {
    if (!mine(b[a], p) || (must >= 0 && a !== must)) continue;
    const r = a >> 3, c = a & 7, king = b[a] > 1;
    for (const dr of king ? [-1, 1] : [up]) for (const dc of [-1, 1]) {
      let x = -1;
      for (let k = 1; on(r + dr * k, c + dc * k); k++) {
        const t = (r + dr * k) * 8 + c + dc * k;
        if (b[t] < 0) { if (x >= 0) hit.push({ a, b: t, x }); else go.push({ a, b: t, x: -1 }); if (!king) break; } else { if (x >= 0 || mine(b[t], p)) break; x = t; if (!king) { const u = (r + dr * 2) * 8 + c + dc * 2; if (on(r + dr * 2, c + dc * 2) && b[u] < 0) hit.push({ a, b: u, x }); break; } }
      }
    }
  }
  return hit.length || must >= 0 ? hit : go;
}
// Ein Teilzug. next: wer dann dran ist, must: Stein, der weiterschlagen muss.
export function play(b, p, m) {
  const n = [...b], crown = n[m.a] < 2 && m.b >> 3 === (p ? 7 : 0); n[m.b] = crown ? p + 2 : n[m.a]; n[m.a] = -1; if (m.x >= 0) n[m.x] = -1;
  const more = m.x >= 0 && !crown && steps(n, p, m.b).length > 0;
  return { b: n, turn: more ? p : 1 - p, must: more ? m.b : -1, crown };
}
export const start = () => Array.from({ length: 64 }, (_, i) => (((i >> 3) + i) % 2 ? (i < 24 ? 1 : i > 39 ? 0 : -1) : -1));
export default series({
  create: ({ starter }) => ({ b: start(), turn: starter, must: -1, last: null, n: 0, calm: 0, got: [0, 0], run: 0, top: [0, 0], win: null }),
  action(s, p, a) {
    if (s.win !== null || s.turn !== p || !isInt(a.a, 0, 63) || !isInt(a.b, 0, 63)) return false;
    const m = steps(s.b, p, s.must).find((k) => k.a === a.a && k.b === a.b); if (!m) return false;
    const man = s.b[m.a] < 2, r = play(s.b, p, m), hit = m.x >= 0;
    s.run = hit ? (s.must >= 0 ? s.run + 1 : 1) : 0; if (hit) { s.got[p]++; s.top[p] = Math.max(s.top[p], s.run); }
    s.last = { ...m, p, n: ++s.n, crown: r.crown, run: s.run }; s.calm = man || hit ? 0 : s.calm + 1; s.b = r.b; s.turn = r.turn; s.must = r.must;
    if (!steps(s.b, s.turn, s.must).length) s.win = 1 - s.turn; else if (s.calm >= 40) s.win = -1;
  },
  result: (s) => (s.win === null ? null : { winner: s.win, text: s.win < 0 ? '40 Züge ohne Schlag' : s.b.some((v) => mine(v, 1 - s.win)) ? 'Kein Zug mehr möglich' : 'Alle Steine geschlagen', best: s.top, rows: [['Geschlagen', ...s.got], ['Längste Kette', ...s.top]] }),
  view: (s) => ({ b: s.b, turn: s.win === null ? s.turn : null, must: s.must, last: s.last, n: s.n, points: s.got, can: s.win === null ? steps(s.b, s.turn, s.must) : [] }),
});
