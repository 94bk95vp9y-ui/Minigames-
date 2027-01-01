// Flattermann: durch die Lücken flattern. Beide haben dieselbe Strecke, jedes Handy rechnet selbst.
import { race } from '../race.js';
import { series } from '../series.js';
import { seeded } from '../util.js';
export const W = 100, H = 138, X = 30, R = 4.6, GAP = 62, GROUND = 126;
// Tor i: wo es steht, wo die Lücke ist und wie groß
export function gates(seed) {
  const r = seeded(seed), list = []; let y = 60;
  return (i) => { while (list.length <= i) { const n = list.length, size = Math.max(31, 44 - n * 0.5), lo = 12 + size / 2, hi = GROUND - 10 - size / 2; y = Math.max(lo, Math.min(hi, y + (r() - 0.5) * Math.min(86, 46 + n * 3))); list.push({ x: 120 + n * GAP, y, size }); } return list[i]; };
}
export const speed = (n) => Math.min(66, 42 + n * 0.55);
export const hitsGate = (g, x, y) => Math.abs(g.x - x) < 7 + R * 0.8 && Math.abs(g.y - y) > g.size / 2 - R * 0.85;
export default series(race({ row: 'Tore', text: (n) => `${Math.max(...n)} zu ${Math.min(...n)} Tore` }), { def: 2 });
