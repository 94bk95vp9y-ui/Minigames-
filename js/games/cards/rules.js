// Letzte Karte: Farbe oder Zahl bedienen, Aktionskarten, wer leer ist gewinnt.
// Karte: { c: 0-3 (Farbe) oder 4 (Joker), v: '0'-'9' | 'skip' | '+2' | 'wild' | '+4' }
import { isInt } from '../util.js';
const deck = () => {
  const d = [];
  for (let c = 0; c < 4; c++) {
    d.push({ c, v: '0' });
    for (let k = 0; k < 2; k++) for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'skip', '+2']) d.push({ c, v });
  }
  for (let k = 0; k < 4; k++) d.push({ c: 4, v: 'wild' }, { c: 4, v: '+4' });
  return d;
};
export const fits = (card, top, color) => card.c === 4 || card.c === color || (top.c !== 4 && card.v === top.v);
function draw(s, p, n, x) {
  for (let k = 0; k < n; k++) {
    if (!s.deck.length) { const top = s.pile.pop(); s.deck = x.shuffle(s.pile); s.pile = [top]; }
    if (!s.deck.length) return;
    s.hands[p].push(s.deck.pop());
  }
}
export default {
  create(x) {
    const d = x.shuffle(deck()).map((k, id) => ({ ...k, id }));
    const hands = [d.splice(0, 7), d.splice(0, 7)];
    const first = d.findIndex((k) => k.c < 4 && /^\d$/.test(k.v));
    const [top] = d.splice(first, 1);
    return { deck: d, hands, pile: [top], color: top.c, turn: x.starter, drew: false, open: -1, ev: null, n: 0 };
  },
  action(s, p, a, x) {
    const o = 1 - p, say = (k, extra) => { s.ev = { k, p, n: ++s.n, ...extra }; };
    if (a.t === 'call') { if (s.open !== p) return false; s.open = -1; say('call'); return; }
    if (a.t === 'catch') { if (s.open !== o) return false; s.open = -1; draw(s, o, 2, x); say('catch'); return; }
    if (p !== s.turn) return false;
    if (a.t === 'draw') {
      if (s.drew) return false;
      if (s.open === o) s.open = -1;
      const before = s.hands[p].length;
      draw(s, p, 1, x);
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
      if (!fits(card, s.pile.at(-1), s.color) || (card.c === 4 && !isInt(a.c, 0, 3))) return false;
      if (s.open === o) s.open = -1;
      s.hands[p].splice(i, 1);
      s.pile.push(card);
      s.color = card.c === 4 ? a.c : card.c;
      s.drew = false;
      say('play', { v: card.v });
      if (card.v === '+2') draw(s, o, 2, x);
      if (card.v === '+4') draw(s, o, 4, x);
      if (!['skip', '+2', '+4'].includes(card.v)) s.turn = o;
      s.open = s.hands[p].length === 1 ? p : -1;
    } else return false;
  },
  result: (s) => { const p = s.hands.findIndex((h) => !h.length); return p < 0 ? null : { winner: p, text: 'Alle Karten abgelegt' }; },
  view: (s, p) => ({
    hand: s.hands[p], theirs: s.hands[1 - p].length, top: s.pile.at(-1), color: s.color, drew: s.drew && s.turn === p,
    deck: s.deck.length, open: s.open, ev: s.ev, turn: s.hands.some((h) => !h.length) ? null : s.turn,
  }),
};
