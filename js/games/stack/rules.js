// Hochstapler: Etagen fallen lassen, Überstehendes bricht ab. Bewegung und Abbruch rechnet jedes Handy selbst.
import { race } from '../race.js';
import { series } from '../series.js';
export const START = 44, TOL = 1.7; // Breite am Anfang und was noch als perfekt gilt
// Wie schnell das Stück schwingt (Hin- und Rückweg in Sekunden) und wohin es gerade ausschlägt (-1 bis 1)
export const period = (n) => Math.max(1.15, 2.7 - n * 0.045);
export const swing = (t, n) => { const q = ((t / period(n)) % 1 + 1) % 1; return q < 0.5 ? q * 4 - 1 : 3 - q * 4; };
// Legt ein Stück der Breite w mit Mitte x auf das darunter. Liefert das neue Stück oder null.
export function place(under, x) {
  const d = x - under.x;
  if (Math.abs(d) <= TOL) return { x: under.x, w: under.w, perfect: true };
  const w = under.w - Math.abs(d);
  return w < 1 ? null : { x: under.x + d / 2, w, cut: d };
}
export default series(race({ row: 'Etagen', text: (n) => `${Math.max(...n)} zu ${Math.min(...n)} Etagen` }), { def: 2 });
