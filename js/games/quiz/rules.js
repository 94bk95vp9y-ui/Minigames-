// Quiz-Duell. Vier Spielarten: Große Show (ihr sucht Runden und Themen aus), Themenwand, K. o. und Gemeinsam.
// s.plan ist die Liste aller Karten und wächst beim Spielen: k Art der Karte, r Nummer der Runde, t Art der Runde, say = vorher kommt eine Ansage.
// mc ist eine Frage mit Antworten: l Schwierigkeit, g Quelle (world, odd, riddle, trust, fib), c Thema, pts Punkte, ms Zeit, fin letzte Frage.
import { byPoints, isInt, norm, distance } from '../util.js';
import { QUIZ, CATEGORIES, pool } from './questions.js';
import { FACTS, GUESSES, TABLES, LANDS, GROUPS, RIDDLES, flag } from './shows.js';
import { LIES, DUOS } from './fun.js';
export const ROUNDS = {
  warm: ['Aufwärmen', '', '🔥'], theme: ['Themenrunde', '', '🎯'], wall: ['Themenwand', '', '🧱'], ko: ['K. o.', '', '❤️'], team: ['Gemeinsam', '', '🤝'], final: ['Finale', 'Eine schwere Frage. Ihr setzt eure Punkte darauf.', '👑'],
  blitz: ['Blitzrunde', 'Stimmt oder Quatsch? So viele wie möglich.', '⚡'], more: ['Mehr oder weniger', 'Zwei stehen da. Was ist größer, älter, schneller?', '⚖️'], dis: ['Schubladen', 'Nudel oder Auto? Sortiere, so schnell du kannst.', '🗂️'],
  est: ['Schätzen', 'Stell den Regler ein. Wer näher dran ist, gewinnt.', '📏'], sort: ['Sortieren', 'Tippe vier Sachen in der richtigen Reihenfolge an.', '🪜'], all: ['Alle finden', 'Tippe alles an, was passt. Falsche kosten Punkte.', '🧺'],
  world: ['Weltreise', 'Flaggen, Länder und Hauptstädte.', '✈️'], odd: ['Was passt nicht?', 'Drei gehören zusammen. Finde das vierte.', '🕵️'], riddle: ['Wer oder was bin ich?', 'Vier Hinweise. Je früher du tippst, desto mehr Punkte.', '🎩'],
  trust: ['Vertrauensfrage', 'Antworte und rate dann: Weiß @ das auch?', '🤞'], fib: ['Lügenrunde', 'Denk dir eine falsche Antwort aus. Fällt @ darauf rein?', '🤥'], bomb: ['Heiße Bombe', 'Richtig antworten gibt sie weiter. Bei wem knallt es?', '💣'],
};
export const EXTRA = ['blitz', 'more', 'est', 'sort', 'world', 'odd', 'riddle', 'dis', 'all', 'trust', 'fib', 'bomb'];
// @ steht in den Texten für den Namen der anderen Person. Karten je Sonderrunde:
const DECK = {
  blitz: [{ k: 'blitz' }], more: [{ k: 'more' }], dis: [{ k: 'dis' }], est: [{ k: 'est' }, { k: 'est' }], sort: [{ k: 'sort' }, { k: 'sort' }], all: [{ k: 'all' }, { k: 'all' }], bomb: [{ k: 'bomb' }, { k: 'bomb' }],
  world: [0, 1, 1].map((l) => ({ k: 'mc', l, g: 'world' })), odd: [1, 1, 1].map((l) => ({ k: 'mc', l, g: 'odd' })), riddle: [2, 2].map((l) => ({ k: 'mc', l, g: 'riddle' })), trust: [1, 1].map((l) => ({ k: 'mc', l, g: 'trust' })), fib: [{ k: 'fib' }, { k: 'mc', l: 2, g: 'fib' }, { k: 'fib' }, { k: 'mc', l: 2, g: 'fib' }],
};
export const JOKERS = {
  half: ['✂️', '50:50', 'Zwei falsche Antworten verschwinden'], again: ['🍀', '2. Chance', 'Falsch getippt? Du darfst nochmal'], spy: ['👀', 'Spicken', 'Du siehst, was @ tippt'],
  dbl: ['🎲', 'Risiko', 'Doppelte Punkte, aber falsch kostet'], steal: ['🧲', 'Klau', 'Richtig? Dann nimmst du @ 100 Punkte weg'], fog: ['🌫️', 'Nebel', '@ sieht 5 Sekunden lang keine Antworten'], swap: ['🔄', 'Andere Frage', 'Ihr bekommt eine neue Frage'],
};
export const BAG = { show: ['half', 'again', 'spy', 'dbl', 'steal', 'fog'], wall: ['half', 'again', 'spy', 'dbl', 'steal', 'fog'], ko: ['half', 'again', 'spy', 'fog'] }, TAKE = { show: 3, wall: 3, ko: 2 };
export const BASE = [100, 150, 200], TIMES = [15000, 17000, 20000], BLITZ = 25000, NET = 1500, BETS = [[0.25, 50], [0.5, 100], [1, 200]], READ = 1500, HINT = 4500, FOG = 5000, LIE = 28;
export const SLOW = { est: 25000, sort: 30000, all: 25000, cat: 20000, next: 20000, wall: 20000, bet: 20000, load: 30000, topics: 30000, fib: 60000 }, WALL = [100, 200, 300];
// Themen nach Gruppen
const GROUP = { know: ['Erdkunde', 'Natur', 'Wissenschaft', 'Geschichte', 'Technik & Internet', 'Sprache', 'Deutschland', 'Körper', 'Tiere'], fun: ['Film & Serie', 'Musik', 'Kultur', 'Sport', 'Stars & Promis', 'Spiele & Games', 'Märchen & Disney', 'Marken & Firmen'], life: ['Essen & Trinken', 'Querbeet', 'Kurioses', 'Sprüche', 'Liebe & Hochzeit', 'Marken & Firmen', 'Tiere', 'Körper'] };
const SIZE = { short: [2, 2, 1], normal: [3, 3, 2], long: [3, 5, 3] }, PICKS = { short: 1, normal: 2, long: 3 }, HEARTS = { short: 3, normal: 4, long: 6 }, CREW = { short: 3, normal: 4, long: 5 }, STEPS = { short: 3, normal: 4, long: 5 }; // Aufwärmfragen, Sonderrunden, Themenrunden
const FINAL = [{ k: 'bet', t: 'final', say: 1 }, { k: 'mc', t: 'final', l: 2, fin: 1 }];

function plan(s, size) {
  const out = []; let r = -1; const round = (t, cards) => { r++; for (const c of cards) out.push({ r, t, ...c }); };
  if (s.mode === 'wall') { out.push({ r: 0, t: 'wall', k: 'topics' }, { r: 0, t: 'wall', k: 'load' }, { r: 0, t: 'wall', k: 'wall' }, ...FINAL.map((c) => ({ ...c, r: 1 }))); return out; }
  if (s.mode === 'ko') { out.push({ r: 0, t: 'ko', k: 'load' }, duel(0)); return out; }
  if (s.mode === 'team') { for (let b = 0; b < STEPS[size]; b++) { const top = Math.min(2, b); round('team', [{ k: 'cat' }, ...[Math.max(0, top - 1), Math.min(2, Math.ceil(top / 2)), top].map((l) => ({ k: 'mc', l, c: 1, ms: 45000 }))]); } return out; }
  const [warm, extra, themes] = SIZE[size], rest = [extra, themes];
  round('warm', [{ k: 'load' }, ...Array.from({ length: warm }, (_, i) => ({ k: 'mc', l: i === 2 ? 1 : 0 }))]);
  while (rest[0] + rest[1]) { const th = rest[1] && rest[1] * (extra + 1) >= (rest[0] + 1) * themes; if (th && rest[0] < extra) { rest[1]--; round('theme', [{ k: 'cat' }, { k: 'mc', l: 1, c: 1 }, { k: 'mc', l: 2, c: 1 }]); } else if (rest[0]) { rest[0]--; round('next', [{ k: 'next' }]); } else { rest[1]--; round('theme', [{ k: 'cat' }, { k: 'mc', l: 1, c: 1 }, { k: 'mc', l: 2, c: 1 }]); } }
  round('final', FINAL); return out;
}
// Die n-te Frage im K. o.: wird schwerer, die Zeit wird knapper, zwischendurch Flaggen und „Was passt nicht?“
const duel = (n) => { const g = n % 4 === 2 ? 'world' : n % 4 === 0 && n ? 'odd' : undefined, l = n < 2 ? 0 : n < 6 ? 1 : 1 + (n % 2); return { r: 0, t: 'ko', k: 'mc', g, l: g ? Math.min(1, l) : l, ms: Math.max(8000, 15000 - n * 700) }; };
const card = (s) => s.plan[s.i], one = (x, l) => l[Math.floor(x.rng() * l.length)], behind = (s) => (s.pts[0] === s.pts[1] ? -1 : s.pts[0] < s.pts[1] ? 0 : 1);
// Zeit zum Antworten. Bei Rätseln laufen währenddessen die Hinweise ein.
export const span = (c) => c.ms || (c.g === 'riddle' || c.g === 'fib' ? 20000 : TIMES[c.l]);
export const worth = (c) => c.pts || BASE[c.l];
const level = (s, l) => (s.lv === 'easy' ? Math.max(0, l - 1) : s.lv === 'hard' ? Math.min(2, l + 1) : l);
const cats = (s) => (GROUP[s.topics] ? GROUP[s.topics].map((c) => CATEGORIES.indexOf(c)) : CATEGORIES.map((_, i) => i));
const ask = (x, s, l, c = -1) => QUIZ[x.fresh('quiz', QUIZ.length, 1, c < 0 ? cats(s).flatMap((k) => pool(level(s, l), k)) : pool(level(s, l), c))[0]];
const big = (w) => w.charAt(0).toUpperCase() + w.slice(1);
// Aufgaben aus den Tabellen: { s Zeichen, c Überschrift, q Frage, o [richtig, falsch, falsch, falsch], big, note, hints }
const MAKE = {
  world(x, l, s, m = Math.floor(x.rng() * 3)) {
    const at = LANDS.map((_, i) => i).filter((i) => LANDS[i][4] === l), i = x.fresh('quizland', LANDS.length, 1, at)[0], [name, cc, cap, part] = LANDS[i];
    const near = x.shuffle(LANDS.filter((n) => n[0] !== name && n[3] === part)), rest = x.shuffle(LANDS.filter((n) => n[3] !== part)), w = [...near, ...rest].slice(0, 3), col = m === 1 ? 2 : 0;
    return { s: '✈️', c: 'Weltreise', q: ['Welches Land hat diese Flagge?', 'Wie heißt die Hauptstadt?', 'Zu welchem Land gehört diese Hauptstadt?'][m], big: [flag(cc), `${flag(cc)} ${name}`, cap][m], note: m ? '' : `Hauptstadt: ${cap}`, o: [LANDS[i][col], ...w.map((n) => n[col])] };
  },
  odd(x) { const [note, ins, outs] = GROUPS[x.fresh('quizodd', GROUPS.length, 1)[0]]; return { s: '🕵️', c: 'Drei gehören zusammen', q: 'Was passt nicht dazu?', note, o: [one(x, outs), ...x.shuffle(ins.slice()).slice(0, 3)] }; },
  riddle(x) { const [a, hints, w] = RIDDLES[x.fresh('quizriddle', RIDDLES.length, 1)[0]]; return { s: '🎩', c: 'Rätsel', q: 'Wer oder was bin ich?', hints, o: [a, ...w] }; },
  trust: (x, l, s) => ask(x, s, l),
  // Die Lügenrunde: die Wahrheit, beide Lügen und so viele erfundene Antworten, dass fünf dastehen.
  fib(x, l, s) {
    const [q, real, w] = LIES[s.lie.q], o = [{ w: big(real), by: [] }], add = (t, p) => { const old = o.find((e) => close(e.w, t)); if (old) { if (p !== undefined) old.by.push(p); } else o.push({ w: big(t), by: p === undefined ? [] : [p] }); };
    for (const p of [0, 1]) if (s.lie.a[p]) add(s.lie.a[p], p);
    for (const t of x.shuffle(w)) if (o.length < 5) add(t);
    return { s: '🤥', c: 'Was ist wahr?', q, o: o.map((e) => e.w), by: o.map((e) => e.by) };
  },
};
const HEAPS = GROUPS.map((_, i) => i).filter((i) => /^Die anderen sind (?!.*gewesen)/.test(GROUPS[i][0]) && GROUPS[i][1].length + GROUPS[i][2].length > 7);
const close = (a, b) => { const x = norm(a), y = norm(b); return x === y || (Math.min(x.length, y.length) > 4 && distance(x, y) <= 1); };
export const either = ([a, b]) => `${a} oder ${/^(Erfunden|Ausgestorben|Kleiner|Nach|Ohne|Keine?|Lebende|Über|Geht)/.test(b) ? b[0].toLowerCase() + b.slice(1) : b}?`;
// Schnelle Aufgaben für die Bombe: { q, big, o, a: Nummer der richtigen }
function quick(x, s) {
  const k = s.b.last = one(x, ['land', 'cmp', 'dis', 'odd'].filter((n) => n !== s.b.last));
  if (k === 'cmp') { const t = TABLES[x.fresh('quizpair', TABLES.length, 1)[0]], [a, b] = x.shuffle(t.rows).slice(0, 2); return { q: t.ask, big: '', o: [a[0], b[0]], a: (t.lo ? a[1] < b[1] : a[1] > b[1]) ? 0 : 1 }; }
  if (k === 'dis') { const d = DUOS[x.fresh('quizflash', DUOS.length, 1)[0]], side = x.int(2); return { q: either(d), big: one(x, d[4 + side]), o: [d[0], d[1]], a: side }; }
  const e = k === 'odd' ? MAKE.odd(x) : MAKE.world(x, x.int(2), s, x.int(2)), ord = x.shuffle([0, 1, 2, 3]); return { q: e.q, big: e.big || '', o: ord.map((i) => e.o[i]), a: ord.indexOf(0) };
}
function enter(s, x) {
  const c = card(s); Object.assign(s, { a: [null, null], left: [0, 0], gain: [0, 0], ok: [false, false], hid: [null, null], on: [{}, {}], slip: [0, 0], tip: [null, null] });
  if (c.say) { s.phase = 'intro'; s.deadline = x.now + 6000; } else go(s, x);
}
function go(s, x) {
  const c = card(s); s.phase = 'play'; s.ok = [false, false];
  if (c.k === 'mc') question(s, x);
  else if (c.k === 'blitz') { s.list = x.fresh('quizfacts', FACTS.length, 16); s.deadline = x.now + BLITZ + NET; } else if (c.k === 'more') {
    // Drei Tabellen, je sechs Paare. Die Frage wechselt also nur zweimal.
    s.list = x.fresh('quiztables', TABLES.length, 3).flatMap((t) => { const n = TABLES[t].rows.length, all = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) all.push([t, a, b]); return x.shuffle(all).slice(0, 6).map(([, a, b]) => (x.rng() < 0.5 ? [t, a, b] : [t, b, a])); }); s.deadline = x.now + BLITZ + NET;
  } else if (c.k === 'dis') { s.list = x.fresh('quizduo', DUOS.length, 2).flatMap((d) => x.shuffle([0, 1].flatMap((side) => DUOS[d][4 + side].map((_, i) => [d, side, i]))).slice(0, 10)); s.deadline = x.now + BLITZ + NET; } else if (c.k === 'est') { s.q = x.fresh('quizguess', GUESSES.length, 1)[0]; s.deadline = x.now + SLOW.est; } else if (c.k === 'sort') {
    const t = x.fresh('quiztables', TABLES.length, 1)[0]; s.q = { t, rows: x.shuffle(TABLES[t].rows.map((_, i) => i)).slice(0, 4) }; s.deadline = x.now + READ + SLOW.sort;
  } else if (c.k === 'all') {
    // Mal aus zwei Schubladen, mal aus den Gruppen von „Was passt nicht?“
    let title, yes, no, n = 3 + x.int(4); if (x.rng() < 0.5) { const d = DUOS[x.fresh('quizduo', DUOS.length, 1)[0]], side = x.int(2); [title, yes, no] = [d[2 + side], d[4 + side], d[5 - side]]; } else { const g = GROUPS[x.fresh('quizodd', GROUPS.length, 1, HEAPS)[0]]; [title, yes, no] = [big(g[0].slice(17)), g[1], g[2]]; n = 9 - no.length; }
    const l = x.shuffle([...x.shuffle(yes).slice(0, n).map((w) => [w, true]), ...x.shuffle(no).slice(0, 9 - n).map((w) => [w, false])]); n = l.filter((e) => e[1]).length;
    s.q = { ask: title, n, items: l.map((e) => e[0]), good: l.map((e) => e[1]) }; s.deadline = x.now + SLOW.all;
  } else if (c.k === 'cat') {
    s.by = s.by < 0 ? s.first : 1 - s.by; offer(s, x); s.deadline = x.now + SLOW.cat;
  } else if (c.k === 'next') {
    // Wer hinten liegt, sucht die nächste Runde aus. Bei Gleichstand wechselt ihr euch ab.
    const b = behind(s); s.by = b < 0 ? (s.by < 0 ? s.first : 1 - s.by) : b; s.pick = x.fresh('quizround', EXTRA.length, 3, EXTRA.map((_, i) => i).filter((i) => !s.played.includes(EXTRA[i]))).map((i) => EXTRA[i]); s.deadline = x.now + SLOW.next;
  } else if (c.k === 'wall') { s.by = s.by < 0 ? s.first : 1 - s.by; s.deadline = x.now + SLOW.wall; } else if (c.k === 'bet') { s.q = ask(x, s, 2); s.deadline = x.now + SLOW.bet; } else if (c.k === 'fib') { s.lie = { q: x.fresh('quizlies', LIES.length, 1)[0], a: [null, null] }; s.near = [0, 0]; s.deadline = x.now + SLOW.fib; } else if (c.k === 'bomb') {
    s.by = s.by < 0 ? s.first : 1 - s.by; s.b = { n: 0, hits: [0, 0], bad: [0, 0], last: '' }; s.b.q = quick(x, s); s.deadline = x.now + 18000 + x.int(16000);
  } else { if (c.k === 'topics') s.offer = x.fresh('quizcats', CATEGORIES.length, Math.min(12, cats(s).length), cats(s)); s.deadline = x.now + SLOW[c.k]; }
}
function question(s, x) {
  const c = card(s); if (c.g) s.q = MAKE[c.g](x, c.l, s); else if (!c.fin) s.q = ask(x, s, c.l, c.c === 1 ? s.cat : c.c ?? -1);
  s.order = x.shuffle(s.q.o.map((_, i) => i)); s.deadline = x.now + READ + span(c);
}
const offer = (s, x) => { s.cats = x.fresh('quizcats', CATEGORIES.length, 6, cats(s).filter((k) => k !== s.cat)); };
// Was stimmt in den Blitzrunden? blitz: wahr oder falsch, more und dis: true = das erste ist richtig.
export const truth = (k, e) => { if (k === 'blitz') return FACTS[e][1]; if (k === 'dis') return e[1] === 0; const t = TABLES[e[0]], a = t.rows[e[1]][1], b = t.rows[e[2]][1]; return t.lo ? a < b : a > b; };
export const fast = (k) => k === 'blitz' || k === 'more' || k === 'dis';
export const ranked = (q) => q.rows.slice().sort((a, b) => (TABLES[q.t].rows[b][1] - TABLES[q.t].rows[a][1]) * (TABLES[q.t].lo ? -1 : 1));
export const stake = (pts, k) => Math.max(BETS[k][1], Math.round(pts * BETS[k][0]));
// Welcher Hinweis war beim Tippen zu sehen (0 bis 3)?
export const hintAt = (left) => Math.max(0, Math.min(3, Math.floor((20000 - left) / HINT)));
const step = (s, x) => { s.i++; enter(s, x); }, after = (s, cards) => s.plan.splice(s.i + 1, 0, ...cards);
// Auswahlkarten: Hier passiert etwas, sobald gewählt wurde oder die Zeit um ist.
const CHOOSE = {
  load(s, x) { s.jokers = s.a.map((a) => Object.fromEntries((a || BAG[s.mode].slice(0, TAKE[s.mode])).map((k) => [k, 1]))); step(s, x); },
  topics(s, x) {
    const n = PICKS[s.size], all = [...new Set(s.a.flatMap((a) => a || []))]; for (const c of s.offer) if (all.length < n * 2 && !all.includes(c)) all.push(c);
    s.wall = { cats: all.slice(0, n * 2), open: Array(n * 6).fill(true) }; s.wall.two = x.shuffle(s.wall.open.map((_, i) => i)).slice(0, n); step(s, x);
  },
  next(s, x, t = s.pick[0]) { s.played.push(t); const { r } = card(s); after(s, DECK[t].map((c, i) => ({ r, t, ...c, say: i ? 0 : 1 }))); step(s, x); },
  cat(s, x, c = s.cats[0]) { s.cat = c; step(s, x); },
  wall(s, x, f = s.wall.open.indexOf(true)) {
    const w = s.wall, l = f % 3; w.open[f] = false; w.two2 = w.two.includes(f);
    after(s, [{ r: 0, t: 'wall', k: 'mc', l, c: w.cats[Math.floor(f / 3)], pts: WALL[l] * (w.two2 ? 2 : 1), two: w.two2 }, ...(w.open.includes(true) ? [{ r: 0, t: 'wall', k: 'wall' }] : [])]); step(s, x);
  },
  bet(s, x) { s.bet = s.a.map((a, p) => stake(s.pts[p], a ?? 0)); step(s, x); },
  fib(s, x) { s.lie.a = s.a; step(s, x); },
};
const show = (s, x) => { if (s.mode !== 'ko' && s.mode !== 'team') for (const p of [0, 1]) s.pts[p] = Math.max(0, s.pts[p] + s.gain[p]); s.phase = 'show'; s.deadline = x.now + 14000; };
function settle(s, x) {
  const c = card(s);
  if (CHOOSE[c.k]) { CHOOSE[c.k](s, x); return; }
  if (c.k === 'bomb') { s.gain[1 - s.by] = 250; for (const p of [0, 1]) { s.right[p] += s.b.hits[p]; s.asked[p] += s.b.hits[p] + s.b.bad[p]; } show(s, x); return; }
  if (s.mode === 'team') { const hit = s.a[0] !== null && s.a[0] === s.a[1] && s.order[s.a[0]] === 0; s.asked[0]++; if (hit) s.right[0]++; else s.life[0]--; s.gain = hit ? [1, 1] : [0, 0]; show(s, x); return; }
  for (const p of [0, 1]) {
    const n = (r, all) => { s.right[p] += r; s.asked[p] += all; s.hits[p] = [r, all]; };
    if (fast(c.k)) { const l = s.a[p] || [], r = l.filter((v, i) => v === truth(c.k, s.list[i])).length; n(r, l.length); s.gain[p] = Math.max(0, r * 40 - (l.length - r) * 30); continue; }
    if (c.k === 'est') { const [, t, , lo, hi, st] = GUESSES[s.q], d = s.a.map((v) => (v === null ? 1e12 : Math.abs(v - t))); s.gain[p] = d[p] > 1e11 ? 0 : (d[p] <= d[1 - p] ? 200 : d[p] <= (hi - lo) * 0.08 ? 75 : 0) + (d[p] <= st ? 100 : 0); continue; }
    if (c.k === 'sort') { const good = ranked(s.q), r = s.a[p] ? s.a[p].filter((v, i) => v === good[i]).length : 0; n(r, 4); s.gain[p] = r * 50 + (r === 4 ? 100 : 0); continue; }
    if (c.k === 'all') { const l = s.a[p] || [], r = l.filter((i) => s.q.good[i]).length, bad = l.length - r; n(r, s.q.n); s.gain[p] = Math.max(0, (r - bad) * 40) + (r === s.q.n && !bad ? 100 : 0); continue; }
    const o = s.a[p] === null ? -1 : s.order[s.a[p]], hit = o === 0, base = worth(c); s.asked[p]++;
    if (c.g === 'fib') { if (hit) { s.right[p]++; s.gain[p] += 200; } else if (o > 0 && s.q.by[o].includes(1 - p)) { s.gain[1 - p] += 200; s.fooled[1 - p]++; } continue; }
    if (hit) { s.right[p]++; s.run[p]++; s.top[p] = Math.max(s.top[p], s.run[p]); } else s.run[p] = 0;
    if (s.mode === 'ko') { s.gain[p] = hit ? 1 : -1; if (!hit) s.life[p]--; continue; }
    const win = c.g === 'riddle' ? 300 - 60 * hintAt(s.left[p]) : base + Math.round(Math.min(1, s.left[p] / span(c)) * base / 2), on = s.on[p];
    s.gain[p] += c.fin ? (hit ? s.bet[p] : -s.bet[p]) : hit ? (win + (s.run[p] >= 3 ? 50 : 0)) * (on.dbl ? 2 : 1) : on.dbl ? -base : 0;
    if (hit && on.steal) { s.gain[p] += 100; s.gain[1 - p] -= 100; }
  }
  if (c.g === 'trust') for (const p of [0, 1]) { const ok = s.a[1 - p] !== null && s.order[s.a[1 - p]] === 0; if (s.tip[p] !== null && s.tip[p] === ok) s.gain[p] += 100; }
  // Fliegen beide gleichzeitig raus, geht es mit je einem Herz weiter, bis einer übrig ist.
  if (s.mode === 'ko' && s.life[0] < 1 && s.life[1] < 1) { s.life = [1, 1]; s.tie = true; }
  show(s, x);
}
function next(s, x) {
  if (s.mode === 'ko' ? s.life[0] < 1 || s.life[1] < 1 : (s.mode === 'team' && s.life[0] < 1) || s.i === s.plan.length - 1) { s.over = true; s.deadline = 0; return; }
  if (s.mode === 'ko') s.plan.push(duel(s.i));
  step(s, x);
}
const bools = (a, s) => Array.isArray(a) && a.length <= s.list.length && a.every((v) => typeof v === 'boolean'), set = (a, n, ok) => Array.isArray(a) && a.length === n && new Set(a).size === n && a.every(ok);
const FITS = {
  mc: (a, s) => isInt(a, 0, s.q.o.length - 1), blitz: bools, more: bools, dis: bools, bet: (a) => isInt(a, 0, 2), est(a, s) { const [, , , lo, hi] = GUESSES[s.q]; return Number.isFinite(a) && a >= lo && a <= hi; },
  sort: (a, s) => set(a, 4, (r) => s.q.rows.includes(r)), all: (a) => Array.isArray(a) && a.length < 10 && set(a, a.length, (i) => isInt(i, 0, 8)),
  load: (a, s) => set(a, TAKE[s.mode], (k) => BAG[s.mode].includes(k)), topics: (a, s) => set(a, PICKS[s.size], (c) => s.offer.includes(c)),
};
function joker(s, p, k, x) {
  const c = card(s), j = s.jokers[p]; if (c.k !== 'mc' || c.fin || c.g === 'fib' || !j[k]) return false;
  if (k === 'fog' && s.a[1 - p] !== null) return false;
  const gone = s.hid[p] || []; if (k === 'half') { const hide = x.shuffle(s.order.map((_, o) => o).filter((o) => s.order[o] !== 0 && !gone.includes(o))).slice(0, 2); s.hid = s.mode === 'team' ? [hide, hide] : s.hid.map((h, i) => (i === p ? [...gone, ...hide] : h)); if (s.mode === 'team') s.a = s.a.map((a) => (hide.includes(a) ? null : a)); }
  j[k]--; if (k === 'swap') { s.a = [null, null]; s.hid = [null, null]; question(s, x); } else if (s.mode === 'team') s.on[0][k] = s.on[1][k] = true; else s.on[p][k] = true;
}
export default {
  options: {
    mode: { label: 'Spielart', values: [['show', 'Große Show'], ['wall', 'Themenwand'], ['ko', 'K. o.'], ['team', 'Zusammen']], def: 'show', info: { show: 'Ihr sucht aus, welche Runde und welches Thema als Nächstes kommt.', wall: 'Eine Wand voller Fragen. Ihr sucht abwechselnd ein Feld aus: leicht oder teuer?', ko: 'Falsche Antwort, ein Herz weg. Die Fragen werden schwerer, die Zeit wird knapper.', team: 'Ihr beide gegen das Quiz. Es zählt nur, wenn ihr euch auf eine Antwort einigt.' } },
    size: { label: 'Länge', values: [['short', 'Kurz'], ['normal', 'Normal'], ['long', 'Lang']], def: 'normal' },
    lv: { label: 'Fragen', values: [['easy', 'Leicht'], ['mix', 'Gemischt'], ['hard', 'Schwer']], def: 'mix' },
    topics: { label: 'Themen', values: [['all', 'Alles'], ['know', 'Wissen'], ['fun', 'Stars & Spaß'], ['life', 'Alltag']], def: 'all' },
  },
  create(x) {
    const { mode, size, lv, topics } = x.opt, life = mode === 'team' ? CREW[size] : HEARTS[size], s = { mode, size, lv, topics, plan: [], i: 0, first: x.starter, by: -1, cat: -1, played: [], pts: [0, 0], life: [life, life], lives: life, right: [0, 0], asked: [0, 0], run: [0, 0], top: [0, 0], fooled: [0, 0], hits: [null, null], bet: [0, 0], jokers: [{}, {}], over: false };
    if (mode === 'team') { const j = { half: 1, swap: 1, again: 1 }; s.jokers = [j, j]; }
    s.plan = plan(s, size); enter(s, x); return s;
  },
  action(s, p, a, x) {
    const c = card(s);
    if (a.n !== s.i) return false;
    if (s.mode === 'team') s.jokers[1] = s.jokers[0]; // gemeinsamer Vorrat, auch nach dem Laden eines Spielstands
    if (a.t === 'next') { if (s.phase === 'play' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) { if (s.phase === 'intro') go(s, x); else next(s, x); } return; }
    if (s.phase !== 'play') return false;
    if (a.t === 'choose') { // Thema, nächste Runde oder ein Feld der Wand
      if (p !== s.by || !(c.k === 'cat' ? s.cats.includes(a.c) : c.k === 'next' ? s.pick.includes(a.c) : c.k === 'wall' && isInt(a.c, 0, s.wall.open.length - 1) && s.wall.open[a.c])) return false;
      CHOOSE[c.k](s, x, a.c); return;
    }
    if (a.t === 'spin') { if (c.k !== 'cat' || p !== s.by || s.spun?.[p]) return false; (s.spun ||= [false, false])[p] = true; offer(s, x); return; }
    if (c.k === 'bomb') {
      if (a.t !== 'pick' || p !== s.by || a.m !== s.b.n || !isInt(a.o, 0, s.b.q.o.length - 1)) return false;
      const ok = a.o === s.b.q.a; (ok ? s.b.hits : s.b.bad)[p]++; s.b.n++; s.b.was = { p, ok, w: s.b.q.o[s.b.q.a] }; if (ok) s.by = 1 - s.by; s.b.q = quick(x, s); return;
    }
    if (c.k === 'fib' && a.t === 'pick') {
      if (s.a[p] !== null || typeof a.o !== 'string') return false; const w = a.o.replace(/[\s\p{C}]+/gu, ' ').trim().slice(0, LIE); if (!norm(w)) return false;
      if (close(w, LIES[s.lie.q][1])) { s.near[p]++; return; } s.a[p] = w; if (s.a[0] !== null && s.a[1] !== null) settle(s, x); return;
    }
    if (s.a[p] !== null && s.mode !== 'team') return false;
    if (a.t === 'joker') return joker(s, p, a.k, x);
    if (a.t !== 'pick' || !FITS[c.k]?.(a.o, s)) return false;
    if (c.k === 'mc') {
      if (s.hid[p]?.includes(a.o) || (c.g === 'trust' && typeof a.w !== 'boolean') || (c.g === 'fib' && s.q.by[s.order[a.o]].includes(p))) return false;
      const real = Math.max(0, s.deadline - x.now); s.left[p] = Math.min(span(c), Math.max(real, Math.min(Number(a.left) || 0, real + 1200))); // Das Handy misst selbst, begrenzt auf plausible Übertragungszeit.
      if (s.mode === 'team') {
        if (s.a[p] === a.o) return false; s.a[p] = a.o; if (s.a[0] !== s.a[1]) return;
        if (s.order[a.o] !== 0 && s.on[0].again) { s.on = [{}, {}]; s.hid = [0, 1].map(() => [...(s.hid[0] || []), a.o]); s.a = [null, null]; s.slip = [1, 1]; return; }
        settle(s, x); return;
      }
      if (s.order[a.o] !== 0 && s.on[p].again) { delete s.on[p].again; s.hid[p] = [...(s.hid[p] || []), a.o]; s.slip[p] = 1; return; }
      if (c.g === 'trust') s.tip[p] = a.w;
    }
    s.a[p] = a.o; if (s.a[0] !== null && s.a[1] !== null) settle(s, x);
  },
  timeout(s, x) { if (s.phase === 'intro') go(s, x); else if (s.phase === 'play') settle(s, x); else next(s, x); },
  result(s) {
    if (!s.over) return null;
    const n = [0, 1].map((p) => `${s.right[p]} / ${s.asked[p]}`);
    if (s.mode === 'team') { const all = s.plan.filter((c) => c.k === 'mc').length, r = s.right[0], win = s.life[0] > 0; return { co: true, good: win, winner: -1, title: win ? 'Quiz geknackt!' : 'Das Quiz gewinnt', head: win ? ['Quiz', 'geknackt!'] : ['Das Quiz', 'gewinnt'], text: win ? (s.life[0] === s.lives ? 'Und das ohne einen einzigen Fehler!' : 'Zusammen wisst ihr einfach mehr.') : `Bis Frage ${s.asked[0]} von ${all} seid ihr gekommen.`, rows: [['Richtig', `${r} von ${all}`], ['Herzen übrig', String(s.life[0])]] }; }
    if (s.mode === 'ko') return { ...byPoints(s.life, s.tie ? 'Entschieden im Stechen' : 'Herzen verloren, Spiel verloren'), rows: [['Herzen', ...s.life], ['Richtig', ...n], ['Beste Serie', ...s.top]] };
    return { ...byPoints(s.pts, s.mode === 'wall' ? 'Die Wand ist leer' : 'Die Show ist vorbei'), best: s.pts, rows: [['Punkte', ...s.pts], ['Richtig', ...n], ['Beste Serie', ...s.top], ...(s.fooled[0] + s.fooled[1] ? [['Reingelegt', ...s.fooled]] : [])] };
  },
  view(s, p) {
    const c = card(s), sh = s.phase === 'show', rounds = s.plan.at(-1).r + 1, mine = s.plan.filter((q) => q.r === c.r), done = (s.i - s.plan.indexOf(mine[0]) + (sh ? 1 : 0)) / mine.length;
    const at = s.mode === 'wall' ? (s.wall ? s.wall.open.filter((o) => !o).length / (s.wall.open.length + 1) : 0) : s.mode === 'ko' ? -1 : (c.r + done) / rounds;
    const v = { mode: s.mode, i: s.i, at, k: c.k, r: c.r, t: c.t, rounds, phase: s.phase, points: s.mode === 'team' ? undefined : s.mode === 'ko' ? s.life : s.pts, life: s.mode === 'ko' || s.mode === 'team' ? s.life : null, lives: s.lives, tie: !!s.tie, ok: s.ok, run: s.run, gain: s.gain, mine: s.a[p], done: s.a.map((a) => a !== null) };
    if (s.phase === 'intro') return v;
    if (c.k === 'load') return v;
    if (c.k === 'topics') return { ...v, offer: s.offer, take: PICKS[s.size] };
    if (c.k === 'cat') return { ...v, cats: s.cats, by: s.by, turn: s.by, spun: !!s.spun?.[s.by] };
    if (c.k === 'next') return { ...v, pick: s.pick, by: s.by, turn: s.by, tied: behind(s) < 0 };
    if (c.k === 'wall') return { ...v, cats: s.wall.cats, open: s.wall.open, by: s.by, turn: s.by };
    if (c.k === 'bet') return { ...v, cat: s.q.c };
    if (c.k === 'bomb') return { ...v, by: s.by, turn: sh ? undefined : s.by, n: s.b.n, was: s.b.was || null, q: sh ? null : { q: s.b.q.q, big: s.b.q.big, o: s.b.q.o } };
    if (c.k === 'fib') return { ...v, q: s.lie.q, near: s.near[p], idea: LIES[s.lie.q][2][p] };
    if (fast(c.k)) return { ...v, list: s.list, hits: sh ? s.hits : null };
    if (c.k === 'est') return { ...v, q: s.q, theirs: sh ? s.a[1 - p] : null };
    if (c.k === 'sort') return { ...v, q: s.q, theirs: sh ? s.a[1 - p] : null, hits: sh ? s.hits : null };
    if (c.k === 'all') return { ...v, ask: s.q.ask, items: s.q.items, good: sh ? s.q.good : null, num: s.q.n, theirs: sh ? s.a[1 - p] : null, hits: sh ? s.hits : null };
    const q = s.q, on = s.on[p], team = s.mode === 'team', see = sh || team || (on.spy && !sh);
    return { ...v, n: team ? `${s.a}` : 0, l: c.l, g: c.g || '', fin: !!c.fin, ms: span(c), pts: worth(c), two: !!c.two, no: s.mode === 'ko' ? s.i : team ? s.asked[0] + (sh ? 0 : 1) : 0, total: team ? s.plan.filter((e) => e.k === 'mc').length : 0, cat: q.c, sign: q.s, q: q.q, big: q.big, hints: q.hints, note: sh ? q.note : '', o: s.order.map((k) => q.o[k]), theirs: see ? s.a[1 - p] : null, right: sh ? s.order.indexOf(0) : null, hid: s.hid[p], own: c.g === 'fib' ? s.order.map((k) => q.by[k]).findIndex((b) => b.includes(p)) : -1, by: c.g === 'fib' && sh ? s.order.map((k) => q.by[k]) : null, on, two2: [0, 1].map((i) => !!s.on[i].dbl), fog: !!s.on[1 - p].fog && !team, slip: !!s.slip[p], jokers: s.jokers[p], tip: sh ? s.tip : null, bet: c.fin ? s.bet : null, theirOn: sh ? s.on[1 - p] : null };
  },
};
