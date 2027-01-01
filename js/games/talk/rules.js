// Redestoff: Gesprächskarten. Es gibt nichts zu gewinnen, Herzen merken sich die schönsten Fragen.
import { isInt } from '../util.js';
import { DECKS, MOODS } from './cards.js';
const draw = (s, x) => { const m = s.mood === 'mix' ? Object.keys(MOODS)[x.int(5)] : s.mood; s.m = m; s.c = x.fresh('talk-' + m, DECKS[m].length, 1)[0]; s.love = [false, false]; s.skip = [false, false]; };
const keep = (s) => { if (s.love[0] || s.love[1]) s.liked.push([DECKS[s.m][s.c], s.love[0] && s.love[1]]); };
export default {
  options: { mood: { label: 'Stimmung', values: [['mix', 'Bunt gemischt'], ...Object.entries(MOODS)], def: 'mix' }, cards: { label: 'Karten', values: [[6, '6'], [12, '12'], [24, '24']], def: 12 } },
  create(x) { const s = { mood: x.opt.mood, total: x.opt.cards, i: 0, first: x.starter, liked: [], over: false, deadline: 0 }; draw(s, x); return s; },
  action(s, p, a, x) {
    if (s.over || !isInt(a.n, s.i, s.i)) return false;
    if (a.t === 'love') s.love[p] = !s.love[p];
    else if (a.t === 'swap') draw(s, x);
    else if (a.t === 'next') { keep(s); if (s.i === s.total - 1) s.over = true; else { s.i++; draw(s, x); } }
    else if (a.t === 'end') { keep(s); s.over = true; } else return false;
  },
  timeout() {},
  result(s) { if (!s.over) return null; const both = s.liked.filter((l) => l[1]); return { co: true, winner: -1, title: 'Schön war’s', head: ['Schön', 'war’s'], text: both.length ? 'Diese Fragen mochtet ihr beide:' : s.liked.length ? 'Diese Fragen haben euch gefallen:' : 'Gute Gespräche brauchen keine Punkte.', rows: (both.length ? both : s.liked).slice(-4).map(([q]) => ['♥', q]) }; },
  view: (s, p) => ({ i: s.i, total: s.total, mood: s.m, q: DECKS[s.m][s.c], starts: (s.first + s.i) % 2, love: s.love }),
};
