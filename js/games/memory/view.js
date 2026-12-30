import { h } from '../../ui/kit.js';
import { FACES } from './rules.js';
export default function mount(root, api) {
  let v = null;
  const cards = Array.from({ length: 30 }, (_, i) => {
    const face = h('span.face');
    const el = h('button.mcard', { 'aria-label': `Karte ${i + 1}`, onclick: () => { if (v?.turn === api.me && !v.busy && v.cards[i] < 0) { api.play('tap'); api.act({ i }); } } }, h('span.inner', h('span.back'), face));
    return { el, face };
  });
  root.append(h('div.fitbox', h('div.fit.mem', { style: { '--ar': '5/6.4' } }, cards.map((c) => c.el))));
  return {
    update(n, prev) {
      v = n;
      cards.forEach(({ el, face }, i) => {
        const f = n.cards[i], own = n.own[i];
        if (f >= 0) face.textContent = FACES[f];
        el.className = `mcard${f >= 0 ? ' up' : ''}${own >= 0 ? ' own p' + own : ''}`;
      });
      if (!prev) return;
      if (n.points[0] + n.points[1] > prev.points[0] + prev.points[1]) { api.play('good'); api.buzz(20); } else if (n.busy && !prev.busy) api.play('bad'); else if (n.open.length > prev.open.length) api.play('tap');
    },
  };
}
