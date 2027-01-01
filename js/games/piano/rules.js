// Tastenlauf: Beide tippen dieselbe Melodie, wer zuerst durch ist, gewinnt. Die Zeit misst jedes Handy selbst.
import { isInt, seeded } from '../util.js';
import { series } from '../series.js';
export const LEN = 60, READY = 2600, TOTAL = 90000, GRACE = 1600;
const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, h: 11 };
const notes = (s) => s.trim().split(/\s+/).map((x) => 12 * (+x.at(-1) + 1) + STEP[x[0]] + (x[1] === '#' ? 1 : 0));
// Nur Melodien, deren Urheber lange tot sind
export const SONGS = [
  ['Freude, schöner Götterfunken', notes('e5 e5 f5 g5 g5 f5 e5 d5 c5 c5 d5 e5 e5 d5 d5 e5 e5 f5 g5 g5 f5 e5 d5 c5 c5 d5 e5 d5 c5 c5 d5 d5 e5 c5 d5 e5 f5 e5 c5 d5 e5 f5 e5 d5 c5 d5 g4 e5 e5 f5 g5 g5 f5 e5 d5 c5 c5 d5 e5 d5')],
  ['Für Elise', notes('e5 d#5 e5 d#5 e5 h4 d5 c5 a4 c4 e4 a4 h4 e4 g#4 h4 c5 e4 e5 d#5 e5 d#5 e5 h4 d5 c5 a4 c4 e4 a4 h4 e4 c5 h4 a4 h4 c5 d5 e5 g4 f5 e5 d5 f4 e5 d5 c5 e4 d5 c5 h4 e5 d#5 e5 d#5 e5 h4 d5 c5 a4')],
  ['Bruder Jakob', notes('c5 d5 e5 c5 c5 d5 e5 c5 e5 f5 g5 e5 f5 g5 g5 a5 g5 f5 e5 c5 g5 a5 g5 f5 e5 c5 c5 g4 c5 c5 g4 c5 c5 d5 e5 c5 c5 d5 e5 c5 e5 f5 g5 e5 f5 g5 g5 a5 g5 f5 e5 c5 g5 a5 g5 f5 e5 c5 g4 c5')],
  ['Korobeiniki', notes('e5 h4 c5 d5 c5 h4 a4 a4 c5 e5 d5 c5 h4 c5 d5 e5 c5 a4 a4 d5 f5 a5 g5 f5 e5 c5 e5 d5 c5 h4 h4 c5 d5 e5 c5 a4 a4 e5 h4 c5 d5 c5 h4 a4 a4 c5 e5 d5 c5 h4 c5 d5 e5 c5 a4 a4 d5 f5 a5 a5')],
  ['In der Halle des Bergkönigs', notes('a4 h4 c5 d5 e5 c5 e5 d#5 h4 d#5 d5 a#4 d5 a4 h4 c5 d5 e5 c5 e5 a5 g5 e5 c5 e5 g5 a4 h4 c5 d5 e5 c5 e5 d#5 h4 d#5 d5 a#4 d5 a4 h4 c5 d5 e5 c5 e5 a5 g5 e5 c5 e5 g5 a5 g5 e5 c5 a4 e5 a4 a5')],
  ['Cancan', notes('c5 d5 f5 e5 d5 g5 g5 g5 a5 e5 f5 d5 d5 d5 f5 e5 d5 c5 c6 h5 a5 g5 f5 e5 d5 c5 d5 f5 e5 d5 g5 g5 g5 a5 e5 f5 d5 d5 d5 f5 e5 d5 c5 g5 d5 e5 c5 c5 d5 f5 e5 d5 g5 g5 g5 a5 e5 f5 d5 c5')],
];
// Auf welcher der vier Bahnen jede Taste liegt. Gleicher Ton, gleiche Bahn, sonst immer eine andere.
export function lanes(seed, song) { const r = seeded(seed), t = SONGS[song][1]; let k = Math.floor(r() * 4); return t.map((n, i) => { if (i && n !== t[i - 1]) k = (k + 1 + Math.floor(r() * 3)) % 4; return k; }); }
const base = {
  create: (x) => ({ seed: x.int(1e9), song: x.fresh('piano', SONGS.length, 1)[0], n: [0, 0], t: [null, null], over: false, deadline: x.now + READY + TOTAL }),
  action(s, p, a, x) {
    if (s.over || s.t[p] !== null) return false;
    if (a.t === 'n') { if (!isInt(a.n, s.n[p] + 1, LEN)) return false; s.n[p] = a.n; return; }
    if (a.t !== 'done' || !isInt(a.ms, 2000, TOTAL)) return false;
    s.t[p] = a.ms; s.n[p] = LEN; if (s.t[1 - p] !== null) s.over = true; else s.deadline = x.now + GRACE; // kurz warten, falls der andere auch gerade fertig wird
  },
  timeout(s) { s.over = true; },
  result(s) {
    if (!s.over) return null; const { t, n } = s, v = [0, 1].map((p) => (t[p] === null ? 1e9 - n[p] : t[p])), sec = (ms) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
    return { winner: v[0] === v[1] ? -1 : v[0] < v[1] ? 0 : 1, text: SONGS[s.song][0], best: t.map((ms) => (ms === null ? 0 : Math.round(LEN / ms * 10000) / 10)), rows: [['Tasten', ...n], ['Zeit', ...t.map((ms) => (ms === null ? '–' : sec(ms)))]] };
  },
  view: (s, p) => ({ seed: s.seed, song: s.song, points: s.n, num: s.n[p], t: s.t, over: s.over }),
};
export default series(base, { def: 2 });
