// Wortjagd: Buchstabengitter, beide suchen gleichzeitig Wörter über benachbarte Felder.
import { byPoints, isInt } from '../util.js';
import { DICT } from '../dict.js';
const FREQ = 'EEEEEEEEEEEEENNNNNNNNIIIIIIISSSSSSRRRRRRRTTTTTTAAAAAADDDHHHHUUUULLLLCCGGGMMMOOOBBWFFKKZPPVÜÄÖ';
export const POINTS = [0, 0, 0, 1, 2, 4, 7, 11, 16];
export const TIME = 120000;
let PRE = null;
export const near = (n, a, b) => a !== b && Math.abs(a % n - b % n) <= 1 && Math.abs(Math.floor(a / n) - Math.floor(b / n)) <= 1;
export function solve(g, n) {
  if (!PRE) { PRE = new Set(); for (const w of DICT) for (let i = 1; i < w.length; i++) PRE.add(w.slice(0, i)); }
  const found = new Set(), low = g.map((c) => c.toLowerCase()), used = Array(g.length).fill(false);
  const go = (i, w) => {
    w += low[i];
    if (w.length >= 3 && DICT.has(w)) found.add(w.toUpperCase());
    if (w.length >= 8 || !PRE.has(w)) return;
    used[i] = true;
    for (let j = 0; j < g.length; j++) if (!used[j] && near(n, i, j)) go(j, w);
    used[i] = false;
  };
  g.forEach((_, i) => go(i, ''));
  return [...found].sort((a, b) => b.length - a.length || a.localeCompare(b));
}
export const onGrid = (g, n, path) => Array.isArray(path) && path.length >= 3 && path.length <= 8 && path.every((i, k) => isInt(i, 0, g.length - 1) && path.indexOf(i) === k && (!k || near(n, path[k - 1], i)));
function begin(s, x) {
  let g, all, k = 0;
  do { g = Array.from({ length: s.size ** 2 }, () => FREQ[x.int(FREQ.length)]); all = solve(g, s.size); } while (++k < 60 && (all.length < (s.size === 4 ? 70 : 150) || all[0].length < 6));
  return Object.assign(s, { phase: 'play', g, all, words: [[], []], ok: [false, false], gain: [0, 0], deadline: x.now + TIME });
}
const worth = (s, p, w) => POINTS[w.length] * (s.words[1 - p].includes(w) ? 1 : 2);
const over = (s) => {
  s.phase = 'show'; s.deadline = 0; s.ok = [false, false];
  s.gain = [0, 1].map((p) => s.words[p].reduce((n, w) => n + worth(s, p, w), 0));
  s.pts = s.pts.map((v, p) => v + s.gain[p]);
  for (const p of [0, 1]) { s.num[p] += s.words[p].length; for (const w of s.words[p]) if (w.length > s.long[p].length) s.long[p] = w; s.most[p] = Math.max(s.most[p], s.words[p].length); }
};
export default {
  options: { size: { label: 'Gitter', values: [[4, '4 × 4'], [5, '5 × 5']], def: 4 }, rounds: { label: 'Länge', values: [[1, '1 Runde'], [3, '3 Runden'], [5, '5 Runden']], def: 3 } },
  create: (x) => begin({ size: x.opt.size, rounds: x.opt.rounds, i: 0, pts: [0, 0], num: [0, 0], long: ['', ''], most: [0, 0], over: false }, x),
  action(s, p, a, x) {
    if (a.t === 'word') {
      if (s.phase !== 'play' || a.n !== s.i || !onGrid(s.g, s.size, a.path)) return false;
      const w = a.path.map((i) => s.g[i]).join('');
      if (s.words[p].includes(w) || !s.all.includes(w)) return false;
      s.words[p].push(w);
    } else if (a.t === 'next') {
      if (s.phase !== 'show' || s.ok[p]) return false;
      s.ok[p] = true;
      if (s.ok[0] && s.ok[1]) { if (s.i === s.rounds - 1) s.over = true; else { s.i++; begin(s, x); } }
    } else return false;
  },
  timeout: over,
  result: (s) => (s.over ? { ...byPoints(s.pts, s.rounds === 1 ? 'Eine Runde gespielt' : `${s.rounds} Runden gespielt`), best: s.pts, feats: [0, 1].map((p) => [s.long[p].length >= 7 && 'lang', s.most[p] >= 20 && 'sammler', s.pts[p] >= 100 && 'hundert'].filter(Boolean)), rows: [['Punkte', ...s.pts], ['Wörter', ...s.num], ['Längstes', s.long[0] || '–', s.long[1] || '–']] } : null),
  view(s, p) {
    const show = s.phase === 'show', o = 1 - p;
    return { i: s.i, total: s.rounds, size: s.size, g: s.g, phase: s.phase, points: s.pts, ok: s.ok, mine: s.words[p], num: s.words.map((w) => w.length), total2: s.all.length, theirs: show ? s.words[o] : null, gain: s.gain, missed: show ? s.all.filter((w) => !s.words[0].includes(w) && !s.words[1].includes(w)).slice(0, 8) : null };
  },
};
