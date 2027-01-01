// Quiz-Duell als kleine Show: Aufwärmen, Themenrunden und Finale sind fest, dazwischen kommen jedes Mal andere Sonderrunden.
// s.plan ist die Liste aller Karten: k Art der Karte, r Nummer der Runde, t Art der Runde. Jede neue Runde beginnt mit einer Ansage.
import { byPoints, isInt } from '../util.js';
import { QUIZ, CATEGORIES, pool } from './questions.js';
import { FACTS, GUESSES, TABLES, LANDS, GROUPS, RIDDLES, flag } from './shows.js';
export const ROUNDS = {
  warm: ['Aufwärmen', 'Leichte Fragen. Wer schneller ist, bekommt mehr Punkte.', '🔥'], theme: ['Themenrunde', 'Einer sucht das Thema aus. Die Fragen werden schwerer.', '🎯'], final: ['Finale', 'Eine schwere Frage. Ihr setzt eure Punkte darauf.', '👑'],
  blitz: ['Blitzrunde', 'Stimmt oder Quatsch? So viele wie möglich in 25 Sekunden.', '⚡'], more: ['Entweder oder', 'Zwei stehen da, eins ist richtig. So viele wie möglich in 25 Sekunden.', '⚖️'], est: ['Schätzen', 'Stell den Regler ein. Wer näher dran ist, gewinnt.', '📏'],
  sort: ['Sortieren', 'Tippe vier Sachen in der richtigen Reihenfolge an.', '🪜'], world: ['Weltreise', 'Flaggen, Länder und Hauptstädte.', '✈️'], odd: ['Was passt nicht?', 'Drei gehören zusammen. Finde das vierte.', '🕵️'], riddle: ['Wer oder was bin ich?', 'Nach und nach kommen vier Hinweise. Je früher du tippst, desto mehr Punkte.', '🎩'],
};
const EXTRA = ['blitz', 'more', 'est', 'sort', 'world', 'odd', 'riddle'], CARDS = { blitz: 1, more: 1, est: 2, sort: 2, world: 3, odd: 3, riddle: 2 };
export const BASE = [100, 150, 200], TIMES = [15000, 17000, 20000], BLITZ = 25000, NET = 1500, BETS = [[0.25, 50], [0.5, 100], [1, 200]], READ = 1500, HINT = 4500, SLOW = { est: 25000, sort: 30000, cat: 20000, bet: 20000 };
const SIZE = { short: [2, 1, 1, 2], normal: [3, 2, 2, 3], long: [4, 3, 2, 6] }; // Aufwärmfragen, Fragen je Thema, Themenrunden, Sonderrunden
function plan([warm, per, themes, extra], x) {
  const plan = [], ex = x.fresh('quizround', EXTRA.length, extra).map((i) => EXTRA[i]); let r = -1;
  const round = (t, cards) => { r++; for (const c of cards) plan.push({ r, t, ...c }); }, special = () => { const t = ex.shift(); round(t, Array.from({ length: CARDS[t] }, (_, i) => (['world', 'odd', 'riddle'].includes(t) ? { k: 'mc', l: t === 'riddle' ? 2 : t === 'odd' || i ? 1 : 0, g: t } : { k: t }))); };
  round('warm', Array.from({ length: warm }, (_, i) => ({ k: 'mc', l: i === warm - 1 && warm > 2 ? 1 : 0 })));
  for (let n = 0; n < themes; n++) { for (let j = Math.ceil(ex.length / (themes - n + 1)); j > 0; j--) special(); round('theme', [{ k: 'cat', n }, ...Array.from({ length: per }, (_, i) => ({ k: 'mc', l: i ? 2 : 1, c: 1 }))]); }
  while (ex.length) special();
  round('final', [{ k: 'bet' }, { k: 'mc', l: 2, fin: 1 }]); return plan;
}
const card = (s) => s.plan[s.i], one = (x, l) => l[Math.floor(x.rng() * l.length)];
// Zeit zum Antworten. Bei Rätseln laufen währenddessen die Hinweise ein.
export const span = (c) => (c.g === 'riddle' ? 20000 : TIMES[c.l]);
const ask = (x, l, c = -1) => QUIZ[x.fresh('quiz', QUIZ.length, 1, pool(l, c))[0]];
// Aufgaben aus den Tabellen: { s Zeichen, c Überschrift, q Frage, o [richtig, falsch, falsch, falsch], big, note, hints }
const MAKE = {
  world(x, l) {
    const at = LANDS.map((_, i) => i).filter((i) => LANDS[i][4] === l), i = x.fresh('quizland', LANDS.length, 1, at)[0], [name, cc, cap, part] = LANDS[i], m = Math.floor(x.rng() * 3);
    const near = x.shuffle(LANDS.filter((n) => n[0] !== name && n[3] === part)), rest = x.shuffle(LANDS.filter((n) => n[3] !== part)), w = [...near, ...rest].slice(0, 3), col = m === 1 ? 2 : 0;
    return { s: '✈️', c: 'Weltreise', q: ['Welches Land hat diese Flagge?', 'Wie heißt die Hauptstadt?', 'Zu welchem Land gehört diese Hauptstadt?'][m], big: [flag(cc), `${flag(cc)} ${name}`, cap][m], note: m ? '' : `Hauptstadt: ${cap}`, o: [LANDS[i][col], ...w.map((n) => n[col])] };
  },
  odd(x) { const [note, ins, outs] = GROUPS[x.fresh('quizodd', GROUPS.length, 1)[0]]; return { s: '🕵️', c: 'Drei gehören zusammen', q: 'Was passt nicht dazu?', note, o: [one(x, outs), ...x.shuffle(ins.slice()).slice(0, 3)] }; },
  riddle(x) { const [a, hints, w] = RIDDLES[x.fresh('quizriddle', RIDDLES.length, 1)[0]]; return { s: '🎩', c: 'Rätsel', q: 'Wer oder was bin ich?', hints, o: [a, ...w] }; },
};
function enter(s, x) {
  const c = card(s); Object.assign(s, { a: [null, null], left: [0, 0], gain: [0, 0], ok: [false, false], hid: [null, null], dbl: [false, false] });
  if (c.r !== s.rd) { s.rd = c.r; s.phase = 'intro'; s.deadline = x.now + 6000; } else go(s, x);
}
function go(s, x) {
  const c = card(s); s.phase = 'play'; s.ok = [false, false];
  if (c.k === 'mc') {
    if (c.g) s.q = MAKE[c.g](x, c.l); else if (!c.fin) s.q = ask(x, c.l, c.c ? s.cat : -1);
    s.order = x.shuffle([0, 1, 2, 3]); s.deadline = x.now + READ + span(c);
  } else if (c.k === 'blitz') { s.list = x.fresh('quizfacts', FACTS.length, 16); s.deadline = x.now + BLITZ + NET; } else if (c.k === 'more') {
    // Drei Tabellen, je sechs Paare. Die Frage wechselt also nur zweimal.
    s.list = x.fresh('quiztables', TABLES.length, 3).flatMap((t) => { const n = TABLES[t].rows.length, all = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) all.push([t, a, b]); return x.shuffle(all).slice(0, 6).map(([, a, b]) => (x.rng() < 0.5 ? [t, a, b] : [t, b, a])); }); s.deadline = x.now + BLITZ + NET;
  } else if (c.k === 'est') { s.q = x.fresh('quizguess', GUESSES.length, 1)[0]; s.deadline = x.now + SLOW.est; } else if (c.k === 'sort') {
    const t = x.fresh('quiztables', TABLES.length, 1)[0]; s.q = { t, rows: x.shuffle(TABLES[t].rows.map((_, i) => i)).slice(0, 4) }; s.deadline = x.now + READ + SLOW.sort;
  } else if (c.k === 'cat') {
    // Wer hinten liegt, sucht zuerst aus. Danach ist der andere dran.
    s.by = c.n ? 1 - s.by : s.pts[0] === s.pts[1] ? s.first : s.pts[0] < s.pts[1] ? 0 : 1;
    s.cats = x.fresh('quizcats', CATEGORIES.length, 4, CATEGORIES.map((_, i) => i).filter((k) => k !== s.cat)); s.deadline = x.now + SLOW.cat;
  } else { s.q = ask(x, 2); s.deadline = x.now + SLOW.bet; }
}
// Was stimmt in der Blitzrunde (true/false) und bei „Entweder oder“ (true = das erste ist richtig)?
export const truth = (k, e) => { if (k === 'blitz') return FACTS[e][1]; const t = TABLES[e[0]], a = t.rows[e[1]][1], b = t.rows[e[2]][1]; return t.lo ? a < b : a > b; };
export const ranked = (q) => q.rows.slice().sort((a, b) => (TABLES[q.t].rows[b][1] - TABLES[q.t].rows[a][1]) * (TABLES[q.t].lo ? -1 : 1));
export const stake = (pts, k) => Math.max(BETS[k][1], Math.round(pts * BETS[k][0]));
// Welcher Hinweis war beim Tippen zu sehen (0 bis 3)?
export const hintAt = (left) => Math.max(0, Math.min(3, Math.floor((20000 - left) / HINT)));
const add = (s) => { for (const p of [0, 1]) s.pts[p] = Math.max(0, s.pts[p] + s.gain[p]); };
function settle(s, x) {
  const c = card(s);
  if (c.k === 'cat') { take(s, s.cats[0], x); return; }
  if (c.k === 'bet') { s.bet = s.a.map((a, p) => stake(s.pts[p], a ?? 0)); s.i++; enter(s, x); return; }
  for (const p of [0, 1]) {
    if (c.k === 'blitz' || c.k === 'more') { const l = s.a[p] || [], r = l.filter((v, i) => v === truth(c.k, s.list[i])).length; s.right[p] += r; s.asked[p] += l.length; s.hits[p] = [r, l.length]; s.gain[p] = Math.max(0, r * 40 - (l.length - r) * 30); continue; }
    if (c.k === 'est') { const [, t, , lo, hi, st] = GUESSES[s.q], d = s.a.map((v) => (v === null ? 1e12 : Math.abs(v - t))); s.gain[p] = d[p] > 1e11 ? 0 : (d[p] <= d[1 - p] ? 200 : d[p] <= (hi - lo) * 0.08 ? 75 : 0) + (d[p] <= st ? 100 : 0); continue; }
    if (c.k === 'sort') { const good = ranked(s.q), n = s.a[p] ? s.a[p].filter((v, i) => v === good[i]).length : 0; s.right[p] += n; s.asked[p] += 4; s.hits[p] = [n, 4]; s.gain[p] = n * 50 + (n === 4 ? 100 : 0); continue; }
    const hit = s.a[p] !== null && s.order[s.a[p]] === 0, base = BASE[c.l]; s.asked[p]++;
    if (hit) { s.right[p]++; s.run[p]++; s.top[p] = Math.max(s.top[p], s.run[p]); } else s.run[p] = 0;
    const win = c.g === 'riddle' ? 300 - 60 * hintAt(s.left[p]) : base + Math.round(s.left[p] / span(c) * base / 2);
    s.gain[p] = c.fin ? (hit ? s.bet[p] : -s.bet[p]) : hit ? (win + (s.run[p] >= 3 ? 50 : 0)) * (s.dbl[p] ? 2 : 1) : s.dbl[p] ? -base : 0;
  }
  add(s); s.phase = 'show'; s.deadline = x.now + 14000;
}
const take = (s, c, x) => { s.cat = c; s.i++; enter(s, x); };
function next(s, x) { if (s.i === s.plan.length - 1) { s.over = true; s.deadline = 0; } else { s.i++; enter(s, x); } }
const bools = (a, s) => Array.isArray(a) && a.length <= s.list.length && a.every((v) => typeof v === 'boolean');
const FITS = {
  mc: (a) => isInt(a, 0, 3), blitz: bools, more: bools, bet: (a) => isInt(a, 0, 2), est(a, s) { const [, , , lo, hi] = GUESSES[s.q]; return Number.isFinite(a) && a >= lo && a <= hi; },
  sort: (a, s) => Array.isArray(a) && a.length === 4 && s.q.rows.every((r) => a.includes(r)),
};
export default {
  options: { size: { label: 'Länge', values: [['short', 'Kurz'], ['normal', 'Normal'], ['long', 'Lang']], def: 'normal' } },
  create(x) { const s = { plan: plan(SIZE[x.opt.size], x), i: 0, rd: -1, first: x.starter, by: 0, cat: -1, pts: [0, 0], right: [0, 0], asked: [0, 0], run: [0, 0], top: [0, 0], hits: [null, null], bet: [0, 0], jokers: [{ half: 1, dbl: 1 }, { half: 1, dbl: 1 }], over: false }; enter(s, x); return s; },
  action(s, p, a, x) {
    const c = card(s);
    if (a.n !== s.i) return false;
    if (a.t === 'next') { if (s.phase === 'play' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) { if (s.phase === 'intro') go(s, x); else next(s, x); } return; }
    if (s.phase !== 'play') return false;
    if (a.t === 'cat') { if (c.k !== 'cat' || p !== s.by || !s.cats.includes(a.c)) return false; take(s, a.c, x); return; }
    if (s.a[p] !== null) return false;
    if (a.t === 'joker') {
      if (c.k !== 'mc' || c.fin || !['half', 'dbl'].includes(a.k) || !s.jokers[p][a.k]) return false;
      s.jokers[p][a.k]--; if (a.k === 'dbl') s.dbl[p] = true; else s.hid[p] = x.shuffle([0, 1, 2, 3].filter((o) => s.order[o] !== 0)).slice(0, 2); return;
    }
    if (a.t !== 'pick' || !FITS[c.k]?.(a.o, s)) return false;
    if (c.k === 'mc') { const real = Math.max(0, s.deadline - x.now); s.left[p] = Math.min(span(c), Math.max(real, Math.min(Number(a.left) || 0, real + 1200))); } // Das Handy misst selbst, begrenzt auf plausible Übertragungszeit.
    s.a[p] = a.o; if (s.a[0] !== null && s.a[1] !== null) settle(s, x);
  },
  timeout(s, x) { if (s.phase === 'intro') go(s, x); else if (s.phase === 'play') settle(s, x); else next(s, x); },
  result: (s) => (s.over ? { ...byPoints(s.pts, 'Die Show ist vorbei'), best: s.pts, rows: [['Punkte', ...s.pts], ['Richtig', ...[0, 1].map((p) => `${s.right[p]} / ${s.asked[p]}`)], ['Beste Serie', ...s.top]] } : null),
  view(s, p) {
    const c = card(s), sh = s.phase === 'show', v = { i: s.i, n: s.plan.length, k: c.k, r: s.rd, t: c.t, rounds: s.plan.at(-1).r + 1, phase: s.phase, points: s.pts, ok: s.ok, run: s.run, gain: s.gain, mine: s.a[p], done: s.a.map((a) => a !== null) };
    if (s.phase === 'intro') return v;
    if (c.k === 'cat') return { ...v, cats: s.cats, by: s.by, turn: s.by };
    if (c.k === 'bet') return { ...v, cat: s.q.c };
    if (c.k === 'blitz' || c.k === 'more') return { ...v, list: s.list, hits: sh ? s.hits : null };
    if (c.k === 'est') return { ...v, q: s.q, theirs: sh ? s.a[1 - p] : null };
    if (c.k === 'sort') return { ...v, q: s.q, theirs: sh ? s.a[1 - p] : null, hits: sh ? s.hits : null };
    const q = s.q;
    return { ...v, l: c.l, g: c.g || '', fin: !!c.fin, cat: q.c, sign: q.s, q: q.q, big: q.big, hints: q.hints, note: sh ? q.note : '', o: s.order.map((k) => q.o[k]), theirs: sh ? s.a[1 - p] : null, right: sh ? s.order.indexOf(0) : null, hid: s.hid[p], dbl: s.dbl, jokers: s.jokers[p], bet: c.fin ? s.bet : null };
  },
};
