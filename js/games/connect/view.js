import { h, pc } from '../../ui/kit.js';
export default function mount(root, api) {
  const cells = Array(42);
  const cols = Array.from({ length: 7 }, (_, c) => h('button.c4col', { 'aria-label': `Spalte ${c + 1}`, onclick: () => { if (turn === api.me) api.act({ c }); } },
    Array.from({ length: 6 }, (_, r) => (cells[r * 7 + c] = h('span.c4cell')))));
  let turn = null;
  root.append(h('div.fitbox', h('div.fit.cboard', { style: { '--ar': '7/6' } }, cols)));
  return {
    update(v, prev) {
      turn = v.turn;
      v.b.forEach((p, i) => {
        if (p < 0 || cells[i].firstChild) return;
        const fresh = prev && i === v.last;
        cells[i].append(h('i', { class: pc(p) + (fresh ? ' drop' : ''), style: { '--r': Math.floor(i / 7) + 1 } }));
        if (fresh) { api.play('drop'); api.buzz(10); }
      });
      cells.forEach((el, i) => { el.classList.toggle('last', i === v.last && !v.win); el.classList.toggle('win', !!v.win?.includes(i)); el.classList.toggle('fade', !!v.win && !v.win.includes(i)); });
    },
  };
}
