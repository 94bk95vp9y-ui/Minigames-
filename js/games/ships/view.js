import { h, fill } from '../../ui/kit.js';
import { SIZE, FLEET, NAMES, cells, block3, badShips, randomFleet, inside } from './rules.js';
import { shipSvg } from './art.js';
// Inhalt der Kisten: Zeichen, Name, was passiert (für dich / für die andere Person)
const CRATE = { scope: ['🔭', 'Fernrohr', 'Ein Schiffsteil ist markiert'], bomb: ['💥', 'Streubombe', 'Vier Schüsse extra'], twice: ['✌️', 'Doppelschuss', 'Du hast noch zwei Schüsse'], mine: ['💣', 'Mine!', 'Du setzt einmal aus'] };
const P = 100 / SIZE, WEAPON = { shot: ['Kanone', '●'], radar: ['Radar', '◎'], torpedo: ['Torpedo', '➤'], luft: ['Flieger', '✈'] };
const HELP = { radar: 'Zählt Schiffsteile in 3 × 3 Feldern, kostet keinen Zug', torpedo: 'Läuft von links durch die gewählte Reihe', luft: 'Trifft drei Felder nebeneinander' };
// Das Bild liegt immer waagerecht im Rahmen und wird für senkrechte Schiffe gedreht.
const shipEl = (s, id, cls = '') => h('span.ship', { class: cls + (s.v ? ' v' : ''), style: { left: `${s.c * P}%`, top: `${s.r * P}%`, width: `${(s.v ? 1 : s.l) * P}%`, height: `${(s.v ? s.l : 1) * P}%`, '--l': s.l } }, h('i', { svg: shipSvg(id, s.l) }));
const fleetBar = (gone) => h('div.fleet', FLEET.map((l, i) => h('span', { class: gone[i] ? 'gone' : '', title: NAMES[i], style: { '--l': l }, svg: shipSvg(i, l) })));
const at = (i) => ({ left: `${(i % SIZE) * P}%`, top: `${Math.floor(i / SIZE) * P}%` });

export default function mount(root, api) {
  const me = api.me, o = 1 - me;
  let phase = null, fleet = randomFleet(), v = null, enemy, own, sentPlace = false, arm = 'shot', busy = 0, seen = 0, lock = 0, aims = [];
  function place() {
    const grid = h('div.fit.sea.edit'), done = h('button.btn.main', { onclick: () => { sentPlace = true; api.act({ t: 'place', f: fleet }); paint(); } }, 'Bereit zum Gefecht');
    const mix = h('button.btn', { onclick: () => { fleet = randomFleet(); api.play('tap'); paint(); } }, 'Neu mischen');
    let drag = null;
    function paint() {
      const bad = badShips(fleet), ready = v?.ready[me] || sentPlace;
      fill(grid, h('div.waves'), fleet.map((s, i) => shipEl(s, i, (bad[i] ? 'bad ' : '') + (drag?.i === i ? 'drag' : ''))));
      done.disabled = ready || bad.some(Boolean); mix.disabled = ready; done.textContent = ready ? `Warte auf ${api.names[o]} …` : 'Bereit zum Gefecht';
    }
    const pos = (e) => { const b = grid.getBoundingClientRect(); return { r: (e.clientY - b.top) / b.height * SIZE, c: (e.clientX - b.left) / b.width * SIZE }; };
    grid.addEventListener('pointerdown', (e) => {
      if (v?.ready[me] || sentPlace) return;
      const q = pos(e); let i = fleet.findIndex((s) => cells(s).includes(Math.floor(q.r) * SIZE + Math.floor(q.c)));
      if (i < 0) i = fleet.findIndex((s) => cells(s).some((k) => Math.hypot(Math.floor(k / SIZE) + 0.5 - q.r, k % SIZE + 0.5 - q.c) < 1.1));
      if (i < 0) return;
      grid.setPointerCapture(e.pointerId); drag = { i, dr: q.r - fleet[i].r, dc: q.c - fleet[i].c, moved: false }; paint();
    });
    grid.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const q = pos(e), s = fleet[drag.i], lim = (x, m) => Math.max(0, Math.min(m, Math.round(x))), r = lim(q.r - drag.dr, SIZE - (s.v ? s.l : 1)), c = lim(q.c - drag.dc, SIZE - (s.v ? 1 : s.l));
      if (r !== s.r || c !== s.c) { s.r = r; s.c = c; drag.moved = true; paint(); }
    });
    const end = (e) => { if (!drag) return; const s = fleet[drag.i]; if (!drag.moved && e.type === 'pointerup') { s.v = !s.v; while (!inside(s)) { if (s.v) s.r--; else s.c--; } api.play('tap'); } drag = null; paint(); };
    grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end);
    fill(root, h('p.hint', 'Ziehen verschiebt, Antippen dreht. Schiffe dürfen sich nicht berühren.'), h('div.fitbox', grid), h('div.stack.full', done, mix));
    return paint;
  }
  function play() {
    const hot = [], shoot = (i) => {
      if (v.turn !== me || lock === v.last?.n + 1 || performance.now() < busy) return;
      if (arm === 'shot' && v.myShots[i]) return;
      if (v.salvo) { aims = aims.includes(i) ? aims.filter((k) => k !== i) : aims.length < v.salvo[me] ? [...aims, i] : aims; api.play('tap'); api.buzz(10); aimed(); return; }
      lock = (v.last?.n || 0) + 1; hot[i].classList.add('sent'); api.act({ t: 'shoot', i, w: arm === 'shot' ? undefined : arm }); arm = 'shot'; arms();
      setTimeout(() => { lock = 0; hot[i].classList.remove('sent'); }, 1500);
    };
    const g = h('div.fit.sea.enemy', h('div.waves'), Array.from({ length: SIZE * SIZE }, (_, i) => (hot[i] = h('button.wet', { 'aria-label': `${'ABCDEFGHIJ'[i % SIZE]}${Math.floor(i / SIZE) + 1}`, onclick: () => shoot(i) }))));
    const ships = h('div.layer'), marks = h('div.layer'), boom = h('div.layer.top'), bar = h('div.foe'), rack = h('div.arms.sea-arms'), text = h('p.hint.armtext'), go = h('button.btn.main.seago', { onclick: () => { if (v.turn !== me || aims.length !== v.salvo[me] || lock === v.last?.n + 1) return; lock = (v.last?.n || 0) + 1; api.act({ t: 'shoot', l: aims }); go.disabled = true; setTimeout(() => { lock = 0; }, 1500); } }), mineGrid = h('div.sea.mini'), mineBar = h('div.minetext');
    g.append(ships, marks, boom);
    fill(root, bar, h('div.fitbox', g), v.arms ? h('div.full', rack, text) : v.salvo ? go : v.mode === 'classic' ? null : h('p.seahint', text), h('div.minerow', mineGrid, mineBar));
    enemy = { hot, ships, marks, boom, bar, rack, text, go }; own = { mineGrid, mineBar, ships: h('div.layer'), marks: h('div.layer'), boom: h('div.layer.top') };
    fill(mineGrid, h('div.waves'), own.ships, own.marks, own.boom);
  }
  function arms() {
    if (!v.arms) return;
    if (arm !== 'shot' && !v.arms[arm]) arm = 'shot';
    fill(enemy.rack, Object.entries(WEAPON).map(([k, [n, i]]) => { const c = k === 'shot' ? '∞' : v.arms[k]; return h('button', { class: k === arm ? 'on' : '', disabled: !c || v.turn !== me, 'aria-label': `${n}, ${c}`, onclick: () => { arm = k; api.play('tap'); arms(); } }, h('i', i), h('small', k === 'shot' ? n : `${n} ×${c}`)); }));
    enemy.text.textContent = arm === 'shot' ? 'Waffe wählen, dann aufs Feld tippen' : `${WEAPON[arm][0]}: ${HELP[arm]}`;
  }
  // Salve: gewählte Ziele markieren, der Knopf zählt mit
  function aimed() {
    if (!v.salvo) return; const n = v.salvo[me], my = v.turn === me; if (!my) aims = []; aims = aims.filter((i) => !v.myShots[i]);
    enemy.hot.forEach((b, i) => b.classList.toggle('aim', aims.includes(i)));
    enemy.go.disabled = !my || aims.length !== n; enemy.go.textContent = !my ? `${api.names[o]} zielt mit ${v.salvo[o]} ${v.salvo[o] === 1 ? 'Schuss' : 'Schüssen'}` : aims.length === n ? 'Feuer!' : `Wähle noch ${n - aims.length} ${n - aims.length === 1 ? 'Ziel' : 'Ziele'}`;
  }
  // Eine Zeile unter dem Feld, die sagt, was gerade wichtig ist
  function tip() {
    if (v.mode === 'heat') enemy.text.textContent = 'Die Zahl sagt, wie viele Felder das nächste Schiff weg ist.';
    if (v.mode === 'crates') { const l = v.last, mineNow = l?.p === me && l.box; enemy.text.textContent = mineNow ? `${CRATE[l.box][0]} ${CRATE[l.box][1]}: ${l.box === 'scope' && l.spot === undefined ? 'Nichts mehr zu finden' : CRATE[l.box][2]}` : l?.box ? `${CRATE[l.box][0]} ${api.names[o]} hat eine Kiste geöffnet: ${CRATE[l.box][1]}` : v.crates[0].some((b) => !b.k) ? 'In den Kisten steckt eine Überraschung.' : 'Alle Kisten sind offen.'; }
  }
  const effect = (layer, i, cls, ms, style) => { const e = h('span.fxs', { class: cls, style: { ...at(i), ...style } }); layer.append(e); setTimeout(() => e.remove(), ms); };
  let paint;
  return {
    wait: () => Math.max(0, busy - performance.now()),
    update(n, prev) {
      v = n;
      if (phase !== n.phase) { phase = n.phase; if (phase === 'place') paint = place(); else play(); }
      if (phase === 'place') { paint(); return n.ready[me] ? 'Deine Flotte ist bereit' : 'Stelle deine Flotte auf'; }
      const l = n.last, fresh = prev && l && l.n !== seen; seen = l?.n || 0; lock = 0;
      const show = () => {
        if (v !== n) return;
        n.myShots.forEach((x, i) => { enemy.hot[i].className = `wet${x === 1 ? ' miss' : x === 2 ? ' hit' : ''}${l?.p === me && [...l.hits, ...l.miss].includes(i) ? ' last' : ''}`; const w = n.heat?.[i] || 0; enemy.hot[i].dataset.w = Math.min(w, 5) || ''; enemy.hot[i].textContent = w || ''; });
        aimed(); tip();
        fill(enemy.ships, n.found.map((s) => shipEl(s, s.id, s.sunk ? 'sunk' : 'ghost')));
        fill(enemy.marks, n.scans.map((s) => { const c = block3(s.i), a = c[0], w = c.at(-1) % SIZE - a % SIZE + 1, hh = Math.floor(c.at(-1) / SIZE) - Math.floor(a / SIZE) + 1; return h('span.scan', { style: { ...at(a), width: `${w * P}%`, height: `${hh * P}%` } }, h('b', s.n)); }), n.spots.map((i) => h('span.spot', { style: at(i) })), n.crates[0].map((b) => h('span.crate', { class: b.k ? 'open' : '', style: at(b.i) }, b.k ? CRATE[b.k][0] : '?')));
        fill(own.marks, n.crates[1].map((b) => h('span.crate', { class: b.k ? 'open' : '', style: at(b.i) }, b.k ? '' : '?')), n.hitsOnMe.map((x, i) => (x ? h('span.shot', { class: (x === 2 ? 'hit' : 'miss') + (l?.p === o && [...l.hits, ...l.miss].includes(i) ? ' last' : ''), style: at(i) }) : null)));
      };
      fill(own.ships, n.mine.map((s, i) => shipEl(s, i, n.gone[me][i] ? 'sunk' : '')));
      fill(enemy.bar, h('small', `Flotte von ${api.names[o]}`), fleetBar(n.gone[o])); fill(own.mineBar, h('b', 'Deine Flotte'), fleetBar(n.gone[me]), h('small', `Treffer: du ${n.acc[me]} %, ${api.names[o]} ${n.acc[o]} %`)); arms();
      if (!fresh) { show(); return; }
      const layer = l.p === me ? enemy.boom : own.boom, all = [...l.hits, ...l.miss].sort((a, b) => a - b);
      if (l.k === 'radar') { effect(layer, l.i, 'sweep', 1300); api.play('radar'); busy = performance.now() + 700; setTimeout(show, 700); if (l.p === o) api.toast(`${api.names[o]} setzt das Radar ein`, 1500); return l.p === me ? 'Radar läuft …' : undefined; }
      const step = l.k === 'torpedo' ? 90 : l.k === 'luft' ? 160 : l.k === 'salve' ? 170 : l.box ? 130 : 0, lead = l.k === 'shot' ? 260 : 420; api.play(l.k === 'torpedo' ? 'splash' : 'shoot');
      if (l.k === 'torpedo') effect(layer, Math.floor(l.i / SIZE) * SIZE, 'torp', lead + step * all.length + 60, { '--n': all.length, '--t': `${lead + step * all.length}ms` });
      if (l.k === 'luft') effect(layer, Math.floor(l.i / SIZE) * SIZE, 'plane', 1100);
      if (l.k === 'shot') effect(layer, l.i, 'shell', lead); if (l.k === 'salve') { all.forEach((i, k) => setTimeout(() => effect(layer, i, 'shell', 260), k * step)); aims = []; }
      all.forEach((i, k) => setTimeout(() => { const hit = l.hits.includes(i); effect(layer, i, hit ? 'bang' : 'plash', 800); if (hit) { api.play('boom'); api.buzz(l.p === o ? [40, 30, 60] : 40); const w = layer.getBoundingClientRect(), xy = [w.left + (i % SIZE + 0.5) * w.width / SIZE, w.top + (Math.floor(i / SIZE) + 0.5) * w.height / SIZE]; api.burst(xy, { lv: 2, colors: ['#ff8a2b', '#ffc81e', '#fff3dc', '#17130e'] }); if (l.p === me) api.step(); else api.shake(own.boom.parentElement, 1.5); } else if (l.k !== 'torpedo' || k === all.length - 1) api.play('splash'); if (l.box && i === l.i) { const w = layer.getBoundingClientRect(), xy = [w.left + (i % SIZE + 0.5) * w.width / SIZE, w.top + (Math.floor(i / SIZE) + 0.5) * w.height / SIZE], [sign, name] = CRATE[l.box]; if (l.box === 'mine') { api.play('boom'); api.shake(layer.parentElement, 3); } else api.play('good'); api.hit(xy, { lv: l.box === 'mine' ? 1 : 2, text: l.p === me ? `${sign} ${name}` : '' }); } }, lead + k * step));
      busy = performance.now() + lead + all.length * step + (l.sunk.length ? 700 : 250);
      setTimeout(() => { show(); if (l.sunk.length) { api.toast(`${l.p === me ? NAMES[l.sunk[0]] : `Dein ${NAMES[l.sunk[0]]}`} versenkt!${l.gift && l.p === me ? ` Du bekommst: ${WEAPON[l.gift][0]}` : ''}`, 2300); if (l.p === me) api.hit(enemy.boom, { lv: 3, text: 'Versenkt!' }); else api.shake(own.boom.parentElement, 3); } }, lead + all.length * step + 120);
      if (l.again) return l.p === me ? `${api.names[o]} setzt aus!` : undefined;
      if (l.more && l.p === me) return 'Noch ein Schuss!';
      if (l.box && l.p === me) return { scope: 'Schiff entdeckt!', bomb: 'Streubombe!', twice: 'Zwei Schüsse!', mine: 'Mine erwischt!' }[l.box];
      if (l.k === 'salve' && l.p === me) return l.hits.length ? `${l.hits.length} Treffer!` : 'Alles daneben!';
      if (n.turn === me && l.p === me && l.hits.length) return l.sunk.length ? 'Versenkt! Nochmal!' : 'Treffer! Nochmal!';
    },
  };
}
