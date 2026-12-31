// Würfel-Duell nach den bekannten Regeln: 13 Felder, je drei Würfe.
// Modus "chips": je drei Chips für einen zusätzlichen Wurf. Weitere Fünflinge bringen 50 extra.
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
const sums = (s) => s.cards.map((c, p) => total(c) + s.extra[p]);
const over = (s) => s.cards.every((c) => !c.includes(null));
export default {
  options: { mode: { label: 'Modus', values: [['classic', 'Klassisch'], ['chips', 'Mit Extra-Würfen']], def: 'classic' } },
  create: ({ starter, opt }) => ({ d: [1, 2, 3, 4, 5], keep: Array(5).fill(false), rolls: 3, n: 0, turn: starter, cards: [Array(13).fill(null), Array(13).fill(null)], extra: [0, 0], fives: [0, 0], chips: opt.mode === 'chips' ? [3, 3] : null, last: null }),
  action(s, p, a, x) {
    if (p !== s.turn) return false;
    if (a.t === 'keep') {
      if (s.rolls === 3 || (s.rolls === 0 && !s.chips?.[p]) || !isInt(a.i, 0, 4)) return false;
      s.keep[a.i] = !!a.on;
    } else if (a.t === 'roll') {
      if (s.rolls < 3 && s.keep.every(Boolean)) return false;
      if (!s.rolls) { if (!s.chips?.[p]) return false; s.chips[p]--; s.rolls = 1; }
      s.d = s.d.map((v, i) => (s.keep[i] && s.rolls < 3 ? v : 1 + x.int(6)));
      s.rolls--; s.n++;
    } else if (a.t === 'score') {
      if (s.rolls === 3 || !isInt(a.f, 0, 12) || s.cards[p][a.f] !== null) return false;
      const five = s.d.every((v) => v === s.d[0]);
      if (five) { s.fives[p]++; if (s.cards[p][11] === 50) s.extra[p] += 50; }
      s.cards[p][a.f] = worth(a.f, s.d);
      s.last = { p, f: a.f, v: s.cards[p][a.f] };
      s.rolls = 3; s.keep.fill(false); s.turn = 1 - p;
    } else return false;
  },
  result(s) {
    if (!over(s)) return null;
    const q = sums(s), u = s.cards.map(upper);
    return { ...byPoints(q, 'Alle Felder sind voll'), best: q, feats: [0, 1].map((p) => [s.fives[p] && 'fuenfling', u[p] >= 63 && 'bonus', q[p] >= 250 && 'zweifuffzig'].filter(Boolean)), rows: [['Punkte', ...q], ['Oberer Teil', ...u], ['Fünflinge', ...s.fives]] };
  },
  view: (s) => ({ ...s, points: sums(s), turn: over(s) ? null : s.turn }),
};
