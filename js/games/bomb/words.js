// Prüft Wörter gegen das große Wörterbuch und bessert Tippfehler aus. Geladen wird es erst, wenn jemand Wortbombe spielt.
// Das Wörterbuch ist ein Wortbaum mit gemeinsamen Enden: Jede Zahl ist eine Kante (Buchstabe, Wortende, letzte Kante, häufig, Ziel).
import { DICT } from '../dict.js';
const AB = 'abcdefghijklmnopqrstuvwxyzäöü', END = 32, LAST = 64, USUAL = 128;
let tree = null, job = null;
export const MAX = 28;
export const plain = (w) => String(w).toLowerCase().replace(/ß/g, 'ss');
function unpack({ EDGES, KINDS, REFS }) { // Aufbau siehe tools/build-words.mjs
  const e = atob(EDGES), k = atob(KINDS), r = atob(REFS), n = e.length, m = r.length / 3, t = new Uint32Array(n + 1), start = new Uint32Array(n + 1); let fresh = 1, node = 0, ref = 0, open = true;
  for (let i = 1; i <= n; i++) {
    const c = e.charCodeAt(i - 1), kind = (k.charCodeAt((i - 1) >> 2) >> (2 * ((i - 1) & 3))) & 3; if (open) start[node++] = i; open = (c & LAST) > 0;
    t[i] = c | ((kind === 1 ? fresh++ : kind === 2 ? r.charCodeAt(ref) | (r.charCodeAt(m + ref) << 8) | (r.charCodeAt(2 * m + ref++) << 16) : 0) << 8);
  }
  for (let i = 1; i <= n; i++) if (t[i] >>> 8) t[i] = (t[i] & 255) | (start[t[i] >>> 8] << 8);
  return t;
}
export const load = () => (job ||= import('../bigdict.js').then((m) => { tree = unpack(m); }).catch((e) => { job = null; throw e; }));
const step = (node, c) => { for (let i = node; i; i++) { if ((tree[i] & 31) === c) return i; if (tree[i] & LAST) return 0; } return 0; };
const edge = (w) => { let n = 1, i = 0; for (const ch of w) { i = n ? step(n, AB.indexOf(ch)) : 0; if (!i) return 0; n = tree[i] >>> 8; } return i; };
// Solange nichts geladen ist, gilt das Wort: Das Handy, das es schickt, hat es schon geprüft.
export const known = (w) => !tree || (tree[edge(plain(w))] & END) > 0;
export const common = (pre, used = []) => { const p = plain(pre), u = new Set(used.map(plain)); return [...DICT].filter((w) => w.length > p.length + 1 && w.startsWith(p) && !u.has(w)); };

// Was kostet es, a statt b getippt zu haben? Nachbartasten und fehlende Umlautpunkte liegen nah.
const ROWS = ['qwertzuiopü', 'asdfghjklöä', 'yxcvbnm'], POS = {}; ROWS.forEach((r, y) => [...r].forEach((c, x) => { POS[c] = [x + y * 0.5, y]; }));
const DOTS = { a: 'ä', o: 'ö', u: 'ü', ä: 'a', ö: 'o', ü: 'u' };
const swap = [...AB].map((a) => [...AB].map((b) => (a === b ? 0 : DOTS[a] === b ? 0.3 : Math.hypot(POS[a][0] - POS[b][0], POS[a][1] - POS[b][1]) < 1.3 ? 0.6 : 1)));
// So viele Fehler verzeiht ein Wort: Bei kurzen Wörtern wäre nicht mehr klar, welches gemeint ist.
const allow = (l) => (l < 5 ? 0 : l < 9 ? 1 : l < 14 ? 2 : 3);
// Das Wort, das mit diesem Anfang am ehesten gemeint war, oder null. max begrenzt die Zahl der Fehler.
export function guess(word, pre, max = 3) {
  if (!tree) return null;
  const w = plain(word), p = plain(pre); if (!w.startsWith(p) || !/^[a-zäöü]+$/.test(w)) return null;
  if (w.startsWith(p + p) && known(w.slice(p.length))) return w.slice(p.length); // Anfang doppelt getippt
  const t = [...w.slice(p.length)].map((c) => AB.indexOf(c)), L = t.length, N = Math.min(max, allow(w.length)), from = edge(p), short = w.length < 6; if (!N || !from || L < 2) return null;
  let best = null, cost = Infinity; const out = [];
  // Zeile für Zeile Kosten (r) und Fehlerzahl (e), ein Buchstabe im Baum je Schritt
  const walk = (node, r1, e1, r2, e2, last) => {
    for (let i = node; i; i++) {
      const c = tree[i] & 31, d = out.length + 1, r = new Float32Array(L + 1), e = new Uint8Array(L + 1); let low = 9;
      r[0] = d; e[0] = d;
      for (let j = 1; j <= L; j++) {
        const k = t[j - 1], s = swap[k][c]; let v = r1[j - 1] + s, m = e1[j - 1] + (s ? 1 : 0);
        const put = (x, y) => { if (y < m || (y === m && x < v)) { v = x; m = y; } };
        put(r1[j] + (c === last ? 0.5 : 0.9), e1[j] + 1); // Buchstabe vergessen
        put(r[j - 1] + (j > 1 && k === t[j - 2] ? 0.5 : 0.8), e[j - 1] + 1); // Buchstabe zu viel
        if (r2 && j > 1 && k === last && t[j - 2] === c && k !== c) put(r2[j - 2] + 0.5, e2[j - 2] + 1); // Dreher
        r[j] = v; e[j] = m; if (m < low) low = m;
      }
      if (low <= N) {
        out.push(c);
        if (tree[i] & END && e[L] <= N && (!short || (tree[i] & USUAL && r[L] < 0.8))) { const x = r[L] + (tree[i] & USUAL ? 0 : 0.7); if (x < cost) { cost = x; best = p + out.map((q) => AB[q]).join(''); } }
        const n = tree[i] >>> 8; if (n && d < L + N) walk(n, r, e, r1, e1, c);
        out.pop();
      }
      if (tree[i] & LAST) break;
    }
  };
  const r0 = Float32Array.from({ length: L + 1 }, (_, j) => j * 0.8), e0 = Uint8Array.from({ length: L + 1 }, (_, j) => j);
  walk(tree[from] >>> 8, r0, e0, null, null, -1);
  return best;
}
