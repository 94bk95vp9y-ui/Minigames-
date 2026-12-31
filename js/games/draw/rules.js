// Zeichnen & Raten: abwechselnd zeichnen. Schnelles Raten bringt mehr Punkte.
// Die Striche laufen direkt zwischen den Handys und stehen nicht im Spielstand.
import { byPoints, distance, isInt, norm } from '../util.js';
import { DRAW_WORDS, TIERS, START, tierOf } from './words.js';
export const WORTH = [1, 1.5, 2], PICK = 25000; // Knifflige Wörter bringen mehr Punkte
const OFFER = { easy: [0, 0, 1], mix: [0, 1, 2], hard: [1, 2, 2] };
// pic ist für jedes Bild einmalig: Daran erkennen beide Handys, welche Striche dazugehören.
const begin = (s, x) => {
  const deal = OFFER[s.level], got = [0, 1, 2].map((t) => { const n = deal.filter((d) => d === t).length; return n ? x.fresh('draw' + t, TIERS[t].length, n) : []; });
  return Object.assign(s, { phase: 'pick', pic: x.int(1e9) + 1, drawer: (s.first + s.i) % 2, options: deal.map((t) => START[t] + got[t].pop()), word: null, tier: 1, tries: [], hint: 0, gain: 0, ok: [false, false], deadline: x.now + PICK });
};
const start = (s, x, w, tier) => { s.word = w; s.tier = tier; s.order = x.shuffle([...w].map((_, i) => i).filter((i) => /[a-zäöüß]/i.test(w[i]))); s.phase = 'draw'; s.deadline = x.now + s.time; };
function show(s, x) { s.phase = 'show'; s.ok = [false, false]; if (s.gain) { const p = 1 - s.drawer, t = Math.round((s.time - (s.deadline - x.now)) / 100) / 10; s.hits[p]++; s.fast[p] = Math.min(s.fast[p], t); } s.log.push({ word: s.word, drawer: s.drawer, gain: s.gain }); s.deadline = 0; }
export default {
  options: {
    rounds: { label: 'Runden (jeder zeichnet einmal)', values: [[2, '2'], [3, '3'], [5, '5'], [8, '8']], def: 3 },
    time: { label: 'Zeit', values: [[50, '50 Sek.'], [80, '80 Sek.'], [120, '120 Sek.']], def: 80 },
    level: { label: 'Wörter', values: [['easy', 'Leicht'], ['mix', 'Gemischt'], ['hard', 'Knifflig']], def: 'mix' },
  },
  create: (x) => begin({ first: x.starter, total: x.opt.rounds * 2, time: x.opt.time * 1000, level: x.opt.level, i: 0, pts: [0, 0], hits: [0, 0], fast: [999, 999], log: [], over: false }, x),
  action(s, p, a, x) {
    if (a.t === 'pick') {
      if (s.phase !== 'pick' || p !== s.drawer) return false;
      if (typeof a.own === 'string') { const w = a.own.trim().slice(0, 24); if (norm(w).length < 2) return false; start(s, x, w, 1); } else if (isInt(a.o, 0, 2)) start(s, x, DRAW_WORDS[s.options[a.o]], tierOf(s.options[a.o])); else return false;
    } else if (a.t === 'guess') {
      if (s.phase !== 'draw' || p === s.drawer || typeof a.w !== 'string') return false;
      const text = a.w.trim().slice(0, 30), g = norm(text), w = norm(s.word);
      if (!g) return false;
      const hit = g === w;
      s.tries = [...s.tries, { text, hit, near: !hit && w.length > 3 && distance(g, w) <= (w.length > 7 ? 2 : 1) }].slice(-20);
      if (hit) { const q = Math.max(0, s.deadline - x.now) / s.time; s.gain = Math.round((50 + q * 100) * WORTH[s.tier]); s.pts[p] += s.gain; s.share = Math.round(s.gain / 2); s.pts[s.drawer] += s.share; show(s, x); }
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
  // Wer zu lange überlegt, bekommt das mittlere Wort. Nach der Auflösung geht es von allein weiter.
  timeout(s, x) { if (s.phase === 'pick') start(s, x, DRAW_WORDS[s.options[1]], tierOf(s.options[1])); else show(s, x); },
  result: (s) => (s.over ? { ...byPoints(s.pts, 'Alle Bilder gezeichnet'), best: s.pts, rows: [['Punkte', ...s.pts], ['Erraten', ...s.hits], ['Schnellstes', ...s.fast.map((t) => (t > 900 ? '–' : `${String(t).replace('.', ',')} s`))]] } : null),
  view(s, p) {
    const mine = p === s.drawer, open = s.phase === 'show', shown = s.word && new Set(s.order.slice(0, s.hint));
    return {
      i: s.i, total: s.total, pic: s.pic, tier: s.tier, share: s.gain ? s.share : 0, time: s.time, phase: s.phase, drawer: s.drawer, points: s.pts, tries: s.tries, gain: s.gain, ok: s.ok, log: s.log, over: s.over,
      options: mine && s.phase === 'pick' ? s.options.map((k) => ({ w: DRAW_WORDS[k], t: tierOf(k) })) : null,
      word: s.word && (mine || open) ? s.word : null,
      mask: s.word ? [...s.word].map((c, i) => (!/[a-zäöüß]/i.test(c) ? c : shown.has(i) ? c : null)) : null,
    };
  },
};
