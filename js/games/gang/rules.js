// Viererbande: 16 Wörter, vier Gruppen. Gegeneinander schnappt man sich die Gruppen, zusammen teilt man sich Auswahl und Fehler.
import { byPoints, isInt } from '../util.js';
import { GROUPS } from './groups.js';
import { puzzle } from './make.js';
export const WAIT = [45000, 30000, 25000], LOCK = 4000, TRIES = 4, SHOW = 15000, LAST = 15000; // bis Tipp 1, Tipp 2, Auflösung
const co = (s) => s.mode === 'co';
const where = (s, w) => s.sets.findIndex((q) => q.includes(w));
const open = (s) => s.gs.map((_, i) => i).filter((i) => !s.found.some((f) => f.i === i));
function fresh(s, x) { // neue Uhr bis zum nächsten Tipp
  s.tip = 0; s.hint = null; s.deadline = co(s) ? 0 : x.now + WAIT[0];
}
function start(s, x) {
  const [first] = x.fresh('gang', GROUPS.length, 1, GROUPS.map((_, i) => i).filter((i) => !s.had.includes(i))), q = puzzle(x, first, s.had);
  Object.assign(s, { phase: 'play', gs: q.gs, sets: q.sets, board: x.shuffle(q.sets.flat()), found: [], sel: [], tries: TRIES, lock: [0, 0], miss: null, ask: null, ok: [false, false] }); s.had.push(...q.gs); fresh(s, x);
}
function done(s, x, solved) { s.phase = 'show'; s.hint = null; s.ask = null; if (co(s)) { s.solved += +solved; s.good = solved; } for (const i of open(s)) s.found.push({ i, by: -1 }); s.deadline = x.now + SHOW; }
function last(s, x) { // die letzten vier Wörter stehen fest: Jetzt zählt, was sie verbindet
  const [i] = open(s), g = s.gs[i], near = GROUPS.map((_, k) => k).filter((k) => !s.gs.includes(k) && GROUPS[k].words.some((w) => s.board.includes(w))), rest = GROUPS.map((_, k) => k).filter((k) => !s.gs.includes(k) && !near.includes(k));
  const fits = (k) => s.sets[i].filter((w) => GROUPS[k].words.includes(w)).length < 3; // sonst wären zwei Antworten richtig
  s.phase = 'last'; s.ask = { i, opts: x.shuffle([g, ...[...x.shuffle(near), ...x.shuffle(rest)].filter(fits).slice(0, 3)]), pick: [null, null] }; s.hint = null; s.deadline = x.now + LAST;
}
function found(s, i, by, x) {
  s.found.push({ i, by }); if (by >= 0 && !co(s)) s.pts[by]++; s.sel = []; const n = open(s).length;
  if (co(s)) { s.groups++; if (n === 1) { s.groups++; s.found.push({ i: open(s)[0], by: -2 }); done(s, x, true); } return; }
  if (!n) done(s, x, true); else if (n === 1) last(s, x); else fresh(s, x);
}
const miss = (s, p, w) => { const c = [0, 0, 0, 0]; w.forEach((q) => c[where(s, q)]++); s.bad[p]++; s.miss = { p, w, near: Math.max(...c) === 3, k: (s.k = (s.k || 0) + 1) }; };
export default {
  options: {
    mode: { label: 'Spielart', values: [['duel', 'Gegeneinander'], ['co', 'Zusammen']], def: 'duel', info: { duel: 'Wer eine Gruppe zuerst findet, bekommt sie', co: 'Ihr teilt euch Auswahl und vier Fehler' } },
    puzzles: { label: 'Rätsel', values: [[1, '1'], [3, '3'], [5, '5']], def: 3 },
  },
  create(x) { const s = { mode: x.opt.mode, i: 0, total: x.opt.puzzles, had: [], pts: [0, 0], bad: [0, 0], solved: 0, groups: 0, over: false }; start(s, x); return s; },
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (s.phase === 'show') { if (a.t !== 'next' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) this.timeout(s, x); return; }
    if (s.phase === 'last') {
      if (a.t !== 'name' || s.ask.pick[p] !== null || !isInt(a.v, 0, 3)) return false;
      s.ask.pick[p] = a.v; const { i, opts, pick } = s.ask;
      if (opts[a.v] === s.gs[i]) { s.pts[p]++; s.found.push({ i, by: p }); done(s, x, true); } else { s.bad[p]++; if (pick[1 - p] !== null) done(s, x, false); }
      return;
    }
    const gone = (w) => s.found.some((f) => s.sets[f.i].includes(w));
    if (co(s)) {
      if (a.t === 'tap') {
        if (!isInt(a.v, 0, 15) || gone(s.board[a.v])) return false; const at = s.sel.findIndex((q) => q[0] === a.v);
        if (at >= 0) { s.sel.splice(at, 1); return; } if (s.sel.length >= 4) return false; s.sel.push([a.v, p]); return;
      }
      if (a.t === 'clear') { if (!s.sel.length) return false; s.sel = []; return; }
      if (a.t === 'hint') { if (s.hint !== null || s.tries < 2) return false; s.tries--; s.hint = open(s)[x.int(open(s).length)]; return; }
      if (a.t !== 'try' || s.sel.length !== 4) return false;
      const w = s.sel.map(([i]) => s.board[i]), i = where(s, w[0]);
      if (w.every((q) => where(s, q) === i)) { s.hint = s.hint === i ? null : s.hint; found(s, i, p, x); return; }
      miss(s, p, w); s.sel = []; if (--s.tries < 1) done(s, x, false); return;
    }
    if (a.t !== 'try' || !Array.isArray(a.w) || a.w.length !== 4 || new Set(a.w).size !== 4 || !a.w.every((i) => isInt(i, 0, 15)) || s.lock[p] > x.now + 400) return false;
    const w = a.w.map((i) => s.board[i]); if (w.some(gone)) return false; // der andere war schneller
    const i = where(s, w[0]); if (w.every((q) => where(s, q) === i)) { found(s, i, p, x); return; }
    miss(s, p, w); s.lock[p] = x.now + LOCK;
  },
  timeout(s, x) {
    if (s.phase === 'show') { if (s.i === s.total - 1) { s.over = true; s.deadline = 0; } else { s.i++; start(s, x); } return; }
    if (s.phase === 'last') { done(s, x, false); return; }
    if (s.tip === 0) s.hint = open(s)[x.int(open(s).length)]; // Tipp 1: wie eine Gruppe heißt, Tipp 2: zwei Wörter davon
    if (s.tip === 2) { found(s, s.hint, -1, x); return; }
    s.tip++; s.deadline = x.now + WAIT[s.tip];
  },
  result(s) {
    if (!s.over) return null;
    if (co(s)) return { co: true, good: s.solved * 2 > s.total, winner: -1, title: s.solved === s.total ? 'Alles geknackt!' : s.solved ? `${s.solved} von ${s.total} geknackt` : 'Harte Nuss', head: s.solved === s.total ? ['Alles', 'geknackt!'] : s.solved ? [`${s.solved} von ${s.total}`, 'geknackt'] : ['Harte', 'Nuss'], text: s.solved === s.total ? 'Euch macht keiner was vor' : 'Beim nächsten Mal klappt es', rows: [['Rätsel gelöst', s.solved], ['Gruppen gefunden', `${s.groups} von ${s.total * 4}`]] };
    return { ...byPoints(s.pts, `${s.total * 4} Gruppen waren zu holen`), best: s.pts, rows: [['Gruppen', ...s.pts], ['Danebengelegen', ...s.bad]] };
  },
  view(s, p) {
    const card = ({ i, by }) => ({ i, by, name: GROUPS[s.gs[i]].name, w: s.sets[i] }), two = s.tip === 2 && s.hint !== null ? s.sets[s.hint].slice(0, 2).map((w) => s.board.indexOf(w)) : [];
    return { phase: s.phase, mode: s.mode, i: s.i, total: s.total, board: s.board, found: s.found.map(card), num: s.found.length * 10 + s.sel.length, sel: s.sel, tries: s.tries, tip: s.tip, hint: s.hint === null ? null : GROUPS[s.gs[s.hint]].name, two, miss: s.miss, points: co(s) ? undefined : s.pts, ok: s.ok, good: s.good,
      ask: s.ask && { w: s.sets[s.ask.i], opts: s.ask.opts.map((g) => GROUPS[g].name), mine: s.ask.pick[p], theirs: s.ask.pick[1 - p] } };
  },
};
