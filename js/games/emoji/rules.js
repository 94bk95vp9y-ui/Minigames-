// Emoji-Rätsel: Beide sehen dieselben Emojis und tippen gleichzeitig. Nach und nach tauchen Buchstaben auf.
import { byPoints, distance, norm } from '../util.js';
import { PUZZLES } from './puzzles.js';
export const TIME = 45000, LETTER = /[a-zäöüß0-9]/i;
export function check(p, text) { const g = norm(text); if (!g) return 'no'; let near = false; for (const a of [p.a, ...p.alt]) { const w = norm(a), d = distance(g, w); if (d === 0 || (w.length > 6 && d === 1) || (w.length > 12 && d === 2)) return 'yes'; if (d <= Math.max(1, w.length / 4) || (g.length > 4 && w.includes(g))) near = true; } return near ? 'near' : 'no'; }
const ask = (s, x) => { s.q = s.list[s.i]; s.order = x.shuffle([...PUZZLES[s.q].a].map((c, i) => (LETTER.test(c) ? i : -1)).filter((i) => i >= 0)); return Object.assign(s, { phase: 'play', hint: 0, tries: [[], []], got: [0, 0], ok: [false, false], first: -1, quit: [false, false], deadline: x.now + TIME }); };
const finish = (s, x) => { for (const p of [0, 1]) { s.pts[p] += s.got[p]; if (s.got[p]) { s.solved[p]++; s.run[p]++; s.top[p] = Math.max(s.top[p], s.run[p]); } else s.run[p] = 0; } s.phase = 'show'; s.deadline = x.now + 9000; };
const next = (s, x) => { if (s.i === s.list.length - 1) { s.over = true; s.deadline = 0; } else { s.i++; ask(s, x); } };
export default {
  options: { rounds: { label: 'Rätsel', values: [[6, '6'], [10, '10'], [16, '16']], def: 10 } },
  create: (x) => ask({ list: x.fresh('emoji', PUZZLES.length, x.opt.rounds), i: 0, pts: [0, 0], solved: [0, 0], quick: [0, 0], run: [0, 0], top: [0, 0], over: false }, x),
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (a.t === 'next') { if (s.phase !== 'show' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) next(s, x); return; }
    if (s.phase !== 'play' || s.got[p] || s.quit[p]) return false;
    if (a.t === 'quit') s.quit[p] = true; else {
      if (a.t !== 'guess' || typeof a.w !== 'string' || !norm(a.w)) return false;
      const w = a.w.trim().slice(0, 40), k = check(PUZZLES[s.q], w); s.tries[p] = [...s.tries[p], { w, k }].slice(-3);
      if (k === 'yes') { const q = Math.max(0, s.deadline - x.now) / TIME; s.got[p] = 50 + Math.round(q * 100) + (s.first < 0 ? 30 : 0); if (s.first < 0) { s.first = p; s.quick[p]++; s.deadline = Math.min(s.deadline, x.now + 12000); } } // Der andere hat dann noch 12 Sekunden
    }
    if ([0, 1].every((q) => s.got[q] || s.quit[q])) finish(s, x);
  },
  tick(s, x) { if (s.phase !== 'play') return false; const n = Math.min(Math.floor(s.order.length * 0.6), Math.max(s.hint, Math.floor((TIME - (s.deadline - x.now)) / TIME * 1.15 * s.order.length * 0.6))); if (n <= s.hint || s.first >= 0) return false; s.hint = n; return true; },
  timeout(s, x) { if (s.phase === 'play') finish(s, x); else next(s, x); },
  result: (s) => (s.over ? { ...byPoints(s.pts, `${s.list.length} Rätsel gespielt`), best: s.pts, rows: [['Punkte', ...s.pts], ['Gelöst', ...s.solved], ['Schneller', ...s.quick]] } : null),
  view(s, p) {
    const q = PUZZLES[s.q], sh = s.phase === 'show', open = new Set(s.order.slice(0, s.hint)), all = sh || s.got[p] > 0;
    return { phase: s.phase, i: s.i, total: s.list.length, e: q.e, k: q.k, mask: [...q.a].map((c, i) => (all || !LETTER.test(c) || open.has(i) ? c : null)), points: s.pts, tries: s.tries[p], got: s.got, quit: s.quit, ok: s.ok, run: s.run };
  },
};
