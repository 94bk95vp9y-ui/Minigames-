// Tauziehen: Beide beantworten gleichzeitig dieselben schnellen Fragen. Richtig zieht das Seil zu dir, falsch lässt es los.
import { isInt } from '../util.js';
import { series } from '../series.js';
import { tasks, KINDS } from './tasks.js';
export const PULL = 8, TIME = 75000, COUNT = 3600, LOCK = 1100, AHEAD = 8; // Schritte bis zum Sieg, Länge, Strafe nach einem Fehler
const base = {
  options: {},
  create: (x) => ({ phase: 'count', list: tasks(x, 30), at: [0, 0], rope: 0, hits: [0, 0], bad: [0, 0], run: [0, 0], top: [0, 0], lock: [0, 0], over: null, deadline: x.now + COUNT }),
  action(s, p, a, x) {
    if (s.phase !== 'play' || a.t !== 'go' || a.i !== s.at[p] || !isInt(a.v, 0, 1) || s.at[p] >= s.list.length || s.lock[p] > x.now + 500) return false;
    const ok = s.list[a.i][4] === a.v, dir = p === 0 ? -1 : 1; s.at[p]++; s.last = { p, ok, k: a.i };
    if (ok) { s.hits[p]++; s.run[p]++; s.top[p] = Math.max(s.top[p], s.run[p]); s.rope += dir; } else { s.bad[p]++; s.run[p] = 0; s.lock[p] = x.now + LOCK; if (s.rope * dir > -PULL + 1) s.rope -= dir; }
    if (Math.abs(s.rope) >= PULL) { s.over = 'pull'; s.deadline = 0; } else if (s.at[0] >= s.list.length && s.at[1] >= s.list.length) { s.over = 'time'; s.deadline = 0; }
  },
  timeout(s, x) { if (s.phase === 'count') { s.phase = 'play'; s.deadline = x.now + TIME; } else { s.over = 'time'; s.deadline = 0; } },
  result(s) {
    if (!s.over) return null;
    return { winner: s.rope === 0 ? -1 : s.rope < 0 ? 0 : 1, text: s.over === 'pull' ? 'Einmal quer über den Platz gezogen' : 'Die Zeit ist um', best: s.top, rows: [['Richtig', ...s.hits], ['Falsch', ...s.bad], ['Längste Serie', ...s.top]] };
  },
  view: (s, p) => ({ phase: s.phase, rope: s.rope, pull: PULL, at: s.at, next: s.list.slice(s.at[p], s.at[p] + AHEAD).map((t) => [KINDS[t[0]].name, ...t.slice(1)]), from: s.at[p], run: s.run, last: s.last || null, num: s.at[p] }),
};
export default series(base, { def: 2 });
