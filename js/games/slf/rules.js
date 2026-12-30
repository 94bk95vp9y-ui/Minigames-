// Stadt, Land, Fluss mit drei Runden und gegenseitiger Kontrolle.
import { byPoints, isInt, norm } from '../util.js';
export const ROUNDS = 3;
const LETTERS = 'ABDEFGHKLMNPRSTW';
export const CATS = ['Stadt', 'Land', 'Fluss oder See', 'Tier', 'Essen & Trinken', 'Beruf', 'Vorname', 'Film oder Serie', 'Etwas im Haushalt', 'Ausrede', 'Pflanze', 'Hobby', 'Etwas im Koffer', 'Kosename', 'Superkraft'];
const empty = () => Array(5).fill('');
const starts = (w, l) => norm(w.replace(/^ä/i, 'a').replace(/^ö/i, 'o').replace(/^ü/i, 'u')).startsWith(l.toLowerCase());
const valid = (s, p, i) => !!s.a[p][i] && starts(s.a[p][i], s.letters[s.i]) && !s.veto[1 - p][i];
function gains(s) {
  return [0, 1].map((p) => empty().map((_, i) => {
    if (!valid(s, p, i)) return 0;
    if (!valid(s, 1 - p, i)) return 20;
    return norm(s.a[p][i]) === norm(s.a[1 - p][i]) ? 5 : 10;
  }));
}
const begin = (s, x) => Object.assign(s, { phase: 'write', a: [empty(), empty()], sent: [false, false], veto: [Array(5).fill(false), Array(5).fill(false)], ok: [false, false], by: null, deadline: x.now + 150000 });
export default {
  create(x) {
    const fun = x.shuffle(CATS.map((_, i) => i).slice(3)).slice(0, 3);
    return begin({ letters: x.shuffle([...LETTERS]).slice(0, ROUNDS), cats: [0, 1, ...fun], i: 0, pts: [0, 0], over: false }, x);
  },
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (a.t === 'words' || a.t === 'stop') {
      if (s.phase === 'judge' || s.sent[p] || !Array.isArray(a.w) || a.w.length !== 5) return false;
      s.a[p] = a.w.map((w) => String(w).trim().slice(0, 28));
      if (a.t === 'stop') {
        if (s.phase !== 'write' || s.a[p].some((w) => !w)) return false;
        s.sent[p] = true; s.by = p; s.phase = 'last'; s.deadline = x.now + 12000;
      } else if (a.end) s.sent[p] = true;
      if (s.sent[0] && s.sent[1]) { s.phase = 'judge'; s.deadline = 0; }
    } else if (a.t === 'veto') {
      if (s.phase !== 'judge' || !isInt(a.i, 0, 4)) return false;
      s.veto[p][a.i] = !!a.on; s.ok = [false, false];
    } else if (a.t === 'next') {
      if (s.phase !== 'judge' || s.ok[p]) return false;
      s.ok[p] = true;
      if (!(s.ok[0] && s.ok[1])) return;
      gains(s).forEach((g, q) => { s.pts[q] += g.reduce((m, n) => m + n, 0); });
      if (s.i === ROUNDS - 1) s.over = true; else { s.i++; begin(s, x); }
    } else return false;
  },
  // Nach Ablauf bleibt kurz Zeit, damit beide Handys ihre letzten Eingaben abliefern.
  timeout(s, x) {
    if (s.phase === 'collect') s.phase = 'judge';
    else { s.phase = 'collect'; s.deadline = x.now + 3000; }
  },
  result: (s) => s.over ? byPoints(s.pts, 'Drei Runden gespielt') : null,
  view(s, p) {
    const j = s.phase === 'judge';
    return { i: s.i, letter: s.letters[s.i], cats: s.cats.map((c) => CATS[c]), phase: s.phase, by: s.by, sent: s.sent, ok: s.ok, points: s.pts, mine: s.a[p], theirs: j ? s.a[1 - p] : null, veto: s.veto[p], vetoed: s.veto[1 - p], gains: j ? [gains(s)[p], gains(s)[1 - p]] : null };
  },
};
