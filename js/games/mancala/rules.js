// Kalaha: Mulden 0-5 (Spieler 0), 6 Lager, 7-12 (Spieler 1), 13 Lager. Gesät wird reihum, das fremde Lager bleibt aus.
import { byPoints, isInt } from '../util.js';
import { series } from '../series.js';
export const store = (p) => (p ? 13 : 6);
export const pits = (p) => [0, 1, 2, 3, 4, 5].map((i) => i + (p ? 7 : 0));
// Ein Zug: neuer Stand, Weg der Steine, wer dran ist
export function sow(b0, p, i) {
  const b = [...b0], way = []; let n = b[i], k = i; b[i] = 0;
  while (n) { k = (k + 1) % 14; if (k === store(1 - p)) continue; b[k]++; way.push(k); n--; }
  let took = 0; const across = 12 - k;
  if (k !== store(p) && pits(p).includes(k) && b[k] === 1 && b[across]) { took = b[across] + 1; b[store(p)] += took; b[k] = b[across] = 0; }
  const again = k === store(p), done = [0, 1].some((q) => pits(q).every((j) => !b[j]));
  if (done) for (const q of [0, 1]) for (const j of pits(q)) { b[store(q)] += b[j]; b[j] = 0; }
  return { b, way, took, again: again && !done, done, turn: again ? p : 1 - p };
}
export default series({
  options: { seeds: { label: 'Steine je Mulde', values: [[3, '3, kurz'], [4, '4'], [6, '6, lang']], def: 4 } },
  create: ({ starter, opt }) => ({ b: Array.from({ length: 14 }, (_, i) => (i === 6 || i === 13 ? 0 : opt.seeds)), turn: starter, last: null, n: 0, over: false, run: 0, top: [0, 0], took: [0, 0] }),
  action(s, p, a) {
    if (s.over || s.turn !== p || !isInt(a.i, 0, 13) || !pits(p).includes(a.i) || !s.b[a.i]) return false;
    const r = sow(s.b, p, a.i); s.last = { p, i: a.i, from: s.b, way: r.way, took: r.took, again: r.again, n: ++s.n }; s.b = r.b; s.over = r.done; s.took[p] += r.took; s.run = r.again ? s.run + 1 : 0; s.last.run = s.run; s.top[p] = Math.max(s.top[p], s.run); s.turn = r.turn;
  },
  result: (s) => (s.over ? { ...byPoints([s.b[6], s.b[13]], `${s.b[6]} zu ${s.b[13]} Steine`), best: [s.b[6], s.b[13]], rows: [['Steine', s.b[6], s.b[13]], ['Geklaut', ...s.took], ['Extrazüge am Stück', ...s.top]] } : null),
  view: (s) => ({ b: s.b, turn: s.over ? null : s.turn, last: s.last, n: s.n, points: [s.b[6], s.b[13]] }),
});
