// Spielt jedes Spiel viele Male mit zufälligen Zügen durch die echte Raumlogik.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Room } from '../js/room/room.js';
import { Chat, KEEP, LONGEST } from '../js/room/chat.js';
import { GAMES } from '../js/games/rules.js';
import { seeded, norm } from '../js/games/util.js';
import { WORDS, WORDS6 } from '../js/games/word/words.js';
import { marks, listFor } from '../js/games/word/rules.js';
import { worth } from '../js/games/dice/rules.js';
import { randomFleet, badShips } from '../js/games/ships/rules.js';
import { DRAW_WORDS } from '../js/games/draw/words.js';
import { QUIZ, CATEGORIES, pool } from '../js/games/quiz/questions.js';
import { ranked, fast, hintAt, BAG, TAKE, JOKERS } from '../js/games/quiz/rules.js';
import { LIES, DUOS } from '../js/games/quiz/fun.js';
import { FACTS, GUESSES, TABLES, LANDS, GROUPS, RIDDLES, flag } from '../js/games/quiz/shows.js';
import { QUESTIONS } from '../js/games/know/questions.js';
import { isWord } from '../js/games/dict.js';
import { common, load, known } from '../js/games/bomb/words.js';
import { problem, similar, read } from '../js/games/bomb/rules.js';
import { expect } from '../js/room/session.js';
import { LEVELS } from '../js/games/bomb/prompts.js';
import { START, legal, apply } from '../js/games/chess/engine.js';
import { run } from '../js/games/pool/physics.js';
import { COURSES } from '../js/games/golf/courses.js';
import { lineAt } from '../js/games/connect/rules.js';
import * as dame from '../js/games/checkers/rules.js';
import * as mill from '../js/games/mill/rules.js';
import { sow } from '../js/games/mancala/rules.js';
import { score, spot } from '../js/games/darts/rules.js';
import { rack, CUP } from '../js/games/cups/rules.js';
import { letters } from '../js/games/hangman/rules.js';
import { check, LETTER } from '../js/games/emoji/rules.js';
import { PUZZLES } from '../js/games/emoji/puzzles.js';
import { PLACES } from '../js/games/map/places.js';
import { MAPS, toMap, toEarth, km } from '../js/games/map/geo.js';
import { points, gap } from '../js/games/map/rules.js';
import { TOPICS as MORE } from '../js/games/more/data.js';
import { QUESTIONS as POKER } from '../js/games/poker/questions.js';
import { START as CHIPS } from '../js/games/poker/rules.js';
import { TOPICS as BRAG } from '../js/games/brag/topics.js';
import { find } from '../js/games/brag/match.js';
import { GROUPS as GANG } from '../js/games/gang/groups.js';
import { puzzle, solutions } from '../js/games/gang/make.js';
import { DECKS } from '../js/games/time/events.js';
import { tasks, KINDS } from '../js/games/tug/tasks.js';
import * as K from '../js/games/klotz/engine.js';
import { GATE, HEARTS } from '../js/games/klotz/rules.js';
import { optionText } from '../js/games/util.js';

const pick = (r, n) => Math.floor(r() * n);
// Zufallszug für Spieler p, nur aus dem gebaut, was er sieht.
const BOTS = {
  bomb: (v, r) => { if (v.phase === 'load') return { t: 'ok' }; if (v.phase !== 'play' || r() < 0.85) return { t: 'word', n: -1, w: 'x' }; const l = common(v.pre, v.used), x = r(); return x < 0.05 ? { t: 'skip', n: v.n } : { t: 'word', n: v.n, w: x < 0.2 ? 'Quark mit Soße' : l[pick(r, l.length)] }; },
  connect: (v, r) => ({ c: pick(r, 7), use: r() < 0.1 ? 'bomb' : r() < 0.1 ? 'block' : undefined }),
  boxes: (v, r) => ({ d: r() < 0.5 ? 'h' : 'v', i: pick(r, v.h.length) }),
  memory: (v, r) => ({ i: pick(r, v.cards.length) }),
  ships: (v, r) => v.phase === 'place' ? { t: 'place', f: randomFleet(r) } : v.salvo ? { t: 'shoot', l: v.myShots.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0).sort(() => r() - 0.5).slice(0, v.salvo[v.turn]) } : { t: 'shoot', i: pick(r, 100), w: r() < 0.1 ? ['radar', 'torpedo', 'luft'][pick(r, 3)] : undefined },
  dice: (v, r) => { const x = r(); return x < 0.3 ? { t: 'roll' } : x < 0.5 ? { t: 'keep', i: pick(r, 5), on: r() < 0.5 } : { t: 'score', f: pick(r, 13) }; },
  cards: (v, r) => { const x = r(); return x < 0.1 ? { t: 'call' } : x < 0.15 ? { t: 'catch' } : x < 0.25 ? { t: 'draw' } : x < 0.35 ? { t: 'pass' } : { t: 'play', id: v.hand[pick(r, v.hand.length)]?.id, c: pick(r, 4) }; },
  word: (v, r) => { const L = listFor(v.len); return v.phase === 'show' ? { t: 'next' } : { t: 'guess', w: L[pick(r, L.length)] }; },
  know: (v, r) => v.step === 'show' ? { t: 'next' } : { t: 'pick', step: v.step, o: pick(r, 11) },
  quiz: (v, r) => {
    const n = v.i, some = (l, k) => l.slice().sort(() => r() - 0.5).slice(0, k), P = (o, more) => ({ t: 'pick', n, left: r() * 15000, o, ...more });
    if (v.phase !== 'play') return { t: 'next', n };
    if (v.k === 'load') return P(some(BAG[v.mode], TAKE[v.mode])); if (v.k === 'topics') return P(some(v.offer, v.take));
    if (v.k === 'cat') return r() < 0.1 ? { t: 'spin', n } : { t: 'choose', n, c: v.cats[pick(r, v.cats.length)] }; if (v.k === 'next') return { t: 'choose', n, c: v.pick[pick(r, 3)] }; if (v.k === 'wall') return { t: 'choose', n, c: pick(r, v.open.length) };
    if (v.k === 'bomb') return P(pick(r, v.q.o.length), { m: v.n }); if (v.k === 'fib') return P(r() < 0.2 ? LIES[v.q][1] : 'Erfundene Sache ' + pick(r, 99)); if (fast(v.k)) return P(v.list.map(() => r() < 0.5));
    if (v.k === 'est') return P(GUESSES[v.q][3] + pick(r, 10)); if (v.k === 'sort') return P(v.q.rows); if (v.k === 'all') return P(some([0, 1, 2, 3, 4, 5, 6, 7, 8], 1 + pick(r, 8))); if (v.k === 'bet') return P(pick(r, 3));
    return r() < 0.1 ? { t: 'joker', n, k: Object.keys(JOKERS)[pick(r, 7)] } : P(pick(r, v.o.length), { w: r() < 0.5 });
  },
  reaction: (v, r) => v.phase === 'play' ? { t: 'done', n: v.i, v: r() * 2000 } : { t: 'ok', n: v.i },
  draw: (v, r) => v.phase === 'pick' ? (r() < 0.2 ? { t: 'pick', own: 'Eigenes Wort' } : { t: 'pick', o: pick(r, 3) }) : v.phase === 'show' ? { t: 'next' } : { t: 'guess', w: DRAW_WORDS[pick(r, DRAW_WORDS.length)] },
  slf: (v, r) => v.phase === 'judge' ? (r() < 0.2 ? { t: 'veto', n: v.i, i: pick(r, v.cats.length), on: r() < 0.5 } : { t: 'next', n: v.i }) : { t: r() < 0.5 ? 'stop' : 'words', n: v.i, w: v.cats.map((c) => v.letter + c), end: r() < 0.3 },
  pool: (v, r) => ({ t: 'shot', dx: pick(r, 2001) - 1000, dy: pick(r, 2001) - 1000, pw: 1 + pick(r, 100), sp: pick(r, 3) - 1, at: r() < 0.5 ? [r() * 100, r() * 200] : undefined }),
  golf: (v, r) => v.phase === 'show' ? { t: 'next' } : { t: 'hit', dx: pick(r, 2001) - 1000, dy: pick(r, 2001) - 1000, pw: 1 + pick(r, 100) },
  tanks: (v, r) => r() < 0.3 ? { t: 'move', d: pick(r, 9) - 4 } : { t: 'fire', w: ['shell', 'triple', 'drill', 'big', 'wall', 'heal'][pick(r, 6)], deg: 35 + pick(r, 40), pw: 40 + pick(r, 50) },
  chess: (v, r) => { const x = r(); if (x < 0.004) return { t: 'giveup' }; if (x < 0.01) return { t: x < 0.007 ? 'draw' : 'nodraw' }; const l = legal(v.pos); return { t: 'move', ...l[pick(r, l.length)] }; },
  hunt: (v, r) => { if (v.phase === 'show') return { t: 'next' }; const path = [pick(r, v.g.length)]; for (let k = 0; k < 3; k++) path.push(pick(r, v.g.length)); return { t: 'word', n: v.i, path }; },
  reversi: (v, r) => ({ i: v.can[pick(r, v.can.length)] }),
  checkers: (v, r) => (r() < 0.1 ? { a: pick(r, 64), b: pick(r, 64) } : { ...v.can[pick(r, v.can.length)] }),
  mill: (v, r) => (v.take ? { t: 'take', i: v.can[pick(r, v.can.length)] } : { t: 'move', ...v.can[pick(r, v.can.length)] }),
  mancala: (v, r) => ({ i: pick(r, 14) }),
  cups: (v, r) => ({ x: r() * 70 - 35, y: 40 + r() * 60 }),
  darts: (v, r) => ({ x: r() * 360 - 180, y: r() * 360 - 180 }),
  hangman: (v, r) => (v.phase === 'write' ? { t: 'write', n: v.i, w: ['Soße', 'Ab in den Süden', 'x', 'E-Mail'][pick(r, 4)] } : v.phase === 'show' ? { t: 'next', n: v.i } : { t: 'guess', n: v.i, c: 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜß'[pick(r, 30)] }),
  emoji: (v, r) => (v.phase === 'show' ? { t: 'next', n: v.i } : r() < 0.96 ? { t: 'guess', n: v.i, w: 'quark' } : r() < 0.2 ? { t: 'quit', n: v.i } : { t: 'guess', n: v.i, w: PUZZLES.find((q) => q.e === v.e).a }),
  ...Object.fromEntries(['stack', 'flap'].map((k) => [k, (v, r) => ({ t: r() < 0.9 ? 'n' : 'out', n: v.num + (r() < 0.9 ? 1 : 0) })])),
  fruit: (v, r) => (r() < 0.95 ? { t: 'n', n: v.num + 1 + pick(r, 40), top: pick(r, 11), k: pick(r, 3) } : r() < 0.2 ? { t: 'out', n: v.num } : { t: 'n', n: -1 }),
  code: (v, r) => (v.phase === 'hint' ? { t: 'clue', i: v.i, w: ['Quatsch', 'Wasser', 'Xylofon', v.words[0]][pick(r, 4)], n: 1 + pick(r, 4) } : r() < 0.1 ? { t: 'stop', i: v.i } : { t: 'pick', i: v.i, k: pick(r, 20) }),
  sudoku: (v, r) => (r() < 0.02 ? { t: 'tip', i: -1 } : { t: 'set', i: pick(r, 81), v: 1 + pick(r, 9) }),
  piano: (v, r) => (r() < 0.95 ? { t: 'n', n: v.num + 1 + pick(r, 4) } : { t: 'done', ms: 5000 + pick(r, 20000) }),
  nine: (v, r) => ({ i: pick(r, 81) }),
  who: (v, r) => (v.phase === 'reply' ? { t: 'reply', a: pick(r, 3) } : r() < 0.1 ? { t: 'guess', i: pick(r, 24) } : r() < 0.1 ? { t: 'own', w: 'Mag sie Eis?' } : r() < 0.1 ? { t: 'flip', i: pick(r, 24) } : { t: 'ask', q: pick(r, 14) }),
  mines: (v, r) => ({ i: pick(r, v.open.length), radar: r() < 0.1 || undefined }),
  rps: (v, r) => ({ o: pick(r, 5), n: v.round }),
  bluff: (v, r) => (v.phase === 'roll' ? { t: 'roll', n: v.n } : v.phase === 'say' ? { t: 'say', n: v.n, v: pick(r, 21) } : { t: r() < 0.5 ? 'doubt' : 'trust', n: v.n }),
  canvas: (v, r) => ({ t: r() < 0.5 ? 'ok' : 'theme' }),
  puzzle: (v, r) => { const a = v.at.findIndex((k, i) => k !== i); return r() < 0.3 ? { t: 'swap', a: pick(r, v.n), b: pick(r, v.n) } : { t: 'swap', a, b: v.at.indexOf(a) }; },
  meld: (v, r) => ({ t: 'write', n: v.i, w: DRAW_WORDS[pick(r, r() < 0.3 ? 12 : DRAW_WORDS.length)] }),
  wave: (v, r) => (v.phase === 'show' ? { t: 'next', n: v.i } : v.phase === 'dial' ? { t: 'set', n: v.i, v: pick(r, 101) } : r() < 0.1 ? { t: 'swap', n: v.i } : { t: 'clue', n: v.i, w: 'Badewasser' }),
  touch: (v, r) => ({ t: r() < 0.1 ? 'done' : 'x', n: v.i }),
  monster: (v, r) => (v.phase === 'show' ? { t: 'next' } : { t: 'part', n: v.i, d: r() < 0.2 ? '' : r() < 0.2 ? 'kaputt' : '110a0a1e1o.f5b48c' }),
  map: (v, r) => (v.phase === 'show' ? { t: 'next', n: v.i } : r() < 0.1 ? { t: 'done', n: v.i } : { t: 'pin', n: v.i, x: r() * 1100, y: r() * 1100, go: r() < 0.3 }),
  more: (v, r) => ({ n: v.n, x: pick(r, 3) }),
  poker: (v, r) => { if (v.phase === 'show') return { t: 'next', n: v.i }; if (v.phase === 'guess') return { t: 'guess', n: v.i, v: pick(r, 5000) }; const x = r(); return { t: x < 0.1 ? 'fold' : x < 0.6 ? 'call' : 'raise', n: v.i, k: v.step, v: 1 + pick(r, 20) }; },
  brag: (v, r) => { if (v.phase === 'show') return { t: 'next', n: v.n }; if (v.phase === 'bid') return r() < 0.3 ? { t: 'prove', n: v.n } : { t: 'bid', n: v.n, v: v.bid + 1 + pick(r, 3) }; const i = v.words.findIndex((w) => w.ok === null); return i >= 0 && r() < 0.5 ? { t: 'judge', n: v.n, i, ok: r() < 0.5 } : r() < 0.01 ? { t: 'stop', n: v.n } : { t: 'word', n: v.n, w: r() < 0.2 ? 'Quatsch' + pick(r, 50) : BRAG[v.t].list[pick(r, BRAG[v.t].list.length)][0] }; },
  gang: (v, r) => { if (v.phase === 'show') return { t: 'next', n: v.i }; if (v.phase === 'last') return { t: 'name', n: v.i, v: pick(r, 4) }; if (v.mode === 'co') return r() < 0.03 ? { t: 'hint', n: v.i } : v.sel.length === 4 ? { t: 'try', n: v.i } : { t: 'tap', n: v.i, v: pick(r, 16) };
    const g = GANG[pick(r, GANG.length)].words, fit = v.board.map((w, i) => i).filter((i) => g.includes(v.board[i])); return { t: 'try', n: v.i, w: fit.length >= 4 ? fit.slice(0, 4) : [0, 1, 2, 3].map(() => pick(r, 16)) }; },
  time: (v, r) => (v.phase === 'show' ? { t: 'next', n: v.n } : { t: 'put', n: v.n, v: pick(r, v.line.length + 1) }),
  tug: (v, r) => ({ t: 'go', i: v.from, v: pick(r, 2) }),
  klotz: (v, r) => (v.mode === 'team' ? (r() < 0.1 ? { t: 'swap', i: v.i } : { t: 'put', i: v.i - (r() < 0.05), r: pick(r, 4), x: pick(r, 13) - 1, y: pick(r, 6) - 2 }) : r() < 0.06 ? { t: 'hex', k: K.HEX[pick(r, 6)] } : { t: r() < 0.97 ? 'n' : 'out', i: v.i + 1, n: pick(r, 4), k: 9 - pick(r, 9), d: r() < 0.5 }),
  swipe: (v, r) => ({ t: 'swipe', i: v.n, yes: r() < 0.5 }),
  talk: (v, r) => ({ t: r() < 0.5 ? 'next' : r() < 0.5 ? 'love' : 'swap', n: v.i }),
  story: (v, r) => (v.phase === 'read' ? { t: 'next' } : { t: 'write', n: v.i, w: r() < 0.1 ? 'x' : 'ein Papagei' }),
  wheel: (v, r) => { const x = r(); return x < 0.1 ? { t: 'end' } : x < 0.5 ? { t: 'spin' } : x < 0.8 ? { t: 'add', w: 'Neu' } : { t: 'del', i: 0, w: v.list[0] }; },
};
const HEAVY = { checkers: 25, mill: 25, darts: 15, pool: 12, chess: 12, hunt: 12, golf: 25 };
const move = (id, v, r) => (v.series?.show ? { t: '_next' } : BOTS[id](v, r));
// Zufällige Einstellungen, damit alle Modi drankommen
const someOptions = (id, r) => Object.fromEntries(Object.entries(GAMES[id].options || {}).map(([k, d]) => [k, d.values[pick(r, d.values.length)][0]]));
const only = process.env.GAMES?.split(',');
const room = (rng) => { const x = Room.create('TEST22', { id: 'a', name: 'A' }, rng); x.rng = rng; x.d.players[1] = { id: 'b', name: 'B' }; return x; };

for (const id of Object.keys(GAMES).filter((k) => !only || only.includes(k))) {
  test(`${id}: Partien enden mit gültigem Ergebnis`, () => {
    const r = seeded(id.length * 7919), x = room(r);
    let now = 1e12; const wins = [0, 0, 0];
    assert.ok(x.act(0, { t: 'propose', g: id, o: { quatsch: 1 } }, now));
    assert.ok(!x.act(0, { t: 'accept', g: id }, now), 'eigener Vorschlag');
    assert.ok(x.act(1, { t: 'accept', g: id }, now));
    for (let game = 0; game < (HEAVY[id] || 60); game++) {
      let steps = 0;
      while (x.d.phase === 'game') {
        assert.ok(++steps < 200000, 'Partie endet nicht');
        const p = pick(r, 2), v = x.view(p, now);
        x.act(p, { t: 'game', seq: x.d.seq, a: move(id, v.game.v, r) }, now);
        now += 250; x.tick(now, 250, false);
        if (steps % 50 === 0) x.d = JSON.parse(JSON.stringify(x.d)); // Neuladen des Erstellers
      }
      assert.equal(x.d.phase, 'result');
      assert.ok([-1, 0, 1].includes(x.d.result.winner));
      wins[x.d.result.winner + 1]++;
      x.view(0); x.view(1);
      const R = x.d.result; assert.ok(R.text); if (R.co) { assert.equal(R.winner, -1); assert.ok(R.title && R.head.length); } for (const w of R.rows || []) { assert.equal(w.length, R.co ? 2 : 3); assert.ok(w.every((k) => k !== undefined && k !== null && !Number.isNaN(k)), w.join()); }
      if (game % 3 === 2) { x.act(0, { t: 'lobby', seq: x.d.seq }, now); x.act(1, { t: 'propose', g: id, o: someOptions(id, r) }, now); assert.ok(x.act(0, { t: 'accept', g: id }, now)); continue; }
      x.act(0, { t: 'again', seq: x.d.seq }, now);
      assert.equal(x.d.phase, 'result', 'Revanche braucht beide');
      x.act(1, { t: 'again', seq: x.d.seq }, now);
    }
    assert.deepEqual(x.d.score, [wins[1], wins[2]]);
  });
  test(`${id}: unsinnige Aktionen richten nichts an`, () => {
    const x = room(seeded(3)); x.act(0, { t: 'propose', g: id }); x.act(1, { t: 'accept', g: id });
    const before = JSON.stringify(x.d.game.s);
    for (const a of [null, 5, {}, { t: 'x' }, { c: -1 }, { c: 1.5 }, { i: 99 }, { t: 'play', id: 'z' }, { t: 'score', f: 0 }, { t: 'guess', w: 7 }, { t: 'pick', o: 9 }, { t: 'place', f: [{}] }])
      for (const p of [0, 1]) x.act(p, { t: 'game', seq: x.d.seq, a });
    assert.equal(JSON.stringify(x.d.game.s), before);
  });
}

test('Starten und Vorschlagen: der Ersteller startet, der Gast schlägt vor', () => {
  const fresh = () => room(seeded(7)), at = 1e12, go = (x, p, g, o) => x.act(p, { t: 'propose', g, o }, at);
  let x = fresh(); // Der Ersteller startet, ohne Antwort geht es nach dem Vorlauf von selbst los.
  assert.ok(go(x, 0, 'connect')); assert.equal(x.d.phase, 'lobby'); assert.ok(x.view(1, at).proposal.left > 5000);
  for (let t = 0; t < 11000; t += 200) x.tick(at + t, 200, false); assert.equal(x.d.phase, 'lobby');
  for (let t = 11000; t < 12400; t += 200) x.tick(at + t, 200, false); assert.equal(x.d.phase, 'game');
  x.act(0, { t: 'lobby', seq: x.d.seq }); go(x, 0, 'connect'); assert.ok(x.view(1, at).proposal.left <= 5000, 'bekanntes Spiel startet schneller');
  x = fresh(); go(x, 0, 'chess'); for (let t = 0; t < 60000; t += 200) x.tick(at + t, 200, true); assert.equal(x.d.phase, 'lobby', 'ohne Gast läuft kein Vorlauf'); assert.ok(x.act(1, { t: 'accept', g: 'chess' })); assert.equal(x.d.phase, 'game');
  x = fresh(); go(x, 0, 'chess'); assert.ok(!x.act(0, { t: 'hold', g: 'chess' })); assert.ok(x.act(1, { t: 'hold', g: 'chess' })); for (let t = 0; t < 60000; t += 200) x.tick(at + t, 200, false); assert.equal(x.d.phase, 'lobby', 'Gast liest noch'); assert.ok(x.act(1, { t: 'accept', g: 'chess' }));
  x = fresh(); // Ein Vorschlag vom Gast startet nichts und sperrt nichts.
  assert.ok(go(x, 1, 'pool', { wins: 2 })); for (let t = 0; t < 60000; t += 200) x.tick(at + t, 200, false); assert.equal(x.d.phase, 'lobby'); assert.equal(x.view(0, at).proposal.left, 0);
  assert.ok(!x.act(1, { t: 'accept', g: 'pool' }), 'Gast startet nicht selbst'); assert.ok(go(x, 1, 'golf')); assert.equal(x.d.proposal.g, 'golf', 'neuer Vorschlag ersetzt den alten');
  assert.ok(go(x, 0, 'darts')); assert.deepEqual([x.d.proposal.g, x.d.proposal.by], ['darts', 0], 'Ersteller darf etwas anderes starten'); assert.ok(!go(x, 1, 'golf'), 'zu spät');
  assert.ok(!x.act(1, { t: 'decline', g: 'golf', by: 1 }), 'veraltetes Zurückziehen trifft nicht den Start'); assert.ok(x.act(1, { t: 'decline', g: 'darts', by: 0 })); assert.equal(x.d.proposal, null);
  go(x, 1, 'pool', { wins: 2 }); assert.ok(go(x, 0, 'pool', { wins: 3 })); assert.equal(x.d.phase, 'game'); assert.equal(x.d.game.o.wins, 3, 'Einstellung des Erstellers zählt');
});

test('Spieleabend: Plan, Punkte, Tauschen, Stechen, vorzeitiges Ende', () => {
  const both = (x, a) => { assert.ok(x.act(0, a())); assert.ok(x.act(1, a())); }, go = (x) => both(x, () => ({ t: 'cup', seq: x.d.seq, i: x.d.cup.i })), again = (x) => both(x, () => ({ t: 'again', seq: x.d.seq }));
  const fake = (x, w) => { const G = GAMES[x.d.game.id], old = [G.result, G.action]; G.result = () => ({ winner: w, text: 't' }); G.action = () => true; x.act(0, { t: 'game', seq: x.d.seq, a: {} }); [G.result, G.action] = old; };
  const evening = (o, wins) => { const x = room(seeded(9)); x.act(0, { t: 'propose', g: 'cup', o }); assert.ok(x.act(1, { t: 'accept', g: 'cup' })); assert.equal(x.d.phase, 'cup'); assert.equal(new Set(x.d.cup.ids).size, o.n); for (const w of wins) { assert.equal(x.d.cup.over, false); go(x); assert.equal(x.d.phase, 'game'); assert.ok(x.view(1).game.v); fake(x, w); assert.equal(x.d.phase, 'result'); again(x); assert.equal(x.d.phase, 'cup'); x.d = JSON.parse(JSON.stringify(x.d)); } return x; };
  let x = evening({ n: 3, pool: 'mix', bet: 'ehre' }, [0, 1, 1]); assert.deepEqual(x.d.cup.w, [1, 3]); assert.ok(x.d.cup.over); assert.deepEqual(x.view(0).tally.cup, [0, 1]); assert.deepEqual(x.d.score, [1, 2]); // letztes Spiel zählt doppelt
  go(x); assert.equal(x.d.cup.i, 0); assert.ok(!x.d.cup.over); // noch ein Abend
  x = evening({ n: 3, pool: 'kopf', bet: 'ehre' }, [0, 0, 1]); assert.ok(!x.d.cup.over); assert.equal(x.d.cup.ids[3], 'rps'); go(x); assert.equal(x.d.game.id, 'rps'); fake(x, 1); again(x); assert.deepEqual(x.d.cup.w, [2, 3]); assert.ok(x.d.cup.over);
  x = evening({ n: 5, pool: 'action', bet: 'massage' }, [0, 0, 0, 0]); assert.ok(x.d.cup.over, 'vorzeitig entschieden');
  x = evening({ n: 5, pool: 'action', bet: 'ehre' }, [0, 0, 0]); assert.ok(!x.d.cup.over); // noch 3 Punkte zu holen
  const old = x.d.cup.ids[3], s = { t: 'cup', seq: x.d.seq, i: 3, swap: true }; assert.ok(x.act(0, s)); assert.notEqual(x.d.cup.ids[3], old); assert.ok(!x.act(0, s), 'nur einmal tauschen'); assert.ok(x.act(1, s));
  assert.ok(x.act(1, { t: 'lobby', seq: x.d.seq })); assert.equal(x.d.cup, null); assert.equal(x.view(0).cup, null);
});
test('Geheimes bleibt beim Gegner verborgen', () => {
  const x = room(seeded(5)); const start = (g) => { if (x.d.phase !== 'lobby') x.act(0, { t: 'lobby', seq: x.d.seq }); x.act(0, { t: 'propose', g }); x.act(1, { t: 'accept', g }); };
  const g = (p, a) => x.act(p, { t: 'game', seq: x.d.seq, a });
  start('ships'); g(0, { t: 'place', f: randomFleet(seeded(1)) });
  assert.deepEqual(x.view(1).game.v.found, []); assert.equal(x.view(1).game.v.mine, null);
  start('hunt'); assert.equal(x.view(0).game.v.missed, null); assert.equal(x.view(0).game.v.all, undefined);
  start('word'); assert.equal(x.view(0).game.v.word, null); assert.ok(!JSON.stringify(x.view(0)).includes(x.d.game.s.words[0]));
  start('draw'); const d = x.d.game.s.drawer; g(d, { t: 'pick', o: 0 }); assert.equal(x.view(1 - d).game.v.word, null); assert.ok(x.view(d).game.v.word);
  start('know'); g(0, { t: 'pick', step: 'answer', o: 1 }); const v = x.view(1).game.v; assert.equal(v.theirs, null); assert.deepEqual(v.done, [true, false]);
  start('cards'); assert.equal(typeof x.view(1).game.v.theirs, 'number');
  start('memory'); assert.ok(x.view(0).game.v.cards.every((c) => c === -1));
});
test('Neue Quizspiele: Inhalte stimmen in sich', () => {
  const uniq = (l, what) => assert.equal(new Set(l).size, l.length, what + ' doppelt: ' + l.filter((x, i) => l.indexOf(x) !== i));
  for (const [k, l] of Object.entries(PLACES)) { uniq(l.map((p) => p[1]), k); for (const p of l) { const m = MAPS[k], [x, y] = toMap(k, p[2], p[3]); assert.ok(x > 0 && y > 0 && x < m.w && y < m.h, `${p[1]} liegt neben der Karte`); assert.ok(km(toEarth(k, x, y), [p[2], p[3]]) < 2, p[1]); assert.equal(points(k, gap(k, [x, y], p)), 100, p[1]); } assert.ok(l.length >= 20, k); }
  uniq(MORE.map((t) => t.name + t.ask), 'Mehr oder weniger'); for (const t of MORE) { uniq(t.rows.map((r) => r[1]), t.name); for (const r of t.rows) assert.ok(Number.isFinite(r[2]) && t.show(r[2]), r[1]); }
  uniq(POKER.map((q) => q[0]), 'Schätzpoker'); for (const q of POKER) { assert.ok(Number.isInteger(q[1]) && q[1] >= 0, q[0]); assert.ok(q[3] && q[4], q[0]); }
  uniq(BRAG.map((t) => t.q), 'Große Klappe'); for (const t of BRAG) { uniq(t.list.map((e) => e[0]), t.q); t.list.forEach((e, i) => e.forEach((w) => assert.equal(find(BRAG.indexOf(t), w), i, `${t.q}: ${w}`))); }
  uniq(GANG.map((g) => g.name), 'Viererbande'); for (const g of GANG) { uniq(g.words, g.name); assert.ok(g.words.length >= 4, g.name); }
  for (const [k, d] of Object.entries(DECKS)) { uniq(d[2].map((e) => e[2]), k); for (const e of d[2]) assert.ok(Number.isInteger(e[0]) && e[0] < 2027, e[2]); }
});
test('Viererbande: jedes Rätsel hat genau eine Lösung', () => {
  const r = seeded(11), ctx = { rng: r, int: (n) => pick(r, n), shuffle: (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = pick(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
  for (let n = 0; n < 150; n++) { const q = puzzle(ctx, n % GANG.length, []); assert.equal(new Set(q.sets.flat()).size, 16); assert.equal(solutions(q.sets.flat()).length, 1, q.sets.join(' | ')); }
});
test('Tauziehen: Aufgaben sind lösbar, die Antwort steht mal links, mal rechts', () => {
  const r = seeded(4), side = [0, 0], kinds = new Set(), ctx = { rng: r, int: (n) => pick(r, n), shuffle: (a) => [...a].map((v) => [r(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]), fresh: (k, t, n, from = [...Array(t).keys()]) => ctx.shuffle(from).slice(0, n) };
  for (let i = 0; i < 60; i++) for (const t of tasks(ctx, 30)) { assert.ok(KINDS[t[0]].name); assert.ok(t[2] && t[3] && t[2] !== t[3], t.join()); assert.ok(t[4] === 0 || t[4] === 1); side[t[4]]++; kinds.add(t[0]); if (/^\d+ [+×−-] \d+$/.test(t[1])) { const [a, o, b] = t[1].split(' '); assert.equal(+t[2 + t[4]], o === '+' ? +a + +b : o === '×' ? a * b : a - b, t.join()); } }
  assert.equal(kinds.size, Object.keys(KINDS).length); assert.ok(Math.abs(side[0] - side[1]) < 500, side.join());
});
test('Schätzpoker: Chips gehen nie verloren, Schätzungen bleiben verdeckt', () => {
  const r = seeded(8), x = room(r); let now = 1e12; x.act(0, { t: 'propose', g: 'poker', o: { hands: 12 } }, now); x.act(1, { t: 'accept', g: 'poker' }, now);
  for (let k = 0; x.d.phase === 'game'; k++) { assert.ok(k < 20000); const s = x.d.game.s, p = pick(r, 2), v = x.view(p, now).game.v; if (s.phase !== 'show') { assert.equal(s.chips[0] + s.chips[1] + s.in[0] + s.in[1], 2 * CHIPS); assert.equal(v.theirs, null); } assert.ok(s.chips.every((c) => c >= 0)); x.act(p, { t: 'game', seq: x.d.seq, a: BOTS.poker(v, r) }, now); now += 250; x.tick(now, 250, false); }
});
test('Tauziehen: Meine Tipps stören Robo nicht beim Nachdenken', () => { // Ändert sich einer dieser Werte, fängt er von vorn an (js/room/solo.js)
  const keys = eval(readFileSync(new URL('../js/room/solo.js', import.meta.url), 'utf8').match(/const KEYS = (\[.*?\]);/)[1]), x = room(seeded(2)); let now = 1e12; x.act(0, { t: 'propose', g: 'tug' }, now); x.act(1, { t: 'accept', g: 'tug' }, now); while (x.view(1, now).game.v.phase !== 'play') { now += 200; x.tick(now, 200, false); }
  const sees = () => JSON.stringify(keys.map((k) => x.view(1, now).game.v[k])), before = sees(); for (let i = 0; i < 4; i++) assert.ok(x.act(0, { t: 'game', seq: x.d.seq, a: { t: 'go', i, v: x.d.game.s.r.list[i][4] } }, now)); assert.equal(sees(), before);
});
test('Fernweh und Zeitreise verraten vorher nichts', () => {
  const x = room(seeded(6)), start = (g) => { if (x.d.phase !== 'lobby') x.act(0, { t: 'lobby', seq: x.d.seq }); x.act(0, { t: 'propose', g }); x.act(1, { t: 'accept', g }); }, go = (p, a) => x.act(p, { t: 'game', seq: x.d.seq, a });
  start('map'); assert.ok(go(0, { t: 'pin', n: 0, x: 200, y: 300, go: 1 })); let v = x.view(1).game.v; assert.deepEqual(v.pin, [null, null]); assert.deepEqual(v.done, [true, false]); assert.equal(v.at, null); assert.equal(v.info, null);
  start('time'); go(0, { t: 'put', n: 0, v: 0 }); v = x.view(1).game.v; assert.equal(v.year, null); assert.equal(v.put, null); assert.deepEqual(v.done, [true, false]);
  start('more'); go(0, { n: 0, x: 1 }); v = x.view(1).game.v; assert.equal(v.b[2], null); assert.equal(v.right, null); assert.equal(v.theirs, null); assert.deepEqual(v.done, [true, false]);
});
test('Pause hält die Spieluhr an', () => {
  const x = room(seeded(5)); let now = 1e12; x.act(0, { t: 'propose', g: 'quiz' }, now); x.act(1, { t: 'accept', g: 'quiz' }, now);
  const left = x.view(0, now).game.left;
  for (let i = 0; i < 200; i++) { now += 200; x.tick(now, 200, true); }
  assert.equal(x.view(0, now).game.left, left); assert.equal(x.view(0).game.v.k, 'load');
  now += 1000; x.act(0, { t: 'lobby', seq: x.d.seq }, now); x.act(0, { t: 'propose', g: 'chess', o: { time: 3 } }, now); x.act(1, { t: 'accept', g: 'chess' }, now);
  for (let i = 0; i < 100; i++) { now += 200; x.tick(now, 200, true); }
  assert.equal(x.view(0, now).game.left, 180000);
});
test('Wortduell: doppelte Buchstaben', () => {
  assert.deepEqual(marks('TASSE', 'SSSSS'), [0, 0, 2, 2, 0]);
  assert.deepEqual(marks('KATZE', 'TASTE'), [1, 2, 0, 0, 2]);
});
test('Würfelwertung', () => {
  assert.equal(worth(8, [3, 3, 5, 5, 5]), 25); assert.equal(worth(8, [5, 5, 5, 5, 5]), 0);
  assert.equal(worth(9, [1, 2, 3, 4, 6]), 30); assert.equal(worth(10, [2, 3, 4, 5, 6]), 40); assert.equal(worth(10, [1, 2, 3, 4, 6]), 0);
  assert.equal(worth(11, [4, 4, 4, 4, 4]), 50); assert.equal(worth(6, [4, 4, 4, 1, 2]), 15); assert.equal(worth(5, [6, 6, 1, 2, 3]), 12);
});
test('Inhalte sind vollständig', () => {
  assert.ok(WORDS.every((w) => /^[A-Z]{5}$/.test(w))); assert.equal(new Set(WORDS).size, WORDS.length);
  assert.equal(new Set(DRAW_WORDS.map(norm)).size, DRAW_WORDS.length);
  for (const { q, o } of QUIZ) assert.equal(new Set(o).size, 4, q); assert.equal(new Set(QUIZ.map((x) => x.q)).size, QUIZ.length);
  for (let c = 0; c < CATEGORIES.length; c++) for (const l of [1, 2]) assert.ok(pool(l, c).length >= 4, CATEGORIES[c] + l);
  for (const [q, a, , lo, hi, st] of GUESSES) assert.ok(a > lo && a < hi && Number.isInteger((a - lo) / st), q); assert.equal(new Set(FACTS.map((x) => x[0])).size, FACTS.length);
  for (const q of QUESTIONS) { assert.ok(q.q); if (q.s === 'w') assert.equal(new Set(q.o).size, 4, q.q); }
  assert.ok(WORDS6.length > 100 && WORDS6.every((w) => /^[A-Z]{6}$/.test(w)));
  for (let i = 0; i < 50; i++) assert.ok(!badShips(randomFleet(seeded(i))).some(Boolean));
});
test('Quiz: Stoff für die Sonderrunden ist gültig', () => {
  const one = (l, w) => assert.equal(new Set(l).size, l.length, w);
  for (const t of TABLES) { one(t.rows.map((r) => r[0]), t.sort); one(t.rows.map((r) => r[1]), t.sort); assert.ok(t.rows.length >= 5 && t.ask && t.sort.endsWith('?') && t.show(3)); }
  for (const k of [0, 1, 2]) one(LANDS.map((l) => l[k]), 'Länder'); assert.ok(LANDS.every((l) => /^[A-Z]{2}$/.test(l[1]) && flag(l[1]).length === 4));
  for (const [, ins, outs] of GROUPS) { one([...ins, ...outs], ins[0]); assert.ok(ins.length > 3 && outs.length > 2); }
  for (const [a, hints, w] of RIDDLES) { one([a, ...w], a); assert.equal(hints.length, 4); assert.equal(w.length, 3); for (const h of hints) assert.ok(!h.toLowerCase().includes(a.toLowerCase()), `${a} verrät sich: ${h}`); }
});
test('Quiz: Lügen und Schubladen sind gültig, jedes Thema hat genug Fragen', () => {
  for (const [q, real, fake] of LIES) { assert.equal(q.split('…').length, 2, q); assert.equal(new Set([real, ...fake].map(norm)).size, 4, q); assert.ok([real, ...fake].every((w) => w.length <= 26), q); }
  for (const d of DUOS) { assert.equal(d.length, 6); assert.equal(d[4].length, 9, d[0]); assert.equal(d[5].length, 9, d[1]); assert.equal(new Set([...d[4], ...d[5]]).size, 18, d[0]); }
  assert.equal(readFileSync(new URL('../js/games/quiz/cards.js', import.meta.url), 'utf8').match(/SIGN = \[(.*)\]/)[1].split(', ').length, CATEGORIES.length); CATEGORIES.forEach((c, i) => { for (const l of [0, 1, 2]) assert.ok(pool(l, i).length > 9, `${c} Stufe ${l}`); });
  const key = (q) => norm(q.q); assert.equal(new Set(QUIZ.map(key)).size, QUIZ.length, 'gleiche Frage zweimal');
});
// Spielt eine ganze Partie mit Zufallszügen und gibt jede neue Karte an see weiter.
const play = (x, r, o, now, see = () => {}) => {
  x.act(0, { t: 'propose', g: 'quiz', o }, now); x.act(1, { t: 'accept', g: 'quiz' }, now); let at = -1, k = 0; const g = x.d.game;
  while (x.d.phase === 'game') { assert.ok(++k < 20000, 'hängt'); const s = x.d.game.s; if (s.phase === 'play' && at !== s.i) { at = s.i; see(s, s.plan[s.i]); } const p = pick(r, 2); x.act(p, { t: 'game', seq: x.d.seq, a: move('quiz', x.view(p, now).game.v, r) }, now); now += 400; x.tick(now, 400, false); }
  return [now, g.s, x.d.result];
};
test('Quiz: Auch nach vielen Partien kommt kaum etwas doppelt', () => {
  for (const mode of ['show', 'wall']) {
    const r = seeded(77), x = room(r), seen = {}, shows = new Set(); let now = 1e12, s;
    for (let g = 0; g < 20; g++) {
      [now, s] = play(x, r, { mode }, now, (s, c) => { const l = c.k === 'mc' && (!c.g || c.g === 'trust') ? [s.q.q] : c.k === 'est' ? ['est' + s.q] : c.k === 'blitz' ? s.list.map((f) => 'f' + f) : c.g === 'riddle' ? [s.q.hints[0]] : c.k === 'fib' ? [LIES[s.lie.q][0]] : []; if (!c.fin) for (const k of l) seen[k] = (seen[k] || 0) + 1; });
      shows.add(s.played.join()); x.act(0, { t: 'lobby', seq: x.d.seq }, now);
    }
    const twice = Object.values(seen).filter((n) => n > 1).length; assert.ok(Object.keys(seen).length > 200 && twice < 6, `${mode}: ${twice} doppelt von ${Object.keys(seen).length}`); if (mode === 'show') assert.ok(shows.size > 15, `nur ${shows.size} verschiedene Abläufe`);
  }
});
test('Quiz: Jede Spielart läuft in jeder Länge, Schwierigkeit und Themenauswahl durch', () => {
  const r = seeded(12), kinds = new Set(); let now = 1e12;
  for (const mode of ['show', 'wall', 'ko', 'team']) for (const size of ['short', 'normal', 'long']) for (const topics of ['all', 'know', 'fun', 'life']) for (const lv of ['easy', 'mix', 'hard']) {
    const x = room(r), [end, s, res] = play(x, r, { mode, size, topics, lv }, now, (s, c) => { kinds.add(c.g || c.k); if (c.k === 'mc' && !c.g && !c.fin && lv !== 'mix' && mode === 'show') assert.ok(lv === 'easy' ? s.q.lv < 2 : s.q.lv > 0, `${lv}: Stufe ${s.q.lv}`); }); now = end;
    assert.equal(!!res.co, mode === 'team'); if (mode === 'ko') assert.ok(res.winner >= 0 && s.life.includes(0)); if (mode === 'wall') assert.ok(s.wall.open.every((o) => !o)); if (mode !== 'team') assert.ok(s.pts.every((n) => Number.isInteger(n) && n >= 0));
  }
  for (const k of ['load', 'next', 'cat', 'topics', 'wall', 'bet', 'mc', 'world', 'odd', 'riddle', 'trust', 'fib', 'blitz', 'more', 'dis', 'est', 'sort', 'all', 'bomb']) assert.ok(kinds.has(k), `${k} kam nie dran`);
});
test('Quiz: Runden, Joker, Lüge, Bombe und Wertung stimmen', () => {
  let now = 1e12, x, s; const g = (p, a) => x.act(p, { t: 'game', seq: x.d.seq, a: { n: s.i, ...a } }, now), v = (p) => x.view(p, now).game.v;
  const open = (o, seed = 3) => { x = room(seeded(seed)); x.act(0, { t: 'propose', g: 'quiz', o }, now); x.act(1, { t: 'accept', g: 'quiz' }, now); s = x.d.game.s; };
  const jump = (c) => { s.plan[s.i + 1] = { r: 0, t: 'warm', ...c }; s.phase = 'show'; s.ok = [false, false]; g(0, { t: 'next' }); g(1, { t: 'next' }); assert.equal(s.phase, 'play'); }, good = () => s.order.indexOf(0), bad = () => s.order.indexOf(1);
  open({}); assert.equal(v(0).k, 'load'); assert.ok(!g(0, { t: 'pick', o: ['half', 'half', 'spy'] })); assert.ok(!g(0, { t: 'pick', o: ['half', 'spy', 'swap'] })); assert.ok(g(0, { t: 'pick', o: ['half', 'again', 'dbl'] })); assert.ok(!g(0, { t: 'pick', o: ['half', 'spy', 'dbl'] })); assert.ok(g(1, { t: 'pick', o: ['steal', 'fog', 'spy'] }));
  // Ansage: erst wenn beide bereit sind, geht es los
  s.plan[s.i + 1] = { r: 0, t: 'riddle', k: 'mc', l: 2, g: 'riddle', say: 1 }; s.phase = 'show'; s.ok = [false, false]; g(0, { t: 'next' }); g(1, { t: 'next' }); assert.equal(s.phase, 'intro'); assert.ok(g(0, { t: 'next' })); assert.ok(!g(0, { t: 'next' })); assert.equal(s.phase, 'intro'); assert.ok(g(1, { t: 'next' })); assert.equal(s.phase, 'play');
  g(0, { t: 'pick', o: good(), left: 20000 }); now += 16500; g(1, { t: 'pick', o: good(), left: 0 }); assert.deepEqual(s.gain, [300, 300 - 60 * hintAt(5500)]);
  jump({ k: 'sort' }); const want = ranked(s.q); assert.ok(!g(0, { t: 'pick', o: [1, 1, 1, 1] })); g(0, { t: 'pick', o: want }); g(1, { t: 'pick', o: [want[1], want[0], want[2], want[3]] }); assert.deepEqual(s.gain, [300, 100]);
  // Joker: 50:50 lässt zwei weg, zweite Chance verzeiht einen Fehler, Klau und Risiko zählen
  s.run = [0, 0]; jump({ k: 'mc', l: 1 }); assert.ok(!g(0, { t: 'joker', k: 'spy' }), 'nicht ausgesucht'); assert.ok(g(0, { t: 'joker', k: 'half' })); assert.equal(v(0).hid.length, 2); assert.ok(!v(1).hid); assert.ok(!v(0).hid.includes(good())); assert.ok(!g(0, { t: 'joker', k: 'half' })); assert.ok(!g(0, { t: 'pick', o: v(0).hid[0] }));
  g(0, { t: 'joker', k: 'again' }); const wrong = [0, 1, 2, 3].find((o) => o !== good() && !v(0).hid.includes(o)); g(0, { t: 'pick', o: wrong, left: 0 }); assert.equal(s.a[0], null); assert.ok(v(0).slip); g(0, { t: 'joker', k: 'dbl' });
  assert.ok(g(1, { t: 'joker', k: 'fog' })); assert.ok(v(0).fog && !v(1).fog); g(1, { t: 'joker', k: 'spy' }); g(1, { t: 'joker', k: 'steal' }); assert.equal(v(1).theirs, null); now += 30000; const was = [...s.pts]; g(0, { t: 'pick', o: good(), left: 0 }); assert.equal(v(1).theirs, good()); g(1, { t: 'pick', o: good(), left: 0 }); assert.equal(s.gain[0] + s.gain[1], 2 * (v(0).pts) + v(0).pts); assert.ok(s.pts[0] >= was[0]);
  // Lügenrunde: die Wahrheit wird nicht angenommen, wer reinfällt, schenkt Punkte, die eigene Lüge ist gesperrt
  s.plan.splice(s.i + 2, 0, { r: 0, t: 'fib', k: 'mc', g: 'fib', l: 1 }); jump({ k: 'fib', t: 'fib' }); assert.ok(g(0, { t: 'pick', o: LIES[s.lie.q][1].toUpperCase() })); assert.equal(s.a[0], null); assert.equal(v(0).near, 1); assert.ok(!JSON.stringify(v(0)).includes(LIES[s.lie.q][1])); g(0, { t: 'pick', o: 'Blauer Elefant' }); assert.ok(!JSON.stringify(v(1)).includes('Blauer Elefant')); g(1, { t: 'pick', o: 'Kaputtes Rad' });
  assert.equal(v(0).g, 'fib'); const at = (w) => v(0).o.indexOf(w); assert.equal(v(0).own, at('Blauer Elefant')); assert.ok(!g(0, { t: 'pick', o: at('Blauer Elefant') })); g(0, { t: 'pick', o: good(), left: 0 }); g(1, { t: 'pick', o: at('Blauer Elefant'), left: 0 }); assert.deepEqual(s.gain, [400, 0]); assert.deepEqual(s.fooled, [1, 0]);
  // Vertrauensfrage
  s.run = [0, 0]; jump({ k: 'mc', l: 1, g: 'trust' }); assert.ok(!g(0, { t: 'pick', o: good(), left: 0 })); now += 40000; g(0, { t: 'pick', o: good(), left: 0, w: false }); g(1, { t: 'pick', o: bad(), left: 0, w: true }); assert.deepEqual(s.gain, [v(0).pts + 100, 100]);
  // Alle finden
  jump({ k: 'all', t: 'all' }); const yes = s.q.good.map((b, i) => (b ? i : -1)).filter((i) => i >= 0); assert.equal(yes.length, s.q.n); assert.equal(v(0).good, null); g(0, { t: 'pick', o: yes }); g(1, { t: 'pick', o: [0, 1, 2, 3, 4, 5, 6, 7, 8] }); assert.equal(s.gain[0], yes.length * 40 + 100); assert.equal(s.gain[1], Math.max(0, (2 * yes.length - 9) * 40));
  // Bombe: nur wer sie hat, darf antworten. Richtig gibt sie weiter, falsch bleibt sie.
  jump({ k: 'bomb', t: 'bomb' }); const p = s.by; assert.ok(!('a' in v(0).q)); assert.ok(!g(1 - p, { t: 'pick', m: 0, o: s.b.q.a })); assert.ok(g(p, { t: 'pick', m: 0, o: (s.b.q.a + 1) % s.b.q.o.length })); assert.equal(s.by, p); assert.ok(!g(p, { t: 'pick', m: 0, o: 0 })); assert.ok(g(p, { t: 'pick', m: 1, o: s.b.q.a })); assert.equal(s.by, 1 - p); now = s.deadline + 1; x.tick(now, 1, false); assert.equal(s.gain[p], 250); assert.equal(s.gain[1 - p], 0);
  // Wer hinten liegt, sucht die nächste Runde aus
  s.pts = [500, 200]; jump({ k: 'next' }); assert.equal(s.by, 1); assert.ok(!g(0, { t: 'choose', c: s.pick[0] })); assert.ok(!g(1, { t: 'choose', c: 'quatsch' })); const t = s.pick[2]; assert.ok(g(1, { t: 'choose', c: t })); assert.equal(s.plan[s.i].t, t);
  // Themen einmal neu mischen
  jump({ k: 'cat', t: 'theme' }); const b = s.by, old = [...s.cats]; assert.ok(!g(1 - b, { t: 'spin' })); assert.ok(g(b, { t: 'spin' })); assert.notDeepEqual(s.cats, old); assert.ok(!g(b, { t: 'spin' }));
  // K. o.: beide mit dem letzten Herz falsch ergibt ein Stechen
  open({ mode: 'ko', size: 'short' }, 4); for (const q of [0, 1]) g(q, { t: 'pick', o: BAG.ko.slice(0, TAKE.ko) }); s.life = [1, 1]; for (const q of [0, 1]) g(q, { t: 'pick', o: bad(), left: 0 }); assert.deepEqual(s.life, [1, 1]); assert.ok(s.tie); for (const q of [0, 1]) g(q, { t: 'next' }); g(0, { t: 'pick', o: good(), left: 0 }); g(1, { t: 'pick', o: bad(), left: 0 }); for (const q of [0, 1]) g(q, { t: 'next' }); assert.equal(x.d.result.winner, 0);
  // Zusammen: zählt erst, wenn beide dasselbe tippen. Joker gehören beiden.
  open({ mode: 'team', size: 'short' }, 5); g(s.by, { t: 'choose', c: s.cats[0] }); const hearts = s.life[0]; g(0, { t: 'pick', o: bad() }); g(1, { t: 'pick', o: good() }); assert.equal(s.phase, 'play'); assert.equal(v(0).theirs, good()); g(0, { t: 'joker', k: 'again' }); g(1, { t: 'pick', o: bad() }); assert.equal(s.phase, 'play'); assert.ok(v(1).slip && !v(1).jokers.again); g(0, { t: 'pick', o: good() }); g(1, { t: 'pick', o: good() }); assert.equal(s.phase, 'show'); assert.equal(s.life[0], hearts); assert.deepEqual(s.gain, [1, 1]);
});
test('Schiffe: Heiß & kalt, Salve und Treibgut halten ihre Regeln ein', () => {
  const fleet = [5, 4, 3, 3, 2].map((l, i) => ({ l, v: false, r: i * 2, c: 0 })), g = (x, p, a) => x.act(p, { t: 'game', seq: x.d.seq, a }, 1e12), go = (mode, seed = 4) => { const x = room(seeded(seed)); x.act(0, { t: 'propose', g: 'ships', o: { mode } }, 1e12); x.act(1, { t: 'accept', g: 'ships' }, 1e12); g(x, 0, { t: 'place', f: fleet }); g(x, 1, { t: 'place', f: fleet }); return x; };
  { const x = go('heat'), s = x.d.game.s.r, p = s.turn; g(x, p, { t: 'shoot', i: 8 }); assert.equal(x.view(p).game.v.heat[8], 4); assert.equal(s.turn, 1 - p); assert.ok(x.view(1 - p).game.v.heat.every((n) => !n)); }
  { const x = go('salve'), s = x.d.game.s.r, p = s.turn; assert.ok(!g(x, p, { t: 'shoot', i: 1 })); assert.ok(!g(x, p, { t: 'shoot', l: [1, 2, 3] })); assert.ok(!g(x, p, { t: 'shoot', l: [1, 1, 2, 3, 4] })); assert.ok(g(x, p, { t: 'shoot', l: [80, 81, 9, 19, 29] })); assert.equal(s.turn, 1 - p); assert.deepEqual(x.view(p).game.v.salvo[1 - p], 4); assert.ok(!g(x, 1 - p, { t: 'shoot', l: [80, 81, 9, 19, 29] })); }
  for (let seed = 1; seed < 8; seed++) { const x = go('crates', seed), s = x.d.game.s.r, own = fleet.flatMap((q) => Array.from({ length: q.l }, (_, i) => q.r * 10 + i)); assert.ok(s.boxes.flat().every((b) => !own.includes(b.i))); assert.ok(!JSON.stringify(x.view(0).game.v.crates).includes('mine'), 'Inhalt bleibt geheim');
    const open = (k) => { const p = s.turn, b = s.boxes[1 - p].find((q) => q.k === k && !q.open); g(x, p, { t: 'shoot', i: b.i }); return p; };
    let p = open('twice'); assert.equal(s.turn, p); const miss = () => s.shots[1 - s.turn].findIndex((v, i) => !v && !own.includes(i) && !s.boxes[1 - s.turn].some((b) => b.i === i)); g(x, p, { t: 'shoot', i: miss() }); assert.equal(s.turn, p); g(x, p, { t: 'shoot', i: miss() }); assert.equal(s.turn, 1 - p);
    p = open('mine'); assert.equal(s.turn, 1 - p); g(x, 1 - p, { t: 'shoot', i: miss() }); assert.equal(s.turn, 1 - p, 'andere Person ist nochmal dran'); g(x, 1 - p, { t: 'shoot', i: miss() }); assert.equal(s.turn, p);
    p = open('scope'); assert.ok(own.includes(x.view(p).game.v.spots[0])); const n = s.shots[p].filter(Boolean).length; p = open('bomb'); assert.ok(s.shots[1 - p].filter(Boolean).length >= n + 5); }
});
test('Schachregeln: Anzahl der Züge stimmt mit bekannten Werten', () => {
  const perft = (s, d) => (d ? legal(s).reduce((n, m) => n + perft(apply(s, m), d - 1), 0) : 1);
  assert.equal(perft(START, 3), 8902);
  const kiwi = { b: 'r...k..rp.ppqpb.bn..pnp....PN....p..P.....N..Q.pPPPBBPPPR...K..R', w: true, c: 'KQkq', e: -1 };
  assert.deepEqual([perft(kiwi, 1), perft(kiwi, 2)], [48, 2039]);
});
test('Billard: gleicher Stoß ergibt immer dasselbe Bild, nichts verlässt den Tisch', () => {
  const x = room(seeded(9)); x.act(0, { t: 'propose', g: 'pool' }); x.act(1, { t: 'accept', g: 'pool' });
  const b = x.d.game.s.r.balls, shot = { dx: 137, dy: -9900, pw: 100, sp: 1 }, a = run(b, shot);
  assert.deepEqual(a, run(JSON.parse(JSON.stringify(b)), shot));
  assert.ok(a.balls.every((q) => !q || (q[0] > 0 && q[0] < 100 && q[1] > 0 && q[1] < 200)));
  assert.ok(a.balls.filter((q, i) => q && b[i] && Math.hypot(q[0] - b[i][0], q[1] - b[i][1]) > 3).length > 8, 'Anstoß verteilt die Kugeln');
});
test('Vier gewinnt: Bombe sprengt, Steine rutschen nach; Serien zählen Sätze', () => {
  const x = room(seeded(4)); x.act(0, { t: 'propose', g: 'connect', o: { wins: 2, mode: 'power' } }); x.act(1, { t: 'accept', g: 'connect' });
  const s = x.d.game.s, g = (p, a) => x.act(p, { t: 'game', seq: x.d.seq, a }), f = s.r.turn, o = 1 - f;
  for (const [p, c] of [[f, 0], [o, 1], [f, 0], [o, 1], [f, 0]]) assert.ok(g(p, { c }));
  assert.ok(g(o, { c: 1, use: 'bomb' })); assert.equal(s.r.b[28], -1); assert.equal(s.r.b[35], f);
  assert.ok(!lineAt(s.r.b, 35));
  while (!s.show) { const p = s.r.turn; if (!g(p, { c: p === f ? 5 : 3 })) g(p, { c: p === f ? 6 : 2 }); if (x.d.phase !== 'game') break; }
  assert.equal(s.w[0] + s.w[1], 1); assert.equal(x.d.phase, 'game');
  assert.ok(g(0, { t: '_next' })); assert.ok(!g(0, { t: '_next' })); assert.ok(g(1, { t: '_next' })); assert.equal(s.n, 1); assert.equal(s.r.turn, o, 'Beginn wechselt');
});
test('Wörterbuch und Bahnen', () => {
  for (const w of ['HAUS', 'gehen', 'Bär', 'Müll']) assert.ok(isWord(w), w); assert.ok(!isWord('xqz'));
  assert.equal(COURSES.length, 12);
});

test('Wortbombe: Wörter werden richtig geprüft, jeder Wortanfang ist lösbar', async () => {
  await load(); const s = { pre: 'STR', used: ['STRASSE'] };
  assert.equal(problem(s, 'Strand'), null); assert.equal(problem(s, 'straße'), 'Hatten wir schon!'); assert.match(problem(s, 'Straßen'), /ähnlich/);
  assert.match(problem(s, 'Haus'), /anfangen/); assert.equal(problem(s, 'STR'), 'Zu kurz'); assert.equal(problem(s, 'strxyz'), 'Kenne ich nicht');
  assert.ok(similar('katze', 'katzen') && !similar('hand', 'handtuch')); assert.ok(known('Straße') && !known('qqqq'));
  for (const p of LEVELS.flat()) assert.ok(common(p).filter((w) => known(w)).length >= 1, p);
});
test('Wortbombe: Namen und Firmen gelten, Tippfehler werden ausgebessert', async () => {
  await load(); for (const w of ['Samsung', 'Netflix', 'Katharina', 'Dortmund', 'Minecraft', 'Handyhülle', 'Schmetterling', 'Geschwindigkeitsbegrenzung']) assert.ok(known(w), w);
  const fix = (pre, w, used = []) => read({ pre, used }, w);
  for (const [pre, bad, good] of [['SCH', 'schmeterling', 'schmetterling'], ['KR', 'krankenversicehrung', 'krankenversicherung'], ['B', 'badezimmrspiegel', 'badezimmerspiegel'], ['HA', 'hasue', 'hause'], ['SCH', 'schschule', 'schule']]) assert.deepEqual(fix(pre, bad), { w: good, from: bad });
  assert.deepEqual(fix('HA', 'haus'), { w: 'haus' }); assert.equal(fix('BE', 'beqwrtzuio').bad, 'Kenne ich nicht'); assert.equal(fix('HA', 'haxs').bad, 'Kenne ich nicht');
  assert.equal(fix('SCH', 'schmeterling', ['SCHMETTERLING']).bad, 'Hatten wir schon!'); assert.match(fix('SCH', 'baum').bad, /anfangen/);
});
test('Ist der Ersteller weg, zeigt das Handy des Gasts seine Entscheidung vorab', () => {
  const g = { seq: 4, phase: 'game', game: { v: {} }, proposal: null }, l = expect(g, [{ a: { t: 'lobby', seq: 4 } }, { a: { t: 'propose', g: 'chess', o: {} } }]);
  assert.equal(l.phase, 'lobby'); assert.equal(l.game, null); assert.equal(l.proposal.g, 'chess'); assert.equal(g.phase, 'game');
  assert.equal(expect(g, [{ a: { t: 'lobby', seq: 3 } }]).phase, 'game'); assert.deepEqual(expect({ seq: 4, phase: 'result', again: [false, false] }, [{ a: { t: 'again', seq: 4 } }]).again, [false, true]);
  assert.equal(expect({ seq: 4, phase: 'lobby', proposal: { g: 'pool', by: 0 } }, [{ a: { t: 'propose', g: 'chess' } }]).proposal.g, 'pool');
});
test('Dame: Schlagzwang, Mehrfachschlag, Dame', () => {
  assert.equal(dame.steps(dame.start(), 0).length, 7); assert.equal(dame.steps(dame.start(), 1).length, 7);
  const b = Array(64).fill(-1); b[42] = 0; b[33] = 1; b[17] = 1; b[62] = 0; // 42 schlägt 33, landet auf 24, schlägt 17, landet auf 10
  const l = dame.steps(b, 0); assert.deepEqual(l, [{ a: 42, b: 24, x: 33 }]);
  const r = dame.play(b, 0, l[0]); assert.deepEqual([r.turn, r.must], [0, 24]); const l2 = dame.steps(r.b, 0, 24); assert.deepEqual(l2, [{ a: 24, b: 10, x: 17 }]); assert.equal(dame.play(r.b, 0, l2[0]).turn, 1);
  const k = Array(64).fill(-1); k[56] = 2; k[35] = 1; assert.deepEqual(dame.steps(k, 0).map((m) => [m.b, m.x]), [[28, 35], [21, 35], [14, 35], [7, 35]]);
  k[28] = 1; assert.ok(dame.steps(k, 0).every((m) => m.x < 0), 'zwei Steine hintereinander sind sicher');
  const c = Array(64).fill(-1); c[8 + 2] = 0; const m = dame.play(c, 0, dame.steps(c, 0)[0]); assert.ok(m.crown); assert.equal(m.b.filter((x) => x === 2).length, 1);
});
test('Mühle: Linien, Nachbarn, Schutz', () => {
  assert.equal(mill.LINES.length, 16); assert.equal(mill.NEXT.reduce((n, l) => n + l.length, 0), 64); mill.NEXT.forEach((l, i) => l.forEach((k) => assert.ok(mill.NEXT[k].includes(i))));
  const b = Array(24).fill(-1); b[0] = b[1] = b[2] = b[5] = 1; assert.equal(mill.mills(b, 1).length, 1); assert.deepEqual(mill.takeable(b, 1), [5]); b[5] = -1; assert.deepEqual(mill.takeable(b, 1), [0, 1, 2]);
  assert.equal(mill.moves({ b, left: [0, 0] }, 1).length, 63); // drei Steine dürfen springen
});
test('Kalaha: Lager, Extrazug, Klauen, Ende', () => {
  const b = Array(14).fill(4); b[6] = b[13] = 0;
  const r = sow(b, 0, 2); assert.ok(r.again); assert.equal(r.b[6], 1); assert.equal(r.turn, 0);
  const c = [1, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 5, 0, 0], k = sow(c, 0, 0); assert.equal(k.took, 6); assert.equal(k.b[6], 9); assert.ok(k.done); // Gegenseite leer: Rest wandert ins Lager
  const d = Array(14).fill(0); d[5] = 9; d[7] = 1; { const q = sow(d, 0, 5); assert.deepEqual([q.b[13], q.took, q.b[6], q.turn], [0, 2, 3, 1]); } // fremdes Lager wird übersprungen
  for (let i = 0; i < 6; i++) assert.equal(sow(b, 0, i).b.reduce((x, y) => x + y), 48);
});
test('Dart und Becher: Trefferzonen', () => {
  for (let n = 1; n <= 20; n++) for (const m of [1, 2, 3]) assert.equal(score(...spot(n, m)).v, n * m, `${m}x${n}`);
  assert.equal(score(0, 0).v, 50); assert.equal(score(0, 10).v, 25); assert.equal(score(171, 0).v, 0);
  for (const n of [1, 3, 6, 10]) { const l = rack(n); assert.equal(l.length, n); for (const a of l) for (const b of l) assert.ok(a === b || Math.hypot(a[0] - b[0], a[1] - b[1]) > 2 * CUP); }
});
test('Emoji-Rätsel und Galgenmännchen', () => {
  assert.equal(new Set(PUZZLES.map((q) => q.a)).size, PUZZLES.length); assert.equal(new Set(PUZZLES.map((q) => q.e)).size, PUZZLES.length);
  for (const q of PUZZLES) { assert.ok([...q.a].every((c) => LETTER.test(c) || /[ .-]/.test(c)), q.a); for (const w of [q.a, ...q.alt]) assert.equal(check(q, w), 'yes', w); }
  const q = PUZZLES.find((x) => x.a === 'Regenbogen'); assert.equal(check(q, 'regenbogn'), 'yes'); assert.equal(check(q, 'Regen'), 'near'); assert.equal(check(q, 'Schirm'), 'no');
  assert.deepEqual(letters('Soße'), ['S', 'O', 'E']);
});

test('Chat: beide Handys kommen immer auf denselben Verlauf', () => {
  const a = new Chat(0), b = new Chat(1), swap = () => { const x = [...a.log], y = [...b.log]; return [a.merge(y), b.merge(x)]; };
  assert.equal(a.mark, b.mark); assert.equal(a.add('   '), null);
  a.add('Hi', 1000); assert.notEqual(a.mark, b.mark); assert.equal(a.synced, false);
  assert.deepEqual(swap()[1].map((m) => m.c), ['Hi']); assert.equal(a.mark, b.mark); assert.deepEqual(swap(), [[], []], 'nichts kommt doppelt');
  b.add('Hallo', 10); assert.deepEqual(b.log.map((m) => m.c), ['Hi', 'Hallo'], 'falsch gehende Uhr ändert die Reihenfolge nicht');
  // Beide schreiben gleichzeitig, mehr als hineinpasst, und die Leitung fällt zwischendurch aus
  const r = seeded(5); for (let i = 0; i < 300; i++) { (r() < 0.5 ? a : b).add(`n${i}`, 2000 + i * 10 + Math.floor(r() * 400)); if (r() < 0.2) { swap(); assert.equal(a.mark, b.mark); assert.deepEqual(a.log, b.log); assert.ok(a.log.length <= KEEP); } }
  swap(); // Nach dem Neuladen ist der Verlauf leer und wird geholt. Was vor der eigenen letzten Nachricht kam, gilt als gelesen.
  a.add('Frage', 1e6); swap(); b.add('Antwort', 1e6 + 50); const c = new Chat(0), news = c.merge(b.log); assert.deepEqual(news.map((m) => m.c), ['Antwort']); assert.equal(c.mark, b.mark);
  // Kaputte oder fremde Daten richten nichts an
  const n = c.mark; for (const bad of [null, 'x', [null], [{ id: 1, p: 0, t: 1, c: 'a' }], [{ id: 'q', p: 7, t: 1, c: 'a' }], [{ id: 'q', p: 1, t: 'x', c: 'a' }], [{ id: 'q', p: 1, t: 1, c: ' ' }]]) assert.deepEqual(c.merge(bad), []); assert.equal(c.mark, n);
  assert.equal([...a.add('😂'.repeat(500)).c].length, LONGEST); a.clear(); assert.equal(a.mark, 0);
});

// Ein allgemeiner Name wie .splash in base.css trifft auch Spiele, die ihn zufällig benutzen. Nur gewollte Bausteine dürfen geteilt werden.
test('Gestaltung: kein Spiel erbt aus Versehen Stile der übrigen Seiten', () => {
  const SHARED = new Set('btn field fit fitbox hint stack scroll who pill dots round how pulse p0 p1 off on main quiet'.split(' ')), css = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, ''), global = new Set(), bad = [];
  for (const [, sel] of css.matchAll(/([^{}]+)\{/g)) for (const s of sel.split(',')) { const m = s.trim().match(/^\.([\w-]+)(::?[\w-]+(\([^)]*\))?)*$/); if (m && !SHARED.has(m[1])) global.add(m[1]); }
  assert.ok(global.has('splash') && global.size > 40);
  for (const g of readdirSync(new URL('../js/games/', import.meta.url))) { let t; try { t = readFileSync(new URL(`../js/games/${g}/view.js`, import.meta.url), 'utf8').replace(/(===|!==|mode =|t:) '[\w-]+'|\[[^\]]*\]\.includes/g, ''); } catch { continue; }
    const names = [...t.matchAll(/h\('[a-z0-9]*((?:\.[\w-]+)+)'/g)].flatMap((m) => m[1].slice(1).split('.')).concat([...t.matchAll(/(?:class(?:Name)?\s*[:=]|classList\.(?:add|toggle)\(|effect\()([^;\n]{0,160})/g)].flatMap((m) => [...m[1].matchAll(/['`]([^'`]*)['`]/g)].flatMap((q) => q[1].match(/[\w-]+/g) || [])));
    for (const n of new Set(names)) if (global.has(n)) bad.push(`${g}: .${n}`); }
  assert.deepEqual(bad, []);
});

// ---------- Klotzen ----------
const field = (w, ...low) => K.empty(w, K.H + K.TOP - low.length).concat(low.map((r) => [...r].map((c) => parseInt(c, 36))));
test('Klotzen: Steine, Drehen, Reihenfolge', () => {
  const a = K.sequence(77), b = K.sequence(77), all = Array.from({ length: 700 }, (_, i) => a(i)); assert.deepEqual(b(699), all[699], 'beide bekommen dieselben Steine');
  for (let i = 0; i < 700; i += 7) assert.deepEqual(all.slice(i, i + 7).map((q) => q.t).sort(), [1, 2, 3, 4, 5, 6, 7], 'alle sieben Steine, bevor sich einer wiederholt');
  const stars = all.filter((q) => q.star >= 0).length; assert.ok(stars > 95 && stars < 145, `${stars} Sterne`); assert.ok(all.slice(0, 4).every((q) => q.star < 0));
  for (const [t, r] of Object.entries(K.SHAPES)) for (const c of r) assert.equal(new Set(c.map(String)).size, t === '9' ? 9 : 4);
  const e = K.empty(10); for (const t of [1, 2, 3, 4, 5, 6, 7, 9]) { const d = K.door(e, t, 5); assert.ok(d && K.free(e, K.SHAPES[t][0], d.x, d.y)); let q = { r: 0, ...d }; for (let i = 0; i < 4 && t !== 2 && t !== 9; i++) q = K.turned(e, t, q.r, q.x, q.y); assert.equal(q.r, 0); }
  // An der Wand und am Boden dreht sich der lange Stein trotzdem
  assert.ok(K.turned(e, 1, 1, -2, 8)); assert.ok(K.turned(e, 1, 0, 3, 17)); assert.equal(K.turned(e, 2, 0, 3, 3), null);
  assert.deepEqual(K.unpack(K.pack(field(10, '123456789a')), 10), field(10, '123456789a'));
});
test('Klotzen: Reihen, Angriff, Abwehr, Strafreihen, Ende', () => {
  const well = (rows, x) => { const w = new K.Well(5); w.rows = rows; Object.assign(w, { t: 1, star: -1, r: 1, x: x - 2, y: 2 }); w.y = w.ghost(); return w; };
  const four = () => field(10, '2222022222', '3333033333', '4444044444', '5555055555'); let w = well(four(), 4), ev = w.lock(0); assert.equal(ev.n, 4); assert.ok(ev.clean); assert.equal(w.sent, 9, 'Vierer 4 und leeres Feld 5'); assert.equal(w.lines, 4); assert.equal(K.height(w.rows), 0);
  w = well(field(10, '1000000000', '2222022222', '3333033333', '4444044444', '5555055555'), 4); ev = w.lock(0); assert.equal(ev.n, 4); assert.equal(w.sent, 4); assert.ok(w.b2b);
  w = well(field(10, '1000000000', '2222022222', '3333033333', '4444044444', '5555055555'), 4); ev = w.lock(6); assert.equal(ev.block, 4, 'wehrt ab'); assert.equal(w.sent, 0); assert.equal(w.pending(6), 2); // der Rest kommt beim nächsten Stein ohne volle Reihe
  const at = K.height(w.rows); w.y = w.ghost(); ev = w.lock(6, () => 0.35); assert.equal(ev.rise, 2); assert.equal(w.pending(6), 0); assert.ok(K.height(w.rows) >= at + 2); assert.equal(w.rows.at(-1)[3], 0); assert.equal(w.rows.at(-1).filter((c) => c === K.JUNK).length, 9);
  const big = well(field(10), 4); assert.equal(big.lock(20).rise, K.BUFFER, 'nie mehr als sechs auf einmal'); assert.equal(big.pending(20), 14); big.y = big.ghost(); big.lock(20); big.y = big.ghost(); big.lock(20); assert.ok(big.out, 'zugeklotzt');
  // Sterne: nur wenn die Reihe damit wirklich verschwindet
  w = new K.Well(5); w.rows = field(10, '0000111111'); Object.assign(w, { t: 1, star: 2, r: 0, x: 0, y: 2 }); w.y = w.ghost(); ev = w.lock(0); assert.ok(ev.star); assert.equal(w.sent, 5);
  // Gemeinheiten: Beben behält alle Kästchen, der Besen räumt drei Reihen, der dicke Klotz kommt als Nächstes
  w = new K.Well(9); w.rows = field(10, '1100000000', '1110000222', '5555055550'); const n = () => w.rows.flat().filter(Boolean).length, old = n(); w.quake(); assert.equal(n(), old); assert.ok(w.rows.every((r) => r.length === 10)); w.sweep(); assert.equal(n(), 0); assert.equal(w.rows.length, 19);
  w.fat = 1; assert.equal(w.ahead(3)[0].t, K.FAT); w.y = w.ghost(); w.lock(0); assert.equal(w.t, K.FAT); assert.equal(w.fat, 0); assert.ok(w.park()); assert.equal(w.hold, K.FAT); assert.equal(w.park(), false, 'nur einmal je Stein');
  // Neu laden: genau derselbe Stand mit demselben Stein
  w.y = w.ghost(); w.lock(3); const c = new K.Well(9, JSON.parse(JSON.stringify(w.save()))); assert.deepEqual([c.t, c.i, c.hold, c.lines, c.taken, K.pack(c.rows)], [w.t, w.i, w.hold, w.lines, w.taken, K.pack(w.rows)]); assert.deepEqual(c.ahead(3), w.ahead(3));
  for (let i = 0; i < 300; i++) assert.ok(K.HEX.includes(K.draw(i % 17, 6))); assert.ok(Array.from({ length: 200 }, () => K.draw(2, 9)).every((k) => k !== 'broom'), 'kein Besen auf leerem Feld'); assert.equal(K.flood(100), 0); assert.ok(K.flood(200) > K.flood(130));
});
test('Klotzen: Duell über den Ersteller', () => {
  const x = room(seeded(3)), act = (p, a) => x.act(p, { t: 'game', seq: x.d.seq, a }); x.act(0, { t: 'propose', g: 'klotz', o: { mode: 'duel', wins: 1, tricks: true } }); x.act(1, { t: 'accept', g: 'klotz' }); const v = (p) => x.view(p).game.v;
  assert.equal(v(0).seed, v(1).seed); assert.ok(act(0, { t: 'n', i: 1, n: 2, k: 3 })); assert.equal(v(1).junk, 3); assert.equal(v(0).junk, 0); assert.equal(act(0, { t: 'n', i: 1, n: 2, k: 3 }), false, 'doppelt'); assert.equal(act(0, { t: 'n', i: 2, n: 1, k: 3 }), false);
  assert.ok(act(1, { t: 'hex', k: 'fog' })); assert.deepEqual(v(0).hex, ['fog']); assert.equal(act(1, { t: 'hex', k: 'bombe' }), false); assert.ok(act(0, { t: 'n', i: 3, n: 2, k: 3, d: true })); assert.deepEqual(v(1).low, [true, false]);
  assert.ok(act(1, { t: 'out', i: 1, n: 0, k: 0 })); assert.equal(x.d.phase, 'result'); assert.equal(x.d.result.winner, 0); assert.deepEqual(x.d.result.rows[1], ['Rübergeschickt', 3, 0]);
  x.act(0, { t: 'lobby', seq: x.d.seq }); x.act(0, { t: 'propose', g: 'klotz', o: { mode: 'duel', wins: 1, tricks: false } }); x.act(1, { t: 'accept', g: 'klotz' }); assert.equal(act(0, { t: 'hex', k: 'fog' }), false, 'ohne Gemeinheiten');
  const o = GAMES.klotz.options; assert.equal(optionText(o, { mode: 'team', wins: 2, tricks: true }).length, 1, 'zusammen gibt es weder Sätze noch Gemeinheiten'); assert.equal(optionText(o, { mode: 'duel', wins: 2, tricks: true }).length, 3);
});
// Zwei Handys am selben Schacht. Züge und Spielstände brauchen verschieden lange, trotzdem müssen alle am Ende dasselbe Feld sehen.
test('Klotzen: gemeinsamer Schacht bleibt auch bei langsamer Leitung gleich', () => {
  for (let run = 0; run < 25; run++) {
    const r = seeded(run + 1), x = room(seeded(run + 50)), last = [null, null], up = [[], []], down = [[], []]; let now = 1e12, puts = 0, no = 0; x.act(0, { t: 'propose', g: 'klotz', o: { mode: 'team' } }, now); x.act(1, { t: 'accept', g: 'klotz' }, now);
    const view = (p) => structuredClone(x.view(p, now).game?.v), shaft = [0, 1].map((p) => { const s = new K.Shaft(p, GATE[p]); s.sync(last[p] = view(p)); return s; }), lag = [0, 60 + run * 40];
    for (let k = 0; k < 1500 && x.d.phase === 'game'; k++) {
      now += 50; for (const p of [0, 1]) {
        const s = shaft[p]; while (up[p][0]?.at <= now) { const { a } = up[p].shift(); if (x.act(p, { t: 'game', seq: x.d.seq, a }, now)) { puts++; if (x.d.phase === 'game') for (const q of [0, 1]) down[q].push({ at: now + lag[q], v: view(q) }); } else no++; }
        while (down[p][0]?.at <= now) s.sync(last[p] = down[p].shift().v);
        if (!s.out && r() < 0.16) { const q = K.best(s.rows, s.t, { mid: GATE[p], near: 1, noise: 1 }); Object.assign(s, { r: q.r, x: q.x, y: q.y }); assert.ok(K.free(s.rows, s.cells, s.x, s.y)); up[p].push({ at: now + lag[p], a: { t: 'put', i: s.i, r: s.r, x: s.x, y: s.y } }); s.lock(); } else if (!s.used && !s.out && r() < 0.01 && !up[p].length) { up[p].push({ at: now + lag[p], a: { t: 'swap', i: s.i } }); s.out = true; } // beim Tauschen wartet das Handy auf die Antwort
      }
    }
    for (const p of [0, 1]) { for (const { a } of up[p].splice(0)) if (x.d.phase === 'game') x.act(p, { t: 'game', seq: x.d.seq, a }, now); } assert.ok(puts > 60, `${puts} Steine`); assert.ok(no <= puts * 0.03, `${no} von ${puts} abgelehnt`);
    if (x.d.phase === 'game') for (const p of [0, 1]) { shaft[p].sync(view(p)); assert.equal(K.pack(shaft[p].rows), x.d.game.s.r.b); assert.equal(shaft[p].pend.length, 0); assert.equal(shaft[p].i, x.d.game.s.r.at[p]); if (!shaft[p].out) assert.equal(shaft[p].t, x.d.game.s.r.cur[p]); }
    else { assert.equal(x.d.game.s.r.hearts, 0); assert.ok(x.d.result.co); }
  }
  assert.equal(HEARTS, 3);
});
