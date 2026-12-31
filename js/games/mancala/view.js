import { h, fill, pc } from '../../ui/kit.js';
import { pits, store } from './rules.js';
const TINT = ['#ff7b67', '#35cdbd', '#ffc65c', '#a98bff', '#ff8fc0', '#7cc7ff'];
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, shown = null, busy = 0, run = 0, sent = -1;
  // Hochkant: links meine Mulden (Steine laufen nach unten in mein Lager), rechts die des anderen
  const pit = (i) => h('button.kpit', { class: pits(me).includes(i) ? 'mine ' + pc(me) : pc(o), 'aria-label': `Mulde ${i}`, onclick: () => { if (v.turn === me && pits(me).includes(i) && v.b[i] && performance.now() > busy && sent !== v.n) { sent = v.n; api.act({ i }); } else if (v.turn === me && !pits(me).includes(i)) api.play('bad'); } }, h('div.seeds'), h('b'));
  const els = Array.from({ length: 14 }, (_, i) => (i === 6 || i === 13 ? h('div.kstore', { class: pc(i === 6 ? 0 : 1) }, h('div.seeds'), h('b')) : pit(i)));
  const col = (list) => h('div.kcol', list.map((i) => els[i]));
  root.append(h('div.fitbox', h('div.fit.kboard', { style: { '--ar': '0.66' } }, els[store(o)], h('div.kmid', col(pits(me)), col([...pits(o)].reverse())), els[store(me)])));
  const paint = (b) => b.forEach((n, i) => { if (shown?.[i] === n) return; const big = i === 6 || i === 13; fill(els[i].firstChild, Array.from({ length: Math.min(n, big ? 40 : 14) }, (_, k) => { const a = k * 2.4 + i, r = Math.sqrt(k) * (big ? 6.5 : 11); return h('i', { style: { left: `${50 + Math.cos(a) * r * (big ? 1.05 : 1)}%`, top: `${50 + Math.sin(a) * r * (big ? 0.95 : 1)}%`, background: TINT[(k + i) % 6] } }); })); els[i].lastChild.textContent = n || ''; });
  const may = () => els.forEach((e, i) => e.classList.toggle('may', v.turn === me && pits(me).includes(i) && v.b[i] > 0 && performance.now() > busy));
  return {
    destroy() { run++; }, wait: () => Math.max(0, busy - performance.now()),
    update(n, prev) {
      const l = n.last, fresh = prev && l && prev.n !== n.n, id = ++run; v = n;
      if (!fresh) { paint(n.b); shown = [...n.b]; may(); return n.turn === me ? 'Leere eine deiner Mulden' : undefined; }
      const b = [...l.from], gap = Math.max(70, Math.min(170, 1700 / l.way.length)), my = l.p === me; busy = performance.now() + gap * (l.way.length + 1) + 500; may();
      b[l.i] = 0; paint(b); shown = [...b]; api.play('flip');
      l.way.forEach((k, j) => setTimeout(() => { if (id !== run) return; b[k]++; paint(b); shown = [...b]; api.bump(els[k], 1.09); if (k === store(l.p)) api.hit(els[k], { p: l.p, mine: my, k: 4 + (l.run || 0), lv: 1 }); else if (my) api.step(Math.min(j, 9)); else api.play('tap'); }, gap * (j + 1)));
      setTimeout(() => { if (id !== run) return; paint(n.b); shown = [...n.b]; const end = els[store(l.p)]; if (l.took) api.hit(end, { p: l.p, mine: my, k: 8, lv: l.took > 5 ? 3 : 2, text: `${l.took} geklaut!` }); else if (l.again) api.hit(end, { p: l.p, mine: my, k: 6 + l.run, lv: l.run > 2 ? 3 : 2, text: l.run > 1 ? `${l.run}. Extrazug!` : 'Nochmal!' }); }, gap * (l.way.length + 1));
      setTimeout(() => { if (id === run) may(); }, gap * (l.way.length + 1) + 520);
      return n.turn === me ? (l.again && my ? 'Extrazug! Nochmal du' : 'Leere eine deiner Mulden') : undefined;
    },
  };
}
