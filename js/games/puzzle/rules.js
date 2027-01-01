// Puzzle: Das Bild ist in Teile zerschnitten und durcheinander. Zwei Teile antippen oder ziehen tauscht sie.
// Was richtig liegt, rastet ein. Beide puzzeln gleichzeitig am selben Bild.
import { isInt } from '../util.js';
export const COLS = { 24: 4, 54: 6, 96: 8 };
export default {
  options: { size: { label: 'Teile', values: [[24, '24'], [54, '54'], [96, '96, knifflig']], def: 54 }, pic: { label: 'Bild', values: [['zufall', 'Überraschung'], ['meer', 'Am Meer'], ['stadt', 'Nachts'], ['berge', 'Berge'], ['weltall', 'Weltall'], ['garten', 'Garten']], def: 'zufall' } },
  create(x) {
    const n = x.opt.size, pics = ['meer', 'stadt', 'berge', 'weltall', 'garten'], at = x.shuffle([...Array(n).keys()]);
    for (let i = 0; i < n; i++) if (at[i] === i) { const j = (i + 1) % n; [at[i], at[j]] = [at[j], at[i]]; } // am Anfang liegt nichts richtig
    return { n, pic: x.opt.pic === 'zufall' ? pics[x.fresh('puzzle', pics.length, 1)[0]] : x.opt.pic, at, ms: 0, t: x.now, moves: [0, 0], fit: [0, 0], last: null, k: 0, over: false, deadline: 0 };
  },
  action(s, p, a, x) {
    const { at } = s; if (s.end || a.t !== 'swap' || !isInt(a.a, 0, s.n - 1) || !isInt(a.b, 0, s.n - 1) || a.a === a.b || at[a.a] === a.a || at[a.b] === a.b) return false;
    [at[a.a], at[a.b]] = [at[a.b], at[a.a]]; s.moves[p]++; s.k++; const got = [a.a, a.b].filter((i) => at[i] === i); s.fit[p] += got.length; s.last = { p, a: a.a, b: a.b, got };
    if (at.every((t, i) => t === i)) { s.end = true; s.sec = Math.round(s.ms / 1000); s.deadline = x.now + 3200; }
  },
  tick(s, x) { const d = x.now - s.t; s.t = x.now; if (d < 1500 && !s.end) s.ms += d; return false; }, // zählt nur, wenn beide da sind
  timeout(s) { s.over = true; },
  result(s, t = s.sec) { return s.over ? { co: true, good: true, winner: -1, title: 'Fertig gepuzzelt!', head: ['Fertig', 'gepuzzelt!'], text: `${s.n} Teile in ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} Minuten`, rows: [['Züge zusammen', s.moves[0] + s.moves[1]]] } : null; },
  view: (s) => ({ n: s.n, pic: s.pic, at: s.at, last: s.last, k: s.k, end: !!s.end, fit: s.fit }),
};
