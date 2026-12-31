// Schach mit allen Regeln: Rochade, en passant, Umwandlung, Patt, Stellungswiederholung, 50 Züge.
import { isInt } from '../util.js';
import { series } from '../series.js';
import { START, legal, apply, inCheck, key, weak } from './engine.js';
const color = (s, p) => p === s.white;
const base = {
  options: { time: { label: 'Bedenkzeit', values: [[0, 'Ohne Uhr'], [3, '3 Minuten'], [5, '5 Minuten'], [10, '10 Minuten']], def: 0 } },
  create: (x) => ({ white: x.starter, pos: START, half: 0, seen: { [key(START)]: 1 }, turn: x.starter, last: null, n: 0, taken: [[], []], offer: -1, end: null, time: x.opt.time, clock: [x.opt.time * 60000, x.opt.time * 60000], deadline: x.opt.time ? x.now + x.opt.time * 60000 : 0, quick: false, lost: [false, false] }),
  action(s, p, a, x) {
    if (s.end) return false;
    const o = 1 - p;
    if (a.t === 'giveup') { s.end = { w: o, text: 'Aufgegeben' }; return; }
    if (a.t === 'draw') { if (s.offer === p) return false; if (s.offer === o) s.end = { w: -1, text: 'Remis vereinbart' }; else s.offer = p; return; }
    if (a.t === 'nodraw') { if (s.offer !== o) return false; s.offer = -1; return; }
    if (a.t !== 'move' || p !== s.turn || !isInt(a.a, 0, 63) || !isInt(a.b, 0, 63)) return false;
    const m = legal(s.pos).find((k) => k.a === a.a && k.b === a.b && (k.pr || null) === (a.pr || null));
    if (!m) return false;
    const piece = s.pos.b[m.a].toLowerCase(), hit = s.pos.b[m.b] !== '.' ? s.pos.b[m.b] : piece === 'p' && m.b === s.pos.e ? (s.pos.w ? 'p' : 'P') : null;
    if (hit) { s.taken[p].push(hit); if (hit.toLowerCase() === 'q') s.lost[o] = true; }
    s.pos = apply(s.pos, m); s.n++;
    s.half = hit || piece === 'p' ? 0 : s.half + 1;
    if (!s.half) s.seen = {};
    const k = key(s.pos); s.seen[k] = (s.seen[k] || 0) + 1;
    if (s.offer === o) s.offer = -1;
    s.last = { ...m, p, hit, castle: piece === 'k' && Math.abs(m.b - m.a) === 2, check: inCheck(s.pos), n: s.n };
    if (s.time) { s.clock[p] = Math.max(0, s.deadline - x.now); s.deadline = x.now + s.clock[o]; }
    s.turn = o;
    if (!legal(s.pos).length) s.end = s.last.check ? { w: p, text: 'Schachmatt' } : { w: -1, text: 'Patt' };
    else if (weak(s.pos.b)) s.end = { w: -1, text: 'Zu wenig Figuren zum Mattsetzen' };
    else if (s.seen[k] >= 3) s.end = { w: -1, text: 'Dreimal dieselbe Stellung' };
    else if (s.half >= 100) s.end = { w: -1, text: '50 Züge ohne Schlagen' };
  },
  timeout(s) { s.clock[s.turn] = 0; s.end = { w: 1 - s.turn, text: 'Zeit abgelaufen' }; },
  result(s) {
    if (!s.end) return null;
    const w = s.end.w, mate = s.end.text === 'Schachmatt', feats = [[], []];
    if (mate) { feats[w].push('matt'); if (s.n <= 40) feats[w].push('blitzmatt'); if (s.lost[w]) feats[w].push('damenlos'); }
    return { winner: w, text: s.end.text, feats, rows: [['Geschlagen', s.taken[0].length, s.taken[1].length], ['Züge', Math.ceil(s.n / 2), Math.floor(s.n / 2)].map((v, i) => (i && s.white === 1 ? [0, Math.floor(s.n / 2), Math.ceil(s.n / 2)][i] : v))] };
  },
  view: (s) => ({ pos: s.pos, white: s.white, last: s.last, n: s.n, taken: s.taken, offer: s.offer, time: s.time, clock: s.clock, check: inCheck(s.pos), end: s.end, turn: s.end ? null : s.turn }),
};
export { color };
export default series(base);
