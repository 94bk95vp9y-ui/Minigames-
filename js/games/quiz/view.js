import { h, fill, timer, nextButton, pc } from '../../ui/kit.js';
import { TIME, ROUNDS } from './rules.js';
export default function mount(root, api) {
  const me = api.me, t = timer(api, TIME), cat = h('span.pill'), q = h('h2.bigq'), opts = h('div.opts'), foot = h('div.foot');
  root.append(t.el, h('div.qbox', cat, q), opts, foot);
  let sent = -1;
  return {
    destroy: t.stop,
    update(v, prev) {
      const show = v.phase === 'show';
      t.el.style.opacity = show ? 0 : 1;
      cat.textContent = `${v.cat} · Frage ${v.i + 1} von ${ROUNDS}`; q.textContent = v.q;
      if (sent !== v.i) sent = -1;
      fill(opts, v.o.map((text, o) => h('button.opt', {
        disabled: show || v.mine !== null || sent === v.i,
        class: [v.mine === o && 'picked ' + pc(me), show && (o === v.right ? 'right' : 'wrong')].filter(Boolean).join(' '),
        onclick: (e) => { if (sent === v.i) return; sent = v.i; e.currentTarget.classList.add('picked', pc(me)); api.play('tap'); api.act({ t: 'pick', n: v.i, o, left: api.left() }); },
      }, h('span', text), show && h('span.who', v.mine === o && h('i', { class: pc(me) }, 'Du'), v.theirs === o && h('i', { class: pc(1 - me) }, api.names[1 - me])))));
      if (show) fill(foot, h('p.gain', v.gain[me] ? `+${v.gain[me]} Punkte` : v.mine === null ? 'Zeit abgelaufen' : 'Leider falsch'), nextButton(api, v.ok, { t: 'next', n: v.i }));
      else fill(foot, h('p.hint', v.mine !== null ? `Warte auf ${api.names[1 - me]} …` : v.done[1 - me] ? `${api.names[1 - me]} hat schon geantwortet!` : ''));
      if (show && prev?.phase === 'play') api.play(v.gain[me] ? 'good' : 'bad');
      return '';
    },
  };
}
