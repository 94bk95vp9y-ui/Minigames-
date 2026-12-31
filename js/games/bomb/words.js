// Prüft Wörter gegen das große Wörterbuch. Es wird erst geladen, wenn jemand Wortbombe spielt.
import { DICT } from '../dict.js';
let all = null, job = null;
export const plain = (w) => String(w).toLowerCase().replace(/ß/g, 'ss');
export const load = () => (job ||= import('../bigdict.js').then((m) => { const s = new Set(); let p = ''; for (const [, n, r] of m.default.matchAll(/(\d)(\D+)/g)) { p = p.slice(0, +n) + r; s.add(p); } all = s; }).catch((e) => { job = null; throw e; }));
// Solange nichts geladen ist, gilt das Wort: Das Handy, das es schickt, hat es schon geprüft.
export const known = (w) => !all || all.has(plain(w));
export const common = (pre, used = []) => { const p = plain(pre), u = new Set(used.map(plain)); return [...DICT].filter((w) => w.length > p.length + 1 && w.startsWith(p) && !u.has(w)); };
