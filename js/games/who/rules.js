// Steckbrief: Beide haben eine geheime Person. Wer mit Fragen zuerst herausfindet, wen der andere hat, gewinnt.
import { isInt } from '../util.js';
import { series } from '../series.js';
// Name, Haut (0-3), Frisur, Haarfarbe, Merkmale: b Brille, k Kopfbedeckung, v Bart, o Ohrringe, l lacht, s Sommersprossen
const F = [['Ada', 1, 'lang', 'schwarz', 'bol'], ['Ben', 0, 'kurz', 'blond', 'vl'], ['Cem', 2, 'kurz', 'schwarz', 'bv'], ['Doro', 0, 'dutt', 'grau', 'bo'], ['Edda', 0, 'lang', 'rot', 'sl'], ['Finn', 0, 'kurz', 'rot', 'ks'],
  ['Gia', 3, 'locken', 'schwarz', 'ol'], ['Hugo', 1, 'glatze', '', 'vb'], ['Ida', 0, 'dutt', 'blond', 'l'], ['Jon', 3, 'kurz', 'schwarz', 'kv'], ['Kim', 1, 'lang', 'schwarz', 'k'], ['Lou', 0, 'locken', 'blond', 'bs'],
  ['Mo', 2, 'glatze', '', 'lo'], ['Nele', 0, 'lang', 'blond', 'ko'], ['Otto', 0, 'kurz', 'grau', 'vkl'], ['Pia', 0, 'locken', 'rot', 'so'], ['Quin', 3, 'dutt', 'schwarz', 'bl'], ['Rosa', 1, 'locken', 'grau', 'o'],
  ['Sam', 0, 'glatze', '', 'ks'], ['Tess', 2, 'lang', 'blond', 'bl'], ['Udo', 0, 'glatze', '', 'vl'], ['Vera', 1, 'locken', 'schwarz', 'kbo'], ['Willi', 0, 'kurz', 'grau', 'b'], ['Yara', 2, 'dutt', 'rot', 'los']];
export const FACES = F.map(([name, skin, hair, col, t]) => ({ name, skin, hair, col, glasses: t.includes('b'), hat: t.includes('k'), beard: t.includes('v'), rings: t.includes('o'), smile: t.includes('l'), dots: t.includes('s') }));
export const ASK = [['Brille', 'Trägt sie eine Brille?', (f) => f.glasses], ['Kopfbedeckung', 'Trägt sie was auf dem Kopf?', (f) => f.hat], ['Bart', 'Hat sie einen Bart?', (f) => f.beard], ['Ohrringe', 'Trägt sie Ohrringe?', (f) => f.rings], ['Lacht', 'Lacht sie?', (f) => f.smile], ['Sommersprossen', 'Hat sie Sommersprossen?', (f) => f.dots],
  ['Lange Haare', 'Hat sie lange Haare?', (f) => f.hair === 'lang'], ['Locken', 'Hat sie Locken?', (f) => f.hair === 'locken'], ['Dutt', 'Trägt sie einen Dutt?', (f) => f.hair === 'dutt'], ['Glatze', 'Hat sie eine Glatze?', (f) => f.hair === 'glatze'], ['Schwarze Haare', 'Hat sie schwarze Haare?', (f) => f.col === 'schwarz'], ['Blonde Haare', 'Hat sie blonde Haare?', (f) => f.col === 'blond'], ['Rote Haare', 'Hat sie rote Haare?', (f) => f.col === 'rot'], ['Graue Haare', 'Hat sie graue Haare?', (f) => f.col === 'grau']];
const N = FACES.length, none = () => Array(N).fill(false);
const base = {
  create: (x) => ({ who: x.shuffle([...Array(N).keys()]).slice(0, 2), down: [none(), none()], turn: x.starter, first: x.starter, phase: 'ask', q: null, asked: [0, 0], n: 0, fresh: [], won: null, deadline: 0 }),
  action(s, p, a) {
    if (s.won !== null) return false; const o = 1 - p;
    if (a.t === 'flip') { if (!isInt(a.i, 0, N - 1)) return false; s.down[p][a.i] = !s.down[p][a.i]; s.fresh = []; return; } // selbst umklappen geht immer
    if (s.phase === 'reply') { if (s.turn === p || a.t !== 'reply' || !isInt(a.a, 0, 2)) return false; s.q.a = a.a; s.phase = 'ask'; s.n++; if (a.a < 2) { s.asked[o]++; s.turn = p; } return; }
    if (s.turn !== p) return false;
    if (a.t === 'guess') {
      if (!isInt(a.i, 0, N - 1)) return false; const hit = s.who[o] === a.i; s.n++; s.fresh = []; s.q = { by: p, g: a.i, a: +hit }; s.asked[p]++;
      if (s.phase === 'last') s.won = hit ? -1 : o; else if (!hit) { s.down[p][a.i] = true; s.fresh = [a.i]; s.turn = o; } else if (p === s.first) { s.phase = 'last'; s.turn = o; } else s.won = p; // gleich viele Züge für beide
      return;
    }
    if (s.phase === 'last') return false;
    if (a.t === 'ask' && isInt(a.q, 0, ASK.length - 1)) {
      const f = ASK[a.q][2], yes = f(FACES[s.who[o]]); s.q = { by: p, k: a.q, a: +yes }; s.fresh = FACES.map((_, i) => i).filter((i) => !s.down[p][i] && f(FACES[i]) !== yes); for (const i of s.fresh) s.down[p][i] = true;
      s.n++; s.asked[p]++; s.turn = o; return;
    }
    if (a.t !== 'own' || typeof a.w !== 'string' || a.w.trim().length < 3) return false;
    s.q = { by: p, w: a.w.trim().slice(0, 70).replace(/[?!. ]*$/, '?'), a: null }; s.phase = 'reply'; s.fresh = []; s.n++;
  },
  result(s) { return s.won === null ? null : { winner: s.won, text: s.won < 0 ? 'Beide im selben Zug erkannt' : `Gesucht war ${FACES[s.who[1 - s.won]].name}`, rows: [['Geheime Person', ...s.who.map((i) => FACES[i].name)], ['Züge', ...s.asked]] }; },
  view: (s, p) => ({ mine: s.who[p], theirs: s.won !== null ? s.who[1 - p] : null, down: s.down[p], left: s.down.map((d) => d.filter((x) => !x).length), turn: s.won !== null ? null : s.phase === 'reply' ? 1 - s.turn : s.turn, phase: s.phase, q: s.q, n: s.n, fresh: s.q?.by === p ? s.fresh : [], asked: s.asked }),
};
export default series(base);
