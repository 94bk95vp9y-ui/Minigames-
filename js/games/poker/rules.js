// Schätzpoker: Beide geben verdeckt eine Schätzung ab. Dann kommen zwei Hinweise, nach jedem wird gesetzt.
// Wer näher dran ist, bekommt den Topf. Wer den anderen zum Aussteigen bringt, auch.
import { isInt } from '../util.js';
import { QUESTIONS } from './questions.js';
export const START = 20, MAXR = 3, T = { guess: 45000, bet: 25000, show: 14000 }, TOP = 9999999; // Chips, Erhöhungen je Runde, Zeiten
export const ante = (i) => (i < 3 ? 1 : i < 6 ? 2 : 3);
const turnTo = (s, p, x) => { s.turn = p; s.deadline = x.now + T.bet; };
function hand(s, x) {
  const a = Math.min(ante(s.i), ...s.chips); // Grundeinsatz, damit in jedem Topf etwas liegt
  Object.assign(s, { phase: 'guess', guess: [null, null], street: 0, bet: [0, 0], in: [a, a], raises: 0, acted: [false, false], turn: null, out: -1, ok: [false, false], win: null, said: [null, null], deadline: x.now + T.guess });
  s.chips = s.chips.map((c) => c - a);
}
function show(s, x) {
  const real = QUESTIONS[s.list[s.i]][1], off = s.guess.map((g) => (g === null ? Infinity : Math.abs(g - real))), pot = s.in[0] + s.in[1];
  s.win = s.out >= 0 ? 1 - s.out : off[0] === off[1] ? -1 : off[0] < off[1] ? 0 : 1; s.off = off.map((d) => (d === Infinity ? null : d));
  if (s.win < 0) s.chips = s.chips.map((c, p) => c + s.in[p]); else {
    s.chips[s.win] += pot; s.wins[s.win]++; s.big[s.win] = Math.max(s.big[s.win], s.in[1 - s.win]);
    if (s.out >= 0 && off[s.win] > off[s.out]) { s.bluffs[s.win]++; s.bluff = true; }
  }
  s.pot = pot; s.turn = null; s.phase = 'show'; s.deadline = x.now + T.show;
}
const allIn = (s) => s.chips.includes(0);
function street(s, k, x) { // nächster Hinweis, danach wird wieder gesetzt
  s.street = k; if (k > 2) { show(s, x); return; }
  s.phase = 'bet'; s.bet = [0, 0]; s.raises = 0; s.acted = [false, false]; s.said = [null, null]; if (allIn(s)) { s.turn = null; s.deadline = x.now + 2600; } else turnTo(s, (s.first + s.i) % 2, x);
}
function next(s, x) { if (s.chips.includes(0) || s.i === s.list.length - 1) { s.over = true; s.deadline = 0; s.turn = null; } else { s.i++; s.bluff = false; hand(s, x); } }
// Was kostet Mitgehen, und wie viel darf man höchstens drauflegen?
export const toCall = (s, p) => Math.min(s.chips[p], s.bet[1 - p] - s.bet[p]);
export const room = (s, p) => (s.raises >= MAXR ? 0 : Math.max(0, Math.min(s.chips[p] - (s.bet[1 - p] - s.bet[p]), s.chips[1 - p], s.street === 1 ? 5 : TOP))); // nach dem ersten Tipp höchstens 5, erst danach alles
const pay = (s, p, n) => { s.chips[p] -= n; s.bet[p] += n; s.in[p] += n; };
function play(s, p, a, x) {
  const o = 1 - p, need = toCall(s, p);
  if (a.t === 'fold') { if (!need) return false; s.out = p; s.said[p] = 'fold'; show(s, x); return; }
  if (a.t === 'call') { pay(s, p, need); s.acted[p] = true; s.said[p] = need ? 'call' : 'check'; if (s.acted[o]) street(s, s.street + 1, x); else turnTo(s, o, x); return; }
  if (a.t !== 'raise' || !isInt(a.v, 1, room(s, p))) return false;
  pay(s, p, need + a.v); s.raises++; s.acted = [p === 0, p === 1]; s.said[p] = s.chips[p] === 0 || s.chips[o] === a.v ? 'all' : 'raise'; s.more = a.v; turnTo(s, o, x);
}
export default {
  options: { hands: { label: 'Fragen', values: [[5, '5'], [8, '8'], [12, '12']], def: 8 } },
  create(x) { const s = { list: x.fresh('poker', QUESTIONS.length, x.opt.hands), i: 0, first: x.starter, chips: [START, START], wins: [0, 0], big: [0, 0], bluffs: [0, 0], bluff: false, over: false }; hand(s, x); return s; },
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (s.phase === 'show') { if (a.t !== 'next' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) next(s, x); return; }
    if (s.phase === 'guess') { if (a.t !== 'guess' || s.guess[p] !== null || !isInt(a.v, 0, TOP)) return false; s.guess[p] = a.v; if (s.guess[1 - p] !== null) street(s, 1, x); return; }
    if (s.turn !== p || a.k !== s.street) return false;
    return play(s, p, a, x);
  },
  timeout(s, x) {
    if (s.phase === 'show') next(s, x); else if (s.phase === 'guess') street(s, 1, x);
    else if (s.turn === null) street(s, s.street + 1, x); else play(s, s.turn, { t: toCall(s, s.turn) ? 'fold' : 'call' }, x);
  },
  result(s) {
    if (!s.over) return null; const [a, b] = s.chips;
    return { winner: a === b ? -1 : a > b ? 0 : 1, text: s.chips.includes(0) ? 'Pleite!' : `Nach ${s.i + 1} Fragen wird gezählt`, best: s.big, rows: [['Chips', a, b], ['Töpfe gewonnen', ...s.wins], ['Erfolgreich geblufft', ...s.bluffs]] };
  },
  view(s, p) {
    const q = QUESTIONS[s.list[s.i]], sh = s.phase === 'show', bet = s.phase === 'bet', o = 1 - p;
    return { phase: s.phase, step: s.street, i: s.i, total: s.list.length, turn: bet ? s.turn : null, q: q[0], u: q[2], hints: [q[3], q[4]].slice(0, sh ? 2 : s.street), ante: ante(s.i), points: s.chips, mine: s.guess[p], theirs: sh ? s.guess[o] : null, set: s.guess.map((g) => g !== null), bet: s.bet, pot: sh ? s.pot : s.in[0] + s.in[1], num: s.in[0] * 100 + s.in[1], need: bet && s.turn !== null ? toCall(s, s.turn) : 0, room: bet && s.turn !== null ? room(s, s.turn) : 0, said: s.said, more: s.more || 0, ok: s.ok, real: sh ? q[1] : null, win: sh ? s.win : null, off: sh ? [s.off[p], s.off[o]] : null, out: s.out, bluff: sh && s.bluff };
  },
};
