// Bot gegen Bot in jedem Spiel, mit simulierter Zeit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../js/room/room.js';
import { GAMES } from '../js/games/rules.js';
import { BOTS } from '../js/games/bots.js';
import { DRAW_WORDS } from '../js/games/draw/words.js';
import { SKETCHES } from '../js/games/draw/sketches.js';

test('Jedes Spiel hat einen Bot, jede Skizze ist ein Zeichenwort', () => {
  assert.deepEqual(Object.keys(BOTS).sort(), Object.keys(GAMES).sort());
  for (const [w, st] of Object.entries(SKETCHES)) { assert.ok(DRAW_WORDS.includes(w), w); for (const [, , p] of st) assert.ok(p.length >= 4 && p.length % 2 === 0 && p.every((x) => x >= 0 && x <= 900), w); }
});
for (const id of Object.keys(GAMES)) {
  test(`${id}: Bots spielen 15 Partien zu Ende, ohne ungültige Züge zu wiederholen`, () => {
    const x = Room.create('T', { id: 'a', name: 'A' }); x.d.players[1] = { id: 'b', name: 'B' };
    let now = 1e12; x.act(0, { t: 'propose', g: id }, now); x.act(1, { t: 'accept', g: id }, now);
    for (let n = 0; n < 15; n++) {
      const mem = [{}, {}], due = [null, null]; let steps = 0, bad = 0;
      while (x.d.phase === 'game') {
        assert.ok(++steps < 40000, 'Partie endet nicht');
        for (const p of [0, 1]) {
          if (x.d.phase !== 'game') break;
          if (!due[p]) { const m = BOTS[id](x.view(p, now).game.v, mem[p], x.d.game.s, p); if (m) { assert.ok(m.ms > 0); due[p] = { ...m, at: now + m.ms }; } }
          if (due[p] && now >= due[p].at) { const m = due[p]; due[p] = null; m.before?.(); if (!x.act(p, { t: 'game', seq: x.d.seq, a: m.a }, now)) bad++; }
        }
        now += 200; x.tick(now, 200, false);
      }
      assert.ok(bad < 60, `${bad} ungültige Züge`);
      x.act(0, { t: 'again', seq: x.d.seq }, now); x.act(1, { t: 'again', seq: x.d.seq }, now);
    }
  });
}
