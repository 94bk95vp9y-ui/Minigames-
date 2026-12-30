// Schiffe versenken auf 8 x 8. Schiffe dürfen sich nicht berühren. Treffer = nochmal.
import { isInt } from '../util.js';
export const SIZE = 8;
export const FLEET = [4, 3, 3, 2, 2];
export const cells = (s) => Array.from({ length: s.l }, (_, i) => (s.r + (s.v ? i : 0)) * SIZE + s.c + (s.v ? 0 : i));
export const inside = (s) => s.r >= 0 && s.c >= 0 && (s.v ? s.r + s.l : s.r + 1) <= SIZE && (s.v ? s.c + 1 : s.c + s.l) <= SIZE;
export function around(s) {
  const own = cells(s), out = new Set();
  for (const at of own) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const r = Math.floor(at / SIZE) + dr, c = at % SIZE + dc;
    if (r >= 0 && r < SIZE && c >= 0 && c < SIZE && !own.includes(r * SIZE + c)) out.add(r * SIZE + c);
  }
  return [...out];
}
export const clash = (a, b) => { const x = new Set([...cells(a), ...around(a)]); return cells(b).some((i) => x.has(i)); };
export const badShips = (fleet) => fleet.map((s, i) => !inside(s) || fleet.some((t, j) => i !== j && clash(s, t)));
export function randomFleet(rng = Math.random) {
  for (;;) {
    const fleet = [];
    for (const l of FLEET) {
      for (let k = 0; k < 80; k++) {
        const s = { l, v: rng() < 0.5, r: Math.floor(rng() * SIZE), c: Math.floor(rng() * SIZE) };
        if (inside(s) && !fleet.some((t) => clash(s, t))) { fleet.push(s); break; }
      }
    }
    if (fleet.length === FLEET.length) return fleet;
  }
}
const sunk = (ship, shots) => cells(ship).every((i) => shots[i] === 2);
const lost = (s, p) => s.ships[p] && s.ships[p].every((x) => sunk(x, s.shots[p]));
export default {
  create: ({ starter }) => ({ ships: [null, null], shots: [Array(64).fill(0), Array(64).fill(0)], turn: starter, last: null }),
  action(s, p, a) {
    if (a.t === 'place') {
      if (s.ships[p] || !Array.isArray(a.f) || a.f.length !== FLEET.length) return false;
      const f = a.f.map((x) => ({ l: x.l, v: !!x.v, r: x.r, c: x.c }));
      if (!f.every((x, i) => x.l === FLEET[i] && isInt(x.r, 0, 7) && isInt(x.c, 0, 7)) || badShips(f).some(Boolean)) return false;
      s.ships[p] = f;
      return;
    }
    const o = 1 - p;
    if (a.t !== 'shoot' || !s.ships[0] || !s.ships[1] || p !== s.turn || !isInt(a.i, 0, 63) || s.shots[o][a.i]) return false;
    const ship = s.ships[o].find((x) => cells(x).includes(a.i));
    s.shots[o][a.i] = ship ? 2 : 1; // 1 Wasser, 2 Treffer
    s.last = { p, i: a.i, hit: !!ship, sunk: !!ship && sunk(ship, s.shots[o]) };
    if (s.last.sunk) for (const i of around(ship)) s.shots[o][i] ||= 1;
    if (!ship) s.turn = o;
  },
  result: (s) => { for (const p of [0, 1]) if (lost(s, p)) return { winner: 1 - p, text: 'Flotte versenkt' }; return null; },
  view(s, p) {
    const o = 1 - p, over = lost(s, 0) || lost(s, 1), play = s.ships[0] && s.ships[1];
    return {
      phase: play ? 'play' : 'place', ready: s.ships.map(Boolean), mine: s.ships[p], hitsOnMe: s.shots[p], myShots: s.shots[o],
      found: (s.ships[o] || []).filter((x) => over || sunk(x, s.shots[o])).map((x) => ({ ...x, sunk: sunk(x, s.shots[o]) })),
      left: [0, 1].map((q) => (s.ships[q] || FLEET.map((l) => ({ l, r: 0, c: 0 }))).map((x) => ({ l: x.l, sunk: !!s.ships[q] && sunk(x, s.shots[q]) }))),
      turn: play && !over ? s.turn : null, last: s.last,
    };
  },
};
