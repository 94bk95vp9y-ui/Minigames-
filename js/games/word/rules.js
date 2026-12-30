// Wortduell: Beide suchen gleichzeitig dasselbe Wort. Drei Runden.
import { byPoints } from '../util.js';
import { WORDS } from './words.js';
export const ROUND_MS = 300000;
export function marks(word, guess) { // 2 richtig, 1 falscher Platz, 0 nicht enthalten
  const out = Array(5).fill(0), rest = {};
  for (let i = 0; i < 5; i++) if (guess[i] === word[i]) out[i] = 2; else rest[word[i]] = (rest[word[i]] || 0) + 1;
  for (let i = 0; i < 5; i++) if (!out[i] && rest[guess[i]]) { out[i] = 1; rest[guess[i]]--; }
  return out;
}
const solved = (s, p) => s.g[p].at(-1) === s.words[s.round];
function check(s) {
  const n = s.g.map((g) => g.length), ok = [solved(s, 0), solved(s, 1)];
  // Fertig, sobald niemand mehr etwas ändern kann.
  const done = [0, 1].every((p) => ok[p] || n[p] >= 6 || (ok[1 - p] && n[p] >= n[1 - p]));
  if (done) reveal(s);
}
function reveal(s) {
  const n = s.g.map((g) => g.length), ok = [solved(s, 0), solved(s, 1)];
  s.phase = 'show'; s.deadline = 0; s.ok = [false, false];
  s.won = ok[0] && ok[1] ? (n[0] !== n[1] ? (n[0] < n[1] ? 0 : 1) : s.left[0] === s.left[1] ? -1 : s.left[0] > s.left[1] ? 0 : 1) : ok[0] ? 0 : ok[1] ? 1 : -1;
  if (s.won >= 0) s.pts[s.won]++;
}
const begin = (s, now) => Object.assign(s, { phase: 'play', g: [[], []], left: [0, 0], ok: [false, false], won: null, deadline: now + ROUND_MS });
export default {
  create: (x) => begin({ words: x.fresh('word', WORDS.length, 3).map((i) => WORDS[i]), round: 0, pts: [0, 0], over: false }, x.now),
  action(s, p, a, x) {
    if (a.t === 'guess') {
      if (s.phase !== 'play' || solved(s, p) || s.g[p].length >= 6 || typeof a.w !== 'string' || !/^[A-Z]{5}$/.test(a.w)) return false;
      s.g[p].push(a.w);
      s.left[p] = s.deadline - x.now;
      check(s);
    } else if (a.t === 'next') {
      if (s.phase !== 'show' || s.ok[p]) return false;
      s.ok[p] = true;
      if (s.ok[0] && s.ok[1]) { if (s.round === 2) s.over = true; else { s.round++; begin(s, x.now); } }
    } else return false;
  },
  timeout: reveal,
  result: (s) => s.over ? byPoints(s.pts, 'Drei Wörter gespielt') : null,
  view(s, p) {
    const word = s.words[s.round], show = s.phase === 'show';
    return {
      round: s.round, phase: s.phase, points: s.pts, won: s.won, ok: s.ok, word: show ? word : null,
      mine: s.g[p].map((w) => ({ w, m: marks(word, w) })),
      theirs: s.g[1 - p].map((w) => ({ w: show ? w : null, m: marks(word, w) })),
      solved: [solved(s, 0), solved(s, 1)],
    };
  },
};
