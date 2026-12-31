// Galgenmännchen für zwei: Beide raten gleichzeitig. Entweder denkt ihr euch Wörter füreinander aus oder bekommt dasselbe.
import { byPoints } from '../util.js';
import { TIERS } from '../draw/words.js';
export const LIVES = 8, LETTER = /[a-zäöüß]/i;
export const clean = (w) => String(w).replace(/\s+/g, ' ').trim().slice(0, 24);
export const letters = (w) => [...new Set(w.toUpperCase().replace(/ẞ/g, 'SS').split('').filter((c) => LETTER.test(c)))]; // ß wird beim Großschreiben zu SS
const show = (w) => w.replace(/ß/g, 'ss').toUpperCase();
const WRITE = 60000, GUESS = 120000;
const begin = (s, x) => { Object.assign(s, { got: [[], []], done: [null, null], ok: [false, false], gain: [0, 0], first: -1 }); if (s.own) { s.w = [null, null]; s.phase = 'write'; s.deadline = x.now + WRITE; } else { const w = show(pickWord(s, x)); s.w = [w, w]; start(s, x); } };
const pickWord = (s, x) => { const l = TIERS[1 + (s.i % 2)]; return l[x.fresh('hang' + (s.i % 2), l.length, 1)[0]]; };
const start = (s, x) => { s.phase = 'play'; s.deadline = x.now + GUESS; };
export const wrong = (w, got) => got.filter((c) => !w.includes(c)).length;
const solved = (w, got) => letters(w).every((c) => got.includes(c));
function finish(s, x) {
  for (const p of [0, 1]) { const e = wrong(s.w[p], s.got[p]); if (s.done[p] === 'yes') { s.gain[p] += 100 - e * 8 + (s.first === p ? 20 : 0); s.won[p]++; s.clean[p] = Math.min(s.clean[p], e); } else if (s.own) s.gain[1 - p] += 40; }
  s.pts = s.pts.map((v, p) => v + s.gain[p]); s.phase = 'show'; s.deadline = x.now + 20000;
}
const next = (s, x) => { if (s.i === s.total - 1) { s.over = true; s.deadline = 0; } else { s.i++; begin(s, x); } };
export default {
  options: { mode: { label: 'Wörter', values: [['own', 'Denkt euch welche aus'], ['same', 'Beide dasselbe Wort']], def: 'own' }, rounds: { label: 'Runden', values: [[2, '2'], [4, '4'], [6, '6']], def: 4 } },
  create(x) { const s = { own: x.opt.mode === 'own', i: 0, total: x.opt.rounds, pts: [0, 0], won: [0, 0], clean: [9, 9], over: false }; begin(s, x); return s; },
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (a.t === 'write') { const w = clean(a.w ?? ''); if (s.phase !== 'write' || s.w[1 - p] || letters(w).length < 2 || /[^a-zäöüß '’-]/i.test(w)) return false; s.w[1 - p] = show(w); if (s.w[0] && s.w[1]) start(s, x); return; } // Mein Wort rät der andere
    if (a.t === 'guess') {
      if (s.phase !== 'play' || s.done[p] || typeof a.c !== 'string' || a.c.length !== 1 || !LETTER.test(a.c) || a.c === 'ß' || a.c !== a.c.toUpperCase() || s.got[p].includes(a.c)) return false;
      s.got[p].push(a.c);
      if (solved(s.w[p], s.got[p])) { s.done[p] = 'yes'; if (s.first < 0) s.first = p; } else if (wrong(s.w[p], s.got[p]) >= LIVES) s.done[p] = 'no';
      if (s.done[0] && s.done[1]) finish(s, x); return;
    }
    if (a.t !== 'next' || s.phase !== 'show' || s.ok[p]) return false;
    s.ok[p] = true; if (s.ok[0] && s.ok[1]) next(s, x);
  },
  timeout(s, x) { if (s.phase === 'write') { for (const p of [0, 1]) s.w[p] ||= show(pickWord(s, x)); start(s, x); } else if (s.phase === 'play') finish(s, x); else next(s, x); },
  result: (s) => (s.over ? { ...byPoints(s.pts, `${s.total} Runden gespielt`), best: s.pts, rows: [['Punkte', ...s.pts], ['Erraten', ...s.won], ['Wenigste Fehler', ...s.clean.map((e) => (e > 8 ? '–' : e))]] } : null),
  view(s, p) {
    const o = 1 - p, sh = s.phase === 'show', mask = (q, all) => s.w[q] && (s.phase !== 'write') ? [...s.w[q]].map((c) => (all || !LETTER.test(c) || s.got[q].includes(c) ? c : null)) : null;
    return { phase: s.phase, i: s.i, total: s.total, own: s.own, points: s.pts, ok: s.ok, sentWord: !!s.w[o] && s.phase === 'write', done: s.done, gain: s.gain, mask: mask(p, sh || s.done[p]), got: s.got[p], hits: s.phase === 'write' ? [] : s.got[p].filter((c) => s.w[p].includes(c)), miss: s.phase === 'write' ? [0, 0] : [0, 1].map((q) => wrong(s.w[q], s.got[q])), theirs: s.own && s.phase !== 'write' ? mask(o, true) : null, theirGot: s.own ? s.got[o] : null, step: s.got[p].length };
  },
};
