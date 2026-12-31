import { h, fill, pc } from '../../ui/kit.js';
export default function mount(root, api) {
  const me = api.me, cells = Array(42); let v = null, use = null, shown = Array(42).fill(-1), busy = 0;
  const cols = Array.from({ length: 7 }, (_, c) => h('button.c4col', { 'aria-label': `Spalte ${c + 1}`, onclick: () => { if (v.turn === me && performance.now() > busy) { api.act({ c, ...(use ? { use } : {}) }); use = null; items(); } } }, Array.from({ length: 6 }, (_, r) => (cells[r * 7 + c] = h('span.c4cell')))));
  const fx = h('div.layer.top'), rack = h('div.arms.c4arms');
  root.append(h('div.fitbox', h('div.fit.cbox', { style: { '--ar': '7/6.5' } }, h('div.cboard', cols, fx), h('div.cfeet'))), rack);
  function items() { if (!v.items) return; const it = v.items[me]; fill(rack, [['bomb', '✹', 'Bombe'], ['block', '⊘', 'Sperre']].map(([k, i, n]) => h('button', { class: use === k ? 'on' : '', disabled: !it[k] || v.turn !== me, onclick: () => { use = use === k ? null : k; api.play('tap'); items(); } }, h('i', i), h('small', it[k] ? n : 'weg')))); }
  function paint(prev) {
    v.b.forEach((p, i) => { if (p === shown[i]) return; const fresh = prev && i === v.last; cells[i].replaceChildren(...(p < 0 ? [] : [h('i', { class: pc(p) + (fresh ? ' drop' : ''), style: { '--r': Math.floor(i / 7) + 1 } })])); shown[i] = p; });
    cells.forEach((el, i) => { el.classList.toggle('last', i === v.last && !v.win); el.classList.toggle('win', !!v.win?.includes(i)); el.classList.toggle('fade', !!v.win && !v.win.includes(i)); });
  }
  return {
    wait: () => Math.max(0, busy - performance.now()),
    update(n, prev) {
      v = n; const e = n.ev;
      cols.forEach((c, i) => c.classList.toggle('locked', n.block?.c === i)); items();
      if (prev && e && e.n !== prev.ev?.n) {
        if (e.k === 'block') { api.play('bad'); if (n.turn === me) api.toast('Diese Spalte ist für dich gesperrt!'); if (e.p !== me && n.turn === 1 - me) return 'Sperre gesetzt. Jetzt noch dein Zug'; return 'Sperre gesetzt, jetzt noch der Zug'; }
        busy = performance.now() + 900; api.play('drop'); const r = Math.floor(e.at / 7), c = e.at % 7;
        fx.append(h('span.bombdrop', { style: { left: `${c / 7 * 100}%`, top: `${r / 6 * 100}%`, '--r': r + 1 } }, '✹'));
        setTimeout(() => { fill(fx, h('span.blast', { style: { left: `${(c + 0.5) / 7 * 100}%`, top: `${(r + 0.5) / 6 * 100}%` } })); api.play('boom'); api.buzz(80); if (v === n) paint(false); setTimeout(() => fill(fx), 600); }, 420); return;
      }
      paint(prev);
      if (prev && n.last !== prev.last && n.last >= 0) { api.play('drop'); setTimeout(() => { api.play('land'); api.buzz(12); api.shake(cells[n.last].firstChild, 0.4); }, 330); }
      if (prev && n.win && !prev.win) { const w = [...n.win].sort((a, b) => a - b), p = n.b[w[0]]; busy = performance.now() + 1150; w.forEach((i, k) => setTimeout(() => { api.step(k * 2); api.bump(cells[i], 1.25); if (k < w.length - 1) api.burst(cells[i], { lv: 1 }); else api.hit(cells[i], { p, mine: p === me, lv: 3, k: 6 }); }, 430 + k * 140)); }
    },
  };
}
