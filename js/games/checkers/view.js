import { h, pc } from '../../ui/kit.js';
import { mine } from './rules.js';
const CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.500 3.500L12 5l4.500 6.500L21 8l-2 10H5z" fill="#ffc65c" stroke="#1b1222" stroke-width="1.500" stroke-linejoin="round"/></svg>';
export default function mount(root, api) {
  const me = api.me; let v = null, sel = -1, sent = -1, busy = 0;
  const cells = Array.from({ length: 64 }, (_, i) => h('button.dcell', { class: ((i >> 3) + i) % 2 ? 'dk' : 'lt', 'aria-label': 'ABCDEFGH'[i & 7] + (8 - (i >> 3)), onclick: () => tap(i) })), board = h('div.fit.dboard', me ? [...cells].reverse() : cells);
  root.append(h('div.fitbox', board));
  const my = () => v.turn === me && sent !== v.n;
  function marks() { const can = v.turn === me ? v.can : []; cells.forEach((c, i) => { c.classList.toggle('sel', i === sel); c.classList.toggle('to', sel >= 0 && can.some((m) => m.a === sel && m.b === i)); c.classList.toggle('may', sel < 0 && can.some((m) => m.a === i)); c.classList.toggle('last', !!v.last && (v.last.a === i || v.last.b === i)); }); }
  function tap(i) {
    if (!my()) return;
    if (v.can.some((m) => m.a === sel && m.b === i)) { sent = v.n; api.act({ a: sel, b: i }); sel = -1; marks(); return; }
    if (!mine(v.b[i], me)) { if (v.must < 0) sel = -1; marks(); return; }
    if (!v.can.some((m) => m.a === i)) { api.play('bad'); api.toast(v.can[0]?.x >= 0 ? 'Schlagen ist Pflicht!' : 'Dieser Stein kann nicht ziehen.', 1300); return; }
    sel = sel === i ? -1 : i; api.play('tap'); marks();
  }
  return {
    wait: () => Math.max(0, busy - performance.now()),
    update(n, prev) {
      const fresh = prev && n.last && prev.n !== n.n; v = n;
      n.b.forEach((x, i) => { const c = cells[i]; if (c.dataset.v === String(x)) return; c.dataset.v = x; c.replaceChildren(...(x < 0 ? [] : [h('span.dstone', { class: pc(x % 2), svg: x > 1 ? CROWN : '' })])); });
      sel = n.must >= 0 && n.turn === me ? n.must : -1; marks();
      if (fresh) {
        const l = n.last, a = cells[l.a], b = cells[l.b], my = l.p === me; busy = performance.now() + 500;
        b.firstChild?.animate?.([{ transform: `translate(${a.offsetLeft - b.offsetLeft}px, ${a.offsetTop - b.offsetTop}px)` }, { transform: 'translateY(-6%) scale(1.14)', offset: 0.6 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
        setTimeout(() => { api.play('land'); api.buzz(12); if (l.x >= 0) api.hit(cells[l.x], { p: l.p, mine: my, k: l.run * 2 - 1, lv: l.run > 2 ? 3 : l.run > 1 ? 2 : 1, text: l.run > 1 ? `${l.run}er-Schlag!` : '' }); if (l.crown) api.hit(b, { p: l.p, mine: my, lv: 3, text: 'Dame!' }); }, 230);
      }
      return n.turn !== me ? undefined : n.must >= 0 ? 'Weiter schlagen!' : n.can[0]?.x >= 0 ? 'Du musst schlagen!' : undefined;
    },
  };
}
