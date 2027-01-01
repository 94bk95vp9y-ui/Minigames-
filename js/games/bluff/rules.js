// Mäxchen: verdeckt würfeln, höher ansagen als zuvor, lügen erlaubt.
import { isInt } from '../util.js';
// Alle Werte von niedrig nach hoch: 31, 32, 41 … 65, dann die Pasche, ganz oben Mäxchen (21)
export const VALUES = [31, 32, 41, 42, 43, 51, 52, 53, 54, 61, 62, 63, 64, 65, 11, 22, 33, 44, 55, 66, 21];
export const MAX = VALUES.length - 1;
export const rank = (d) => VALUES.indexOf(Math.max(...d) * 10 + Math.min(...d));
export const label = (k) => (k === MAX ? 'Mäxchen' : VALUES[k] % 11 ? String(VALUES[k]) : `${VALUES[k] % 10}er-Pasch`);
const start = (s, p) => Object.assign(s, { phase: 'roll', turn: p, last: null, dice: null, claim: null, chain: 0, n: s.n + 1 });
function lose(s, x, p, k, why) { s.hearts[p] = Math.max(0, s.hearts[p] - k); s.lost = { p, k, why }; s.phase = 'show'; s.deadline = x.now + 5200; s.n++; }
export default {
  options: { hearts: { label: 'Herzen', values: [[3, '3, kurz'], [5, '5'], [7, '7, lang']], def: 5 } },
  create: (x) => start({ hearts: [x.opt.hearts, x.opt.hearts], n: 0, lies: [0, 0], caught: [0, 0], lost: null, over: false, deadline: 0 }, x.starter),
  action(s, p, a, x) {
    if (p !== s.turn || a.n !== s.n) return false;
    if (a.t === 'roll' && s.phase === 'roll') { s.dice = [1 + x.int(6), 1 + x.int(6)]; s.phase = 'say'; s.n++; }
    else if (a.t === 'say' && s.phase === 'say') {
      if (!isInt(a.v, s.last === null ? 0 : s.last + 1, MAX)) return false;
      s.claim = a.v; if (a.v !== rank(s.dice)) s.lies[p]++; s.phase = 'judge'; s.turn = 1 - p; s.chain++; s.n++;
    } else if (a.t === 'trust' && s.phase === 'judge') {
      if (s.claim === MAX) { lose(s, x, p, 1, 'max'); return; } // vor einem Mäxchen kneifen kostet ein Herz
      s.last = s.claim; s.claim = null; s.dice = null; s.phase = 'roll'; s.n++;
    } else if (a.t === 'doubt' && s.phase === 'judge') {
      const lie = rank(s.dice) < s.claim; // wer zu niedrig ansagt, lügt zwar, verliert aber nichts
      if (lie) { s.caught[p]++; lose(s, x, 1 - p, 1, 'lie'); } else lose(s, x, p, s.claim === MAX ? 2 : 1, 'true');
    } else return false;
  },
  timeout(s) { if (s.hearts.includes(0)) s.over = true; else { const p = s.lost.p; start(s, p); } },
  result: (s) => (s.over ? { winner: s.hearts[0] ? 0 : 1, text: 'Keine Herzen mehr', best: s.caught, rows: [['Herzen', ...s.hearts], ['Geblufft', ...s.lies], ['Lügen ertappt', ...s.caught]] } : null),
  view: (s, p) => ({ phase: s.phase, turn: s.phase === 'show' ? null : s.turn, hearts: s.hearts, last: s.last, claim: s.claim, dice: s.phase === 'show' || (s.phase === 'say' && s.turn === p) || (s.phase === 'judge' && s.turn !== p) ? s.dice : null, lost: s.lost, chain: s.chain, n: s.n, num: s.n }),
};
