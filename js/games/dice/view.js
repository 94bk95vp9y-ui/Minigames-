import { h, fill, pc } from '../../ui/kit.js';
import { FIELDS, worth, upper } from './rules.js';
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export default function mount(root, api) {
  let v = null, sel = null;
  const me = api.me, o = 1 - me, my = () => v.turn === me;
  const dice = Array.from({ length: 5 }, (_, i) => h('button.die', { onclick: () => { if (my() && v.rolls < 3 && v.rolls > 0) { api.play('tap'); api.act({ t: 'keep', i, on: !v.keep[i] }); } } }, Array.from({ length: 9 }, () => h('i'))));
  const rows = FIELDS.map((n, f) => {
    const a = h('span.sc', { class: pc(me) }), b = h('span.sc', { class: pc(o) });
    return { a, b, el: h('button.srow', { onclick: () => { if (!my() || v.rolls === 3 || v.cards[me][f] !== null) return; sel = sel === f ? null : f; api.play('tap'); paint(); } }, h('span', n), a, b) };
  });
  const bonus = h('div.srow.bonus'), roll = h('button.btn', { onclick: () => { sel = null; api.act({ t: 'roll' }); } }), write = h('button.btn.main', { onclick: () => { if (sel !== null) { api.act({ t: 'score', f: sel }); sel = null; } } });
  root.append(h('div.sheetgrid', h('div', rows.slice(0, 6).map((r) => r.el), bonus), h('div', rows.slice(6).map((r) => r.el))), h('div.dicerow', dice), h('div.two', roll, write));
  function paint() {
    const live = v.rolls < 3;
    rows.forEach((r, f) => {
      const mine = v.cards[me][f], can = my() && live && mine === null;
      r.a.textContent = mine ?? (can ? worth(f, v.d) : ''); r.b.textContent = v.cards[o][f] ?? '';
      r.a.classList.toggle('maybe', can);
      r.el.classList.toggle('sel', sel === f); r.el.classList.toggle('new', v.last?.f === f && v.last.p === o && my() && !live);
    });
    fill(bonus, h('span', 'Bonus ab 63'), h('span.sc', { class: pc(me) }, upper(v.cards[me])), h('span.sc', { class: pc(o) }, upper(v.cards[o])));
    dice.forEach((d, i) => {
      [...d.children].forEach((p, k) => p.classList.toggle('on', live && PIPS[v.d[i]].includes(k)));
      d.classList.toggle('keep', live && v.keep[i]); d.disabled = !my() || !live || !v.rolls; d.classList.toggle('blank', !live);
      d.setAttribute('aria-label', `Würfel ${v.d[i]}${v.keep[i] ? ', behalten' : ''}`);
    });
    const allKept = live && v.keep.every(Boolean);
    roll.disabled = !my() || !v.rolls || allKept; roll.textContent = v.rolls === 3 ? 'Würfeln' : v.rolls ? `Nochmal (${v.rolls})` : 'Kein Wurf mehr';
    roll.classList.toggle('main', v.rolls === 3);
    write.disabled = !my() || sel === null; write.textContent = sel === null ? 'Feld wählen' : `${worth(sel, v.d)} eintragen`;
  }
  return {
    update(n, prev) {
      v = n;
      if (!my()) sel = null;
      if (prev && n.n !== prev.n) { api.play('drop'); api.buzz(20); dice.forEach((d, i) => { if (!n.keep[i]) { d.classList.remove('spin'); void d.offsetWidth; d.classList.add('spin'); } }); }
      paint();
      if (n.turn === me) return n.rolls === 3 ? 'Du bist dran: würfeln!' : n.rolls ? 'Tippe Würfel an, die du behältst' : 'Wähle ein Feld';
    },
  };
}
