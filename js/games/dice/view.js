import { h, fill, pc } from '../../ui/kit.js';
import { FIELDS, worth, upper } from './rules.js';
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export default function mount(root, api) {
  let v = null, sel = null, five = 0;
  const me = api.me, o = 1 - me, my = () => v.turn === me, extra = () => !v.rolls && v.chips?.[me] > 0;
  const dice = Array.from({ length: 5 }, (_, i) => h('button.die', { onclick: () => { if (my() && v.rolls < 3 && (v.rolls > 0 || extra())) { api.play('tap'); api.act({ t: 'keep', i, on: !v.keep[i] }); } } }, Array.from({ length: 9 }, () => h('i'))));
  const rows = FIELDS.map((n, f) => { const a = h('span.sc', { class: pc(me) }), b = h('span.sc', { class: pc(o) }); return { a, b, el: h('button.srow', { onclick: () => { if (!my() || v.rolls === 3 || v.cards[me][f] !== null) return; sel = sel === f ? null : f; api.play('tap'); paint(); } }, h('span', n), a, b) }; });
  const bonus = h('div.srow.bonus'), roll = h('button.btn', { onclick: () => { sel = null; api.act({ t: 'roll' }); } }), write = h('button.btn.main', { onclick: () => { if (sel !== null) { api.act({ t: 'score', f: sel }); sel = null; } } }), chips = h('p.chips');
  root.append(h('div.sheetgrid', h('div', rows.slice(0, 6).map((r) => r.el), bonus), h('div', rows.slice(6).map((r) => r.el))), h('div.felt', h('div.dicerow', dice), chips), h('div.two', roll, write));
  function paint() {
    const live = v.rolls < 3, vals = FIELDS.map((_, f) => (v.cards[me][f] === null && live && my() ? worth(f, v.d) : -1)), top = Math.max(...vals.slice(6, 12));
    rows.forEach((r, f) => {
      const mine = v.cards[me][f], can = vals[f] >= 0;
      r.a.textContent = mine ?? (can ? vals[f] : ''); r.b.textContent = v.cards[o][f] ?? ''; r.a.classList.toggle('maybe', can);
      r.el.classList.toggle('sel', sel === f); r.el.classList.toggle('hot', can && f > 5 && f < 12 && vals[f] === top && top >= 25); r.el.classList.toggle('new', v.last?.f === f && v.last.p === o && my() && !live);
    });
    fill(bonus, h('span', 'Bonus ab 63'), h('span.sc', { class: pc(me) }, upper(v.cards[me])), h('span.sc', { class: pc(o) }, upper(v.cards[o])));
    dice.forEach((d, i) => { [...d.children].forEach((p, k) => p.classList.toggle('on', live && PIPS[v.d[i]].includes(k))); d.classList.toggle('keep', live && v.keep[i]); d.classList.toggle('one', live && v.d[i] === 1); d.disabled = !my() || !live || (!v.rolls && !extra()); d.classList.toggle('blank', !live); d.setAttribute('aria-label', `Würfel ${v.d[i]}${v.keep[i] ? ', behalten' : ''}`); });
    const kept = live && v.keep.every(Boolean);
    roll.disabled = !my() || (!v.rolls && !extra()) || kept; roll.textContent = v.rolls === 3 ? 'Würfeln' : v.rolls ? `Nochmal (${v.rolls})` : extra() ? 'Extra-Wurf' : 'Kein Wurf mehr'; roll.classList.toggle('main', v.rolls === 3);
    write.disabled = !my() || sel === null; write.textContent = sel === null ? 'Feld wählen' : `${worth(sel, v.d)} eintragen`;
    fill(chips, v.chips ? ['Chips: ', Array.from({ length: v.chips[me] }, () => h('i'))] : ''); chips.hidden = !v.chips;
  }
  return {
    update(n, prev) {
      v = n; if (!my()) sel = null;
      if (prev && n.n !== prev.n) { api.play('drop'); setTimeout(() => api.play('click'), 120); setTimeout(() => api.play('click'), 230); api.buzz(20); dice.forEach((d, i) => { if (!n.keep[i]) { d.style.setProperty('--t', `${Math.random() * 60 - 30}px`); d.classList.remove('spin'); void d.offsetWidth; d.classList.add('spin'); } }); if (n.d.every((x) => x === n.d[0]) && five !== n.n) { five = n.n; setTimeout(() => api.hit(dice[2], { p: n.turn, mine: my(), lv: 4, text: 'FÜNFLING!' }), 500); } }
      if (prev && n.last && n.last.p === me && JSON.stringify(n.last) !== JSON.stringify(prev.last) && n.last.v) api.hit(rows[n.last.f].a, { lv: n.last.v >= 40 ? 3 : n.last.v >= 25 ? 2 : 1, text: n.last.v >= 25 ? FIELDS[n.last.f] : '' });
      if (prev && n.last && JSON.stringify(n.last) !== JSON.stringify(prev.last) && n.last.p === o) api.toast(`${api.names[o]}: ${FIELDS[n.last.f]}, ${n.last.v} Punkte`, 1700);
      paint();
      if (n.turn === me) return n.rolls === 3 ? 'Du bist dran: würfeln!' : n.rolls ? 'Tippe Würfel an, die du behältst' : extra() ? 'Feld wählen oder Chip einsetzen' : 'Wähle ein Feld';
    },
  };
}
