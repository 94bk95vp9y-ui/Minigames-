// Würfel-Duell nach den bekannten Regeln: 13 Felder, je drei Würfe.
import { byPoints, isInt } from '../util.js';
export const FIELDS = ['Einer', 'Zweier', 'Dreier', 'Vierer', 'Fünfer', 'Sechser', 'Dreierpasch', 'Viererpasch', 'Full House', 'Kl. Straße', 'Gr. Straße', 'Fünfling', 'Chance'];
export function worth(f, d) {
  const n = Array(7).fill(0), sum = d.reduce((a, b) => a + b, 0);
  d.forEach((x) => n[x]++);
  if (f < 6) return n[f + 1] * (f + 1);
  const max = Math.max(...n), run = (k) => [1, 2, 3, 4, 5, 6].some((s) => s + k <= 7 && Array.from({ length: k }, (_, i) => n[s + i]).every(Boolean));
  return [max >= 3 ? sum : 0, max >= 4 ? sum : 0, n.includes(3) && n.includes(2) ? 25 : 0, run(4) ? 30 : 0, run(5) ? 40 : 0, max === 5 ? 50 : 0, sum][f - 6];
}
export const upper = (c) => c.slice(0, 6).reduce((a, b) => a + (b || 0), 0);
export const total = (c) => c.reduce((a, b) => a + (b || 0), 0) + (upper(c) >= 63 ? 35 : 0);
const over = (s) => s.cards.every((c) => !c.includes(null));
export default {
  create: ({ starter }) => ({ d: [1, 2, 3, 4, 5], keep: Array(5).fill(false), rolls: 3, n: 0, turn: starter, cards: [Array(13).fill(null), Array(13).fill(null)], last: null }),
  action(s, p, a, x) {
    if (p !== s.turn) return false;
    if (a.t === 'keep') {
      if (s.rolls === 3 || s.rolls === 0 || !isInt(a.i, 0, 4)) return false;
      s.keep[a.i] = !!a.on;
    } else if (a.t === 'roll') {
      if (!s.rolls || (s.rolls < 3 && s.keep.every(Boolean))) return false;
      s.d = s.d.map((v, i) => (s.keep[i] && s.rolls < 3 ? v : 1 + x.int(6)));
      s.rolls--; s.n++;
    } else if (a.t === 'score') {
      if (s.rolls === 3 || !isInt(a.f, 0, 12) || s.cards[p][a.f] !== null) return false;
      s.cards[p][a.f] = worth(a.f, s.d);
      s.last = { p, f: a.f };
      s.rolls = 3; s.keep.fill(false); s.turn = 1 - p;
    } else return false;
  },
  result: (s) => over(s) ? byPoints(s.cards.map(total), 'Alle Felder sind voll') : null,
  view: (s) => ({ ...s, points: s.cards.map(total), turn: over(s) ? null : s.turn }),
};
