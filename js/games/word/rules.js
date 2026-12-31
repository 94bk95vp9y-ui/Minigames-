// Wortduell: Beide suchen gleichzeitig dasselbe Wort. Je weniger Versuche, desto mehr Punkte,
// der Schnellere von beiden bekommt einen Bonus.
import { byPoints } from '../util.js';
import { isWord } from '../dict.js';
import { WORDS, WORDS6 } from './words.js';
export const ROUND_MS = 300000;
export const listFor = (len) => (len === 6 ? WORDS6 : WORDS);
export function marks(word, guess) { // 2 richtig, 1 falscher Platz, 0 nicht enthalten
  const out = Array(word.length).fill(0), rest = {};
  for (let i = 0; i < word.length; i++) if (guess[i] === word[i]) out[i] = 2; else rest[word[i]] = (rest[word[i]] || 0) + 1;
  for (let i = 0; i < word.length; i++) if (!out[i] && rest[guess[i]]) { out[i] = 1; rest[guess[i]]--; }
  return out;
}
const solved = (s, p) => s.g[p].at(-1) === s.words[s.round];
const begin = (s, now) => Object.assign(s, { phase: 'play', g: [[], []], left: [0, 0], ok: [false, false], won: null, gain: [0, 0], deadline: now + ROUND_MS });
function reveal(s) {
  const n = s.g.map((g) => g.length), ok = [solved(s, 0), solved(s, 1)];
  s.phase = 'show'; s.deadline = 0; s.ok = [false, false];
  s.gain = [0, 1].map((p) => (ok[p] ? (8 - n[p]) * 10 : 0));
  if (ok[0] && ok[1]) { if (s.left[0] !== s.left[1]) s.gain[s.left[0] > s.left[1] ? 0 : 1] += 15; } else if (ok[0] || ok[1]) s.gain[ok[0] ? 0 : 1] += 15;
  [0, 1].forEach((p) => { s.pts[p] += s.gain[p]; if (ok[p]) { s.tries[p] += n[p]; s.solved[p]++; s.least[p] = Math.min(s.least[p], n[p]); } });
  s.won = s.gain[0] === s.gain[1] ? -1 : s.gain[0] > s.gain[1] ? 0 : 1;
}
export default {
  options: { len: { label: 'Wortlänge', values: [[5, '5 Buchstaben'], [6, '6 Buchstaben']], def: 5 }, rounds: { label: 'Länge', values: [[3, '3 Wörter'], [5, '5 Wörter'], [9, '9 Wörter']], def: 5 } },
  create(x) { const L = listFor(x.opt.len); return begin({ len: x.opt.len, words: x.fresh('word' + x.opt.len, L.length, x.opt.rounds).map((i) => L[i]), round: 0, pts: [0, 0], tries: [0, 0], solved: [0, 0], least: [9, 9], over: false }, x.now); },
  action(s, p, a, x) {
    if (a.t === 'guess') {
      if (s.phase !== 'play' || solved(s, p) || s.g[p].length >= 6 || typeof a.w !== 'string' || !/^[A-Z]+$/.test(a.w) || a.w.length !== s.len) return false;
      if (!isWord(a.w) && !listFor(s.len).includes(a.w)) return false;
      s.g[p].push(a.w);
      s.left[p] = s.deadline - x.now;
      if ([0, 1].every((q) => solved(s, q) || s.g[q].length >= 6)) reveal(s);
    } else if (a.t === 'next') {
      if (s.phase !== 'show' || s.ok[p]) return false;
      s.ok[p] = true;
      if (s.ok[0] && s.ok[1]) { if (s.round === s.words.length - 1) s.over = true; else { s.round++; begin(s, x.now); } }
    } else return false;
  },
  timeout: reveal,
  result: (s) => (s.over ? { ...byPoints(s.pts, `${s.words.length} Wörter gespielt`), best: s.pts, feats: [0, 1].map((p) => [s.least[p] <= 2 && 'zwei', s.solved[p] === s.words.length && 'alle'].filter(Boolean)), rows: [['Punkte', ...s.pts], ['Gelöst', ...s.solved], ['Ø Versuche', ...[0, 1].map((p) => (s.solved[p] ? (s.tries[p] / s.solved[p]).toFixed(1).replace('.', ',') : '–'))]] } : null),
  view(s, p) {
    const word = s.words[s.round], show = s.phase === 'show';
    return {
      len: s.len, total: s.words.length, round: s.round, phase: s.phase, points: s.pts, gain: s.gain, won: s.won, ok: s.ok, word: show ? word : null,
      mine: s.g[p].map((w) => ({ w, m: marks(word, w) })), theirs: s.g[1 - p].map((w) => ({ w: show ? w : null, m: marks(word, w) })), solved: [solved(s, 0), solved(s, 1)],
    };
  },
};
