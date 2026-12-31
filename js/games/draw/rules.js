// Zeichnen & Raten: abwechselnd zeichnen. Schnelles Raten bringt mehr Punkte.
// Die Striche laufen direkt zwischen den Handys und stehen nicht im Spielstand.
import { byPoints, distance, isInt, norm } from '../util.js';
import { DRAW_WORDS, EASY_COUNT } from './words.js';
const POOLS = { easy: [0, EASY_COUNT], mix: [0, DRAW_WORDS.length], hard: [EASY_COUNT, DRAW_WORDS.length] };
const begin = (s, x) => { const [a, b] = POOLS[s.level]; return Object.assign(s, { phase: 'pick', drawer: (s.first + s.i) % 2, options: x.fresh('draw' + s.level, b - a, 3).map((k) => a + k), word: null, tries: [], hint: 0, gain: 0, ok: [false, false], deadline: 0 }); };
function show(s, x) { s.phase = 'show'; s.ok = [false, false]; if (s.gain) { const p = 1 - s.drawer, t = Math.round((s.time - (s.deadline - x.now)) / 100) / 10; s.hits[p]++; s.fast[p] = Math.min(s.fast[p], t); } s.log.push({ word: s.word, drawer: s.drawer, gain: s.gain }); s.deadline = 0; }
export default {
  options: {
    rounds: { label: 'Bilder', values: [[4, 'Je 2 Bilder'], [6, 'Je 3 Bilder'], [10, 'Je 5 Bilder']], def: 6 },
    time: { label: 'Zeit', values: [[60, '60 Sek.'], [90, '90 Sek.'], [150, '150 Sek.']], def: 90 },
    level: { label: 'Wörter', values: [['easy', 'Leicht'], ['mix', 'Gemischt'], ['hard', 'Knifflig']], def: 'mix' },
  },
  create: (x) => begin({ first: x.starter, total: x.opt.rounds, time: x.opt.time * 1000, level: x.opt.level, i: 0, pts: [0, 0], hits: [0, 0], fast: [999, 999], log: [], over: false }, x),
  action(s, p, a, x) {
    if (a.t === 'pick') {
      if (s.phase !== 'pick' || p !== s.drawer) return false;
      if (typeof a.own === 'string') { const w = a.own.trim().slice(0, 24); if (norm(w).length < 2) return false; s.word = w; } else if (isInt(a.o, 0, 2)) s.word = DRAW_WORDS[s.options[a.o]]; else return false;
      s.order = x.shuffle([...s.word].map((_, i) => i).filter((i) => s.word[i] !== ' '));
      s.phase = 'draw'; s.deadline = x.now + s.time;
    } else if (a.t === 'guess') {
      if (s.phase !== 'draw' || p === s.drawer || typeof a.w !== 'string') return false;
      const text = a.w.trim().slice(0, 30), g = norm(text), w = norm(s.word);
      if (!g) return false;
      const hit = g === w;
      s.tries = [...s.tries, { text, hit, near: !hit && w.length > 3 && distance(g, w) <= (w.length > 7 ? 2 : 1) }].slice(-20);
      if (hit) { const q = Math.max(0, s.deadline - x.now) / s.time; s.gain = 50 + Math.round(q * 100); s.pts[p] += s.gain; s.pts[s.drawer] += 25; show(s, x); }
    } else if (a.t === 'giveup') {
      if (s.phase !== 'draw' || p === s.drawer) return false;
      show(s, x);
    } else if (a.t === 'next') {
      if (s.phase !== 'show' || s.ok[p]) return false;
      s.ok[p] = true;
      if (s.ok[0] && s.ok[1]) { if (s.i === s.total - 1) s.over = true; else { s.i++; begin(s, x); } }
    } else return false;
  },
  tick(s, x) {
    if (s.phase !== 'draw') return false;
    const q = (s.deadline - x.now) / s.time, max = Math.floor(s.order.length / 3), n = Math.min(max, q < 0.2 ? 3 : q < 0.35 ? 2 : q < 0.55 ? 1 : 0);
    if (n <= s.hint) return false;
    s.hint = n;
    return true;
  },
  timeout: show,
  result: (s) => (s.over ? { ...byPoints(s.pts, 'Alle Bilder gezeichnet'), best: s.pts, feats: [0, 1].map((p) => [s.fast[p] <= 15 && 'blick', s.hits[p] === s.total / 2 && 'kenner'].filter(Boolean)), rows: [['Punkte', ...s.pts], ['Erraten', ...s.hits], ['Schnellstes', ...s.fast.map((t) => (t > 900 ? '–' : `${String(t).replace('.', ',')} s`))]] } : null),
  view(s, p) {
    const mine = p === s.drawer, open = s.phase === 'show', shown = s.word && new Set(s.order.slice(0, s.hint));
    return {
      i: s.i, total: s.total, time: s.time, phase: s.phase, drawer: s.drawer, points: s.pts, tries: s.tries, gain: s.gain, ok: s.ok, log: s.log, over: s.over,
      options: mine && s.phase === 'pick' ? s.options.map((k) => DRAW_WORDS[k]) : null,
      word: s.word && (mine || open) ? s.word : null,
      mask: s.word ? [...s.word].map((c, i) => (c === ' ' ? ' ' : shown.has(i) ? c : null)) : null,
    };
  },
};
