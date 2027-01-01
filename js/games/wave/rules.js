// Wellenlänge: Einer sieht das Ziel auf der Skala und gibt einen Hinweis, der andere dreht den Zeiger dorthin.
import { isInt } from '../util.js';
import { SCALES } from './scales.js';
export const worth = (d) => (d <= 4 ? 4 : d <= 10 ? 3 : d <= 16 ? 2 : 0); // Abstand in Prozent der Skala
const begin = (s, x) => Object.assign(s, { phase: 'clue', k: x.fresh('wave', SCALES.length, 1), goal: 8 + x.int(85), clue: null, dial: null, ok: [false, false] });
export default {
  options: { rounds: { label: 'Runden', values: [[4, '4'], [6, '6'], [10, '10']], def: 6 } },
  create: (x) => begin({ i: 0, total: x.opt.rounds, first: x.starter, sum: 0, got: [], swaps: 0, over: false, deadline: 0 }, x),
  action(s, p, a, x) {
    const giver = (s.first + s.i) % 2;
    if (a.n !== s.i) return false;
    if (a.t === 'swap') { if (s.phase !== 'clue' || p !== giver || s.swaps >= 20) return false; s.swaps++; begin(s, x); }
    else if (a.t === 'clue') { if (s.phase !== 'clue' || p !== giver || typeof a.w !== 'string' || a.w.trim().length < 2) return false; s.clue = a.w.trim().slice(0, 32); s.phase = 'dial'; }
    else if (a.t === 'set') { if (s.phase !== 'dial' || p === giver || !isInt(a.v, 0, 100)) return false; s.dial = a.v; const g = worth(Math.abs(a.v - s.goal)); s.got.push(g); s.sum += g; s.phase = 'show'; }
    else if (a.t === 'next') { if (s.phase !== 'show' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) { if (s.i === s.total - 1) s.over = true; else { s.i++; begin(s, x); } } }
    else return false;
  },
  timeout() {},
  result(s) {
    if (!s.over) return null;
    const q = s.sum / (s.total * 4), t = q > 0.84 ? [['Seelen', 'verwandte'], 'Ihr braucht eigentlich keine Worte mehr.'] : q > 0.62 ? [['Gleiche', 'Wellenlänge'], 'Da schwingt etwas.'] : q > 0.38 ? [['Fast', 'im Takt'], 'Mit ein bisschen Rauschen in der Leitung.'] : [['Andere', 'Frequenz'], 'Gegensätze ziehen sich bekanntlich an.'];
    return { co: true, good: q > 0.62, winner: -1, title: t[0].join(t[0][1] === 'verwandte' ? '' : ' '), head: t[0], text: t[1], best: [Math.round(q * 100), Math.round(q * 100)], rows: [['Punkte zusammen', `${s.sum} von ${s.total * 4}`], ['Volltreffer', s.got.filter((g) => g === 4).length]] };
  },
  view(s, p) { const giver = (s.first + s.i) % 2; return { phase: s.phase, i: s.i, total: s.total, giver, scale: SCALES[s.k[0]], goal: p === giver || s.phase === 'show' ? s.goal : null, clue: s.clue, dial: s.dial, sum: s.sum, gain: s.phase === 'show' ? s.got.at(-1) : null, ok: s.ok }; },
};
