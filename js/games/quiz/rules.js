// Quiz-Duell als kleine Show: Aufwärmen, Blitzrunde, Themenrunde, Schätzen, Finale mit Einsatz.
// s.plan ist die Liste aller Karten. Jede neue Runde beginnt mit einer Ansage.
import { byPoints, isInt } from '../util.js';
import { QUIZ, CATEGORIES, FACTS, GUESSES, pool } from './questions.js';
export const ROUNDS = [['Aufwärmen', 'Leichte Fragen, wer schneller ist, bekommt mehr'], ['Blitzrunde', 'Stimmt oder Quatsch? So viele wie möglich in 25 Sekunden'], ['Themenrunde', 'Ihr sucht die Themen aus, jetzt wird es schwerer'], ['Schätzen', 'Wer näher dran ist, gewinnt'], ['Finale', 'Setzt eure Punkte auf eine schwere Frage']];
export const BASE = [100, 150, 200], TIMES = [15000, 17000, 20000], BLITZ = 25000, NET = 1500, BETS = [0.25, 0.5, 1];
const SIZE = { short: [2, 1, 2, 1], normal: [3, 2, 3, 1], long: [4, 3, 4, 2] }; // Aufwärmfragen, Fragen je Thema, Schätzfragen, Blitzrunden
function plan([warm, per, est, blitz]) {
  const mc = (r, l, x) => ({ k: 'mc', r, l, ...x }), theme = (n) => [{ k: 'cat', r: 2, n }, ...Array.from({ length: per }, (_, i) => mc(2, i ? 2 : 1, { c: 1 }))];
  return [...Array.from({ length: warm }, (_, i) => mc(0, i === warm - 1 && warm > 2 ? 1 : 0)), { k: 'blitz', r: 1 }, ...theme(0), ...theme(1), ...Array.from({ length: est }, () => ({ k: 'est', r: 3 })), ...(blitz > 1 ? [{ k: 'blitz', r: 1 }] : []), { k: 'bet', r: 4 }, mc(4, 2, { fin: 1 })];
}
const card = (s) => s.plan[s.i];
function enter(s, x) {
  const c = card(s); Object.assign(s, { a: [null, null], left: [0, 0], gain: [0, 0], ok: [false, false], hid: [null, null], dbl: [false, false] });
  if (c.r !== s.rd) { s.rd = c.r; s.phase = 'intro'; s.deadline = x.now + 2800; } else go(s, x);
}
function go(s, x) {
  const c = card(s); s.phase = 'play';
  if (c.k === 'mc') {
    if (!c.fin) { const cat = c.c ? s.cat : -1, l = pool(c.l, cat); s.q = l[x.fresh(`quiz${c.l}/${cat}`, l.length, 1)[0]]; }
    s.order = x.shuffle([0, 1, 2, 3]); s.deadline = x.now + TIMES[c.l];
  } else if (c.k === 'blitz') { s.list = x.fresh('quizfacts', FACTS.length, 15); s.deadline = x.now + BLITZ + NET; } else if (c.k === 'est') { s.q = x.fresh('quizguess', GUESSES.length, 1)[0]; s.deadline = x.now + 25000; } else if (c.k === 'cat') {
    // Wer hinten liegt, sucht zuerst aus. Danach ist der andere dran.
    s.by = c.n ? 1 - s.by : s.pts[0] === s.pts[1] ? s.first : s.pts[0] < s.pts[1] ? 0 : 1;
    s.cats = x.shuffle(CATEGORIES.map((_, i) => i).filter((k) => k !== s.cat)).slice(0, 4); s.deadline = x.now + 20000;
  } else { const l = pool(2); s.q = l[x.fresh('quizfinal', l.length, 1)[0]]; s.deadline = x.now + 20000; }
}
const add = (s) => { for (const p of [0, 1]) s.pts[p] = Math.max(0, s.pts[p] + s.gain[p]); };
function settle(s, x) {
  const c = card(s);
  if (c.k === 'cat') { take(s, s.cats[0], x); return; }
  if (c.k === 'bet') { s.bet = s.a.map((a, p) => Math.max(100, Math.round(s.pts[p] * BETS[a ?? 0]))); s.i++; enter(s, x); return; }
  for (const p of [0, 1]) {
    if (c.k === 'blitz') { const l = s.a[p] || [], r = l.filter((v, i) => v === FACTS[s.list[i]][1]).length; s.right[p] += r; s.asked[p] += l.length; s.hits[p] = [r, l.length]; s.gain[p] = Math.max(0, r * 40 - (l.length - r) * 30); continue; }
    if (c.k === 'est') { const [, t, , lo, hi, st] = GUESSES[s.q], d = s.a.map((v) => (v === null ? 1e12 : Math.abs(v - t))); s.gain[p] = d[p] > 1e11 ? 0 : (d[p] <= d[1 - p] ? 200 : d[p] <= (hi - lo) * 0.08 ? 75 : 0) + (d[p] <= st ? 100 : 0); continue; }
    const hit = s.a[p] !== null && s.order[s.a[p]] === 0; s.asked[p]++;
    if (hit) { s.right[p]++; s.run[p]++; s.top[p] = Math.max(s.top[p], s.run[p]); } else s.run[p] = 0;
    s.gain[p] = c.fin ? (hit ? s.bet[p] : -s.bet[p]) : hit ? (BASE[c.l] + Math.round(s.left[p] / TIMES[c.l] * BASE[c.l] / 2) + (s.run[p] >= 3 ? 50 : 0)) * (s.dbl[p] ? 2 : 1) : s.dbl[p] ? -BASE[c.l] : 0;
  }
  add(s); s.phase = 'show'; s.deadline = x.now + 14000;
}
const take = (s, c, x) => { s.cat = c; s.i++; enter(s, x); };
function next(s, x) { if (s.i === s.plan.length - 1) { s.over = true; s.deadline = 0; } else { s.i++; enter(s, x); } }
export default {
  options: { size: { label: 'Länge', values: [['short', 'Kurz'], ['normal', 'Normal'], ['long', 'Lang']], def: 'normal' } },
  create(x) { const s = { plan: plan(SIZE[x.opt.size]), i: 0, rd: -1, first: x.starter, by: 0, cat: -1, pts: [0, 0], right: [0, 0], asked: [0, 0], run: [0, 0], top: [0, 0], hits: [null, null], bet: [0, 0], jokers: [{ half: 1, dbl: 1 }, { half: 1, dbl: 1 }], over: false }; enter(s, x); return s; },
  action(s, p, a, x) {
    const c = card(s);
    if (a.n !== s.i) return false;
    if (a.t === 'next') { if (s.phase !== 'show' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) next(s, x); return; }
    if (s.phase !== 'play') return false;
    if (a.t === 'cat') { if (c.k !== 'cat' || p !== s.by || !s.cats.includes(a.c)) return false; take(s, a.c, x); return; }
    if (s.a[p] !== null) return false;
    if (a.t === 'joker') {
      if (c.k !== 'mc' || c.fin || !['half', 'dbl'].includes(a.k) || !s.jokers[p][a.k]) return false;
      s.jokers[p][a.k]--; if (a.k === 'dbl') s.dbl[p] = true; else s.hid[p] = x.shuffle([0, 1, 2, 3].filter((o) => s.order[o] !== 0)).slice(0, 2); return;
    }
    if (a.t !== 'pick') return false;
    if (c.k === 'mc') {
      if (!isInt(a.o, 0, 3)) return false;
      const real = Math.max(0, s.deadline - x.now); s.left[p] = Math.min(TIMES[c.l], Math.max(real, Math.min(Number(a.left) || 0, real + 1200))); // Das Handy misst selbst, begrenzt auf plausible Übertragungszeit.
    } else if (c.k === 'blitz') { if (!Array.isArray(a.o) || a.o.length > s.list.length || a.o.some((v) => typeof v !== 'boolean')) return false; } else if (c.k === 'est') { const [, , , lo, hi] = GUESSES[s.q]; if (!Number.isFinite(a.o) || a.o < lo || a.o > hi) return false; } else if (c.k === 'bet') { if (!isInt(a.o, 0, 2)) return false; } else return false;
    s.a[p] = a.o; if (s.a[0] !== null && s.a[1] !== null) settle(s, x);
  },
  timeout(s, x) { if (s.phase === 'intro') go(s, x); else if (s.phase === 'play') settle(s, x); else next(s, x); },
  result: (s) => (s.over ? { ...byPoints(s.pts, 'Die Show ist vorbei'), best: s.pts, rows: [['Punkte', ...s.pts], ['Richtig', ...[0, 1].map((p) => `${s.right[p]} / ${s.asked[p]}`)], ['Beste Serie', ...s.top]] } : null),
  view(s, p) {
    const c = card(s), sh = s.phase === 'show', v = { i: s.i, n: s.plan.length, k: c.k, r: s.rd, phase: s.phase, points: s.pts, ok: s.ok, run: s.run, gain: s.gain, mine: s.a[p], done: s.a.map((a) => a !== null) };
    if (s.phase === 'intro') return v;
    if (c.k === 'cat') return { ...v, cats: s.cats, by: s.by, turn: s.by };
    if (c.k === 'bet') return { ...v, cat: QUIZ[s.q].c };
    if (c.k === 'blitz') return { ...v, list: s.list, hits: sh ? s.hits : null };
    if (c.k === 'est') return { ...v, q: s.q, theirs: sh ? s.a[1 - p] : null };
    const q = QUIZ[s.q];
    return { ...v, l: c.l, fin: !!c.fin, cat: q.c, q: q.q, o: s.order.map((k) => q.o[k]), theirs: sh ? s.a[1 - p] : null, right: sh ? s.order.indexOf(0) : null, hid: s.hid[p], dbl: s.dbl, jokers: s.jokers[p], bet: c.fin ? s.bet : null };
  },
};
