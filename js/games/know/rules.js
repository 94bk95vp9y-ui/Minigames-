// Kennst du mich? Beide beantworten dieselbe Frage und tippen dann auf die Antwort des anderen.
import { byPoints, isInt } from '../util.js';
import { QUESTIONS } from './questions.js';
export const ROUNDS = 7;
export default {
  create: (x) => ({ qs: x.fresh('know', QUESTIONS.length, ROUNDS), i: 0, step: 'answer', a: [null, null], g: [null, null], ok: [false, false], pts: [0, 0], log: [], over: false }),
  action(s, p, a) {
    if (a.t === 'pick') {
      const box = s.step === 'answer' ? s.a : s.step === 'guess' ? s.g : null;
      if (!box || a.step !== s.step || box[p] !== null || !isInt(a.o, 0, 3)) return false;
      box[p] = a.o;
      if (box[0] === null || box[1] === null) return;
      if (s.step === 'answer') s.step = 'guess';
      else { s.step = 'show'; for (const q of [0, 1]) if (s.g[q] === s.a[1 - q]) s.pts[q]++; }
    } else if (a.t === 'next') {
      if (s.step !== 'show' || s.ok[p]) return false;
      s.ok[p] = true;
      if (!(s.ok[0] && s.ok[1])) return;
      if (s.i === ROUNDS - 1) s.over = true;
      else Object.assign(s, { i: s.i + 1, step: 'answer', a: [null, null], g: [null, null], ok: [false, false] });
    } else return false;
  },
  result(s) {
    if (!s.over) return null;
    const pct = Math.round(((s.pts[0] + s.pts[1]) / (2 * ROUNDS)) * 100);
    return byPoints(s.pts, `Zusammen kennt ihr euch zu ${pct} %`);
  },
  view(s, p) {
    const show = s.step === 'show';
    return { q: s.qs[s.i], i: s.i, step: s.step, points: s.pts, ok: s.ok, mine: s.a[p], myGuess: s.g[p], theirs: show ? s.a[1 - p] : null, theirGuess: show ? s.g[1 - p] : null, done: [0, 1].map((q) => (s.step === 'answer' ? s.a[q] : s.g[q]) !== null) };
  },
};
