// Bot gegen Bot in jedem Spiel, mit simulierter Zeit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../js/room/room.js';
import { GAMES } from '../js/games/rules.js';
import { BOTS, botMove } from '../js/games/bots.js';
import { DRAW_WORDS } from '../js/games/draw/words.js';
import { SKETCHES } from '../js/games/draw/sketches.js';

test('Jedes Spiel hat einen Bot, jede Skizze ist ein Zeichenwort', () => {
  assert.deepEqual(Object.keys(BOTS).sort(), Object.keys(GAMES).sort());
  for (const [w, st] of Object.entries(SKETCHES)) { assert.ok(DRAW_WORDS.includes(w), w); for (const [, , p] of st) assert.ok(p.length >= 4 && p.length % 2 === 0 && p.every((x) => x >= 0 && x <= 900), w); }
});
const only = process.env.GAMES?.split(',');
const N = { chess: 3, pool: 6, connect: 6, golf: 6, reversi: 6, tanks: 9 };
for (const id of Object.keys(GAMES).filter((k) => !only || only.includes(k))) {
  test(`${id}: Bots spielen Partien zu Ende, ohne ungültige Züge zu wiederholen`, () => {
    const x = Room.create('T', { id: 'a', name: 'A' }); x.d.players[1] = { id: 'b', name: 'B' };
    let now = 1e12; x.act(0, { t: 'propose', g: id }, now); x.act(1, { t: 'accept', g: id }, now);
    for (let n = 0; n < (N[id] || 12); n++) {
      const mem = [{ lv: n % 3 }, { lv: (n + 1) % 3 }], due = [null, null]; let steps = 0, bad = 0;
      while (x.d.phase === 'game') {
        assert.ok(++steps < 40000, 'Partie endet nicht');
        for (const p of [0, 1]) {
          if (x.d.phase !== 'game') break;
          if (!due[p]) { const m = botMove(id, x.view(p, now).game.v, mem[p], x.d.game.s, p); if (m) { assert.ok(m.ms > 0); due[p] = { ...m, at: now + m.ms }; } }
          if (due[p] && now >= due[p].at) { const m = due[p]; due[p] = null; m.before?.(); if (!x.act(p, { t: 'game', seq: x.d.seq, a: JSON.parse(JSON.stringify(m.a)) }, now)) { bad++; if (bad < 3 && process.env.LOG) console.log(id, JSON.stringify(m.a)); } }
        }
        now += 200; x.tick(now, 200, false);
      }
      assert.ok(bad < 200, `${bad} ungültige Züge`);
      if (n % 2) { const o = Object.fromEntries(Object.entries(GAMES[id].options || {}).map(([k, d]) => [k, d.values.at(-1)[0]])); if (id !== 'boxes') o.wins = 1; x.act(0, { t: 'lobby', seq: x.d.seq }, now); x.act(0, { t: 'propose', g: id, o }, now); x.act(1, { t: 'accept', g: id }, now); continue; }
      x.act(0, { t: 'again', seq: x.d.seq }, now); x.act(1, { t: 'again', seq: x.d.seq }, now);
    }
  });
}
