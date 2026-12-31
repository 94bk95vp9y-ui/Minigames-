// Letzte Karte: Farbe oder Zeichen bedienen, Aktionskarten, wer leer ist gewinnt den Durchgang
// und kassiert die Punkte auf der Hand des anderen.
// Karte: { c: 0-3 (Farbe) oder 4 (Joker), v: '0'-'9' | 'skip' | '+2' | 'wild' | '+4' }
// Regeln "wild": Plus-Karten lassen sich kontern, eine 7 tauscht die Hände.
import { isInt } from '../util.js';
import { series } from '../series.js';
const deck = () => {
  const d = [];
  for (let c = 0; c < 4; c++) { d.push({ c, v: '0' }); for (let k = 0; k < 2; k++) for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'skip', '+2']) d.push({ c, v }); }
  for (let k = 0; k < 4; k++) d.push({ c: 4, v: 'wild' }, { c: 4, v: '+4' });
  return d;
};
export const value = (k) => (k.c === 4 ? 50 : /^\d$/.test(k.v) ? +k.v : 20);
export const fits = (card, top, color, stack = 0) => (stack ? card.v === '+4' || (card.v === '+2' && top.v === '+2') : card.c === 4 || card.c === color || (top.c !== 4 && card.v === top.v));
function draw(s, p, n, x) {
  for (let k = 0; k < n; k++) {
    if (!s.deck.length) { const top = s.pile.pop(); s.deck = x.shuffle(s.pile); s.pile = [top]; }
    if (!s.deck.length) return;
    s.hands[p].push(s.deck.pop());
  }
}
const base = {
  options: { rules: { label: 'Regeln', values: [['classic', 'Klassisch'], ['wild', 'Wilde Hausregeln']], def: 'classic' } },
  create(x) {
    const d = x.shuffle(deck()).map((k, id) => ({ ...k, id })), hands = [d.splice(0, 7), d.splice(0, 7)];
    const [top] = d.splice(d.findIndex((k) => k.c < 4 && /^\d$/.test(k.v)), 1);
    return { deck: d, hands, pile: [top], color: top.c, turn: x.starter, drew: false, open: -1, ev: null, n: 0, stack: 0, wild: x.opt.rules === 'wild', caught: [0, 0], most: [7, 7], plus: [0, 0] };
  },
  action(s, p, a, x) {
    const o = 1 - p, say = (k, extra) => { s.ev = { k, p, n: ++s.n, ...extra }; }, max = () => { s.most = s.most.map((m, i) => Math.max(m, s.hands[i].length)); };
    if (a.t === 'call') { if (s.open !== p) return false; s.open = -1; say('call'); return; }
    if (a.t === 'catch') { if (s.open !== o) return false; s.open = -1; s.caught[p]++; draw(s, o, 2, x); max(); say('catch'); return; }
    if (p !== s.turn) return false;
    if (a.t === 'draw') {
      if (s.drew) return false;
      if (s.open === o) s.open = -1;
      if (s.stack) { const n = s.stack; draw(s, p, n, x); s.stack = 0; s.turn = o; max(); say('stack', { c: n }); return; }
      const before = s.hands[p].length;
      draw(s, p, 1, x); max();
      const card = s.hands[p].at(-1);
      say('draw');
      if (s.hands[p].length > before && fits(card, s.pile.at(-1), s.color)) s.drew = true; else s.turn = o;
    } else if (a.t === 'pass') {
      if (!s.drew) return false;
      s.drew = false; s.turn = o; say('pass');
    } else if (a.t === 'play') {
      const i = s.hands[p].findIndex((k) => k.id === a.id);
      if (i < 0) return false;
      const card = s.hands[p][i];
      if (s.drew && i !== s.hands[p].length - 1) return false;
      if (!fits(card, s.pile.at(-1), s.color, s.stack) || (card.c === 4 && !isInt(a.c, 0, 3))) return false;
      if (s.open === o) s.open = -1;
      s.hands[p].splice(i, 1);
      s.pile.push(card);
      s.color = card.c === 4 ? a.c : card.c;
      s.drew = false;
      const plus = card.v === '+2' ? 2 : card.v === '+4' ? 4 : 0, swap = s.wild && card.v === '7' && s.hands[p].length > 0;
      s.plus[p] += plus;
      if (s.wild && plus && s.hands[p].length) { s.stack += plus; s.turn = o; } else {
        if (plus) draw(s, o, plus + s.stack, x);
        s.stack = 0;
        if (card.v !== 'skip' && !plus) s.turn = o;
      }
      if (swap) s.hands.reverse();
      max();
      say('play', { v: card.v, swap, stack: s.stack });
      s.open = s.hands[p].length === 1 ? p : -1;
    } else return false;
  },
  result(s) {
    const w = s.hands.findIndex((h) => !h.length);
    if (w < 0) return null;
    const sum = s.hands[1 - w].reduce((n, k) => n + value(k), 0), feats = [[], []];
    if (s.most[w] >= 12) feats[w].push('comeback');
    if (sum >= 100) feats[w].push('jackpot');
    for (const p of [0, 1]) if (s.caught[p]) feats[p].push('erwischt');
    return { winner: w, text: `${sum} Punkte von der Hand des anderen`, sum, feats, rows: [['Meiste Karten', ...s.most], ['Strafkarten verteilt', ...s.plus]] };
  },
  view: (s, p) => ({
    hand: s.hands[p], theirs: s.hands[1 - p].length, top: s.pile.at(-1), under: s.pile.slice(-4, -1), color: s.color, drew: s.drew && s.turn === p, stack: s.stack, wild: s.wild,
    deck: s.deck.length, open: s.open, ev: s.ev, turn: s.hands.some((h) => !h.length) ? null : s.turn,
  }),
};
export default series(base, {
  options: { goal: { label: 'Ziel', values: [[1, '1 Durchgang'], [150, '150 Punkte'], [300, '300 Punkte']], def: 150 } },
  target: (o) => o.goal, gain: (r, o) => { const g = [0, 0]; g[r.winner] = o.goal === 1 ? 1 : Math.max(1, r.sum); return g; },
});
