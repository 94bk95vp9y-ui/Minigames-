// Funkspruch: Auf dem Tisch liegen 20 Wörter. Jeder weiß von anderen Wörtern, dass sie richtig sind, und funkt dem anderen Hinweise.
import { norm, isInt } from '../util.js';
import { WORDS } from './words.js';
export const N = 20, ALL = 11, SEND = 24; // 7 Ziele je Seite, drei davon gemeinsam
// Der Hinweis darf kein Wort vom Tisch sein und keines enthalten.
export function problem(words, found, w) {
  const a = norm(w); if (a.length < 2) return 'Etwas länger'; if (/\s/.test(w.trim())) return 'Nur ein Wort';
  const part = (x, y) => x === y || (x.length > 2 && y.startsWith(x)) || (x.length > 4 && y.endsWith(x)), hit = words.find((x, i) => !found[i] && (part(norm(x), a) || part(a, norm(x)))); return hit ? `„${hit}“ liegt auf dem Tisch` : null;
}
const open = (s, g) => s.key[g].filter((k, i) => k === 1 && !s.found[i]).length;
const end = (s, x, how) => { s.phase = 'end'; s.how = how; s.deadline = x.now + 4200; };
function pass(s, x) { s.left--; s.picks = []; if (!s.left) { end(s, x, 'aus'); return; } if (open(s, 1 - s.giver)) s.giver = 1 - s.giver; s.phase = 'hint'; s.clue = null; s.i++; }
export default {
  options: { turns: { label: 'Funksprüche', values: [[9, '9, gemütlich'], [7, '7'], [6, '6, knifflig']], def: 7 } },
  create(x) {
    const at = x.shuffle([...Array(N).keys()]), key = [Array(N).fill(0), Array(N).fill(0)], set = (p, a, b, v) => at.slice(a, b).forEach((i) => { key[p][i] = v; });
    set(0, 0, 7, 1); set(1, 4, 11, 1); set(0, 11, 13, 2); set(1, 12, 14, 2); // Bomben: eine gemeinsame, je eine eigene
    return { w: x.fresh('code', WORDS.length, N), key, found: Array(N).fill(false), miss: [Array(N).fill(false), Array(N).fill(false)], giver: x.starter, phase: 'hint', clue: null, picks: [], left: x.opt.turns, i: 0, log: [], how: null, last: null, over: false, deadline: 0 };
  },
  action(s, p, a, x) {
    if (s.phase === 'hint') {
      if (p !== s.giver || a.t !== 'clue' || a.i !== s.i || typeof a.w !== 'string' || !isInt(a.n, 1, 7)) return false; const w = a.w.trim().slice(0, SEND); if (problem(s.w.map((k) => WORDS[k]), s.found, w)) return false;
      s.clue = { w, n: a.n }; s.log.push({ p, w, n: a.n }); s.phase = 'guess'; s.last = null; return;
    }
    if (s.phase !== 'guess' || p === s.giver || a.i !== s.i) return false;
    if (a.t === 'stop') { if (!s.picks.length) return false; s.last = null; pass(s, x); return; }
    if (a.t !== 'pick' || !isInt(a.k, 0, N - 1) || s.found[a.k] || s.miss[p][a.k]) return false;
    const k = s.key[s.giver][a.k]; s.last = { k: a.k, v: k, p }; s.picks.push(a.k);
    if (k === 2) { end(s, x, 'bombe'); return; }
    if (k === 0) { s.miss[p][a.k] = true; pass(s, x); return; }
    s.found[a.k] = true; if (s.found.filter(Boolean).length === ALL) { end(s, x, 'sieg'); s.left--; } else if (!open(s, s.giver)) pass(s, x);
  },
  timeout(s) { s.over = true; },
  result(s) {
    if (!s.over) return null; const n = s.found.filter(Boolean).length, win = s.how === 'sieg', rows = [['Gefunden', `${n} von ${ALL}`], ['Funksprüche übrig', String(s.left)]];
    return { co: true, good: win, winner: -1, title: win ? 'Mission erfüllt!' : s.how === 'bombe' ? 'Bumm! Das war die Bombe' : 'Funkstille', head: win ? ['Mission', 'erfüllt!'] : s.how === 'bombe' ? ['Bumm!'] : ['Funkstille'], text: win ? (s.left > 1 ? 'Ihr versteht euch ohne viele Worte.' : 'Das war auf den letzten Drücker!') : n > 8 ? 'So knapp! Gleich nochmal?' : 'Die Verbindung war wohl etwas verrauscht.', best: win ? [s.left, s.left] : null, rows };
  },
  view: (s, p) => ({ words: s.w.map((k) => WORDS[k]), key: s.key[p], other: s.phase === 'end' ? s.key[1 - p] : null, found: s.found, miss: s.miss, giver: s.giver, phase: s.phase, clue: s.clue, picks: s.picks, left: s.left, i: s.i, open: s.key[p].filter((k, i) => k === 1 && !s.found[i]).length, n: s.found.filter(Boolean).length, last: s.last, how: s.how, log: s.log.slice(-4), turn: s.phase === 'end' ? null : s.phase === 'hint' ? s.giver : 1 - s.giver }),
};
