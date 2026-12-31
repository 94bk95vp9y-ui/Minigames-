import { h, pc } from '../../ui/kit.js';
import { FACES } from './rules.js';
export default function mount(root, api) {
  let v = null, cards = [], busy = 0;
  function build(n) {
    const cols = n === 30 ? 5 : 6;
    cards = Array.from({ length: n }, (_, i) => { const face = h('span.face'); return { face, el: h('button.mcard', { style: { '--i': i }, 'aria-label': `Karte ${i + 1}`, onclick: () => { if (v?.turn === api.me && !v.busy && v.cards[i] < 0 && performance.now() > busy) { api.play('flip'); api.act({ i }); } } }, h('span.inner', h('span.back'), face)) }; });
    root.append(h('div.fitbox', h('div.fit.mem', { style: { '--ar': `${cols}/${n / cols * 1.07}`, 'grid-template': `repeat(${n / cols}, 1fr) / repeat(${cols}, 1fr)` } }, cards.map((c) => c.el))));
  }
  return {
    wait: () => 0,
    update(n, prev) {
      if (!cards.length) build(n.cards.length);
      v = n;
      cards.forEach(({ el, face }, i) => { const f = n.cards[i], own = n.own[i]; if (f >= 0) face.textContent = FACES[f]; el.className = `mcard${f >= 0 ? ' up' : ''}${own >= 0 ? ` own ${pc(own)}` : ''}${prev && own >= 0 && prev.own[i] < 0 ? ' got' : ''}`; });
      if (!prev) return;
      if (n.swap && !prev.swap) { // Tausch sichtbar machen, damit es fair bleibt
        busy = performance.now() + 900; const [a, b] = n.swap.map((i) => cards[i].el), dx = b.offsetLeft - a.offsetLeft, dy = b.offsetTop - a.offsetTop;
        for (const [el, x, y] of [[a, dx, dy], [b, -dx, -dy]]) el.animate?.([{ transform: 'none', zIndex: 5 }, { transform: `translate(${x}px, ${y}px) scale(1.12)`, zIndex: 5 }], { duration: 850, easing: 'ease-in-out' });
        api.toast('Wirbel! Zwei Karten tauschen die Plätze.', 1500); api.play('turn');
      }
      if (n.points[0] + n.points[1] > prev.points[0] + prev.points[1]) { const p = n.points[0] > prev.points[0] ? 0 : 1; cards.map((c, i) => (n.own[i] >= 0 && prev.own[i] < 0 ? c.el : 0)).filter(Boolean).forEach((el, k) => (k ? api.burst(el, { lv: 1 }) : api.hit(el, { p, mine: p === api.me, k: (n.run || 1) * 2 - 2, lv: n.run > 3 ? 3 : n.run > 1 ? 2 : 1, text: n.run > 1 ? `${n.run} in Folge!` : '' }))); } else if (n.busy && !prev.busy) api.play('bad'); else if (n.open.length > prev.open.length && n.turn !== api.me) api.play('flip');
      if (n.run > 1) return n.turn === api.me ? `${n.run} Paare in Folge! Weiter!` : `${api.names[n.turn] ?? ''} hat ${n.run} in Folge`;
      if (n.wirbel && n.turn === api.me) return `Du bist dran · Wirbel in ${3 - n.miss % 3}`;
    },
  };
}
