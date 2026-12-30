// Spielt jedes Spiel viele Male mit zufälligen Zügen durch die echte Raumlogik.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../js/room/room.js';
import { GAMES } from '../js/games/rules.js';
import { seeded, norm } from '../js/games/util.js';
import { WORDS } from '../js/games/word/words.js';
import { marks } from '../js/games/word/rules.js';
import { worth } from '../js/games/dice/rules.js';
import { randomFleet, badShips } from '../js/games/ships/rules.js';
import { DRAW_WORDS } from '../js/games/draw/words.js';
import { QUIZ } from '../js/games/quiz/questions.js';
import { QUESTIONS } from '../js/games/know/questions.js';

const pick = (r, n) => Math.floor(r() * n);
// Zufallszug für Spieler p, nur aus dem gebaut, was er sieht.
const BOTS = {
  connect: (v, r) => ({ c: pick(r, 7) }),
  boxes: (v, r) => ({ d: r() < 0.5 ? 'h' : 'v', i: pick(r, 30) }),
  memory: (v, r) => ({ i: pick(r, 30) }),
  ships: (v, r) => v.phase === 'place' ? { t: 'place', f: randomFleet(r) } : { t: 'shoot', i: pick(r, 64) },
  dice: (v, r) => { const x = r(); return x < 0.3 ? { t: 'roll' } : x < 0.5 ? { t: 'keep', i: pick(r, 5), on: r() < 0.5 } : { t: 'score', f: pick(r, 13) }; },
  cards: (v, r) => { const x = r(); return x < 0.1 ? { t: 'call' } : x < 0.15 ? { t: 'catch' } : x < 0.25 ? { t: 'draw' } : x < 0.35 ? { t: 'pass' } : { t: 'play', id: v.hand[pick(r, v.hand.length)]?.id, c: pick(r, 4) }; },
  word: (v, r) => v.phase === 'show' ? { t: 'next' } : { t: 'guess', w: WORDS[pick(r, WORDS.length)] },
  know: (v, r) => v.step === 'show' ? { t: 'next' } : { t: 'pick', step: v.step, o: pick(r, 4) },
  quiz: (v, r) => v.phase === 'show' ? { t: 'next', n: v.i } : { t: 'pick', n: v.i, o: pick(r, 4), left: 9999999 },
  reaction: (v, r) => v.phase === 'play' ? { t: 'done', n: v.i, v: r() * 2000 } : { t: 'ok', n: v.i },
  draw: (v, r) => v.phase === 'pick' ? { t: 'pick', o: pick(r, 3) } : v.phase === 'show' ? { t: 'next' } : { t: 'guess', w: DRAW_WORDS[pick(r, DRAW_WORDS.length)] },
  slf: (v, r) => v.phase === 'judge' ? (r() < 0.2 ? { t: 'veto', n: v.i, i: pick(r, 5), on: r() < 0.5 } : { t: 'next', n: v.i }) : { t: r() < 0.5 ? 'stop' : 'words', n: v.i, w: v.cats.map((c) => v.letter + c), end: r() < 0.3 },
};
const room = (rng) => { const x = Room.create('TEST22', { id: 'a', name: 'A' }, rng); x.rng = rng; x.d.players[1] = { id: 'b', name: 'B' }; return x; };

for (const id of Object.keys(GAMES)) {
  test(`${id}: 60 Partien enden mit gültigem Ergebnis`, () => {
    const r = seeded(id.length * 7919), x = room(r);
    let now = 1e12; const wins = [0, 0, 0];
    assert.ok(x.act(0, { t: 'propose', g: id }, now));
    assert.ok(!x.act(0, { t: 'accept', g: id }, now), 'eigener Vorschlag');
    assert.ok(x.act(1, { t: 'accept', g: id }, now));
    for (let game = 0; game < 60; game++) {
      let steps = 0;
      while (x.d.phase === 'game') {
        assert.ok(++steps < 60000, 'Partie endet nicht');
        const p = pick(r, 2), v = x.view(p, now);
        x.act(p, { t: 'game', seq: x.d.seq, a: BOTS[id](v.game.v, r) }, now);
        now += 250; x.tick(now, 250, false);
        if (steps % 50 === 0) x.d = JSON.parse(JSON.stringify(x.d)); // Neuladen des Erstellers
      }
      assert.equal(x.d.phase, 'result');
      assert.ok([-1, 0, 1].includes(x.d.result.winner));
      wins[x.d.result.winner + 1]++;
      x.view(0); x.view(1);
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

test('Geheimes bleibt beim Gegner verborgen', () => {
  const x = room(seeded(5)); const start = (g) => { if (x.d.phase !== 'lobby') x.act(0, { t: 'lobby', seq: x.d.seq }); x.act(0, { t: 'propose', g }); x.act(1, { t: 'accept', g }); };
  const g = (p, a) => x.act(p, { t: 'game', seq: x.d.seq, a });
  start('ships'); g(0, { t: 'place', f: randomFleet(seeded(1)) });
  assert.deepEqual(x.view(1).game.v.found, []); assert.equal(x.view(1).game.v.mine, null);
  start('word'); assert.equal(x.view(0).game.v.word, null); assert.ok(!JSON.stringify(x.view(0)).includes(x.d.game.s.words[0]));
  start('draw'); const d = x.d.game.s.drawer; g(d, { t: 'pick', o: 0 }); assert.equal(x.view(1 - d).game.v.word, null); assert.ok(x.view(d).game.v.word);
  start('know'); g(0, { t: 'pick', step: 'answer', o: 2 }); const v = x.view(1).game.v; assert.equal(v.theirs, null); assert.deepEqual(v.done, [true, false]);
  start('cards'); assert.equal(typeof x.view(1).game.v.theirs, 'number');
  start('memory'); assert.ok(x.view(0).game.v.cards.every((c) => c === -1));
});
test('Pause hält die Spieluhr an', () => {
  const x = room(seeded(5)); let now = 1e12; x.act(0, { t: 'propose', g: 'quiz' }, now); x.act(1, { t: 'accept', g: 'quiz' }, now);
  const left = x.view(0, now).game.left;
  for (let i = 0; i < 200; i++) { now += 200; x.tick(now, 200, true); }
  assert.equal(x.view(0, now).game.left, left); assert.equal(x.view(0).game.v.phase, 'play');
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
  for (const [c, q, o] of QUIZ) { assert.ok(c && q); assert.equal(new Set(o).size, 4, q); }
  for (const [q, o] of QUESTIONS) assert.equal(new Set(o).size, 4, q);
  for (let i = 0; i < 50; i++) assert.ok(!badShips(randomFleet(seeded(i))).some(Boolean));
});
