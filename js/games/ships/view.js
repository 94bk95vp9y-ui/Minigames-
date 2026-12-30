import { h, fill } from '../../ui/kit.js';
import { SIZE, cells, badShips, randomFleet, inside } from './rules.js';
const P = 100 / SIZE;
const shipEl = (s, cls = '') => h('span.ship', { class: cls, style: { left: `${s.c * P}%`, top: `${s.r * P}%`, width: `${(s.v ? 1 : s.l) * P}%`, height: `${(s.v ? s.l : 1) * P}%` } }, h('i', { class: s.v ? 'v' : '' }));
const fleetBar = (list, label) => h('div.fleet', h('small', label), list.map((x) => h('span', { class: x.sunk ? 'gone' : '', style: { '--l': x.l } })));

export default function mount(root, api) {
  let phase = null, fleet = randomFleet(), v = null, enemy, own, sentPlace = false;

  function place() {
    const grid = h('div.fit.sea.edit'), done = h('button.btn.main', { onclick: () => { sentPlace = true; api.act({ t: 'place', f: fleet }); paint(); } }, 'Fertig');
    const mix = h('button.btn', { onclick: () => { fleet = randomFleet(); api.play('tap'); paint(); } }, 'Neu mischen');
    let drag = null;
    function paint() {
      const bad = badShips(fleet), ready = v?.ready[api.me] || sentPlace;
      fill(grid, fleet.map((s, i) => { const el = shipEl(s, (bad[i] ? 'bad ' : '') + (drag?.i === i ? 'drag' : '')); el.dataset.i = i; return el; }));
      done.disabled = ready || bad.some(Boolean); mix.disabled = ready;
      done.textContent = ready ? `Warte auf ${api.names[1 - api.me]} …` : 'Fertig';
    }
    const at = (e) => { const b = grid.getBoundingClientRect(); return { r: (e.clientY - b.top) / b.height * SIZE, c: (e.clientX - b.left) / b.width * SIZE }; };
    grid.addEventListener('pointerdown', (e) => {
      if (v?.ready[api.me] || sentPlace) return;
      const q = at(e);
      let i = fleet.findIndex((s) => cells(s).includes(Math.floor(q.r) * SIZE + Math.floor(q.c)));
      if (i < 0) i = fleet.findIndex((s) => cells(s).some((k) => Math.hypot(Math.floor(k / SIZE) + 0.5 - q.r, k % SIZE + 0.5 - q.c) < 1));
      if (i < 0) return;
      grid.setPointerCapture(e.pointerId);
      drag = { i, dr: q.r - fleet[i].r, dc: q.c - fleet[i].c, moved: false };
      paint();
    });
    grid.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const q = at(e), s = fleet[drag.i], lim = (x, m) => Math.max(0, Math.min(m, Math.round(x)));
      const r = lim(q.r - drag.dr, SIZE - (s.v ? s.l : 1)), c = lim(q.c - drag.dc, SIZE - (s.v ? 1 : s.l));
      if (r !== s.r || c !== s.c) { s.r = r; s.c = c; drag.moved = true; paint(); }
    });
    const end = (e) => {
      if (!drag) return;
      const s = fleet[drag.i];
      if (!drag.moved && e.type === 'pointerup') { s.v = !s.v; while (!inside(s)) { if (s.v) s.r--; else s.c--; } api.play('tap'); }
      drag = null; paint();
    };
    grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end);
    fill(root, h('p.hint', 'Schiff ziehen zum Verschieben, antippen zum Drehen.'), h('div.fitbox', grid), h('div.stack.full', done, mix));
    return paint;
  }

  function play() {
    const hot = [];
    const g = h('div.fit.sea.enemy', Array.from({ length: 64 }, (_, i) => (hot[i] = h('button.wet', { 'aria-label': `${'ABCDEFGH'[i % 8]}${Math.floor(i / 8) + 1}`, onclick: () => { if (v.turn === api.me && !v.myShots[i]) { hot[i].classList.add('sent'); api.act({ t: 'shoot', i }); } } }))));
    const shipsLayer = h('div.layer'), bar = h('div'), mineGrid = h('div.sea.mini'), mineBar = h('div');
    g.append(shipsLayer);
    fill(root, bar, h('div.fitbox', g), h('div.minerow', mineGrid, h('div.minetext', h('b', 'Deine Flotte'), mineBar)));
    enemy = { hot, shipsLayer, bar }; own = { mineGrid, mineBar };
  }

  let paint;
  return {
    update(n, prev) {
      v = n;
      if (phase !== n.phase) { phase = n.phase; if (phase === 'place') paint = place(); else play(); }
      if (phase === 'place') { paint(); return n.ready[api.me] ? 'Deine Flotte ist bereit' : 'Stelle deine Flotte auf'; }
      const o = 1 - api.me;
      n.myShots.forEach((x, i) => { enemy.hot[i].className = `wet${x === 1 ? ' miss' : x === 2 ? ' hit' : ''}${n.last?.p === api.me && n.last.i === i ? ' last' : ''}`; });
      fill(enemy.shipsLayer, n.found.map((s) => shipEl(s, s.sunk ? 'sunk' : 'ghost')));
      fill(enemy.bar, fleetBar(n.left[o], `Flotte von ${api.names[o]}`));
      fill(own.mineGrid, n.mine.map((s) => shipEl(s)), n.hitsOnMe.map((x, i) => x ? h('span.shot', { class: (x === 2 ? 'hit' : 'miss') + (n.last?.p === o && n.last.i === i ? ' last' : ''), style: { left: `${(i % 8) * P}%`, top: `${Math.floor(i / 8) * P}%` } }) : null));
      fill(own.mineBar, fleetBar(n.left[api.me], 'Noch übrig'));
      if (prev && n.last && JSON.stringify(prev.last) !== JSON.stringify(n.last)) { api.play(n.last.sunk ? 'win' : n.last.hit ? 'good' : 'drop'); if (n.last.hit) api.buzz(40); }
      if (n.turn === api.me && n.last?.p === api.me && n.last.hit) return n.last.sunk ? 'Versenkt! Nochmal!' : 'Treffer! Nochmal!';
    },
  };
}
