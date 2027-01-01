// Wortbombe: abwechselnd ein Wort mit dem gezeigten Anfang nennen, bevor die Bombe hochgeht.
// Drei Wörter je Wortanfang: So wechselt sich ab, wer zuerst muss, und jeder kommt bei gleichen Buchstaben dran.
import { isInt } from '../util.js';
import { LEVELS } from './prompts.js';
import { plain, known, common, guess, MAX } from './words.js';
const TEMPO = { slow: 1.4, normal: 1, blitz: 0.72 }, NET = 700; // NET: Zugabe für den Weg übers Netz
export const LONG = 10;
const level = (k) => (k < 1 ? 0 : k < 4 ? 1 : k < 7 ? 2 : k < 10 ? 3 : 4);
export const seconds = (k) => (k < 2 ? 12 : k < 7 ? 13 : k < 10 ? 12 : Math.max(4.5, 12 - (k - 9) * 0.8));
const END = ['e', 'n', 'en', 'er', 'es', 'em', 'ern', 's', 't', 'st', 'te', 'ten'];
export const similar = (a, b) => { const [x, y] = a.length < b.length ? [a, b] : [b, a]; return x.length > 2 && y.startsWith(x) && END.includes(y.slice(x.length)); };
// Warum ein Wort nicht zählt, oder null
export function problem(s, word) {
  const w = plain(word), pre = plain(s.pre);
  if (!/^[a-zäöü]+$/.test(w) || w.length > MAX) return 'Nur ein einzelnes Wort';
  if (!w.startsWith(pre)) return `Das Wort muss mit ${s.pre} anfangen`;
  if (w.length < 3 || w.length === pre.length) return 'Zu kurz';
  const old = s.used.map(plain); if (old.includes(w)) return 'Hatten wir schon!';
  const near = old.find((u) => similar(u, w)); if (near) return `Zu ähnlich wie ${near.toUpperCase()}`;
  return known(w) ? null : 'Kenne ich nicht';
}
// Was getippt wurde und was gemeint war: { w } gilt so, { w, from } ist ausgebessert, { bad } sagt, warum es nicht zählt
export function read(s, word, max) {
  const bad = problem(s, word); if (bad !== 'Kenne ich nicht') return bad ? { bad } : { w: plain(word) };
  const w = guess(word, s.pre, max); if (!w) return { bad };
  const no = problem(s, w); return no ? { bad: no } : { w, from: plain(word) };
}
function light(s, x, cut = 0) { s.fuse = Math.round(Math.max(4000, seconds(s.k) * 1000 * TEMPO[x.opt.tempo] - cut)); s.phase = 'play'; s.deadline = x.now + s.fuse + NET; s.n++; }
function fresh(s, x) { const l = LEVELS[level(s.k)], open = l.filter((p) => !s.seen.includes(p)); s.pre = (open.length ? open : l)[x.int((open.length ? open : l).length)]; s.seen.push(s.pre); s.step = 0; }
export default {
  options: { hearts: { label: 'Herzen', values: [[2, '2, kurz'], [3, '3'], [5, '5, lang']], def: 3 }, tempo: { label: 'Tempo', values: [['slow', 'Gemütlich'], ['normal', 'Normal'], ['blitz', 'Blitz']], def: 'normal' } },
  create: (x) => ({ phase: 'load', ok: [false, false], hearts: [x.opt.hearts, x.opt.hearts], turn: x.starter, k: 0, step: 0, pre: '', seen: [], used: [], skips: [1, 1], fuse: 0, n: 0, rally: 0, top: 0, last: null, lost: null, tips: [], num: [0, 0], long: ['', ''], deadline: 0 }),
  action(s, p, a, x) {
    if (a.t === 'ok') { if (s.phase !== 'load' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) { fresh(s, x); s.phase = 'count'; s.deadline = x.now + 3000; } return; }
    if (s.phase !== 'play' || s.turn !== p || !isInt(a.n, s.n, s.n)) return false;
    if (a.t === 'skip') { if (!s.skips[p]) return false; s.skips[p]--; fresh(s, x); s.deadline = Math.max(s.deadline, x.now + 6000 + NET); s.fuse = Math.max(s.fuse, 6000); s.n++; return; }
    if (a.t !== 'word' || typeof a.w !== 'string' || problem(s, a.w)) return false;
    const w = plain(a.w).toUpperCase(), cut = w.length >= LONG;
    s.used.push(w); s.last = { p, w, cut, n: s.n + 1, from: typeof a.from === 'string' && /^[a-zäöü]{3,28}$/.test(a.from) && a.from !== plain(w) ? a.from.toUpperCase() : undefined }; s.num[p]++; if (w.length > s.long[p].length) s.long[p] = w; s.rally++; s.top = Math.max(s.top, s.rally);
    if (++s.step === 3) { s.k++; fresh(s, x); }
    s.turn = 1 - p; light(s, x, cut ? 2000 : 0);
  },
  timeout(s, x) {
    if (s.phase === 'play') {
      const p = s.turn; s.hearts[p]--; s.lost = p; s.rally = 0; s.n++;
      const c = common(s.pre, s.used); s.tips = []; while (s.tips.length < 3 && c.length) s.tips.push(c.splice(x.int(c.length), 1)[0].toUpperCase());
      s.phase = 'boom'; s.deadline = s.hearts[p] ? x.now + 3200 : 0;
    } else { if (s.phase === 'boom') { s.k++; fresh(s, x); s.turn = 1 - s.lost; } light(s, x); }
  },
  result: (s) => (s.hearts[0] && s.hearts[1] ? null : { winner: s.hearts[0] ? 0 : 1, text: `${s.used.length} Wörter gefunden, längste Kette: ${s.top}`, best: s.long.map((w) => w.length), rows: [['Herzen', ...s.hearts], ['Wörter', ...s.num], ['Längstes', s.long[0] || '–', s.long[1] || '–']] }),
  view: (s, p, opt) => ({ phase: s.phase, ok: s.ok, hearts: s.hearts, max: opt?.hearts ?? 3, turn: s.phase === 'play' ? s.turn : null, pre: s.pre, used: s.used, skips: s.skips, fuse: s.fuse, n: s.n, rally: s.rally, last: s.last, lost: s.lost, tips: s.tips }),
};
