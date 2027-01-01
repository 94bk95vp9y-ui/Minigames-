// Ein Gedanke: Beide schreiben gleichzeitig ein Wort. Danach sucht jeder das Wort, das zwischen den letzten beiden liegt.
import { norm, distance, isInt } from '../util.js';
export const MAX = 15;
// Gleich gilt auch bei Tippfehler oder Mehrzahl.
export const same = (a, b) => { const [x, y] = [norm(a), norm(b)], n = Math.min(x.length, y.length); return x === y || (n > 3 && (x.startsWith(y) || y.startsWith(x)) && Math.abs(x.length - y.length) < 3) || (n > 5 && distance(x, y) < 2); };
export const problem = (log, w) => (norm(w).length < 2 ? 'Etwas länger' : log.flat().some((u) => norm(u) === norm(w)) ? 'Das hattet ihr schon' : null);
export default {
  create: () => ({ phase: 'write', i: 0, w: [null, null], log: [], over: false, hit: false, deadline: 0 }),
  action(s, p, a, x) {
    if (a.t !== 'write' || s.phase !== 'write' || !isInt(a.n, s.i, s.i) || s.w[p] !== null || typeof a.w !== 'string') return false;
    const w = a.w.trim().replace(/\s+/g, ' ').slice(0, 24); if (problem(s.log, w)) return false;
    s.w[p] = w; if (s.w[1 - p] === null) return;
    s.log.push(s.w); s.hit = same(...s.w); s.w = [null, null];
    if (s.hit || s.log.length >= MAX) { s.phase = 'end'; s.deadline = x.now + 3400; } else s.i++;
  },
  timeout(s) { s.over = true; },
  result(s) {
    if (!s.over) return null;
    const n = s.log.length, log = s.log.map(([a, b], i) => [String(i + 1), `${a} · ${b}`]).slice(-6);
    return s.hit ? { co: true, good: true, winner: -1, title: n === 1 ? 'Sofort derselbe Gedanke!' : `Ein Gedanke nach ${n} Runden`, head: n === 1 ? ['Sofort', 'ein Gedanke'] : ['Ein Gedanke', `in ${n} Runden`], text: n < 4 ? 'Das ist fast unheimlich.' : n < 8 ? 'Ihr tickt ziemlich ähnlich.' : 'Umwege kennen die besten Geschichten.', best: [n, n], rows: log } : { co: true, winner: -1, title: 'Zwei Sturköpfe', head: ['Zwei', 'Sturköpfe'], text: `Nach ${MAX} Runden ist Schluss. Knapp vorbei ist auch schön.`, rows: log };
  },
  view: (s, p) => ({ phase: s.phase, i: s.i, log: s.log, mine: s.w[p], done: s.w.map((w) => w !== null), hit: s.hit }),
};
