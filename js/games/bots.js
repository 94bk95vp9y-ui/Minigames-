// Übungsgegner. Jede Funktion bekommt die Sicht des Bots (v), ein Gedächtnis (m), den echten
// Spielstand (s) und die eigene Nummer (p) und liefert { a: Zug, ms: Bedenkzeit } oder null.
// m.lv ist die Stärke: 0 leicht, 1 mittel, 2 schwer.
// Einige Bots schummeln über s, weil sie z. B. Zeichnungen nicht wirklich erkennen können.
import { away, cells, randomFleet, SIZE } from './ships/rules.js';
import { lineAt, landing, openCols } from './connect/rules.js';
import { sides } from './boxes/rules.js';
import { worth } from './dice/rules.js';
import { fits } from './cards/rules.js';
import { marks, listFor } from './word/rules.js';
import { DRAW_WORDS, TIERS } from './draw/words.js';
import { SKETCHES } from './draw/sketches.js';
import { QUESTIONS } from './know/questions.js';
import { GUESSES } from './quiz/shows.js';
import { truth, ranked, fast, BAG, TAKE } from './quiz/rules.js';
import { run as strike, freeSpot, POCKETS, R as BALL, W as PW, H as PH } from './pool/physics.js';
import { putt } from './golf/rules.js';
import { COURSES } from './golf/courses.js';
import { fly, blast, ARMS } from './tanks/rules.js';
import { think, legal } from './chess/engine.js';
import { flips, moves, put, CORNERS } from './reversi/rules.js';
import { near } from './hunt/rules.js';
import { problem } from './bomb/rules.js';
import { common } from './bomb/words.js';
import { steps, play } from './checkers/rules.js';
import { moves as millMoves, mills, takeable, NEXT } from './mill/rules.js';
import { sow, pits, store } from './mancala/rules.js';
import { spot } from './darts/rules.js';
import { letters } from './hangman/rules.js';
import { PUZZLES } from './emoji/puzzles.js';
import { around } from './mines/rules.js';
import { LEN, READY } from './piano/rules.js';
import * as nine from './nine/rules.js';
import { FACES, ASK } from './who/rules.js';
import { problem as jam } from './code/rules.js';
import { TAGS } from './code/words.js';
import { VALUES, MAX, rank } from './bluff/rules.js';
import { norm } from './util.js';
import { part } from './monster/robo.js';
import { PLACES } from './map/places.js';
import { toMap, MAPS } from './map/geo.js';
import { TOPICS as FACTS } from './more/data.js';
import { QUESTIONS as BETS } from './poker/questions.js';
import { toCall, room as raiseMax } from './poker/rules.js';
import { TOPICS as THEMES } from './brag/topics.js';
import { plausible } from './brag/match.js';
import { GROUPS } from './gang/groups.js';
import { DECKS } from './time/events.js';
import { brain } from './klotz/robo.js';

// Ein Zug des Bots; Satzpausen bestätigt er immer.
export function botMove(id, v, m, s, p) {
  if (v.series?.show) return v.series.ok[p] ? null : { a: { t: '_next' }, ms: 1200 };
  if (m.set !== (v.series?.n ?? 0)) { const { lv, solo } = m; for (const k of Object.keys(m)) delete m[k]; m.lv = lv ?? 1; m.solo = solo; m.set = v.series?.n ?? 0; }
  return BOTS[id](v, m, s.r || s, p);
}

const R = Math.random, int = (n) => Math.floor(R() * n), any = (a) => a[int(a.length)], ms = (a, b) => a + int(b - a);
const next = (v, p, extra) => (v.ok[p] ? null : { a: { t: 'next', ...extra }, ms: ms(900, 1600) });

// Vier gewinnt: Suche mit begrenzter Tiefe
const C4 = [3, 2, 4, 1, 5, 0, 6];
function c4rate(b, p) { let n = 0; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { if (r + 3 * dr > 5 || c + 3 * dc > 6 || c + 3 * dc < 0) continue; let a = 0, o = 0; for (let k = 0; k < 4; k++) { const x = b[(r + k * dr) * 7 + c + k * dc]; if (x === p) a++; else if (x >= 0) o++; } if (!o) n += a * a; else if (!a) n -= o * o; } return n; }
function c4search(b, p, d, lo, hi) {
  if (!d) return c4rate(b, p); let any = false;
  for (const c of C4) { const at = landing(b, c); if (at < 0) continue; any = true; b[at] = p; const v = lineAt(b, at) ? 10000 + d : -c4search(b, 1 - p, d - 1, -hi, -lo); b[at] = -1; if (v > lo) lo = v; if (lo >= hi) return lo; }
  return any ? lo : 0;
}
// Dame, Mühle und Kalaha: gleiche Suche, nur andere Züge. kids liefert [Zug, Folgestand], turn sagt, wer dann dran ist.
function search(st, p, d, lo, hi, g) {
  const kids = d > 0 ? g.kids(st) : [];
  if (!kids.length) return g.rate(st, p, d);
  const max = st.turn === p; let best = max ? -1e9 : 1e9;
  for (const [, n] of kids) { const v = search(n, p, d - 1, lo, hi, g); if (max) { best = Math.max(best, v); lo = Math.max(lo, v); } else { best = Math.min(best, v); hi = Math.min(hi, v); } if (lo >= hi) break; }
  return best;
}
const choose = (st, p, d, fuzz, g) => g.kids(st).map(([a, n]) => [search(n, p, d - 1, -1e9, 1e9, g) + R() * fuzz, a]).sort((a, b) => b[0] - a[0])[0]?.[1];
const DAME = {
  kids: (s) => steps(s.b, s.turn, s.must).map((m) => [{ a: m.a, b: m.b }, play(s.b, s.turn, m)]),
  rate: (s, p, d) => { if (!steps(s.b, s.turn, s.must).length) return s.turn === p ? -9e5 - d : 9e5 + d; let n = 0; s.b.forEach((x, i) => { if (x < 0) return; const q = x % 2, r = i >> 3; n += (x > 1 ? 34 : 10 + (q ? r : 7 - r) * 0.5 + ((q ? r === 0 : r === 7) ? 1.5 : 0)) * (q === p ? 1 : -1); }); return n; },
};
const MUEHLE = {
  kids(s) {
    const p = s.turn, o = 1 - p; if (s.left[p] === 0 && s.b.filter((x) => x === p).length < 3) return [];
    if (s.take) return takeable(s.b, o).map((i) => { const b = [...s.b]; b[i] = -1; return [{ t: 'take', i }, { b, left: s.left, take: false, turn: o }]; });
    return millMoves(s, p).map((m) => { const b = [...s.b], left = [...s.left]; if (m.a >= 0) b[m.a] = -1; else left[p]--; b[m.b] = p; const hit = mills(b, m.b).length > 0; return [{ t: 'move', ...m }, { b, left, take: hit, turn: hit ? p : o }]; });
  },
  rate(s, p, d) { const n = [0, 0], free = [0, 0]; s.b.forEach((x, i) => { if (x < 0) return; n[x]++; for (const k of NEXT[i]) if (s.b[k] < 0) free[x]++; }); for (const q of [0, 1]) if (!s.left[q] && (n[q] < 3 || (!free[q] && n[q] > 3))) return (q === p ? -1 : 1) * (9e5 + d); const o = 1 - p, t = s.take ? (s.turn === p ? 9 : -9) : 0; return (n[p] + s.left[p] - n[o] - s.left[o]) * 10 + (free[p] - free[o]) * 0.6 + t; },
};
const KALAHA = { kids: (s) => (s.done ? [] : pits(s.turn).filter((i) => s.b[i]).map((i) => [{ i }, sow(s.b, s.turn, i)])), rate: (s, p) => s.b[store(p)] - s.b[store(1 - p)] };
const wobble = (sd) => { const r = sd * Math.sqrt(-2 * Math.log(1 - R())), a = R() * 6.283; return [r * Math.cos(a), r * Math.sin(a)]; };
// Dart: Worauf zielen bei so viel Rest?
const aimAt = (rest, lv) => (rest > 60 ? (lv ? [20, 3] : [20, 1]) : rest === 50 ? [25, 2] : rest > 40 ? [rest - 40, 1] : rest > 20 ? (rest % 2 || lv < 2 ? [rest - 20, 1] : [rest / 2, 2]) : [rest, 1]);

// Minigolf: Entfernung zum Loch um Hindernisse herum
const fields = {};
function golfField(k) {
  if (fields[k]) return fields[k];
  const c = COURSES[k], C = 2.5, W = 40, H = 60, d = Array(W * H).fill(1e6), id = (x, y) => Math.min(H - 1, Math.floor(y / C)) * W + Math.min(W - 1, Math.floor(x / C));
  const bad = (x, y) => c.w.some(([ax, ay, bx, by]) => { const lx = bx - ax, ly = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * lx + (y - ay) * ly) / (lx * lx + ly * ly))); return Math.hypot(x - ax - t * lx, y - ay - t * ly) < 3.4; }) || (c.water || []).some((b) => x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3]) || (c.bump || []).some((b) => Math.hypot(x - b[0], y - b[1]) < b[2] + 2);
  const q = [id(...c.hole)]; d[q[0]] = 0;
  for (let n = 0; n < q.length; n++) {
    const i = q[n], X = i % W, Y = Math.floor(i / W), nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [X + a, Y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H).map(([a, b]) => b * W + a);
    for (const [a, b, e, f] of c.port || []) { if (i === id(a, b)) nb.push(id(e, f)); if (i === id(e, f)) nb.push(id(a, b)); }
    for (const j of nb) if (d[j] > d[i] + 1 && !bad((j % W + 0.5) * C, (Math.floor(j / W) + 0.5) * C)) { d[j] = d[i] + 1; q.push(j); }
  }
  return (fields[k] = ([x, y]) => d[id(x, y)]);
}
// Billard: gerade Stöße auf alle Taschen durchprobieren und den besten nehmen
function poolShot(v, p, lv) {
  const list = [];
  const spots = v.hand && !v.brk ? Array.from({ length: 14 }, () => [6 + int(88), 8 + int(184)]).filter(([x, y]) => freeSpot(v.balls, x, y)) : [v.balls[0]];
  for (const at of spots) for (const i of v.aims) for (const [px, py] of POCKETS) {
    const b = v.balls[i], dx = px - b[0], dy = py - b[1], l = Math.hypot(dx, dy), gx = b[0] - dx / l * 2 * BALL, gy = b[1] - dy / l * 2 * BALL, ax = gx - at[0], ay = gy - at[1], al = Math.hypot(ax, ay), cut = (ax * dx + ay * dy) / (al * l || 1);
    if (cut < 0.25 || gx < BALL || gx > PW - BALL || gy < BALL || gy > PH - BALL) continue;
    const clear = (x1, y1, x2, y2, skip) => v.balls.every((q, k) => { if (!q || !k || skip.includes(k)) return true; const lx = x2 - x1, ly = y2 - y1, t = Math.max(0, Math.min(1, ((q[0] - x1) * lx + (q[1] - y1) * ly) / (lx * lx + ly * ly || 1))); return Math.hypot(q[0] - x1 - t * lx, q[1] - y1 - t * ly) > 2 * BALL; });
    if (clear(at[0], at[1], gx, gy, [i]) && clear(b[0], b[1], px, py, [i])) list.push({ at, d: [ax / al, ay / al], q: cut * 2 - (al + l) / 220, i, pw: Math.min(95, Math.round(24 + (al + l * 1.4) / 5 / cut)) });
  }
  list.sort((a, b) => b.q - a.q);
  const err = [0.03, 0.012, 0.004][lv], vec = (d, e) => { const a = Math.atan2(d[1], d[0]) + (R() - 0.5) * 2 * e; return { dx: Math.round(Math.cos(a) * 10000), dy: Math.round(Math.sin(a) * 10000) }; };
  const good = list.slice(0, 5).map((c) => { const b = [...v.balls]; b[0] = c.at; const r = strike(b, { ...vec(c.d, 0), pw: c.pw, sp: 0 }), ok = v.aims.includes(r.first) && !r.potted.includes(0); return { ...c, s: (ok ? 2 : -3) + (r.potted.some((k) => v.aims.includes(k)) ? 4 : 0) - (!v.nine && r.potted.includes(8) && v.aims[0] !== 8 ? 9 : 0) + c.q }; }).sort((a, b) => b.s - a.s)[0];
  if (good && (good.s > 0 || list.length)) return { ...vec(good.d, err), pw: good.pw, sp: 0, at: v.hand ? good.at : undefined };
  // Kein gerader Weg: irgendeinen erlaubten Kontakt suchen, notfalls über Bande
  const at = spots[0] || v.balls[0], b0 = [...v.balls]; b0[0] = at; let best = null;
  for (let k = 0; k < 40; k++) { const t = v.balls[any(v.aims)], a = k < 12 ? Math.atan2(t[1] - at[1], t[0] - at[0]) + (R() - 0.5) * 0.12 : R() * 6.283, sh = { dx: Math.round(Math.cos(a) * 10000), dy: Math.round(Math.sin(a) * 10000), pw: 35 + int(40), sp: 0 }; best ||= sh; const r = strike(b0, sh); if (v.aims.includes(r.first) && !r.potted.includes(0)) { best = sh; break; } }
  return { ...best, at: v.hand && spots.length ? at : undefined };
}
const HOT = [0, 7, 56, 63], WARM = { 1: 0, 8: 0, 9: 0, 6: 7, 14: 7, 15: 7, 48: 56, 49: 56, 57: 56, 54: 63, 55: 63, 62: 63 };
const rate = (b, p) => b.reduce((n, x, i) => n + (x < 0 ? 0 : (x === p ? 1 : -1) * (HOT.includes(i) ? 40 : i in WARM && b[WARM[i]] < 0 ? -12 : i % 8 === 0 || i % 8 === 7 || i < 8 || i > 55 ? 5 : 1)), 0) + (moves(b, p).length - moves(b, 1 - p).length) * 2;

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

// Neunmalklug: spielt jeden Zug ein paarmal zufällig zu Ende und nimmt den, der am öftesten gewinnt.
function solve9(v, p, lv) {
  const copy = () => ({ c: [...v.c], w: [...v.w], go: v.go }), list = nine.can(v), sum = new Map(list.map((i) => [i, 0])), stop = performance.now() + 90; let n = 0; if (list.length === 1) return list[0];
  for (; n < [3, 14, 60][lv] && performance.now() < stop; n++) for (const i of list) {
    const s = copy(); nine.put(s, i, p); let q = 1 - p, e = nine.ended(s), k = 0; while (!e) { const l = nine.can(s); let best = l[Math.floor(R() * l.length)]; if (lv && k++ < 4) for (const j of l) { const t = s.c[j]; s.c[j] = q; const b = Math.floor(j / 9) * 9, hit = nine.LINES.some((z) => z.every((u) => s.c[b + u] === q)); s.c[j] = t; if (hit) { best = j; break; } } nine.put(s, best, q); q = 1 - q; e = nine.ended(s); }
    sum.set(i, sum.get(i) + (e.winner === p ? 1 : e.winner < 0 ? 0.4 : 0));
  }
  return [...sum].sort((a, b) => b[1] - a[1] || R() - 0.5)[0][0];
}
export const BOTS = {
  bomb(v, m, s, p) {
    if (v.phase === 'load') return v.ok[p] ? null : { a: { t: 'ok' }, ms: 300 };
    if (v.phase !== 'play' || v.turn !== p) return null;
    const list = common(v.pre, v.used).filter((w) => !problem(v, w)), [a, b] = [[3000, 11500], [2200, 8800], [1500, 6200]][m.lv], hard = list.length < 20 ? 1.35 : 1;
    if (!list.length) return v.skips[p] ? { a: { t: 'skip', n: v.n }, ms: 2500 } : null;
    const w = m.lv === 2 && R() < 0.3 ? list.sort((x, y) => y.length - x.length)[0] : any(list);
    return { a: { t: 'word', n: v.n, w }, ms: ms(a, b) * hard };
  },
  connect(v, m, s, p) {
    if (v.turn !== p) return null;
    const b = [...v.b], free = openCols(v, p), left = v.items?.[p], depth = [2, 4, 6][m.lv];
    const all = free.map((c) => { const at = landing(b, c); b[at] = p; const q = lineAt(b, at) ? 1e5 : -c4search(b, 1 - p, depth - 1, -1e6, 1e6); b[at] = -1; return [q + R() * [14, 5, 1][m.lv], c]; }).sort((x, y) => y[0] - x[0]);
    const danger = all[0][0] < -5000;
    if (danger && left?.block && !v.block) { const c = free.find((x) => { const at = landing(b, x); b[at] = 1 - p; const w = lineAt(b, at); b[at] = -1; return w; }); if (c !== undefined) return { a: { use: 'block', c }, ms: 900 }; }
    return { a: { c: all[0][1], ...(danger && left?.bomb ? { use: 'bomb' } : {}) }, ms: ms(600, 1300) };
  },
  boxes(v, m, s, p) {
    if (v.turn !== p) return null;
    const n = v.size, open = (r, c) => sides(n, r, c).filter(([d, i]) => v[d][i] < 0), all = ['h', 'v'].flatMap((d) => v[d].map((x, i) => (x < 0 ? { d, i } : null))).filter(Boolean), risky = {};
    let take = null;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const o = open(r, c), val = v.val[r * n + c]; if (o.length === 1 && (!take || val > take.val)) take = { d: o[0][0], i: o[0][1], val }; if (o.length === 2) o.forEach(([d, i]) => { risky[d + i] = (risky[d + i] || 0) + val; }); }
    if (take && (take.val > 0 || m.lv < 2)) return { a: { d: take.d, i: take.i }, ms: ms(350, 700) };
    const safe = all.filter((e) => !(e.d + e.i in risky)), go = safe.length && R() > [0.25, 0.03, 0][m.lv] ? any(safe) : m.lv ? all.sort((a, b) => (risky[a.d + a.i] || 0) - (risky[b.d + b.i] || 0))[0] : any(all);
    return { a: { d: go.d, i: go.i }, ms: ms(600, 1200) };
  },
  memory(v, m, s, p) {
    m.known ||= {}; m.tried ||= {};
    // Merkt sich nur etwa zwei Drittel der gesehenen Karten.
    v.cards.forEach((f, i) => { if (f < 0) m.tried[i] = false; else if (!m.tried[i]) { m.tried[i] = true; if (R() < [0.4, 0.65, 0.92][m.lv]) m.known[i] = f; } });
    if (v.swap && m.miss !== v.miss) { m.miss = v.miss; const [a, b] = v.swap; [m.known[a], m.known[b]] = [m.known[b], m.known[a]]; for (const k of v.swap) if (m.known[k] === undefined) delete m.known[k]; }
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
    const step = (i, dr, dc) => { const r = Math.floor(i / SIZE) + dr, c = i % SIZE + dc; return r < 0 || r >= SIZE || c < 0 || c >= SIZE || v.myShots[r * SIZE + c] ? -1 : r * SIZE + c; };
    const dirs = hits.length > 1 ? (hits[1] - hits[0] < SIZE ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) : [[0, 1], [0, -1], [1, 0], [-1, 0]];
    const near2 = hits.flatMap((i) => dirs.map(([a, b]) => step(i, a, b))).filter((i) => i >= 0), free = v.myShots.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0), grid = free.filter((i) => (Math.floor(i / SIZE) + i) % 2 === 0);
    if (v.salvo) { const first = [...new Set(near2)].sort(() => R() - 0.5), rest = (m.lv ? grid : free).slice().sort(() => R() - 0.5), l = [...new Set([...first, ...rest, ...free])].slice(0, v.salvo[p]); return { a: { t: 'shoot', l }, ms: ms(1800, 3200) }; }
    if (v.spots.length && !near2.length) return { a: { t: 'shoot', i: v.spots[0] }, ms: ms(900, 1600) };
    if (v.mode === 'crates' && !near2.length && R() < 0.3) { const c = v.crates[0].filter((b) => !b.k); if (c.length) return { a: { t: 'shoot', i: any(c).i }, ms: ms(900, 1600) }; }
    if (v.heat && !near2.length && R() < [0.35, 0.75, 1][m.lv]) { const w = v.heat.map((n, i) => [i, n]).filter((e) => e[1]), fits = free.filter((i) => w.every(([k, n]) => away(i, k) >= n)), best = fits.filter((i) => w.some(([k, n]) => away(i, k) === n)); if (fits.length) return { a: { t: 'shoot', i: any(best.length ? best : fits) }, ms: ms(1100, 2000) }; }
    if (!near2.length && v.arms && R() < 0.35) {
      if (v.arms.luft) { const i = any(free); return { a: { t: 'shoot', i, w: 'luft' }, ms: 1300 }; }
      if (v.arms.torpedo) return { a: { t: 'shoot', i: any(free), w: 'torpedo' }, ms: 1300 };
    }
    return { a: { t: 'shoot', i: any(near2.length ? near2 : m.lv && grid.length ? grid : free) }, ms: ms(900, 1600) };
  },
  dice(v, m, s, p) {
    if (v.turn !== p) return null;
    if (v.rolls === 3) return { a: { t: 'roll' }, ms: 1000 };
    const card = v.cards[p], open = card.map((x, f) => (x === null ? f : -1)).filter((f) => f >= 0);
    const count = (x) => v.d.filter((y) => y === x).length, best = [...v.d].sort((a, b) => count(b) - count(a) || b - a)[0];
    const good = [10, 9, 8, 11].find((f) => open.includes(f) && worth(f, v.d));
    if ((v.rolls || v.chips?.[p]) && good === undefined && count(best) < 5) {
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
    const ok = (v.drew ? v.hand.slice(-1) : v.hand).filter((k) => fits(k, v.top, v.color, v.stack));
    if (!ok.length) return { a: { t: v.drew ? 'pass' : 'draw' }, ms: ms(900, 1500) };
    const k = any(ok.filter((x) => x.c < 4)) || ok[0], n = [0, 1, 2, 3].map((c) => v.hand.filter((x) => x.c === c).length);
    return { a: { t: 'play', id: k.id, c: n.indexOf(Math.max(...n)) }, ms: ms(1000, 1900) };
  },
  word(v, m, s, p) {
    if (v.phase === 'show') return next(v, p);
    if (v.solved[p] || v.mine.length >= 6) return null;
    const L = listFor(v.len), fit = L.filter((w) => v.mine.every((g) => marks(w, g.w).join() === g.m.join()));
    return { a: { t: 'guess', w: any(R() < [0.35, 0.6, 0.85][m.lv] ? fit : L) }, ms: ms(9000, 17000) };
  },
  know(v, m, s, p) {
    if (v.step === 'show') return next(v, p);
    const k = QUESTIONS[v.q].s, o = k === 's' ? 1 + int(10) : k === 'u' ? int(2) : int(4);
    return (v.step === 'guess' ? v.myGuess : v.mine) !== null ? null : { a: { t: 'pick', step: v.step, o }, ms: ms(1200, 3000) };
  },
  // Fernweh: Robo kennt den Ort oder verwechselt ihn mit einem in der Nähe.
  map(v, m, s, p) {
    if (v.phase === 'show') return v.ok[p] ? null : { a: { t: 'next', n: v.i }, ms: ms(2600, 3800) };
    if (v.done[p]) return null;
    const [k, i] = s.list[s.i], all = PLACES[k], xy = (q) => toMap(k, q[2], q[3]), at = xy(all[i]), M = MAPS[k], near = all.filter((q, j) => j !== i).map((q) => [Math.hypot(xy(q)[0] - at[0], xy(q)[1] - at[1]), q]).sort((a, b) => a[0] - b[0]);
    const to = R() < [0.15, 0.35, 0.6][m.lv] ? at : xy(near[Math.min(near.length - 1, int([22, 12, 6][m.lv]))][1]), off = () => (R() - 0.5) * M.w * [0.1, 0.05, 0.025][m.lv], lim = (z, hi) => Math.max(0, Math.min(hi, z));
    return { a: { t: 'pin', n: v.i, x: lim(to[0] + off(), M.w), y: lim(to[1] + off(), M.h), go: 1 }, ms: ms(6000, 13000) };
  },
  more(v, m, s, p) {
    if (v.phase !== 'play' || v.done[p]) return null;
    const { rows } = FACTS[s.t], up = rows[s.b][2] > rows[s.a][2] ? 1 : 0; return { a: { n: v.n, x: R() < [0.62, 0.74, 0.86][m.lv] ? up : 1 - up }, ms: ms(2000, 4600) };
  },
  poker(v, m, s, p) {
    if (v.phase === 'show') return v.ok[p] ? null : { a: { t: 'next', n: v.i }, ms: ms(3500, 5000) };
    const real = BETS[s.list[s.i]][1], year = v.u === '' && real > 1000, g = (R() + R() + R() - 1.5) * 1.6; // ungefähr normalverteilt
    if (v.phase === 'guess') return v.set[p] ? null : { a: { t: 'guess', n: v.i, v: Math.max(0, year ? Math.min(2026, Math.round(real + g * [45, 25, 11][m.lv])) : Math.round(real * Math.exp(g * [0.9, 0.55, 0.28][m.lv]))) }, ms: ms(7000, 14000) };
    if (v.turn !== p) return null;
    // Wie gut ist die eigene Schätzung? Robo spürt das nur ungefähr, aber mit jedem Tipp besser.
    if (m.q !== v.i + '/' + v.step) { m.q = v.i + '/' + v.step; const [a, b] = [p, 1 - p].map((q) => (s.guess[q] === null ? 1e12 : Math.abs(s.guess[q] - real))); m.feel = (a < b ? 0.68 : 0.36) + (R() - 0.5) * [0.8, 0.55, 0.35][m.lv] / v.step; m.bluff = R() < 0.13; }
    const need = toCall(s, p), max = raiseMax(s, p), act = (x) => ({ a: { n: v.i, k: v.step, ...x }, ms: ms(1800, 4200) }), strong = m.bluff ? 0.85 : m.feel;
    if (need && strong < 0.3 + Math.min(0.28, need * 0.035)) return act({ t: 'fold' });
    if (max && strong > 0.62 && R() < 0.7) return act({ t: 'raise', v: Math.min(max, strong > 0.92 && R() < 0.4 ? max : strong > 0.75 ? 3 : 1) });
    return act({ t: 'call' });
  },
  brag(v, m, s, p) {
    if (v.phase === 'show') return v.ok[p] ? null : { a: { t: 'next', n: v.n }, ms: ms(4000, 6000) };
    const T = THEMES[s.t]; if (m.q !== v.n) { m.q = v.n; m.can = Math.max(3, Math.min(v.top, Math.round(T.hint * [0.75, 1, 1.35][m.lv] + (R() - 0.5) * 4))); }
    if (v.phase === 'bid') {
      if (v.turn !== p) return null;
      if (v.bid && v.bid + 1 > m.can) return { a: { t: 'prove', n: v.n }, ms: ms(2500, 4500) };
      return { a: { t: 'bid', n: v.n, v: v.bid ? Math.min(v.top, v.bid + (R() < 0.3 && v.bid + 2 <= m.can ? 2 : 1)) : any([3, 4, 5]) }, ms: ms(2200, 4500) };
    }
    if (v.by !== p) { const i = v.words.findIndex((w) => w.ok === null); return i < 0 ? null : { a: { t: 'judge', n: v.n, i, ok: plausible(v.words[i].w) }, ms: ms(900, 1600) }; }
    if (v.phase !== 'prove') return null;
    const open = T.list.map((_, i) => i).filter((i) => !s.words.some((w) => w.i === i)).slice(0, 26); if (!open.length || v.num >= m.can + 2) return null;
    return { a: { t: 'word', n: v.n, w: T.list[any(open)][0] }, ms: v.num >= m.can - 1 ? ms(4500, 8500) : ms([2600, 2100, 1600][m.lv], [5200, 4200, 3300][m.lv]) };
  },
  gang(v, m, s, p) {
    if (v.phase === 'show') return v.ok[p] ? null : { a: { t: 'next', n: v.i }, ms: ms(2500, 4000) };
    if (v.phase === 'last') return v.ask.mine !== null ? null : { a: { t: 'name', n: v.i, v: R() < [0.5, 0.7, 0.88][m.lv] ? v.ask.opts.indexOf(GROUPS[s.gs[s.ask.i]].name) : int(4) }, ms: ms(4000, 8000) };
    const left = s.gs.map((_, i) => i).filter((i) => !s.found.some((f) => f.i === i)), at = (i) => s.sets[i].map((w) => s.board.indexOf(w));
    if (v.mode === 'co') { // Robo hilft: Er legt nach einer Weile ein passendes Wort dazu. Prüfen darfst du, nur wenn lange nichts passiert, macht er es
      const on = v.sel.map(([k]) => k), i = on.length ? left.find((q) => on.every((k) => at(q).includes(k))) : any(left), own = v.sel.find((q) => q[1] === p);
      if (i === undefined) return own ? { a: { t: 'tap', n: v.i, v: own[0] }, ms: ms(9000, 15000) } : null; // passt nicht zusammen: Er nimmt seins zurück
      if (on.length > 3) return { a: { t: 'try', n: v.i }, ms: ms(14000, 20000) };
      return { a: { t: 'tap', n: v.i, v: any(at(i).filter((k) => !on.includes(k))) }, ms: on.length ? ms(6000, 10000) : ms(16000, 24000) };
    }
    const i = v.hint ? left.find((q) => GROUPS[s.gs[q]].name === v.hint) ?? any(left) : any(left), w = at(i); if (R() < [0.45, 0.3, 0.15][m.lv]) { const o = any(left.filter((q) => q !== i)); if (o !== undefined) w[int(4)] = any(at(o)); }
    return { a: { t: 'try', n: v.i, w }, ms: ms([26000, 17000, 9000][m.lv], [44000, 31000, 19000][m.lv]) };
  },
  time(v, m, s, p) {
    if (v.phase === 'show') return v.ok[p] ? null : { a: { t: 'next', n: v.n }, ms: ms(2200, 3200) };
    if (v.done[p]) return null;
    const [k, i] = s.card, y = DECKS[k][2][i][0], at = v.line.filter((c) => c[0] < y).length, n = v.line.length, off = R() < [0.55, 0.72, 0.87][m.lv] ? at : at + (at === 0 ? 1 : at === n ? -1 : R() < 0.5 ? 1 : -1); return { a: { t: 'put', n: v.n, v: off }, ms: ms(3500, 9000) };
  },
  tug(v, m, s, p) {
    const t = v.next[0]; if (v.phase !== 'play' || !t) return null; const slow = v.last?.p === p && !v.last.ok ? 1100 : 0;
    return { a: { t: 'go', i: v.from, v: R() < [0.8, 0.87, 0.93][m.lv] ? t[4] : 1 - t[4] }, ms: slow + ms([2100, 1450, 1000][m.lv], [3600, 2500, 1750][m.lv]) };
  },
  quiz(v, m, s, p) {
    const pick = (o, a, b, more) => (v.mine !== null ? null : { a: { t: 'pick', n: v.i, o, left: 0, ...more }, ms: ms(a, b) }), choose = (l) => (v.by === p ? { a: { t: 'choose', n: v.i, c: any(l) }, ms: 2200 } : null), good = [0.4, 0.6, 0.85][m.lv], some = (l, n) => { const c = [...l], o = []; while (o.length < n) o.push(c.splice(int(c.length), 1)[0]); return o; };
    if (v.phase === 'intro') return v.ok[p] ? null : { a: { t: 'next', n: v.i }, ms: 900 };
    if (v.phase === 'show') return next(v, p, { n: v.i });
    if (v.k === 'load') return pick(some(BAG[v.mode], TAKE[v.mode]), 1500, 2500);
    if (v.k === 'topics') return pick(some(v.offer, v.take), 1500, 2500);
    if (v.k === 'cat') return choose(v.cats);
    if (v.k === 'next') return choose(v.pick);
    if (v.k === 'wall') return choose(v.open.map((o, i) => (o ? i : -1)).filter((i) => i >= 0));
    if (v.k === 'bet') return pick(int(3), 1500, 4000);
    if (v.k === 'fib') return pick(v.idea, 7000, 12000);
    if (v.k === 'bomb') return v.by === p ? { a: { t: 'pick', n: v.i, m: v.n, o: R() < good ? s.b.q.a : int(v.q.o.length) }, ms: ms(1800, 3800) } : null;
    if (fast(v.k)) return pick(v.list.slice(0, [7, 10, 13][m.lv]).map((e) => (R() < good + 0.1) === truth(v.k, e)), 20000, 23000);
    if (v.k === 'sort') { const l = ranked(v.q); if (R() > good) { const i = int(3); [l[i], l[i + 1]] = [l[i + 1], l[i]]; } return pick(l, 8000, 15000); }
    if (v.k === 'all') return pick(s.q.good.map((g, i) => ((R() < good + 0.1) === g ? i : -1)).filter((i) => i >= 0), 9000, 15000);
    if (v.k === 'est') { const [, t, , lo, hi, st] = GUESSES[v.q], x = t + (R() - 0.5) * (hi - lo) * [0.5, 0.3, 0.12][m.lv]; return pick(lo + Math.round((Math.max(lo, Math.min(hi, x)) - lo) / st) * st, 5000, 11000); }
    const left = v.o.map((_, i) => i).filter((i) => !v.hid?.includes(i) && i !== v.own), o = R() < good - v.l * 0.08 ? s.order.indexOf(0) : any(left);
    // Zusammen: Robo schlägt etwas vor und schließt sich nach einer Weile an, wenn du bei deiner Antwort bleibst.
    if (v.mode === 'team') return v.mine === null ? { a: { t: 'pick', n: v.i, o, left: 0 }, ms: ms(4000, 7000) } : v.theirs !== null && v.theirs !== v.mine ? { a: { t: 'pick', n: v.i, o: v.theirs, left: 0 }, ms: ms(3500, 5000) } : null;
    const j = m.card === v.i ? null : any(Object.keys(v.jokers).filter((k) => v.jokers[k] && (k !== 'fog' || !v.done[1 - p]))); if (m.card !== v.i) { m.card = v.i; m.use = R() < 0.25 ? j : null; }
    if (m.use && v.jokers[m.use] && v.g !== 'fib' && !v.fin && v.mine === null) { const k = m.use; m.use = null; return { a: { t: 'joker', n: v.i, k }, ms: 1800 }; }
    return pick(o, v.g === 'riddle' ? 7000 : Math.min(4000, v.ms * 0.3), v.g === 'riddle' ? 16000 : Math.min(9500, v.ms * 0.8), { w: R() < 0.6 });
  },
  reaction(v, m, s, p) {
    if (v.phase !== 'play') return v.ok[p] ? null : { a: { t: 'ok', n: v.i }, ms: ms(700, 1200) };
    if (v.done[p]) return null;
    const [a, b] = { ampel: [260, 420], ziele: [5000, 7500], folge: [6500, 10000], farbe: [5500, 10000], zaehlen: [4500, 9000], stopp: [80, 900], rechnen: [11000, 19000], merken: [9000, 16000], anders: [5000, 9000], tippen: [3600, 5200], pfeile: [6500, 10000], halten: [900, 9000], groesser: [11000, 19000], maulwurf: [6500, 9500] }[v.k];
    const t = Math.round(ms(a, b) * [1.3, 1, 0.75][m.lv]);
    return { a: { t: 'done', n: v.i, v: t }, ms: 2000 + (v.k === 'merken' ? 16000 : 0) + (v.k === 'stopp' || v.k === 'halten' ? 5000 : v.k === 'ampel' ? 4500 : t) };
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
    return { a: { t: 'guess', w: v.tries.length >= m.need ? s.word : any(TIERS[v.tier].filter((w) => w.length === v.mask.length).concat(TIERS[v.tier].slice(0, 3))) }, ms: ms(4500, 8500) };
  },
  slf(v, m, s, p) {
    if (v.phase === 'judge') return next(v, p, { n: v.i });
    if (v.sent[p]) return null;
    const w = v.cats.map((c) => (LEX[c] || '').split(' ').find((x) => x[0] === v.letter) || ''), end = v.phase !== 'write';
    if (!end && v.mine.some(Boolean)) return null;
    return { a: { t: 'words', n: v.i, w, end }, ms: end ? 1200 : 6000 };
  },
  pool(v, m, s, p) {
    if (v.turn !== p) return null;
    if (v.brk) return { a: { t: 'shot', dx: (int(5) - 2) * 40, dy: -10000, pw: 100, sp: 0 }, ms: 1500 };
    return { a: { t: 'shot', ...poolShot(v, p, m.lv) }, ms: ms(1200, 2200) };
  },
  golf(v, m, s, p) {
    if (v.phase === 'show') return next(v, p);
    if (v.done[p]) return null;
    const c = COURSES[v.c], f = golfField(v.c); let best = null, top = Infinity;
    for (let k = 0; k < [10, 40, 170][m.lv]; k++) { const a = R() * 6.283, sh = { dx: Math.round(Math.cos(a) * 10000), dy: Math.round(Math.sin(a) * 10000), pw: 4 + int(97) }, r = putt(c, v.ball[p], sh), q = r.state === 'in' ? -1 : f(r.at) + (r.state === 'water' ? 30 : 0); if (q < top) { top = q; best = sh; } }
    return { a: { t: 'hit', ...best }, ms: ms(1800, 3800) };
  },
  tanks(v, m, s, p) {
    if (v.turn !== p) return null;
    const o = 1 - p, arms = Object.keys(ARMS).filter((k) => k === 'shell' || v.arms[k]);
    if (v.hp[p] <= 45 && v.arms.heal && R() < 0.6) return { a: { t: 'fire', w: 'heal', deg: v.aim[p][0], pw: v.aim[p][1] }, ms: 1400 };
    const w = R() < 0.45 ? any(arms.filter((k) => !['wall', 'heal'].includes(k))) : 'shell'; let best = [55, 60], top = Infinity;
    for (let k = 0; k < 90; k++) { const deg = 25 + int(60), pw = 30 + int(71), f = fly(v, p, deg, pw, w === 'drill'); if (!f.hit) continue; const d = Math.abs(f.hit[0] - v.x[o]) + blast(v, p, f.hit, ARMS[w]); if (d < top) { top = d; best = [deg, pw]; } }
    const e = [7, 3, 0.8][m.lv];
    return { a: { t: 'fire', w, deg: Math.round(best[0] + (R() - 0.5) * e), pw: Math.max(10, Math.min(100, Math.round(best[1] + (R() - 0.5) * 2 * e))) }, ms: ms(1300, 2300) };
  },
  chess(v, m, s, p) {
    if (v.offer === 1 - p) return { a: { t: 'nodraw' }, ms: 900 };
    if (v.turn !== p) return null;
    const mv = m.lv === 0 && R() < 0.3 ? any(legal(v.pos)) : think(v.pos, m.lv === 2 ? 3 : m.lv + 1, [90, 30, 8][m.lv]);
    return { a: { t: 'move', ...mv }, ms: ms(700, 1700) };
  },
  hunt(v, m, s, p) {
    if (v.phase === 'show') return next(v, p);
    const rest = s.all.filter((w) => !v.mine.includes(w) && w.length <= [4, 5, 7][m.lv]); if (!rest.length) return null;
    const w = any(rest.slice(-Math.ceil(rest.length * 0.7))), way = (path) => { if (path.length === w.length) return path; for (let i = 0; i < v.g.length; i++) if (v.g[i] === w[path.length] && !path.includes(i) && (!path.length || near(v.size, path.at(-1), i))) { const q = way([...path, i]); if (q) return q; } return null; };
    return { a: { t: 'word', n: v.i, path: way([]) }, ms: ms([9000, 6000, 3000][m.lv], [15000, 10000, 6000][m.lv]) };
  },
  reversi(v, m, s, p) {
    if (v.turn !== p) return null;
    const list = v.can.map((i) => { const b = put(v.b, i, p); let q = m.lv ? rate(b, p) : flips(v.b, i, p).length; if (m.lv === 2) { const a = moves(b, 1 - p); q = a.length ? Math.min(...a.map((k) => rate(put(b, k, 1 - p), p))) : 90; } return [q + R() * [12, 4, 1][m.lv] + (CORNERS.includes(i) ? 30 : 0), i]; }).sort((a, b) => b[0] - a[0]);
    return { a: { i: list[0][1] }, ms: ms(800, 1600) };
  },
  checkers: (v, m, s, p) => (v.turn !== p ? null : { a: choose(v, p, [1, 4, 7][m.lv], [14, 3, 0.5][m.lv], DAME), ms: ms(900, 1700) }),
  mill: (v, m, s, p) => (v.turn !== p ? null : { a: choose(v, p, [1, 2, 4][m.lv] - (m.lv === 2 && v.can.length > 18 ? 1 : 0), [9, 2.5, 0.8][m.lv], MUEHLE), ms: v.take ? 1500 : ms(900, 1700) }),
  mancala: (v, m, s, p) => (v.turn !== p ? null : { a: choose(v, p, [1, 4, 8][m.lv], [4, 1.2, 0.2][m.lv], KALAHA), ms: 1500 + (v.last ? Math.min(2400, v.last.way.length * 170) : 0) + int(500) }), // wartet, bis die Steine verteilt sind
  cups(v, m, s, p) { if (v.turn !== p) return null; const c = any(v.cups[1 - p].filter(Boolean)), [x, y] = wobble([9.5, 7.5, 5.5][m.lv]); return { a: { x: c[0] + x, y: c[1] + y }, ms: ms(2300, 3200) }; },
  darts(v, m, s, p) { if (v.turn !== p) return null; const [x, y] = spot(...aimAt(v.left[p], m.lv)), [a, b] = wobble([27, 17, 10][m.lv]); return { a: { x: x + a, y: y + b }, ms: v.darts.length ? ms(1100, 1700) : ms(2100, 2800) }; },
  hangman(v, m, s, p) {
    if (v.phase === 'write') return v.sentWord ? null : { a: { t: 'write', n: v.i, w: any(TIERS[m.lv ? 1 : 0].filter((w) => w.length < 15)) }, ms: ms(2500, 5000) };
    if (v.phase === 'show') return next(v, p, { n: v.i });
    if (v.done[p]) return null;
    const open = letters(s.w[p]).filter((c) => !v.got.includes(c)), miss = [...'ENIRSTADHULCGMOBWFKZVPÜÄÖJYXQ'].filter((c) => !v.got.includes(c) && !open.includes(c));
    return { a: { t: 'guess', n: v.i, c: R() < [0.5, 0.63, 0.78][m.lv] || !miss.length ? any(open) : any(miss.slice(0, 6)) }, ms: ms(...[[3500, 7000], [2600, 5500], [1800, 4200]][m.lv]) };
  },
  emoji(v, m, s, p) { if (v.phase === 'show') return next(v, p, { n: v.i }); return v.got[p] || v.quit[p] ? null : { a: { t: 'guess', n: v.i, w: PUZZLES[s.q].a }, ms: ms(...[[20000, 56000], [13000, 46000], [7000, 34000]][m.lv]) }; },
  stack: (v, m, s, p) => climb(v, m, p, [[5, 13], [11, 26], [20, 44]], 1500, 2500),
  flap: (v, m, s, p) => climb(v, m, p, [[2, 8], [6, 17], [13, 34]], 1380, 1480),
  klotz: brain,
  fruit: (v, m, s, p) => (v.out[p] ? null : { a: { t: 'n', n: v.num + 3 + int([20, 34, 56][m.lv]), top: Math.min(9, 1 + Math.floor(Math.sqrt(v.num / 26))), k: v.num > 150 && R() < 0.1 ? 1 : 0 }, ms: ms(1700, 3200) }),
  // Funkspruch: Robo funkt Themen. Kennt er einen Hinweis nicht, schaut er meistens heimlich nach.
  code(v, m, s, p) {
    if (v.turn !== p) return null; const list = Object.entries(TAGS);
    if (v.phase === 'hint') {
      m.said ||= []; const aim = v.words.filter((w, i) => v.key[i] === 1 && !v.found[i]), bomb = v.words.filter((w, i) => v.key[i] === 2), rest = v.words.filter((w, i) => !v.key[i] && !v.found[i]);
      const all = list.filter(([t, ws]) => !m.said.includes(t) && !jam(v.words, v.found, t) && !bomb.some((w) => ws.includes(w))).map(([t, ws]) => ({ t, n: aim.filter((w) => ws.includes(w)).length, bad: rest.filter((w) => ws.includes(w)).length })).filter((x) => x.n).sort((a, b) => (b.n - b.bad * 0.9) - (a.n - a.bad * 0.9) || R() - 0.5);
      const b = all[m.lv ? 0 : int(Math.min(3, all.length))] || { t: 'Überraschung', n: 1 }; return { a: { t: 'clue', i: v.i, w: b.t, n: Math.min(7, b.n) }, ms: ms(2600, 4600), before: () => m.said.push(b.t) };
    }
    const w = norm(v.clue.w), tags = list.filter(([t, ws]) => norm(t) === w || ws.some((x) => norm(x) === w)), free = v.words.map((_, i) => i).filter((i) => !v.found[i] && !v.miss[p][i]), rate = (i) => tags.reduce((n, [t, ws]) => n + (ws.includes(v.words[i]) ? (norm(t) === w ? 3 : 1) : 0), 0), good = free.filter(rate).sort((a, b) => rate(b) - rate(a) || R() - 0.5), key = s.key[1 - p], aim = free.filter((i) => key[i] === 1), calm = free.filter((i) => key[i] === 0);
    if (v.picks.length >= v.clue.n || (v.picks.length && tags.length && !good.length)) return { a: { t: 'stop', i: v.i }, ms: 1100 };
    const k = good.length ? good[0] : R() < [0.7, 0.85, 0.95][m.lv] || !calm.length ? any(aim) : any(calm); return { a: { t: 'pick', i: v.i, k }, ms: ms(1700, 3000) };
  },
  sudoku(v, m, s, p) {
    if (v.end) return null; if (v.err[p] > (m.err ?? 0)) { m.err = v.err[p]; m.slip = false; m.due = Date.now() + 2500; } if (m.cell === undefined || v.g[m.cell]) { const free = v.g.map((_, i) => i).filter((i) => !v.g[i]); m.cell = any(free); m.due = Date.now() + [15000, 10000, 5500][m.lv] * (0.7 + R() * 0.6); m.slip = R() < 0.06; }
    return { a: { t: 'set', i: m.cell, v: m.slip ? 1 + (s.sol[m.cell] % 9) : s.sol[m.cell] }, ms: Math.max(700, m.due - Date.now()) };
  },
  piano(v, m, s, p) {
    if (v.over || v.t[p] !== null) return null; if (m.tune !== v.seed) { m.tune = v.seed; m.go = Date.now() + READY; m.per = [360, 265, 190][m.lv] * (0.9 + R() * 0.2); }
    const n = Math.min(LEN, v.num + 4), wait = (n - v.num) * m.per * (0.8 + R() * 0.4) + (R() < 0.05 ? 700 : 0) + Math.max(0, m.go - Date.now()); return { a: n === LEN ? { t: 'done', ms: Math.max(2500, Math.round(Date.now() + wait - m.go)) } : { t: 'n', n }, ms: wait };
  },
  nine(v, m, s, p) { if (v.turn !== p) return null; return { a: { i: solve9(v, p, m.lv) }, ms: ms(900, 1700) }; },
  who(v, m, s, p) {
    if (v.turn !== p) return null; if (v.phase === 'reply') return { a: { t: 'reply', a: 2 }, ms: 1500 };
    const open = FACES.map((_, i) => i).filter((i) => !v.down[i]), all = open.length ? open : FACES.map((_, i) => i); if (v.phase === 'last' || all.length < 2) return { a: { t: 'guess', i: any(all) }, ms: ms(1800, 3200) };
    const list = ASK.map((a, k) => [Math.abs(all.filter((i) => a[2](FACES[i])).length * 2 - all.length), k]).filter(([d]) => d < all.length).sort((a, b) => a[0] - b[0]); return { a: { t: 'ask', q: any(list.slice(0, [7, 4, 1][m.lv]))[1] }, ms: ms(2200, 4000) };
  },
  mines(v, m, s, p) {
    if (v.turn !== p) return null; const n = v.open.length, shut = (i) => v.open[i] < 0, q = new Map(), sets = [];
    v.open.forEach((k, i) => { if (k < 1 || k > 8) return; const a = around(i, n), c = a.filter(shut), rest = k - a.filter((j) => v.open[j] > 8).length; if (c.length) sets.push([c, rest]); });
    if (m.lv) for (const [a, x] of [...sets]) for (const [b, y] of [...sets]) if (a.length < b.length && a.every((i) => b.includes(i))) sets.push([b.filter((i) => !a.includes(i)), y - x]); // Teilmengen vergleichen
    for (const [c, k] of sets) for (const i of c) { const r = k / c.length, old = q.get(i); q.set(i, old === undefined ? r : old === 0 || r <= 0 ? 0 : Math.max(old, r)); }
    const all = v.open.map((_, i) => i).filter(shut), dens = v.left / all.length, list = all.map((i) => [(q.get(i) ?? dens) + R() * 0.02, i]).sort((a, b) => b[0] - a[0]), best = list[0], lag = v.points[1 - p] - v.points[p];
    if (v.may && lag > 2 && best[0] < 0.6) return { a: { i: best[1], radar: true }, ms: ms(1100, 1900) };
    return { a: { i: R() < [0.4, 0.12, 0][m.lv] ? any(list.slice(0, 12))[1] : best[1] }, ms: ms(900, 1900) };
  },
  rps: (v, m, s, p) => (v.phase !== 'pick' || v.mine !== null ? null : { a: { o: int(v.signs), n: v.round }, ms: ms(900, 2600) }),
  bluff(v, m, s, p) {
    if (v.turn !== p) return null; const low = v.last === null ? 0 : v.last + 1;
    if (v.phase === 'roll') return { a: { t: 'roll', n: v.n }, ms: ms(900, 1600) };
    if (v.phase === 'say') { const t = rank(v.dice), lie = t < low || R() < [0.12, 0.22, 0.3][m.lv]; return { a: { t: 'say', n: v.n, v: lie ? Math.min(MAX, Math.max(low, t) + int(R() < 0.25 ? 6 : 3)) : t }, ms: ms(1600, 3200) }; }
    let n = 0; for (let k = v.claim; k <= MAX; k++) n += VALUES[k] % 11 ? 2 : 1; const real = n / 36; // So wahrscheinlich ist dieser Wert oder ein höherer
    return { a: { t: v.claim === MAX ? (R() < 0.75 ? 'doubt' : 'trust') : R() < (m.lv ? Math.max(0.04, Math.min(0.92, 1 - real * (m.lv > 1 ? 1.7 : 1.5))) : 0.4) ? 'doubt' : 'trust', n: v.n }, ms: ms(1500, 3000) };
  },
  canvas: (v, m, s, p) => (v.ok[p] ? null : v.ok[1 - p] ? { a: { t: 'ok' }, ms: 1200 } : m.solo ? null : { a: { t: 'ok' }, ms: 4000 }),
  puzzle(v, m, s, p) { if (v.end) return null; const i = m.hold >= 0 && v.at[m.hold] !== m.hold && R() < 0.8 ? m.hold : any(v.at.map((_, k) => k).filter((k) => v.at[k] !== k)); m.hold = i; return { a: { t: 'swap', a: i, b: v.at.indexOf(i) }, ms: ms(...[[5000, 9000], [3000, 6000], [1700, 3600]][m.lv]), before: () => { m.hold = -1; } }; },
  meld(v, m, s, p) {
    if (v.phase !== 'write' || v.mine !== null || (p && s.w[0] === null)) return null; // Robo wartet, bis der andere geschrieben hat
    const used = v.log.flat().map(norm), free = TIERS[0].filter((w) => !used.includes(norm(w)) && w.length < 13); return { a: { t: 'write', n: v.i, w: p && R() < v.i * [0.07, 0.11, 0.17][m.lv] ? s.w[0] : any(free) }, ms: ms(1200, 2800) };
  },
  wave(v, m, s, p) {
    if (v.phase === 'show') return next(v, p, { n: v.i }); const give = v.giver === p, [a, b] = v.scale, g = v.goal;
    if (v.phase === 'clue') return give ? { a: { t: 'clue', n: v.i, w: g < 15 ? `Ganz klar: ${a}` : g < 33 ? `Eher ${a}` : g < 45 ? 'Kurz vor der Mitte' : g < 56 ? 'Genau die Mitte' : g < 68 ? 'Knapp über der Mitte' : g < 86 ? `Eher ${b}` : `Ganz klar: ${b}` }, ms: ms(2200, 4200) } : null;
    if (give) return null; m.dial = Math.max(0, Math.min(100, Math.round(s.goal + (R() + R() - 1) * [34, 21, 11][m.lv]))); return { a: { t: 'set', n: v.i, v: m.dial }, ms: 3300 };
  },
  touch: (v, m) => (m.solo ? null : { a: { t: 'done', n: v.i }, ms: 6500 }),
  monster: (v, m, s, p) => (v.phase === 'show' ? next(v, p) : v.done[p] ? null : { a: { t: 'part', n: v.i, d: part(v.i, v.peek) }, ms: ms(9000, 16000) }),
  swipe: (v) => (v.n >= v.list.length ? null : { a: { t: 'swipe', i: v.n, yes: R() < 0.55 }, ms: ms(900, 2400) }),
  talk(v, m, s, p) { if (!m.solo) return v.starts === p ? { a: { t: 'next', n: v.i }, ms: 3000 } : null; if (m.c === v.q) return null; m.c = v.q; return R() < 0.45 ? { a: { t: 'love', n: v.i }, ms: ms(2500, 6000) } : null; },
  story: (v, m, s, p) => (v.phase === 'read' ? next(v, p) : v.mine !== null ? null : { a: { t: 'write', n: v.i, w: any(TALES[v.i]) }, ms: ms(2200, 5200) }),
  wheel: (v, m, s, p) => (m.solo || p || v.phase === 'spin' ? null : { a: { t: v.n < 2 ? 'spin' : 'end' }, ms: 1500 }),
};
// Hochstapler und Flattermann: Robo schafft eine zufällige Höhe, dann ist Schluss.
function climb(v, m, p, goals, lo, hi) { if (v.out[p]) return null; m.goal ??= goals[m.lv][0] + int(goals[m.lv][1] - goals[m.lv][0]); return { a: v.num >= m.goal ? { t: 'out', n: v.num } : { t: 'n', n: v.num + 1 }, ms: ms(lo, hi) + (v.num ? 0 : 900) }; }
const TALES = [
  ['ein schüchterner Staubsauger', 'die Nachbarin mit dem Dudelsack', 'ein Pirat ohne Schiff', 'der letzte Dinosaurier', 'ein sehr höflicher Einbrecher', 'Omas Wellensittich'], ['einen Steuerberater im Bademantel', 'zwei streitende Gartenzwerge', 'eine singende Kartoffel', 'den Weltmeister im Schlafen', 'ein Gespenst mit Höhenangst', 'die halbe Feuerwehr'],
  ['in einer Telefonzelle', 'auf dem Mond, gleich links', 'im Aufzug zwischen zwei Stockwerken', 'hinter der Waschmaschine', 'auf einer Hochzeit, zu der niemand eingeladen war', 'im Freibad im Januar'], ['eine Bank ausgeraubt, aber nur die Kugelschreiber', 'Tango getanzt, bis die Polizei kam', 'einen Turm aus Toastbrot gebaut', 'ein Geheimnis vergraben und die Stelle vergessen', 'das Meer gebügelt', 'Karaoke gegen einen Hirsch verloren'],
  ['Das war gestern noch lebendig!', 'Ich habe Gummistiefel für alle dabei.', 'Niemand verlässt diesen Raum ohne Kuchen.', 'Wer hat an der Uhr gedreht?', 'Ich bin eigentlich nur wegen der Häppchen hier.', 'Mein Arzt hat mir das verboten.'], ['Frag meinen Hamster.', 'Nur, wenn du zuerst springst.', 'Das sagen sie alle.', 'Dafür ist es jetzt zu spät.', 'Mit Senf geht alles.', 'Ich dachte, das sei dein Koffer.'],
  ['Seitdem ist Dienstag ein Feiertag', 'Sie heirateten und bekamen drei Toaster', 'Bis heute sucht man nach dem Fahrrad', 'Am Ende war es nur ein Traum, aber der Hut blieb', 'Der Film dazu kommt im Herbst', 'Und alle mussten nachsitzen'],
];
