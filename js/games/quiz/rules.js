// Quiz-Duell: acht Fragen, beide antworten gleichzeitig, Tempo gibt Bonuspunkte.
import { byPoints, isInt } from '../util.js';
import { QUIZ } from './questions.js';
export const ROUNDS = 8, TIME = 15000;
const begin = (s, x) => Object.assign(s, { phase: 'play', order: x.shuffle([0, 1, 2, 3]), a: [null, null], left: [0, 0], gain: [0, 0], ok: [false, false], deadline: x.now + TIME });
function show(s, now) {
  for (const p of [0, 1]) if (s.a[p] !== null && s.order[s.a[p]] === 0) { s.gain[p] = 100 + Math.round((s.left[p] / TIME) * 50); s.pts[p] += s.gain[p]; }
  s.phase = 'show'; s.deadline = now + 9000;
}
function next(s, x) { s.deadline = 0; if (s.i === ROUNDS - 1) s.over = true; else { s.i++; begin(s, x); } }
export default {
  create: (x) => begin({ qs: x.fresh('quiz', QUIZ.length, ROUNDS), i: 0, pts: [0, 0], over: false }, x),
  action(s, p, a, x) {
    if (a.t === 'pick') {
      if (s.phase !== 'play' || a.n !== s.i || s.a[p] !== null || !isInt(a.o, 0, 3)) return false;
      s.a[p] = a.o;
      // Die Restzeit misst das eigene Handy, begrenzt auf plausible Übertragungszeit.
      const real = Math.max(0, s.deadline - x.now);
      s.left[p] = Math.min(TIME, Math.max(real, Math.min(Number(a.left) || 0, real + 1200)));
      if (s.a[0] !== null && s.a[1] !== null) show(s, x.now);
    } else if (a.t === 'next') {
      if (s.phase !== 'show' || a.n !== s.i || s.ok[p]) return false;
      s.ok[p] = true;
      if (s.ok[0] && s.ok[1]) next(s, x);
    } else return false;
  },
  timeout(s, x) { if (s.phase === 'play') show(s, x.now); else next(s, x); },
  result: (s) => s.over ? byPoints(s.pts, 'Acht Fragen gespielt') : null,
  view(s, p) {
    const q = QUIZ[s.qs[s.i]], sh = s.phase === 'show';
    return { i: s.i, phase: s.phase, cat: q[0], q: q[1], o: s.order.map((k) => q[2][k]), mine: s.a[p], theirs: sh ? s.a[1 - p] : null, right: sh ? s.order.indexOf(0) : null, gain: s.gain, points: s.pts, ok: s.ok, done: s.a.map((v) => v !== null) };
  },
};
