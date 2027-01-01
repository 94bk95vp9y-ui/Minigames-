// Fernweh: Ein Ort ist gesucht, beide tippen auf die Karte. Je näher dran, desto mehr Punkte. Der letzte Ort zählt doppelt.
import { byPoints } from '../util.js';
import { MAPS, toEarth, km } from './geo.js';
import { PLACES } from './places.js';
export const TIME = 30000, RUSH = 10000, SHOW = 11000, FULL = 95;
const SETS = { mix: ['eu', 'de', 'wo', 'eu', 'as', 'na', 'de', 'af', 'eu', 'wo', 'sa', 'de'], de: ['de'], eu: ['eu'], welt: ['wo', 'as', 'na', 'wo', 'af', 'sa'] };
export const place = ([k, i]) => PLACES[k][i];
// Punkte für einen Tipp: 100 für genau getroffen (mit etwas Nachsicht für dicke Finger), dann immer weniger.
export const points = (k, d) => Math.round(100 * Math.exp(-Math.max(0, d - MAPS[k].tol) / MAPS[k].far));
export const gap = (k, pin, pl) => Math.max(0, km(toEarth(k, ...pin), [pl[2], pl[3]]) - (pl[6] || 0));
const aim = (s, x) => Object.assign(s, { phase: 'aim', pin: [null, null], done: [false, false], ok: [false, false], deadline: x.now + TIME });
function show(s, x) {
  const k = s.list[s.i][0], pl = place(s.list[s.i]), last = s.i === s.list.length - 1;
  s.d = s.pin.map((q) => q && Math.round(gap(k, q, pl))); const pts = s.d.map((d) => (d === null ? 0 : points(k, d))); s.gain = pts.map((g) => g * (last ? 2 : 1));
  for (const p of [0, 1]) { s.pts[p] += s.gain[p]; if (pts[p] >= FULL) s.full[p]++; if (pts[p] > pts[1 - p]) s.won[p]++; s.top[p] = Math.max(s.top[p], pts[p]); }
  s.phase = 'show'; s.deadline = x.now + SHOW;
}
function next(s, x) { if (s.i === s.list.length - 1) { s.over = true; s.deadline = 0; } else { s.i++; aim(s, x); } }
export default {
  options: {
    maps: { label: 'Karte', values: [['mix', 'Bunt gemischt'], ['de', 'Deutschland'], ['eu', 'Europa'], ['welt', 'Ganze Welt']], def: 'mix' },
    rounds: { label: 'Orte', values: [[5, '5'], [8, '8'], [12, '12']], def: 8 },
  },
  create(x) {
    const set = SETS[x.opt.maps], n = x.opt.rounds, from = x.int(set.length), used = new Set(), list = [];
    for (let i = 0; i < n; i++) { // derselbe Ort steht manchmal auf zwei Karten: nie beide in einer Partie
      const k = set[(i + from) % set.length], all = PLACES[k], [j] = x.fresh('map:' + k, all.length, 1, all.map((_, q) => q).filter((q) => !used.has(all[q][1])));
      used.add(all[j][1]); list.push([k, j]);
    }
    return aim({ list, i: 0, pts: [0, 0], won: [0, 0], full: [0, 0], top: [0, 0], gain: null, d: null, over: false }, x);
  },
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (a.t === 'next') { if (s.phase !== 'show' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) next(s, x); return; }
    if (s.phase !== 'aim' || s.done[p]) return false;
    if (a.t === 'pin') { const m = MAPS[s.list[s.i][0]]; if (![a.x, a.y].every(Number.isFinite) || a.x < 0 || a.y < 0 || a.x > m.w || a.y > m.h) return false; s.pin[p] = [Math.round(a.x), Math.round(a.y)]; if (!a.go) return; }
    else if (a.t !== 'done' || !s.pin[p]) return false;
    s.done[p] = true; if (s.done[0] && s.done[1]) show(s, x); else s.deadline = Math.min(s.deadline, x.now + RUSH); // der andere hat dann noch zehn Sekunden
  },
  timeout(s, x) { if (s.phase === 'aim') show(s, x); else next(s, x); },
  result: (s) => (s.over ? { ...byPoints(s.pts, `${s.list.length} Orte gesucht`), best: s.top, rows: [['Punkte', ...s.pts], ['Näher dran', ...s.won], ['Volltreffer', ...s.full]] } : null),
  view(s, p) {
    const sh = s.phase === 'show', [k] = s.list[s.i], pl = place(s.list[s.i]);
    return { phase: s.phase, i: s.i, total: s.list.length, k, e: pl[0], q: pl[1], last: s.i === s.list.length - 1, points: s.pts, pin: sh ? s.pin : [0, 1].map((q) => (q === p ? s.pin[q] : null)), set: s.pin.map(Boolean), done: s.done, ok: s.ok, at: sh ? [pl[2], pl[3]] : null, info: sh ? pl[5] : null, area: sh ? pl[6] || 0 : 0, d: sh ? s.d : null, gain: sh ? s.gain : null };
  },
};
