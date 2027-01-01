// Obstsalat: gleiche Früchte verschmelzen zur nächstgrößeren. Jedes Handy rechnet seine Kiste selbst.
import { isInt } from '../util.js';
export const FRUITS = [['Kirsche', 3.9], ['Erdbeere', 5.2], ['Pflaume', 6.8], ['Mandarine', 8.4], ['Zitrone', 10.1], ['Kiwi', 12.1], ['Apfel', 14.3], ['Pfirsich', 16.8], ['Ananas', 19.6], ['Kokosnuss', 22.8], ['Melone', 26.4]];
export const worthOf = (l) => (l + 1) * (l + 2) / 2, BIG = 6; // ab Apfel bekommt der andere einen Stein
export default {
  options: { time: { label: 'Zeit', values: [[2, '2 Min.'], [3, '3 Min.'], [5, '5 Min.']], def: 3 } },
  create: (x) => ({ seed: x.int(1e9), n: [0, 0], out: [false, false], junk: [0, 0], top: [0, 0], over: false, time: x.opt.time * 60000, deadline: x.now + x.opt.time * 60000 + 1200 }),
  action(s, p, a) {
    if (s.out[p] || s.over || !isInt(a.n, s.n[p], 99999)) return false;
    if (a.t === 'n') { if (a.n === s.n[p] || !isInt(a.top, 0, 10) || !isInt(a.k, 0, 4)) return false; s.n[p] = a.n; s.top[p] = Math.max(s.top[p], a.top); s.junk[1 - p] += a.k; } else if (a.t === 'out') { s.n[p] = a.n; s.out[p] = true; } else return false;
  },
  timeout(s) { s.over = true; },
  result({ out, n, over, top }) {
    const p = [0, 1].find((q) => out[1 - q] && n[q] > n[1 - q]);
    if (p === undefined && !over && !(out[0] && out[1])) return null;
    return { winner: p ?? (n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1), text: over ? 'Die Zeit ist um' : 'Eine Kiste ist übergelaufen', best: n, rows: [['Punkte', ...n], ['Größte Frucht', ...top.map((l) => FRUITS[l][0])]] };
  },
  view: (s, p) => ({ seed: s.seed, points: s.n, num: s.n[p], out: s.out, junk: s.junk[p], sent: s.junk[1 - p], top: s.top, time: s.time }),
};
