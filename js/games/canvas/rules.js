// Leinwand: zusammen auf einem Blatt malen. Die Striche laufen direkt zwischen den Handys, wie beim Zeichnen & Raten.
import { THEMES } from './themes.js';
export default {
  create: (x) => ({ pic: x.int(1e9) + 1, theme: x.fresh('theme', THEMES.length, 1)[0], ok: [false, false], over: false, deadline: 0 }),
  action(s, p, a, x) {
    if (a.t === 'ok') { s.ok[p] = !s.ok[p]; s.over = s.ok[0] && s.ok[1]; } else if (a.t === 'theme') s.theme = x.fresh('theme', THEMES.length, 1)[0]; else return false;
  },
  timeout() {},
  result: (s) => (s.over ? { co: true, good: true, winner: -1, title: 'Euer Kunstwerk', head: ['Euer', 'Kunstwerk'], text: THEMES[s.theme] } : null),
  view: (s) => ({ pic: s.pic, theme: s.theme, ok: s.ok }),
};
