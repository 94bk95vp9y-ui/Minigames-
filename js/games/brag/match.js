// Große Klappe: Was getippt wurde, wird mit der Liste verglichen. Groß, klein, Umlaute, Leerzeichen und kleine Tippfehler sind egal.
import { TOPICS } from './topics.js';
export const bare = (w) => String(w).toLowerCase().replace(/ß/g, 'ss').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(der|die|das|ein|eine) /, '').replace(/[^a-z0-9]/g, '');
function dist(a, b, max) { // Zahl der Tippfehler, Dreher zählen einmal
  if (Math.abs(a.length - b.length) > max) return 9; let pp = [], p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); } pp = p; p = c; }
  return p[b.length];
}
const KEYS = new Map(), keys = (t) => { if (!KEYS.has(t)) KEYS.set(t, TOPICS[t].list.map((e) => e.map(bare))); return KEYS.get(t); };
// Nummer des Eintrags oder -1
export function find(t, word) {
  const w = bare(word), all = keys(t), same = all.findIndex((e) => e.includes(w)); if (same >= 0) return same; if (w.length < 4) return -1;
  const plural = all.findIndex((e) => e.some((k) => k.length > 2 && ['n', 'en', 's', 'e', 'er'].some((z) => k + z === w || w + z === k))); if (plural >= 0) return plural;
  const max = w.length < 5 ? 0 : w.length < 11 ? 1 : 2; if (!max) return -1; let best = [max + 1, -1];
  all.forEach((e, i) => e.forEach((k) => { if (k.length < 5) return; const d = dist(w, k, max); if (d < best[0]) best = [d, i]; })); return best[1];
}
// Sieht das nach einem Wort aus? Damit Robo nicht jeden Tastensalat durchwinkt.
export const plausible = (w) => { const b = bare(w); return b.length > 2 && /[aeiouy]/.test(b) && !/[^aeiouy]{6}/.test(b) && !/(.)\1\1/.test(b) && !/^(asdf|qwer|yxcv|hjkl)/.test(b); };
