// Memory mit 15 Paaren (ungerade, daher nie unentschieden).
import { byPoints, isInt } from '../util.js';
export const FACES = ['🦊', '🐙', '🌵', '🍕', '🚲', '🎈', '🍓', '🦉', '⛵', '🍩', '🌻', '🎸', '🐢', '🚀', '🍄', '🐳', '🥑', '🎁', '🦋', '🍦', '🍉', '🐝', '🧦', '🪁'];
const pts = (s) => [0, 1].map((p) => s.own.filter((x) => x === p).length / 2);
export default {
  create(x) {
    const faces = x.shuffle(FACES.map((_, i) => i)).slice(0, 15);
    return { deck: x.shuffle([...faces, ...faces]), own: Array(30).fill(-1), open: [], turn: x.starter, deadline: 0 };
  },
  action(s, p, a, x) {
    if (p !== s.turn || s.open.length > 1 || !isInt(a.i, 0, 29) || s.own[a.i] !== -1 || s.open.includes(a.i)) return false;
    s.open.push(a.i);
    if (s.open.length < 2) return;
    const [i, j] = s.open;
    if (s.deck[i] === s.deck[j]) { s.own[i] = s.own[j] = p; s.open = []; } else s.deadline = x.now + 1500;
  },
  timeout(s) { s.open = []; s.turn = 1 - s.turn; },
  result: (s) => s.own.includes(-1) ? null : byPoints(pts(s), 'Alle Paare gefunden'),
  view: (s) => ({ cards: s.deck.map((f, i) => (s.own[i] !== -1 || s.open.includes(i) ? f : -1)), own: s.own, open: s.open, turn: s.own.includes(-1) ? s.turn : null, busy: s.open.length > 1, points: pts(s) }),
};
