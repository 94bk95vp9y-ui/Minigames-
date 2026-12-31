// Memory mit 15 oder 21 Paaren (ungerade, daher nie unentschieden).
// Modus "wirbel": Nach jedem dritten Fehlversuch tauschen zwei verdeckte Karten den Platz.
import { byPoints, count, isInt } from '../util.js';
import { series } from '../series.js';
export const FACES = ['🦊', '🐙', '🌵', '🍕', '🚲', '🎈', '🍓', '🦉', '⛵', '🍩', '🌻', '🎸', '🐢', '🚀', '🍄', '🐳', '🥑', '🎁', '🦋', '🍦', '🍉', '🐝', '🧦', '🪁', '🦖', '🍒', '🎲', '🐧'];
const pts = (s) => [0, 1].map((p) => count(s.own, p) / 2);
const base = {
  options: {
    size: { label: 'Karten', values: [[30, '30 Karten'], [42, '42 Karten']], def: 30 },
    mode: { label: 'Modus', values: [['classic', 'Klassisch'], ['wirbel', 'Wirbelwind']], def: 'classic' },
  },
  create(x) {
    const faces = x.shuffle(FACES.map((_, i) => i)).slice(0, x.opt.size / 2);
    return { deck: x.shuffle([...faces, ...faces]), own: Array(x.opt.size).fill(-1), open: [], turn: x.starter, miss: 0, run: 0, top: [0, 0], swap: null, tries: [0, 0], deadline: 0, wirbel: x.opt.mode === 'wirbel' };
  },
  action(s, p, a, x) {
    if (p !== s.turn || s.open.length > 1 || !isInt(a.i, 0, s.deck.length - 1) || s.own[a.i] !== -1 || s.open.includes(a.i)) return false;
    s.open.push(a.i); s.swap = null;
    if (s.open.length < 2) return;
    const [i, j] = s.open;
    s.tries[p]++;
    if (s.deck[i] === s.deck[j]) { s.own[i] = s.own[j] = p; s.open = []; s.run++; s.top[p] = Math.max(s.top[p], s.run); } else s.deadline = x.now + 1500;
  },
  timeout(s, x) {
    s.open = []; s.turn = 1 - s.turn; s.run = 0; s.miss++;
    const free = s.own.map((o, i) => (o < 0 ? i : -1)).filter((i) => i >= 0);
    if (s.wirbel && s.miss % 3 === 0 && free.length > 3) { const [a, b] = x.shuffle(free); [s.deck[a], s.deck[b]] = [s.deck[b], s.deck[a]]; s.swap = [a, b]; }
  },
  result(s) {
    if (s.own.includes(-1)) return null;
    const q = pts(s);
    return { ...byPoints(q, 'Alle Paare gefunden'), best: s.top, feats: [0, 1].map((p) => [s.top[p] >= 4 && 'serie', s.tries[p] && q[p] / s.tries[p] >= 0.5 && q[p] >= 6 && 'elefant'].filter(Boolean)), rows: [['Paare', ...q], ['Längste Serie', ...s.top], ['Versuche', ...s.tries]] };
  },
  view: (s) => ({ cards: s.deck.map((f, i) => (s.own[i] !== -1 || s.open.includes(i) ? f : -1)), own: s.own, open: s.open, run: s.run, swap: s.swap, miss: s.miss, wirbel: s.wirbel, turn: s.own.includes(-1) ? s.turn : null, busy: s.open.length > 1, points: pts(s) }),
};
export default series(base);
