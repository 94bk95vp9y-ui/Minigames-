// Schiffe versenken auf 10 x 10. Schiffe dürfen sich nicht berühren. Treffer = nochmal.
// Modus "arsenal": Radar, Torpedo und Luftangriff; jedes versenkte Schiff bringt Nachschub.
import { count, isInt, pct } from '../util.js';
import { series } from '../series.js';
export const SIZE = 10, CELLS = SIZE * SIZE;
export const FLEET = [5, 4, 3, 3, 2];
export const NAMES = ['Flugzeugträger', 'Schlachtschiff', 'Kreuzer', 'U-Boot', 'Zerstörer'];
export const WEAPONS = ['radar', 'torpedo', 'luft'];
export const cells = (s) => Array.from({ length: s.l }, (_, i) => (s.r + (s.v ? i : 0)) * SIZE + s.c + (s.v ? 0 : i));
export const inside = (s) => s.r >= 0 && s.c >= 0 && (s.v ? s.r + s.l : s.r + 1) <= SIZE && (s.v ? s.c + 1 : s.c + s.l) <= SIZE;
export const block3 = (at) => { const r0 = Math.floor(at / SIZE), c0 = at % SIZE, o = []; for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) o.push(r * SIZE + c); return o; };
export function around(s) { const own = cells(s); return [...new Set(own.flatMap(block3))].filter((i) => !own.includes(i)); }
export const clash = (a, b) => { const x = new Set([...cells(a), ...around(a)]); return cells(b).some((i) => x.has(i)); };
export const badShips = (fleet) => fleet.map((s, i) => !inside(s) || fleet.some((t, j) => i !== j && clash(s, t)));
export function randomFleet(rng = Math.random) {
  for (;;) {
    const fleet = [];
    for (const l of FLEET) for (let k = 0; k < 80; k++) {
      const s = { l, v: rng() < 0.5, r: Math.floor(rng() * SIZE), c: Math.floor(rng() * SIZE) };
      if (inside(s) && !fleet.some((t) => clash(s, t))) { fleet.push(s); break; }
    }
    if (fleet.length === FLEET.length) return fleet;
  }
}
const sunk = (ship, shots) => cells(ship).every((i) => shots[i] === 2);
const lost = (s, p) => !!s.ships[p] && s.ships[p].every((x) => sunk(x, s.shots[p]));
const base = {
  options: { mode: { label: 'Modus', values: [['classic', 'Klassisch'], ['arsenal', 'Mit Spezialwaffen']], def: 'classic' } },
  create: ({ starter, opt }) => ({ ships: [null, null], shots: [Array(CELLS).fill(0), Array(CELLS).fill(0)], scans: [[], []], fired: [0, 0], hits: [0, 0], arms: opt.mode === 'arsenal' ? [0, 1].map(() => ({ radar: 1, torpedo: 1, luft: 1 })) : null, turn: starter, last: null, n: 0 }),
  action(s, p, a, x) {
    if (a.t === 'place') {
      if (s.ships[p] || !Array.isArray(a.f) || a.f.length !== FLEET.length) return false;
      const f = a.f.map((k) => ({ l: k?.l, v: !!k?.v, r: k?.r, c: k?.c }));
      if (!f.every((k, i) => k.l === FLEET[i] && isInt(k.r, 0, SIZE - 1) && isInt(k.c, 0, SIZE - 1)) || badShips(f).some(Boolean)) return false;
      s.ships[p] = f;
      return;
    }
    const o = 1 - p, k = a.w || 'shot', shots = s.shots[o];
    if (a.t !== 'shoot' || !s.ships[0] || !s.ships[1] || p !== s.turn || !isInt(a.i, 0, CELLS - 1)) return false;
    if (k !== 'shot' && !s.arms?.[p][k]) return false;
    const has = (i) => s.ships[o].find((q) => cells(q).includes(i));
    if (k === 'radar') { // zählt Schiffsfelder in 3 x 3, kostet keinen Zug
      s.arms[p].radar--;
      s.scans[p].push({ i: a.i, n: block3(a.i).filter(has).length });
      s.last = { p, k, i: a.i, hits: [], miss: [], sunk: [], n: ++s.n };
      return;
    }
    let aim = [a.i];
    if (k === 'torpedo') { // läuft von links durch die Reihe bis zum ersten Schiff
      const row = Math.floor(a.i / SIZE) * SIZE; aim = [];
      for (let c = 0; c < SIZE; c++) { aim.push(row + c); if (has(row + c) && shots[row + c] !== 2) break; }
    } else if (k === 'luft') { const c = Math.min(SIZE - 2, Math.max(1, a.i % SIZE)), row = Math.floor(a.i / SIZE) * SIZE; aim = [row + c - 1, row + c, row + c + 1]; }
    aim = aim.filter((i) => !shots[i]);
    if (!aim.length) return false;
    if (k !== 'shot') s.arms[p][k]--;
    const ev = { p, k, i: a.i, hits: [], miss: [], sunk: [], n: ++s.n };
    for (const i of aim) { const ship = has(i); shots[i] = ship ? 2 : 1; (ship ? ev.hits : ev.miss).push(i); s.fired[p]++; if (ship) s.hits[p]++; if (ship && sunk(ship, shots)) ev.sunk.push(s.ships[o].indexOf(ship)); }
    for (const q of ev.sunk) {
      for (const i of around(s.ships[o][q])) shots[i] ||= 1;
      if (s.arms) { const w = WEAPONS[x.int(3)]; s.arms[p][w]++; ev.gift = w; }
    }
    s.last = ev;
    if (k !== 'shot' || !ev.hits.length) s.turn = o;
  },
  result(s) {
    const l = [0, 1].find((p) => lost(s, p));
    if (l === undefined) return null;
    const w = 1 - l, q = [0, 1].map((p) => pct(s.hits[p], s.fired[p])), gone = [0, 1].map((p) => s.ships[p].filter((k) => sunk(k, s.shots[p])).length), feats = [[], []];
    if (q[w] >= 50) feats[w].push('scharf');
    if (gone[w] <= 1) feats[w].push('unversehrt');
    return { winner: w, text: 'Flotte versenkt', feats, best: q, rows: [['Trefferquote', `${q[0]} %`, `${q[1]} %`], ['Schüsse', ...s.fired], ['Schiffe übrig', 5 - gone[0], 5 - gone[1]]] };
  },
  view(s, p) {
    const o = 1 - p, over = lost(s, 0) || lost(s, 1), play = s.ships[0] && s.ships[1];
    return {
      phase: play ? 'play' : 'place', ready: s.ships.map(Boolean), mine: s.ships[p], hitsOnMe: s.shots[p], myShots: s.shots[o], scans: s.scans[p], arms: s.arms?.[p] || null,
      found: (s.ships[o] || []).map((x, id) => ({ ...x, id, sunk: sunk(x, s.shots[o]) })).filter((x) => over || x.sunk),
      gone: [0, 1].map((q) => FLEET.map((_, i) => !!s.ships[q] && sunk(s.ships[q][i], s.shots[q]))),
      turn: play && !over ? s.turn : null, last: s.last, acc: [0, 1].map((q) => pct(s.hits[q], s.fired[q])),
    };
  },
};
export default series(base);
export const shipsLeft = (v, p) => count(v.gone[p], false);
