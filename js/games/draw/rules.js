// Zeichnen & Raten: abwechselnd zeichnen, je dreimal. Schnelles Raten bringt mehr Punkte.
// Die Striche laufen direkt zwischen den Handys und stehen nicht im Spielstand.
import { byPoints, distance, isInt, norm } from '../util.js';
import { DRAW_WORDS } from './words.js';
export const TURNS = 6, TIME = 90000;
const begin = (s, x) => Object.assign(s, { phase: 'pick', drawer: (s.first + s.i) % 2, options: x.fresh('draw', DRAW_WORDS.length, 3), word: null, tries: [], hint: 0, gain: 0, ok: [false, false], deadline: 0 });
const show = (s) => { s.phase = 'show'; s.deadline = 0; s.ok = [false, false]; };
export default {
  create: (x) => begin({ first: x.starter, i: 0, pts: [0, 0], over: false }, x),
  action(s, p, a, x) {
    if (a.t === 'pick') {
      if (s.phase !== 'pick' || p !== s.drawer || !isInt(a.o, 0, 2)) return false;
      s.word = DRAW_WORDS[s.options[a.o]];
      s.order = x.shuffle([...s.word].map((_, i) => i));
      s.phase = 'draw'; s.deadline = x.now + TIME;
    } else if (a.t === 'guess') {
      if (s.phase !== 'draw' || p === s.drawer || typeof a.w !== 'string') return false;
      const text = a.w.trim().slice(0, 30), g = norm(text), w = norm(s.word);
      if (!g) return false;
      const hit = g === w;
      s.tries = [...s.tries, { text, hit, near: !hit && w.length > 3 && distance(g, w) === 1 }].slice(-20);
      if (hit) { s.gain = 50 + Math.round((Math.max(0, s.deadline - x.now) / TIME) * 100); s.pts[p] += s.gain; show(s); }
    } else if (a.t === 'giveup') {
      if (s.phase !== 'draw' || p === s.drawer) return false;
      show(s);
    } else if (a.t === 'next') {
      if (s.phase !== 'show' || s.ok[p]) return false;
      s.ok[p] = true;
      if (s.ok[0] && s.ok[1]) { if (s.i === TURNS - 1) s.over = true; else { s.i++; begin(s, x); } }
    } else return false;
  },
  tick(s, x) {
    if (s.phase !== 'draw') return false;
    const left = s.deadline - x.now, max = Math.floor(s.word.length / 3), n = Math.min(max, left < 20000 ? 2 : left < 45000 ? 1 : 0);
    if (n <= s.hint) return false;
    s.hint = n;
    return true;
  },
  timeout: show,
  result: (s) => s.over ? byPoints(s.pts, 'Alle Bilder gezeichnet') : null,
  view(s, p) {
    const mine = p === s.drawer, open = s.phase === 'show';
    const shown = s.word && new Set(s.order.slice(0, s.hint));
    return {
      i: s.i, phase: s.phase, drawer: s.drawer, points: s.pts, tries: s.tries, gain: s.gain, ok: s.ok,
      options: mine && s.phase === 'pick' ? s.options.map((k) => DRAW_WORDS[k]) : null,
      word: s.word && (mine || open) ? s.word : null,
      mask: s.word ? [...s.word].map((c, i) => (shown.has(i) ? c : null)) : null,
    };
  },
};
