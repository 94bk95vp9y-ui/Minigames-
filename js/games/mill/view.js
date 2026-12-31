import { h, fill, pc } from '../../ui/kit.js';
import { SPOTS, LINES } from './rules.js';
const X = (k) => 8 + k * 14;
const GRID = `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#5b3a1f" stroke-width="1.800" stroke-linecap="round">${LINES.map((l) => `<path d="M${SPOTS[l[0]].map(X).join(' ')}L${SPOTS[l[2]].map(X).join(' ')}"/>`).join('')}</g></svg>`;
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, sel = -1, sent = -1, busy = 0;
  const spots = SPOTS.map(([x, y], i) => h('button.mspot', { 'aria-label': `Punkt ${i + 1}`, style: { left: `${X(x)}%`, top: `${X(y)}%` }, onclick: () => tap(i) })), glow = h('div.layer.mglow'), hand = [o, me].map((p) => ({ p, el: h('div.mhand', { class: pc(p) }) }));
  root.append(hand[0].el, h('div.fitbox', h('div.fit.mboard', h('div.layer', { svg: GRID }), glow, spots)), hand[1].el);
  const my = () => v.turn === me && sent !== v.n, send = (a) => { sent = v.n; sel = -1; api.act(a); marks(); };
  const set = () => v.left[me] > 0;
  function marks() { const on = v.turn === me && sent !== v.n; spots.forEach((c, i) => { c.classList.toggle('sel', i === sel); c.classList.toggle('to', on && !v.take && (set() ? v.b[i] < 0 : sel >= 0 && v.can.some((m) => m.a === sel && m.b === i))); c.classList.toggle('may', on && !v.take && !set() && sel < 0 && v.can.some((m) => m.a === i)); c.classList.toggle('prey', on && v.take && v.can.includes(i)); }); }
  function tap(i) {
    if (!my()) return;
    if (v.take) { if (v.can.includes(i)) send({ t: 'take', i }); else if (v.b[i] === o) { api.play('bad'); api.toast('Steine in einer Mühle sind geschützt.', 1500); } return; }
    if (set()) { if (v.b[i] < 0) send({ t: 'move', a: -1, b: i }); return; }
    if (v.can.some((m) => m.a === sel && m.b === i)) { send({ t: 'move', a: sel, b: i }); return; }
    if (v.b[i] === me) { sel = sel === i ? -1 : i; api.play('tap'); marks(); }
  }
  return {
    wait: () => Math.max(0, busy - performance.now()),
    update(n, prev) {
      const fresh = prev && prev.n !== n.n, l = n.last; v = n; sel = -1;
      n.b.forEach((x, i) => { const c = spots[i]; if (c.dataset.v === String(x)) return; c.dataset.v = x; c.replaceChildren(...(x < 0 ? [] : [h('span.dstone', { class: pc(x) })])); });
      for (const q of hand) fill(q.el, h('span', q.p === me ? 'Du' : api.names[q.p]), h('div', Array.from({ length: n.left[q.p] }, () => h('i'))));
      spots.forEach((c, i) => c.classList.toggle('inmill', n.mill.includes(i))); marks();
      if (fresh) {
        busy = performance.now() + 700;
        if (l.k === 'move') { const c = spots[l.b], a = l.a >= 0 ? spots[l.a] : null; c.firstChild?.animate?.(a ? [{ transform: `translate(${a.offsetLeft - c.offsetLeft}px, ${a.offsetTop - c.offsetTop}px)` }, { transform: 'none' }] : [{ transform: 'scale(2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' }); setTimeout(() => { api.play('land'); api.buzz(12); }, 190); if (n.mill.length) { n.mill.forEach((i, k) => setTimeout(() => { api.bump(spots[i], 1.3); if (l.p === me) api.step(k * 2); }, 260 + k * 110)); setTimeout(() => api.hit(spots[l.b], { p: l.p, mine: l.p === me, k: 7, lv: 3, text: 'Mühle!' }), 300 + n.mill.length * 110); } } else { api.play('pot'); api.burst(spots[l.i], { lv: 2 }); if (l.p === o) api.shake(root, 1.5); }
      }
      if (n.turn === null) return undefined;
      return n.turn !== me ? (n.take ? `Mühle! ${api.names[o]} nimmt einen Stein` : undefined) : n.take ? 'Mühle! Nimm einen Stein weg' : set() ? 'Setze einen Stein' : n.b.filter((x) => x === me).length === 3 ? 'Drei Steine: Du darfst springen!' : 'Ziehe einen Stein weiter';
    },
  };
}
