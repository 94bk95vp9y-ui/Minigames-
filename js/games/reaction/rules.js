// Reaktions-Duell: sieben kurze Aufgaben. Jedes Handy misst selbst, die Leitung zählt nicht mit.
import { byPoints } from '../util.js';
export const TASKS = ['ampel', 'ziele', 'folge', 'farbe', 'zaehlen', 'stopp', 'rechnen'];
const begin = (s) => Object.assign(s, { phase: 'ready', ok: [false, false], res: [null, null], won: null, deadline: 0 });
function show(s) {
  s.res = s.res.map((r) => r || { v: 1e6, fail: 'Keine Antwort' });
  s.won = s.res[0].v === s.res[1].v ? -1 : s.res[0].v < s.res[1].v ? 0 : 1;
  if (s.won >= 0) s.pts[s.won]++;
  s.phase = 'show'; s.ok = [false, false]; s.deadline = 0;
}
export default {
  create: (x) => begin({ list: x.shuffle(TASKS).map((k) => ({ k, seed: x.int(1e9) })), i: 0, pts: [0, 0], over: false }),
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (a.t === 'ok') {
      if (s.phase === 'play' || s.ok[p]) return false;
      s.ok[p] = true;
      if (!(s.ok[0] && s.ok[1])) return;
      if (s.phase === 'ready') { s.phase = 'play'; s.deadline = x.now + 60000; }
      else if (s.i === TASKS.length - 1) s.over = true;
      else { s.i++; begin(s); }
    } else if (a.t === 'done') {
      if (s.phase !== 'play' || s.res[p] || !Number.isFinite(a.v) || a.v < 0) return false;
      s.res[p] = { v: Math.round(a.v), fail: a.fail ? String(a.fail).slice(0, 40) : null };
      if (s.res[0] && s.res[1]) show(s);
    } else return false;
  },
  timeout: show,
  result: (s) => s.over ? byPoints(s.pts, 'Sieben Aufgaben gespielt') : null,
  view: (s, p) => ({ i: s.i, k: s.list[s.i].k, seed: s.list[s.i].seed, phase: s.phase, ok: s.ok, points: s.pts, won: s.won, done: s.res.map(Boolean), mine: s.res[p], theirs: s.phase === 'show' ? s.res[1 - p] : null }),
};
