// Quiz-Duell: Abwechselnd sucht jemand die Kategorie aus, dann drei Fragen für beide gleichzeitig.
// Tempo und Serien bringen Bonus, zwei Joker pro Spiel, die letzte Frage zählt doppelt.
import { byPoints, isInt, pct } from '../util.js';
import { QUIZ, CATEGORIES, byCategory } from './questions.js';
export const TIME = 15000, PER = 3;
const ask = (s, x) => Object.assign(s, { phase: 'play', order: x.shuffle([0, 1, 2, 3]), a: [null, null], left: [0, 0], gain: [0, 0], ok: [false, false], hid: [null, null], dbl: [false, false], deadline: x.now + TIME });
const choose = (s, x) => Object.assign(s, { phase: 'choose', cats: x.shuffle(CATEGORIES.map((_, i) => i).filter((c) => !s.used.includes(c))).slice(0, 3), deadline: x.now + 25000 });
const last = (s) => s.i === s.rounds * PER - 1;
function take(s, c, x) {
  s.used.push(c); if (CATEGORIES.length - s.used.length < 3) s.used = [c];
  s.cat = c; s.qs = x.fresh('quiz' + c, byCategory[c].length, PER).map((k) => byCategory[c][k]);
  ask(s, x);
}
function show(s, now) {
  for (const p of [0, 1]) {
    const hit = s.a[p] !== null && s.order[s.a[p]] === 0;
    if (hit) {
      s.right[p]++; s.run[p]++; s.top[p] = Math.max(s.top[p], s.run[p]);
      s.gain[p] = (100 + Math.round((s.left[p] / TIME) * 50) + (s.run[p] >= 3 ? 50 : 0)) * (last(s) ? 2 : 1) * (s.dbl[p] ? 2 : 1);
    } else { s.run[p] = 0; if (s.dbl[p]) s.gain[p] = -100; }
    s.pts[p] = Math.max(0, s.pts[p] + s.gain[p]);
  }
  s.phase = 'show'; s.deadline = now + 12000;
}
function next(s, x) {
  s.deadline = 0;
  if (last(s)) { s.over = true; return; }
  s.i++;
  if (s.i % PER === 0) choose(s, x); else ask(s, x);
}
export default {
  options: { rounds: { label: 'Länge', values: [[3, '3 Runden'], [5, '5 Runden'], [7, '7 Runden']], def: 5 } },
  create: (x) => choose({ rounds: x.opt.rounds, first: x.starter, i: 0, used: [], pts: [0, 0], right: [0, 0], run: [0, 0], top: [0, 0], jokers: [{ half: 1, dbl: 1 }, { half: 1, dbl: 1 }], a: [null, null], ok: [false, false], over: false }, x),
  action(s, p, a, x) {
    if (a.t === 'cat') {
      if (s.phase !== 'choose' || p !== (s.first + s.i / PER) % 2 || !s.cats.includes(a.c)) return false;
      take(s, a.c, x);
    } else if (a.t === 'joker') {
      if (s.phase !== 'play' || s.a[p] !== null || !['half', 'dbl'].includes(a.k) || !s.jokers[p][a.k]) return false;
      s.jokers[p][a.k]--;
      if (a.k === 'dbl') s.dbl[p] = true; else s.hid[p] = x.shuffle([0, 1, 2, 3].filter((o) => s.order[o] !== 0)).slice(0, 2);
    } else if (a.t === 'pick') {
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
  timeout(s, x) { if (s.phase === 'choose') take(s, s.cats[0], x); else if (s.phase === 'play') show(s, x.now); else next(s, x); },
  result(s) {
    if (!s.over) return null;
    const n = s.rounds * PER;
    return { ...byPoints(s.pts, `${n} Fragen gespielt`), best: s.pts, feats: [0, 1].map((p) => [s.top[p] >= 6 && 'lauf', pct(s.right[p], n) >= 80 && 'genie'].filter(Boolean)), rows: [['Punkte', ...s.pts], ['Richtig', `${s.right[0]} / ${n}`, `${s.right[1]} / ${n}`], ['Beste Serie', ...s.top]] };
  },
  view(s, p) {
    const base = { i: s.i, rounds: s.rounds, phase: s.phase, points: s.pts, ok: s.ok, run: s.run, jokers: s.jokers[p], cat: s.cat };
    if (s.phase === 'choose') { const by = (s.first + s.i / PER) % 2; return { ...base, cats: s.cats, by, turn: by }; }
    const q = QUIZ[s.qs[s.i % PER]], sh = s.phase === 'show';
    return { ...base, q: q[1], o: s.order.map((k) => q[2][k]), mine: s.a[p], theirs: sh ? s.a[1 - p] : null, right: sh ? s.order.indexOf(0) : null, gain: s.gain, done: s.a.map((v) => v !== null), hid: s.hid[p], dbl: s.dbl, final: last(s) };
  },
};
