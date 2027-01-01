// Plakatschrift: Jede Zeile wird so weit gedehnt oder gestaucht, bis sie ihre Fläche genau füllt.
// Die Breite eines Buchstabens wächst in der Schrift "Anybody" gleichmäßig von 50 % bis 150 %.
// Darum reicht eine Tabelle, es muss nichts gemessen werden.
import { h } from './dom.js';
const GLYPHS = " !\"#$%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnopqrstuvwxyz{|}~ÄÖ×Üßäöüẞ–…−";
export const LO = [10,22,25,55,38,47,48,24,24,24,24,21,24,19,28,37,33,37,37,40,37,37,32,37,37,19,21,24,24,24,39,53,38,37,37,37,25,25,37,37,19,37,38,25,60,48,37,37,37,38,38,31,37,39,61,40,40,25,26,26,26,33,17,38,37,38,37,38,29,37,37,19,20,39,18,55,37,37,37,37,37,38,28,37,39,64,39,41,25,27,15,27,31,38,37,27,37,42,38,37,37,40,27,63,21];
export const HI = [42,39,44,116,102,118,127,59,60,42,42,49,75,37,84,97,94,100,100,96,99,100,90,98,101,38,47,68,42,68,101,148,120,110,108,108,96,88,113,113,51,109,102,85,141,126,113,103,113,107,110,107,114,112,161,110,114,100,60,60,61,107,56,108,108,99,110,107,80,110,107,47,50,100,48,155,106,108,108,108,106,106,86,106,100,146,105,98,94,64,33,62,67,120,113,43,114,108,108,108,106,102,84,103,36];
const AT = new Map([...GLYPHS].map((c, i) => [c, i]));
export const width = (t, L) => { let n = 0; for (const c of t) n += L[AT.get(c) ?? 33]; return n / 100; }; // in Schriftgrößen
// Dehnung (50 bis 150) und Größenfaktor, damit `text` genau `em` Schriftgrößen breit wird.
export function fit(text, em, big = 1.3) {
  const a = width(text, LO), b = width(text, HI), w = 50 + (em - a) / (b - a || 1) * 100;
  return w < 50 ? [50, em / a] : w > 150 ? [150, Math.min(big, em / b)] : [Math.round(w * 10) / 10, 1];
}
// Eine Plakatzeile. k = Schriftgröße im Verhältnis zur Breite, die Breite selbst kommt als --w aus dem CSS.
export function line(text, k = 0.2, big) {
  const [w, s] = fit(text.toUpperCase(), 1 / k, big);
  return h('span.pt', { style: { '--k0': (k * s).toFixed(4), 'font-stretch': w + '%' } }, text);
}
// Mehrere Zeilen untereinander. Vorgelesen wird der normale Text.
export const poster = (tag, name, lines, k, big) => h(tag, { 'aria-label': name }, lines.map((x) => line(x, k, big)));
