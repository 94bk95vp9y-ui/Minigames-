// Becherwurf: Je zwei Bälle pro Zug. Beide drin? Dann nochmal. Wer alle Becher des anderen trifft, gewinnt.
// Der Tisch ist 100 breit (x von -50 bis 50) und 100 lang. Gesendet wird, wo der Ball landet.
import { count, pct } from '../util.js';
import { series } from '../series.js';
export const CUP = 7.4;
// Dreieck mit n Bechern, Spitze zum Werfer
export function rack(n) { const rows = { 10: [1, 2, 3, 4], 6: [1, 2, 3], 3: [1, 2], 1: [1] }[n], out = []; rows.forEach((k, r) => { for (let i = 0; i < k; i++) out.push([(i - (k - 1) / 2) * 15.6, 88 - (rows.length - 1 - r) * 13.5]); }); return out; }
export default series({
  options: { cups: { label: 'Becher', values: [[6, '6'], [10, '10']], def: 6 } },
  create: ({ starter, opt }) => ({ cups: [rack(opt.cups), rack(opt.cups)], turn: starter, balls: 2, both: 0, last: null, n: 0, hits: [0, 0], shots: [0, 0], run: [0, 0], top: [0, 0], win: null }),
  action(s, p, a) {
    if (s.win !== null || s.turn !== p || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return false;
    const x = Math.max(-75, Math.min(75, a.x)), y = Math.max(0, Math.min(130, a.y)), c = s.cups[1 - p], d = c.map((q) => (q ? Math.hypot(q[0] - x, q[1] - y) : 99)), k = d.indexOf(Math.min(...d)), hit = d[k] < CUP;
    s.shots[p]++; s.last = { p, x, y, n: ++s.n, hit: hit ? k : -1, cup: hit ? c[k] : null, rim: !hit && d[k] < CUP * 1.5, back: false, rack: false }; s.balls--;
    if (hit) {
      c[k] = null; s.hits[p]++; s.both++; s.run[p]++; s.top[p] = Math.max(s.top[p], s.run[p]); s.last.run = s.run[p]; const left = c.filter(Boolean).length;
      if (!left) { s.win = p; return; }
      if ([1, 3, 6].includes(left)) { s.cups[1 - p] = rack(left); s.last.rack = true; } // Rest rückt zusammen
    } else s.run[p] = 0;
    s.last.run = s.run[p];
    if (!s.balls) { if (s.both === 2) s.last.back = true; else s.turn = 1 - p; s.balls = 2; s.both = 0; }
  },
  result: (s) => (s.win === null ? null : { winner: s.win, text: 'Alle Becher getroffen', best: s.top, rows: [['Getroffen', ...s.hits], ['Quote', ...[0, 1].map((p) => `${pct(s.hits[p], s.shots[p])} %`)], ['Beste Serie', ...s.top]] }),
  view: (s) => ({ cups: s.cups, turn: s.win === null ? s.turn : null, balls: s.balls, last: s.last, n: s.n, points: s.hits }),
});
