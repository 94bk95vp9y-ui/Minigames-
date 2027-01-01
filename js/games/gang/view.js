// Viererbande: 16 Kacheln. Gefundene Gruppen rutschen als Streifen nach oben, in der Farbe der Person, die sie geholt hat.
import { h, fill, timer, pc } from '../../ui/kit.js';
import { goOn, judge } from '../party.js';
import { WAIT, LAST, SHOW, LOCK, TRIES } from './rules.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, WAIT[0]), tip = h('p.pill.vbtip'), rows = h('div.vbrows'), grid = h('div.vbgrid'), ask = h('div.opts.vbask'), foot = h('div.foot'); root.append(t.el, tip, h('div.vbbox', rows, grid), ask, foot);
  let v = null, key = '', sel = [], lock = 0, later = 0, seen = 0; const co = () => v.mode === 'co';
  const gone = () => new Set(v.found.flatMap((f) => f.w)), picked = () => (co() ? v.sel.map((q) => q[0]) : sel);
  function tap(i) {
    if (v.phase !== 'play' || api.paused() || api.over()) return;
    if (co()) { if (!picked().includes(i) && v.sel.length >= 4) { api.shake(grid, 1); return; } api.play('tap'); api.buzz(8); api.act({ t: 'tap', n: v.i, v: i }); return; }
    if (performance.now() < lock) return; if (sel.includes(i)) sel = sel.filter((q) => q !== i); else if (sel.length < 4) sel.push(i); else { api.shake(grid, 1); return; } api.play('tap'); api.buzz(8); tiles(); buttons();
  }
  function tiles() {
    const off = gone(), on = picked(), stop = performance.now() < lock; grid.classList.toggle('stop', stop);
    fill(grid, v.board.map((w, i) => !off.has(w) && h('button.vbt', { class: [on.includes(i) && 'on ' + pc(co() ? v.sel.find((q) => q[0] === i)[1] : me), v.two.includes(i) && 'tip'].filter(Boolean).join(' '), 'aria-pressed': on.includes(i), onpointerdown: (e) => { e.preventDefault(); tap(i); }, onclick: (e) => { if (e.detail === 0) tap(i); } }, h('span', { style: { '--len': Math.max(...w.split(/[\s-]/).map((x) => x.length)) } }, w))));
  }
  const row = (f) => h('div.vbrow', { class: f.by >= 0 && !co() ? pc(f.by) : f.by === -1 ? 'none' : 'both' }, h('b', f.name), h('span', f.w.join(', ')));
  function buttons() {
    if (v.phase === 'show') { fill(foot, goOn(api, v.ok, { t: 'next', n: v.i }, SHOW)); return; } if (v.phase === 'last') { fill(foot, v.ask.mine !== null && h('p.hint.dots', `${them} rät noch`)); return; }
    const n = picked().length, stop = performance.now() < lock, go = h('button.btn.main', { disabled: n !== 4 || stop, onclick: () => { api.play('turn'); api.act(co() ? { t: 'try', n: v.i } : { t: 'try', n: v.i, w: sel }); } }, stop ? 'Kurz gesperrt …' : n === 4 ? 'Das ist eine Bande!' : `Noch ${4 - n} ${n === 3 ? 'Wort' : 'Wörter'}`);
    fill(foot, co() ? [h('div.vbtries', h('small', 'Fehler frei'), Array.from({ length: TRIES }, (_, i) => h('i', { class: i < v.tries ? 'on' : '' })), h('button.btn.quiet', { disabled: v.hint !== null || v.tries < 2, onclick: () => { api.play('radar'); api.act({ t: 'hint', n: v.i }); } }, 'Tipp für 1 Fehler')), go] : go);
  }
  return {
    destroy() { t.stop(); clearTimeout(later); },
    update(n, prev) {
      const k = n.i + n.phase, fresh = key !== k, was = v; v = n; key = k; const off = gone(), same = prev && prev.i === n.i;
      if (fresh && !same) { sel = []; lock = 0; seen = n.miss?.k || 0; judge(root, ''); if (prev) api.play('flip'); } sel = sel.filter((i) => !off.has(n.board[i]));
      if (n.miss && n.miss.k !== seen) { // jemand lag daneben
        seen = n.miss.k; const mine = n.miss.p === me, near = n.miss.near ? 'Drei passen, eins nicht!' : 'Das passt nicht zusammen.';
        if (co()) { api.toast(near, 1800); api.play('bad'); api.shake(grid, 2); api.buzz(50); } else if (mine) { lock = performance.now() + LOCK; api.toast(near, 2400); api.play('bad'); api.shake(grid, 2); api.buzz(70); clearTimeout(later); later = setTimeout(() => { lock = 0; tiles(); buttons(); }, LOCK); } else api.toast(`${them} lag daneben`, 1300);
      }
      const last = n.phase === 'last', sh = n.phase === 'show'; grid.hidden = sh; rows.hidden = last; ask.hidden = !last; tip.hidden = !(n.hint && n.phase === 'play'); tip.textContent = n.hint ? `Gesucht: ${n.hint}` : '';
      if (rows.children.length !== n.found.length || fresh) { const had = same ? was?.found.length || 0 : n.found.length; fill(rows, n.found.map(row)); n.found.forEach((f, i) => { if (i < had) return; const el = rows.children[i]; if (f.by === me || (co() && f.by >= 0)) { api.hit(el, { lv: 3, text: co() ? 'Gefunden!' : '+1', k: i * 2 + 2 }); } else if (f.by === o) { api.play('turn'); api.buzz(25); api.hit(el, { lv: 1, p: o, mine: false }); } else if (!sh) api.play('flip'); }); }
      tiles(); buttons(); if (same && n.tip > (prev.tip || 0) && n.phase === 'play') { api.play('radar'); api.buzz(20); }
      if (last) fill(ask, h('h2.bigq', 'Was verbindet sie?'), n.ask.opts.map((x, i) => h('button.opt', { disabled: n.ask.mine !== null, class: n.ask.mine === i ? 'wrong' : '', onclick: () => { for (const b of ask.querySelectorAll('button')) b.disabled = true; api.act({ t: 'name', n: n.i, v: i }); } }, x)));
      if (last && same && prev.ask?.mine === null && n.ask.mine !== null) { api.play('bad'); api.shake(ask, 1); api.buzz(50); }
      t.total(last ? LAST : WAIT[n.tip]); t.el.style.opacity = sh || co() ? 0 : 1; t.el.style.display = co() ? 'none' : '';
      if (sh) { if (fresh) { judge(root, co() ? (n.good ? 'good' : 'bad') : ''); if (co()) { if (n.good && prev) api.hit(rows, { lv: 4, text: 'Geknackt!' }); else if (prev) api.play('lose'); } } return co() ? (n.good ? 'Alle vier gefunden!' : 'Keine Fehler mehr übrig') : n.found.at(-1)?.by === me ? 'Die letzte gehört dir!' : n.found.at(-1)?.by === o ? `${them} holt die letzte` : 'Das war die Lösung'; }
      if (last) return n.ask.mine !== null ? 'Leider falsch!' : n.ask.theirs !== null ? `${them} lag falsch!` : 'Schnell, was ist es?';
      return n.hint ? 'Ein Tipp für euch!' : co() && n.sel.length === 4 ? 'Seid ihr sicher?' : n.found.length ? `Noch ${4 - n.found.length} Gruppen` : n.total > 1 ? `Rätsel ${n.i + 1} von ${n.total}` : 'Was gehört zusammen?';
    },
  };
}
