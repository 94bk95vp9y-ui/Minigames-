// Spieleabend: mehrere kurze Spiele am Stück. Jedes zählt einen Punkt, das letzte doppelt.
// Steht es am Ende gleich, entscheidet Schnick Schnack Schnuck.
const ACTION = { stack: { wins: 1 }, flap: { wins: 1 }, darts: { from: 170 }, fruit: { time: 2 }, klotz: { wins: 1 }, cups: {}, golf: { holes: 4 }, tanks: { wins: 1 }, reaction: { rounds: 7 }, piano: { wins: 1 } };
const HEAD = { mines: {}, connect: { wins: 1 }, boxes: { size: 5 }, mancala: { seeds: 3 }, reversi: {}, memory: {}, quiz: { size: 'short' }, word: { rounds: 3 }, emoji: { rounds: 6 }, hangman: { rounds: 2 }, hunt: { rounds: 1 }, bomb: { hearts: 2 }, nine: {}, who: {}, more: { lives: 3 }, map: { rounds: 5 }, poker: { hands: 5 }, brag: { goal: 2 }, gang: { puzzles: 1 }, time: { goal: 5 }, tug: { wins: 1 } };
export const POOLS = { mix: { ...ACTION, ...HEAD, cards: { goal: 1 }, bluff: { hearts: 3 } }, action: ACTION, kopf: HEAD };
export const TIE = 'rps';
export const CUP = {
  n: { label: 'Länge', values: [[3, '3 Spiele'], [5, '5 Spiele'], [7, '7 Spiele']], def: 5 },
  pool: { label: 'Spiele', values: [['mix', 'Bunt gemischt'], ['action', 'Nur Action'], ['kopf', 'Nur Köpfchen']], def: 'mix' },
  bet: { label: 'Einsatz: Wer verliert …', values: [['ehre', 'nur Ehre'], ['abwasch', 'Abwasch'], ['kaffee', 'Kaffee ans Bett'], ['massage', 'Massage'], ['essen', 'nächstes Essen'], ['film', 'kein Filmwunsch']], def: 'ehre' },
};
export const worth = (cup, i) => (i === cup.o.n - 1 ? 2 : 1);
export const optionsOf = (cup, id) => (cup.log.length >= cup.o.n ? { to: 3, signs: 4 } : POOLS[cup.o.pool][id]);
const draw = (o, x, n) => { const all = Object.keys(POOLS[o.pool]); return x.fresh('cup:' + o.pool, all.length, n).map((i) => all[i]); };

export const create = (o, x) => ({ o, ids: draw(o, x, o.n), i: 0, w: [0, 0], log: [], ok: [false, false], swap: [1, 1], over: false });
export function swap(cup, p, x) {
  if (cup.over || !cup.swap[p] || cup.i >= cup.o.n) return false;
  const all = Object.keys(POOLS[cup.o.pool]).filter((id) => !cup.ids.includes(id)); if (!all.length) return false;
  cup.swap[p]--; cup.ids[cup.i] = x.shuffle(all)[0]; cup.ok = [false, false];
}
export function score(cup, w) { if (w >= 0) cup.w[w] += worth(cup, cup.i); cup.log.push(w); }
export function next(cup) {
  const { n } = cup.o, lead = Math.abs(cup.w[0] - cup.w[1]), rest = cup.i < n ? n - 1 - cup.i + (cup.i < n - 1 ? 1 : 0) : 0; // was noch zu holen ist
  cup.ok = [false, false]; cup.i++;
  if (lead > rest) cup.over = true; else if (cup.i >= cup.ids.length) cup.ids.push(TIE);
}
