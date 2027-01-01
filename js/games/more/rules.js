// Mehr oder weniger: Oben liegt eine Karte mit Zahl, darunter eine ohne. Beide tippen gleichzeitig, ob sie drüber oder drunter liegt.
// Danach rutscht die neue Karte nach oben. Falsch kostet ein Herz, und es wird immer enger und schneller.
import { TOPICS } from './data.js';
export const EACH = 5, SHOW = 3400, CAP = 60; // Karten je Thema, Dauer der Auflösung, Notbremse
export const span = (n) => Math.max(5000, 12000 - 300 * n);
const val = (s, i) => TOPICS[s.t].rows[i][2];
// Die nächste Karte: am Anfang weit weg, später immer dichter dran, nie gleich.
function deal(s, x) {
  const { rows, old } = TOPICS[s.t], base = val(s, s.a), all = rows.map((_, i) => i).filter((i) => i !== s.a && !s.used.includes(i) && rows[i][2] !== base);
  const gap = (i) => (old ? Math.abs(rows[i][2] - base) / 60 : Math.abs(rows[i][2] - base) / Math.max(Math.abs(rows[i][2]), Math.abs(base))), lo = Math.max(0.04, 0.34 - s.n * 0.016), hi = Math.max(0.3, 1 - s.n * 0.035);
  const good = all.filter((i) => gap(i) >= lo && gap(i) <= hi), ok = good.length ? good : all.filter((i) => gap(i) >= 0.04), from = ok.length ? ok : all;
  s.b = from[x.int(from.length)]; s.used.push(s.b);
}
function topic(s, x) {
  if (!s.list.length) s.list = x.fresh('more', TOPICS.length, 8);
  s.t = s.list.shift(); s.step = 0; const r = TOPICS[s.t].rows; s.a = x.int(r.length); s.used = [s.a]; s.neu = true; deal(s, x);
}
const ask = (s, x) => Object.assign(s, { phase: 'play', pick: [null, null], deadline: x.now + span(s.n) + (s.neu ? 2500 : 0) });
const right = (s) => (val(s, s.b) > val(s, s.a) ? 1 : 0);
function show(s, x) {
  const ok = s.pick.map((q) => q === right(s)); s.ok2 = ok; s.safe = !ok[0] && !ok[1] && s.life[0] === 1 && s.life[1] === 1; // beide am letzten Herz und beide falsch: weiter
  for (const p of [0, 1]) { if (ok[p]) { s.hits[p]++; s.run[p]++; s.top[p] = Math.max(s.top[p], s.run[p]); } else { s.run[p] = 0; if (!s.safe) s.life[p]--; } }
  s.phase = 'show'; s.deadline = x.now + SHOW;
}
function next(s, x) {
  if (s.life.includes(0) || s.n + 1 >= CAP) { s.over = true; s.deadline = 0; return; }
  s.n++; s.step++; s.neu = false; if (s.step >= EACH || s.used.length >= TOPICS[s.t].rows.length) topic(s, x); else { s.a = s.b; deal(s, x); }
  ask(s, x);
}
export default {
  options: { lives: { label: 'Herzen', values: [[1, '1'], [3, '3'], [5, '5']], def: 3, info: { 1: 'Wer zuerst danebenliegt, verliert' } } },
  create(x) { const s = { list: [], n: 0, used: [], life: [x.opt.lives, x.opt.lives], lives: x.opt.lives, hits: [0, 0], run: [0, 0], top: [0, 0], ok2: null, safe: false, over: false }; topic(s, x); return ask(s, x); },
  action(s, p, a, x) {
    if (a.n !== s.n || s.phase !== 'play' || s.pick[p] !== null || (a.x !== 0 && a.x !== 1)) return false;
    s.pick[p] = a.x; if (s.pick[1 - p] !== null) show(s, x);
  },
  timeout(s, x) { if (s.phase === 'play') show(s, x); else next(s, x); },
  result(s) {
    if (!s.over) return null; const [a, b] = s.life[0] === s.life[1] ? s.hits : s.life;
    return { winner: a === b ? -1 : a > b ? 0 : 1, text: `${s.n + 1} Karten lagen auf dem Tisch`, best: s.top, rows: [['Herzen übrig', ...s.life], ['Richtig', ...s.hits], ['Längste Serie', ...s.top]] };
  },
  view(s, p) {
    const sh = s.phase === 'show', T = TOPICS[s.t], a = T.rows[s.a], b = T.rows[s.b];
    return { phase: s.phase, n: s.n, neu: s.neu, topic: T.name, ask: T.ask, up: T.up, dn: T.dn, a: [a[0], a[1], T.show(a[2])], b: [b[0], b[1], sh ? T.show(b[2]) : null], num: sh ? b[2] : null, t: s.t, mine: s.pick[p], theirs: sh ? s.pick[1 - p] : null, done: s.pick.map((q) => q !== null), life: s.life, lives: s.lives, run: s.run, hits: s.hits, ok: sh ? s.ok2 : null, right: sh ? right(s) : null, safe: sh && s.safe, span: span(s.n) + (s.neu ? 2500 : 0) };
  },
};
