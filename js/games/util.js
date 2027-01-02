// Gemeinsame Helfer für Spielregeln.
export const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
export const byPoints = ([a, b], text) => ({ winner: a === b ? -1 : a > b ? 0 : 1, text });
export const norm = (s) => String(s).toLowerCase().trim()
  .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .normalize('NFD').replace(/[^a-z0-9]/g, '');
export function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
// Reproduzierbarer Zufall, damit beide Handys dieselbe Aufgabe sehen.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Auswahlmöglichkeiten eines Spiels: { schluessel: { label, values: [[wert, text], ...], def } }. when(o): gilt nur bei dieser Auswahl
export function cleanOptions(defs = {}, given = {}) {
  const out = {};
  for (const [k, d] of Object.entries(defs)) out[k] = d.values.some(([v]) => v === given?.[k]) ? given[k] : d.def;
  return out;
}
export const optionText = (defs = {}, o = {}) => Object.entries(defs).map(([k, d]) => (d.when && !d.when(o) ? '' : d.values.find(([v]) => v === o[k])?.[1])).filter(Boolean);
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
export const count = (a, v) => a.reduce((n, x) => n + (x === v), 0);
