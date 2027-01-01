import { h, fill } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { IDEAS } from './ideas.js';
export default function mount(root, api) {
  const o = 1 - api.me, them = api.names[o]; let v = null, at = 0, drag = null;
  const pile = h('div.spile'), got = h('div.sgot'), no = h('button.btn', { 'aria-label': 'Lieber nicht', svg: I.close, onclick: () => go(false) }), yes = h('button.btn.main', { 'aria-label': 'Find ich gut', svg: I.check, onclick: () => go(true) });
  root.append(got, pile, h('div.sbtns', no, yes));
  const idea = (i) => IDEAS[v.topic][v.list[i]];
  const card = (i, k) => h('div.scard', { class: 'k' + k, 'data-i': i }, h('span.semo', idea(i)[0]), h('b', idea(i)[1]), h('i.syes', 'Ja!'), h('i.sno', 'Nö'));
  function deal() { const left = [2, 1, 0].filter((k) => at + k < v.list.length); fill(pile, left.length ? left.map((k) => card(at + k, k)) : h('p.lead', `Fertig! ${them} wischt noch.`)); no.disabled = yes.disabled = !left.length; }
  function go(ok, from = 0) {
    if (at >= v.list.length) return; const el = pile.querySelector(`[data-i="${at}"]`), i = at; at++;
    api.act({ t: 'swipe', i, yes: ok }); api.play(ok ? 'good' : 'tock'); api.buzz(ok ? 18 : 6);
    const fly = el.cloneNode(true); fly.classList.add(ok ? 'yes' : 'no'); deal(); pile.append(fly); const a = fly.animate([{ transform: `translateX(${from}px) rotate(${from / 18}deg)` }, { transform: `translateX(${ok ? 130 : -130}%) rotate(${ok ? 24 : -24}deg)` }], { duration: 260, easing: 'ease-in' }); a.onfinish = () => fly.remove();
  }
  pile.addEventListener('pointerdown', (e) => { const el = pile.querySelector(`[data-i="${at}"]`); if (!el || drag) return; drag = { id: e.pointerId, x: e.clientX, el, d: 0 }; pile.setPointerCapture(e.pointerId); });
  pile.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; drag.d = e.clientX - drag.x; drag.el.style.transform = `translateX(${drag.d}px) rotate(${drag.d / 18}deg)`; drag.el.classList.toggle('yes', drag.d > 34); drag.el.classList.toggle('no', drag.d < -34); });
  const end = (e) => { if (!drag || e.pointerId !== drag.id) return; const { el, d } = drag; drag = null; if (Math.abs(d) > Math.min(90, pile.clientWidth * 0.26) && e.type === 'pointerup') go(d > 0, d); else { el.style.transform = ''; el.classList.remove('yes', 'no'); } };
  pile.addEventListener('pointerup', end); pile.addEventListener('pointercancel', end);
  return {
    update(n, prev) {
      v = n; if (!prev || at < n.n) { at = n.n; deal(); }
      fill(got, h('small', `${them}: ${n.theirs} von ${n.list.length}`), h('div', n.match.slice(-8).map((i) => h('span', idea(i)[0]))));
      if (prev && n.match.length > prev.match.length) { const q = idea(n.match.at(-1)); api.hit(got, { lv: 3 }); api.toast(`${q[0]} Mögt ihr beide: ${q[1]}`, 1900); }
      if (at >= n.list.length && n.phase !== 'end') deal();
      return n.phase === 'end' ? 'Mal sehen …' : at >= n.list.length ? `${them} wischt noch` : `Worauf hast du Lust?`;
    },
  };
}
