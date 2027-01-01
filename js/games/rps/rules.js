// Schnick Schnack Schnuck. Beide wählen geheim, dann wird aufgedeckt.
import { isInt } from '../util.js';
export const SIGNS = ['Schere', 'Stein', 'Papier', 'Brunnen'];
// Was schlägt was: Schere schneidet Papier, Stein zerdeppert Schere, Papier wickelt Stein ein, in den Brunnen fallen Schere und Stein.
const BEATS = [[2], [0], [1, 3], [0, 1]], HOW = { '0-2': 'Schere schneidet Papier', '1-0': 'Stein macht Schere stumpf', '2-1': 'Papier wickelt Stein ein', '2-3': 'Papier deckt den Brunnen zu', '3-0': 'Schere fällt in den Brunnen', '3-1': 'Stein fällt in den Brunnen' };
export const beats = (a, b) => BEATS[a].includes(b);
export const BETS = { ehre: '', abwasch: 'macht den Abwasch', kaffee: 'bringt Kaffee ans Bett', massage: 'schuldet eine Massage', essen: 'zahlt das nächste Essen', film: 'darf keinen Film aussuchen' };
const YOU = { abwasch: 'machst den Abwasch', kaffee: 'bringst Kaffee ans Bett', massage: 'schuldest eine Massage', essen: 'zahlst das nächste Essen', film: 'darfst keinen Film aussuchen' };
export const betLine = (bet, me, name) => (!BETS[bet] ? '' : me ? `Du ${YOU[bet]}` : `${name} ${BETS[bet]}`);
const PICK = 12000, SHOW = 3900;
const begin = (s, x) => { s.pick = [null, null]; s.phase = 'pick'; s.round++; s.deadline = x.now + PICK; };
function show(s, x) {
  const [a, b] = s.pick; s.won = a === b ? -1 : beats(a, b) ? 0 : 1; s.how = a === b ? 'Gleichstand' : HOW[s.won ? `${b}-${a}` : `${a}-${b}`];
  if (s.won >= 0) { s.pts[s.won]++; s.run = s.runner === s.won ? s.run + 1 : 1; s.runner = s.won; s.top[s.won] = Math.max(s.top[s.won], s.run); } else s.draws++;
  s.phase = 'show'; s.deadline = x.now + SHOW;
}
export default {
  options: {
    to: { label: 'Gewinnt bei', values: [[3, '3 Punkten'], [5, '5 Punkten'], [10, '10 Punkten']], def: 3 },
    signs: { label: 'Zeichen', values: [[3, 'Klassisch'], [4, 'Mit Brunnen']], def: 3 },
    bet: { label: 'Einsatz: Wer verliert …', values: [['ehre', 'nur Ehre'], ['abwasch', 'Abwasch'], ['kaffee', 'Kaffee ans Bett'], ['massage', 'Massage'], ['essen', 'nächstes Essen'], ['film', 'kein Filmwunsch']], def: 'ehre' },
  },
  create(x) { const s = { to: x.opt.to, signs: x.opt.signs, bet: x.opt.bet, pts: [0, 0], round: 0, won: null, how: '', run: 0, runner: null, top: [0, 0], draws: 0, over: false }; begin(s, x); s.deadline += 2500; return s; },
  action(s, p, a, x) { if (s.phase !== 'pick' || a.n !== s.round || s.pick[p] !== null || !isInt(a.o, 0, s.signs - 1)) return false; s.pick[p] = a.o; if (s.pick[1 - p] !== null) show(s, x); },
  // Wer trödelt, bekommt ein zufälliges Zeichen.
  timeout(s, x) { if (s.phase === 'pick') { s.pick = s.pick.map((k) => k ?? x.int(s.signs)); show(s, x); } else if (Math.max(...s.pts) >= s.to) s.over = true; else begin(s, x); },
  result(s) { if (!s.over) return null; const w = s.pts[0] > s.pts[1] ? 0 : 1; return { winner: w, text: 'Schnick, Schnack, Schnuck!', bet: BETS[s.bet] ? s.bet : null, best: s.top, rows: [['Punkte', ...s.pts], ['Längste Serie', ...s.top]] }; },
  view: (s, p) => ({ phase: s.phase, round: s.round, signs: s.signs, to: s.to, points: s.pts, mine: s.pick[p], theirs: s.phase === 'show' ? s.pick[1 - p] : null, done: s.pick.map((k) => k !== null), won: s.won, how: s.how, run: s.run, runner: s.runner, bet: BETS[s.bet] }),
};
