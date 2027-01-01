import { h, fill, pc } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { UNITS, same } from './rules.js';
import { store } from '../../room/store.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], name = `sudoku:${api.code}:${api.seq}`; let v = null, sel = -1, his = -1, pen = false, wrong = null, busy = 0; const notes = store.get('notizen')?.k === name ? store.get('notizen').n : {};
  const cells = Array.from({ length: 81 }, (_, i) => h('button.scell', { class: `${i % 9 === 2 || i % 9 === 5 ? 'r ' : ''}${Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5 ? 'b' : ''}`, 'aria-label': `Zeile ${Math.floor(i / 9) + 1}, Spalte ${i % 9 + 1}`, onclick: () => pick(i) }));
  const pad = Array.from({ length: 9 }, (_, k) => h('button', { 'aria-label': `Zahl ${k + 1}`, onclick: () => put(k + 1) }, h('b', k + 1), h('small'))), tools = h('div.stools'), sum = h('div.ssum');
  root.append(sum, h('div.fitbox', h('div.fit.sgrid', cells)), h('div.spad', pad), tools);
  function pick(i) { sel = sel === i ? -1 : i; wrong = null; api.play('tap'); api.fx({ c: sel }); paint(); }
  function put(k) {
    if (!v || v.end) return; if (sel < 0 || v.g[sel]) { api.toast('Tippe zuerst ein leeres Feld an.', 1300); return; }
    if (pen) { const a = new Set(notes[sel]); if (a.has(k)) a.delete(k); else a.add(k); notes[sel] = [...a].sort(); store.set('notizen', { k: name, n: notes }); api.play('tap'); paint(); return; }
    api.act({ t: 'set', i: sel, v: k });
  }
  function paint() {
    const d = sel >= 0 ? v.g[sel] : 0;
    cells.forEach((el, i) => {
      const x = v.g[i], bad = wrong?.i === i && !x ? wrong.v : 0, t = x ? `${x}` : bad ? `!${bad}` : `n${(notes[i] || []).join('')}`;
      if (el.dataset.t !== t) { el.dataset.t = t; fill(el, x || bad ? h('b', x || bad) : (notes[i] || []).length ? h('i', { style: {} }, Array.from({ length: 9 }, (_, k) => h('span', notes[i].includes(k + 1) ? k + 1 : ''))) : ''); }
      const w = v.by[i]; el.classList.toggle('p0', w === 0); el.classList.toggle('p1', w === 1); el.classList.toggle('tip', w === 2); el.classList.toggle('bad', !!bad); el.classList.toggle('sel', i === sel); el.classList.toggle('line', sel >= 0 && i !== sel && same(i, sel)); el.classList.toggle('twin', !!d && x === d && i !== sel); el.classList.toggle('his', i === his && !v.end);
    });
    pad.forEach((b, k) => { const left = 9 - v.g.filter((x) => x === k + 1).length; b.lastChild.textContent = left || ''; b.disabled = !left || v.end; b.classList.toggle('twin', d === k + 1); });
    root.classList.toggle('pen', pen);
    fill(tools, h('button', { class: pen ? 'on' : '', 'aria-pressed': String(pen), onclick: () => { pen = !pen; api.play('tap'); paint(); } }, h('i', { svg: I.pen }), h('small', 'Notizen')), h('button', { disabled: !v.tips || v.end, onclick: () => api.act({ t: 'tip', i: sel }) }, h('i', '?'), h('small', `Tipp (${v.tips})`)));
  }
  return {
    wait: () => Math.max(0, busy - performance.now()),
    fx(d) { if (Number.isInteger(d.c)) { his = d.c; if (v) paint(); } },
    destroy() { if (v?.end) store.del?.('notizen'); },
    update(n, prev) {
      v = n; if (n.end) sel = -1; const l = n.last, fresh = prev && prev.n !== n.n;
      if (fresh && l.bad) { if (l.p === me) { wrong = { i: l.i, v: l.v }; api.play('bad'); api.buzz(60); api.shake(cells[l.i], 2); setTimeout(() => { if (wrong?.i === l.i) { wrong = null; paint(); } }, 900); } else api.shake(cells[l.i], 1); }
      else if (fresh) { // Ziffer aus den Notizen ringsum streichen
        delete notes[l.i]; for (const k of Object.keys(notes)) if (same(+k, l.i)) notes[k] = notes[k].filter((x) => x !== l.v);
      }
      paint(); fill(sum, h('span', h('b', n.left), ' Felder offen'), h('span', h('b', n.err[0] + n.err[1]), n.err[0] + n.err[1] === 1 ? ' Fehler' : ' Fehler'));
      if (fresh && !l.bad) {
        const done = UNITS.filter((u) => u.includes(l.i) && u.every((i) => n.g[i])), all = n.end; api.hit(cells[l.i], { p: l.p, mine: l.p === me, lv: done.length || all ? 3 : 1, k: done.length * 3, text: all ? 'Fertig!' : done.length > 1 ? 'Doppelt!' : done.length ? 'Komplett!' : '' });
        for (const u of all ? [UNITS.flat().slice(0, 81)] : done) u.forEach((i, k) => cells[i].animate?.([{ transform: 'none' }, { transform: 'scale(1.16)', background: '#ffc81e', offset: 0.4 }, { transform: 'none' }], { duration: 420, delay: k * (all ? 14 : 34) })); if (all) busy = performance.now() + 1500;
      }
      return n.end ? 'Gelöst!' : n.left < 11 ? `Nur noch ${n.left}!` : 'Füllt das Gitter zusammen';
    },
  };
}
