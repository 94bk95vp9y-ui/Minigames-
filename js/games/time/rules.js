// Zeitreise: Beide bekommen dasselbe Ereignis und legen es heimlich in ihre eigene Reihe. Passt es, bleibt die Karte liegen.
import { isInt } from '../util.js';
import { DECKS } from './events.js';
export const TIME = 20000, SHOW = 5500, CAP = 40;
const KEYS = Object.keys(DECKS), card = ([k, i]) => DECKS[k][2][i], year = (c) => card(c)[0];
function draw(s, x) {
  const k = s.deck === 'mix' ? KEYS[(s.n + s.from) % KEYS.length] : s.deck, all = DECKS[k][2], taken = new Set([...s.line[0], ...s.line[1]].map((c) => c.join()));
  const ok = all.map((_, i) => i).filter((i) => !taken.has([k, i].join()) && !s.gone.includes([k, i].join())), far = ok.filter((i) => ![0, 1].every((p) => s.line[p].some((c) => year(c) === all[i][0])));
  const [i] = x.fresh('time:' + k, all.length, 1, far.length ? far : ok); return [k, i];
}
const ask = (s, x) => { s.card = draw(s, x); s.gone.push(s.card.join()); s.phase = 'play'; s.put = [null, null]; s.hit = null; s.ok = [false, false]; s.deadline = x.now + TIME; };
const fits = (s, p, at) => { const y = year(s.card), l = s.line[p]; return (at === 0 || year(l[at - 1]) <= y) && (at === l.length || y <= year(l[at])); };
function show(s, x) {
  s.hit = s.put.map((at, p) => at !== null && fits(s, p, at)); s.was = s.line.map((l) => l.length);
  s.hit.forEach((h, p) => { s.run[p] = h ? s.run[p] + 1 : 0; s.top[p] = Math.max(s.top[p], s.run[p]); if (h) s.line[p].splice(s.put[p], 0, s.card); else s.bad[p]++; });
  s.phase = 'show'; s.deadline = x.now + SHOW;
}
function next(s, x) {
  const [a, b] = s.line.map((l) => l.length); s.n++;
  if ((Math.max(a, b) >= s.goal && a !== b) || s.n >= CAP) { s.over = true; s.deadline = 0; } else ask(s, x);
}
export default {
  options: {
    deck: { label: 'Thema', values: [['mix', 'Gemischt'], ...KEYS.map((k) => [k, DECKS[k][0]])], def: 'mix' },
    goal: { label: 'Karten', values: [[5, '5'], [8, '8'], [10, '10']], def: 8, info: { 5: 'Wer zuerst 5 Karten liegen hat', 8: 'Wer zuerst 8 Karten liegen hat', 10: 'Wer zuerst 10 Karten liegen hat' } },
  },
  create(x) {
    const s = { deck: x.opt.deck, goal: x.opt.goal, n: 0, from: x.int(KEYS.length), line: [[], []], gone: [], run: [0, 0], top: [0, 0], bad: [0, 0], over: false };
    const c = draw(s, x); s.gone.push(c.join()); s.line = [[c], [c]]; s.from++; ask(s, x); return s;
  },
  action(s, p, a, x) {
    if (a.n !== s.n) return false;
    if (s.phase === 'show') { if (a.t !== 'next' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) next(s, x); return; }
    if (a.t !== 'put' || s.put[p] !== null || !isInt(a.v, 0, s.line[p].length)) return false;
    s.put[p] = a.v; if (s.put[1 - p] !== null) show(s, x);
  },
  timeout(s, x) { if (s.phase === 'play') show(s, x); else next(s, x); },
  result(s) {
    if (!s.over) return null; const [a, b] = s.line.map((l) => l.length);
    return { winner: a === b ? -1 : a > b ? 0 : 1, text: `${s.n} Ereignisse eingeordnet`, best: s.top, rows: [['Karten', a, b], ['Danebengelegt', ...s.bad], ['Längste Serie', ...s.top]] };
  },
  view(s, p) {
    const sh = s.phase === 'show', c = card(s.card), full = (q) => { const e = card(q); return [e[0], e[1], e[2]]; };
    return { phase: s.phase, n: s.n, goal: s.goal, topic: DECKS[s.card[0]][0], e: c[1], q: c[2], year: sh ? c[0] : null, line: s.line[p].map(full), lines: s.line.map((l) => l.length), points: s.line.map((l) => l.length), put: s.put[p], done: s.put.map((q) => q !== null), hit: s.hit, ok: s.ok, run: s.run };
  },
};
