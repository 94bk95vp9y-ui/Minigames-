// Übungsgegner. Jede Funktion bekommt die Sicht des Bots (v), ein Gedächtnis (m), den echten
// Spielstand (s) und die eigene Nummer (p) und liefert { a: Zug, ms: Bedenkzeit } oder null.
// Einige Bots schummeln über s, weil sie z. B. Zeichnungen nicht wirklich erkennen können.
import { cells, randomFleet } from './ships/rules.js';
import { worth } from './dice/rules.js';
import { fits } from './cards/rules.js';
import { marks } from './word/rules.js';
import { WORDS } from './word/words.js';
import { DRAW_WORDS } from './draw/words.js';
import { SKETCHES } from './draw/sketches.js';

const R = Math.random, int = (n) => Math.floor(R() * n), any = (a) => a[int(a.length)], ms = (a, b) => a + int(b - a);
const next = (v, p, extra) => (v.ok[p] ? null : { a: { t: 'next', ...extra }, ms: ms(900, 1600) });

function c4win(b, at) {
  const r0 = Math.floor(at / 7), c0 = at % 7, q = b[at];
  return [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => {
    let n = 1;
    for (const d of [1, -1]) for (let r = r0 + dr * d, c = c0 + dc * d; r >= 0 && r < 6 && c >= 0 && c < 7 && b[r * 7 + c] === q; r += dr * d, c += dc * d) n++;
    return n >= 4;
  });
}
const land = (b, c) => { for (let r = 5; r >= 0; r--) if (b[r * 7 + c] < 0) return r * 7 + c; return -1; };
const wins = (b, c, q) => { const at = land(b, c); if (at < 0) return false; const n = [...b]; n[at] = q; return c4win(n, at); };

const LEX = {
  Stadt: 'Aachen Berlin Dresden Essen Frankfurt Göttingen Hamburg Köln Leipzig München Nürnberg Potsdam Rostock Stuttgart Trier Wien',
  Land: 'Australien Belgien Dänemark Estland Finnland Griechenland Honduras Kanada Litauen Mexiko Norwegen Portugal Rumänien Schweden Türkei',
  'Fluss oder See': 'Amazonas Bodensee Donau Elbe Fulda Ganges Havel Kongo Lahn Main Neckar Po Rhein Spree Themse Weser',
  Tier: 'Affe Biber Dachs Elefant Fuchs Giraffe Hase Känguru Löwe Maus Nashorn Panda Reh Seehund Tiger Wolf',
  'Essen & Trinken': 'Apfel Brot Döner Eis Falafel Gurke Honig Käse Lasagne Müsli Nudeln Pizza Reis Salat Tomate Waffel',
  Beruf: 'Arzt Bäcker Detektiv Elektriker Friseur Gärtner Hebamme Koch Lehrer Maler Notar Pilot Richter Schreiner Tischler Wirt',
  Vorname: 'Anna Ben Daniel Emma Felix Greta Hannah Klara Lukas Mia Nina Paul Robert Sophie Theo Wilma',
};
const BASE = [2, 5, 8, 11, 14, 17, 21, 14, 18, 20, 18, 8, 23];

export const BOTS = {
  connect(v, m, s, p) {
    if (v.turn !== p) return null;
    const free = [0, 1, 2, 3, 4, 5, 6].filter((c) => land(v.b, c) >= 0);
    let c = free.find((x) => wins(v.b, x, p)) ?? free.find((x) => wins(v.b, x, 1 - p));
    if (c === undefined) {
      const safe = free.filter((x) => { const n = [...v.b]; n[land(v.b, x)] = p; return !wins(n, x, 1 - p); });
      c = (safe.length ? safe : free).map((x) => [3 - Math.abs(3 - x) + R() * 2.5, x]).sort((a, b) => b[0] - a[0])[0][1];
    }
    return { a: { c }, ms: ms(700, 1500) };
  },
  boxes(v, m, s, p) {
    if (v.turn !== p) return null;
    const around = (r, c) => [['h', r * 5 + c], ['h', (r + 1) * 5 + c], ['v', r * 6 + c], ['v', r * 6 + c + 1]];
    const all = ['h', 'v'].flatMap((d) => v[d].map((x, i) => (x < 0 ? { d, i } : null))).filter(Boolean);
    const open = (r, c) => around(r, c).filter(([d, i]) => v[d][i] < 0);
    const risky = new Set();
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const o = open(r, c);
      if (o.length === 1) return { a: { d: o[0][0], i: o[0][1] }, ms: ms(500, 1000) };
      if (o.length === 2) o.forEach(([d, i]) => risky.add(d + i));
    }
    const safe = all.filter((e) => !risky.has(e.d + e.i));
    return { a: any(safe.length ? safe : all), ms: ms(700, 1500) };
  },
  memory(v, m, s, p) {
    m.known ||= {}; m.tried ||= {};
    // Merkt sich nur etwa zwei Drittel der gesehenen Karten.
    v.cards.forEach((f, i) => { if (f < 0) m.tried[i] = false; else if (!m.tried[i]) { m.tried[i] = true; if (R() < 0.65) m.known[i] = f; } });
    if (v.turn !== p || v.busy) return null;
    const free = v.cards.map((f, i) => i).filter((i) => v.own[i] < 0 && !v.open.includes(i)), knows = (f, not) => free.find((i) => i !== not && m.known[i] === f);
    let i;
    if (v.open.length) i = knows(v.cards[v.open[0]]); else i = free.find((k) => k in m.known && knows(m.known[k], k) !== undefined);
    const fresh = free.filter((k) => !(k in m.known));
    return { a: { i: i ?? any(fresh.length ? fresh : free) }, ms: ms(700, 1300) };
  },
  ships(v, m, s, p) {
    if (v.phase === 'place') return v.ready[p] ? null : { a: { t: 'place', f: randomFleet() }, ms: 1500 };
    if (v.turn !== p) return null;
    const done = new Set(v.found.flatMap(cells)), hits = v.myShots.map((x, i) => (x === 2 && !done.has(i) ? i : -1)).filter((i) => i >= 0);
    const step = (i, dr, dc) => { const r = Math.floor(i / 8) + dr, c = i % 8 + dc; return r < 0 || r > 7 || c < 0 || c > 7 || v.myShots[r * 8 + c] ? -1 : r * 8 + c; };
    const dirs = hits.length > 1 ? (hits[1] - hits[0] < 8 ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) : [[0, 1], [0, -1], [1, 0], [-1, 0]];
    const near = hits.flatMap((i) => dirs.map(([a, b]) => step(i, a, b))).filter((i) => i >= 0);
    const free = v.myShots.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0), grid = free.filter((i) => (Math.floor(i / 8) + i) % 2 === 0);
    return { a: { t: 'shoot', i: any(near.length ? near : grid.length ? grid : free) }, ms: ms(800, 1500) };
  },
  dice(v, m, s, p) {
    if (v.turn !== p) return null;
    if (v.rolls === 3) return { a: { t: 'roll' }, ms: 1000 };
    const card = v.cards[p], open = card.map((x, f) => (x === null ? f : -1)).filter((f) => f >= 0);
    const count = (x) => v.d.filter((y) => y === x).length, best = [...v.d].sort((a, b) => count(b) - count(a) || b - a)[0];
    const good = [10, 9, 8, 11].find((f) => open.includes(f) && worth(f, v.d));
    if (v.rolls && good === undefined && count(best) < 5) {
      const i = v.d.findIndex((x, k) => v.keep[k] !== (x === best));
      return i >= 0 ? { a: { t: 'keep', i, on: !v.keep[i] }, ms: 350 } : { a: { t: 'roll' }, ms: 900 };
    }
    const f = good ?? open.sort((a, b) => worth(b, v.d) - BASE[b] - worth(a, v.d) + BASE[a])[0];
    return { a: { t: 'score', f }, ms: 1300 };
  },
  cards(v, m, s, p) {
    if (v.open === p) return { a: { t: 'call' }, ms: ms(900, 3600) };
    if (v.open === 1 - p && R() < 0.5) return { a: { t: 'catch' }, ms: ms(2600, 3600) };
    if (v.turn !== p) return null;
    const ok = (v.drew ? v.hand.slice(-1) : v.hand).filter((k) => fits(k, v.top, v.color));
    if (!ok.length) return { a: { t: v.drew ? 'pass' : 'draw' }, ms: ms(900, 1500) };
    const k = any(ok.filter((x) => x.c < 4)) || ok[0], n = [0, 1, 2, 3].map((c) => v.hand.filter((x) => x.c === c).length);
    return { a: { t: 'play', id: k.id, c: n.indexOf(Math.max(...n)) }, ms: ms(1000, 1900) };
  },
  word(v, m, s, p) {
    if (v.phase === 'show') return next(v, p);
    if (v.solved[p] || v.mine.length >= 6) return null;
    const fit = WORDS.filter((w) => v.mine.every((g) => marks(w, g.w).join() === g.m.join()));
    return { a: { t: 'guess', w: any(R() < 0.6 ? fit : WORDS) }, ms: ms(9000, 17000) };
  },
  know(v, m, s, p) {
    if (v.step === 'show') return next(v, p);
    return (v.step === 'guess' ? v.myGuess : v.mine) !== null ? null : { a: { t: 'pick', step: v.step, o: int(4) }, ms: ms(1200, 3000) };
  },
  quiz(v, m, s, p) {
    if (v.phase === 'show') return next(v, p, { n: v.i });
    return v.mine !== null ? null : { a: { t: 'pick', n: v.i, o: R() < 0.6 ? s.order.indexOf(0) : int(4), left: 0 }, ms: ms(2500, 8000) };
  },
  reaction(v, m, s, p) {
    if (v.phase !== 'play') return v.ok[p] ? null : { a: { t: 'ok', n: v.i }, ms: ms(700, 1200) };
    if (v.done[p]) return null;
    const [a, b] = { ampel: [260, 420], ziele: [5000, 7500], folge: [6500, 10000], farbe: [5500, 10000], zaehlen: [4500, 9000], stopp: [80, 900], rechnen: [11000, 19000] }[v.k];
    const t = ms(a, b);
    return { a: { t: 'done', n: v.i, v: t }, ms: 2000 + (v.k === 'stopp' ? 5000 : v.k === 'ampel' ? 4500 : t) };
  },
  draw(v, m, s, p) {
    if (v.phase === 'show') return next(v, p);
    if (v.phase === 'pick') {
      if (v.drawer !== p) return null;
      m.drawn ||= [];
      const left = Object.keys(SKETCHES).filter((w) => !m.drawn.includes(w));
      return { a: { t: 'pick', o: 0 }, ms: 1200, before() { const w = any(left); m.drawn.push(w); s.options[0] = DRAW_WORDS.indexOf(w); } };
    }
    if (v.drawer === p) return null;
    if (m.turn !== v.i) { m.turn = v.i; m.need = 3 + int(4); }
    return { a: { t: 'guess', w: v.tries.length >= m.need ? s.word : any(DRAW_WORDS) }, ms: ms(4500, 8500) };
  },
  slf(v, m, s, p) {
    if (v.phase === 'judge') return next(v, p, { n: v.i });
    if (v.sent[p]) return null;
    const w = v.cats.map((c) => (LEX[c] || '').split(' ').find((x) => x[0] === v.letter) || ''), end = v.phase !== 'write';
    if (!end && v.mine.some(Boolean)) return null;
    return { a: { t: 'words', n: v.i, w, end }, ms: end ? 1200 : 6000 };
  },
};
