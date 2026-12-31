// Reaktions-Duell: kurze Aufgaben. Jedes Handy misst selbst, die Leitung zählt nicht mit.
// Die letzte Aufgabe zählt doppelt.
import { byPoints } from '../util.js';
export const TASKS = ['ampel', 'ziele', 'folge', 'farbe', 'zaehlen', 'stopp', 'rechnen', 'merken', 'anders', 'tippen', 'pfeile', 'halten', 'groesser', 'maulwurf'];
const begin = (s) => Object.assign(s, { phase: 'ready', ok: [false, false], res: [null, null], won: null, deadline: 0 });
function show(s) {
  s.res = s.res.map((r) => r || { v: 1e6, fail: 'Keine Antwort' });
  s.won = s.res[0].v === s.res[1].v ? -1 : s.res[0].v < s.res[1].v ? 0 : 1;
  if (s.won >= 0) { s.pts[s.won] += s.i === s.list.length - 1 ? 2 : 1; s.run[s.won]++; s.run[1 - s.won] = 0; s.top[s.won] = Math.max(s.top[s.won], s.run[s.won]); }
  if (s.list[s.i].k === 'ampel') s.amp = s.res.map((r) => (r.fail ? null : r.v));
  if (s.list[s.i].k === 'stopp') s.clock = s.res.map((r) => (r.fail ? null : r.v));
  s.phase = 'show'; s.ok = [false, false]; s.deadline = 0;
}
export default {
  options: { rounds: { label: 'Länge', values: [[7, '7 Aufgaben'], [10, '10 Aufgaben'], [14, 'Alle 14']], def: 10 } },
  create: (x) => begin({ list: x.shuffle(TASKS).slice(0, x.opt.rounds).map((k) => ({ k, seed: x.int(1e9) })), i: 0, pts: [0, 0], run: [0, 0], top: [0, 0], amp: null, clock: null, over: false }),
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (a.t === 'ok') {
      if (s.phase === 'play' || s.ok[p]) return false;
      s.ok[p] = true;
      if (!(s.ok[0] && s.ok[1])) return;
      if (s.phase === 'ready') { s.phase = 'play'; s.deadline = x.now + 60000; }
      else if (s.i === s.list.length - 1) s.over = true;
      else { s.i++; begin(s); }
    } else if (a.t === 'done') {
      if (s.phase !== 'play' || s.res[p] || !Number.isFinite(a.v) || a.v < 0) return false;
      s.res[p] = { v: Math.round(a.v), fail: a.fail ? String(a.fail).slice(0, 40) : null };
      if (s.res[0] && s.res[1]) show(s);
    } else return false;
  },
  timeout: show,
  result: (s) => (s.over ? { ...byPoints(s.pts, `${s.list.length} Aufgaben gespielt`), best: s.amp ? s.amp.map((v) => v) : null, feats: [0, 1].map((p) => [s.top[p] >= 4 && 'lauf', s.amp?.[p] && s.amp[p] < 250 && 'blitz', s.clock?.[p] !== null && s.clock?.[p] < 60 && 'uhr'].filter(Boolean)), rows: [['Punkte', ...s.pts], ['Längste Serie', ...s.top], ...(s.amp ? [['Ampel', ...s.amp.map((v) => (v === null ? 'zu früh' : `${v} ms`))]] : [])] } : null),
  view: (s, p) => ({ i: s.i, total: s.list.length, k: s.list[s.i].k, seed: s.list[s.i].seed, phase: s.phase, ok: s.ok, points: s.pts, won: s.won, done: s.res.map(Boolean), mine: s.res[p], theirs: s.phase === 'show' ? s.res[1 - p] : null, final: s.i === s.list.length - 1 }),
};
