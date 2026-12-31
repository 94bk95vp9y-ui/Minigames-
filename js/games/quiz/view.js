import { h, fill, timer, nextButton, pc } from '../../ui/kit.js';
import { CATEGORIES } from './questions.js';
import { TIME, PER } from './rules.js';
const SIGN = { Erdkunde: '🌍', Natur: '🌿', Wissenschaft: '🔬', Geschichte: '🏛️', Kultur: '🎭', 'Film & Serie': '🎬', 'Essen & Trinken': '🍝', Sport: '⚽', Querbeet: '🎲' };
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, TIME), cat = h('span.pill'), q = h('h2.bigq'), opts = h('div.opts'), foot = h('div.foot');
  root.append(t.el, h('div.qbox', cat, q), opts, foot);
  let sent = -1;
  return {
    destroy: t.stop,
    update(v, prev) {
      const show = v.phase === 'show', round = `Runde ${Math.floor(v.i / PER) + 1} von ${v.rounds}`;
      t.el.style.opacity = v.phase === 'play' ? 1 : 0;
      if (v.phase === 'choose') {
        const my = v.by === me; cat.textContent = round; q.textContent = my ? 'Welches Thema?' : `${them} sucht das Thema aus …`;
        fill(opts, v.cats.map((c) => h('button.opt.catopt', { disabled: !my, onclick: () => { api.play('good'); api.act({ t: 'cat', c }); } }, h('b', SIGN[CATEGORIES[c]]), h('span', CATEGORIES[c])))); fill(foot); return '';
      }
      cat.textContent = `${SIGN[CATEGORIES[v.cat]]} ${CATEGORIES[v.cat]} · ${v.final ? 'Letzte Frage, doppelt!' : `Frage ${v.i % PER + 1} von ${PER}`}`; cat.classList.toggle('hot', !!v.final); q.textContent = v.q;
      if (sent !== v.i) sent = -1;
      fill(opts, v.o.map((text, k) => h('button.opt', {
        disabled: show || v.mine !== null || sent === v.i || v.hid?.includes(k), class: [v.mine === k && 'picked ' + pc(me), show && (k === v.right ? 'right' : 'wrong'), !show && v.hid?.includes(k) && 'gone'].filter(Boolean).join(' '),
        onclick: (e) => { if (sent === v.i) return; sent = v.i; e.currentTarget.classList.add('picked', pc(me)); api.play('tap'); api.act({ t: 'pick', n: v.i, o: k, left: api.left() }); },
      }, h('em', 'ABCD'[k]), h('span', text), show && h('span.who', v.mine === k && h('i', { class: pc(me) }, 'Du'), v.theirs === k && h('i', { class: pc(o) }, them)))));
      if (show) fill(foot, h('p.gain', v.gain[me] > 0 ? `+${v.gain[me]} Punkte${v.run[me] >= 3 ? ` · ${v.run[me]}er-Serie!` : ''}` : v.gain[me] < 0 ? 'Risiko verloren: −100' : v.mine === null ? 'Zeit abgelaufen' : 'Leider falsch', h('small', ` ${them}: ${v.gain[o] > 0 ? '+' : ''}${v.gain[o]}`)), nextButton(api, v.ok, { t: 'next', n: v.i }));
      else fill(foot, v.mine === null ? h('div.two', [['half', '50:50'], ['dbl', v.dbl[me] ? 'Risiko läuft!' : 'Risiko ×2']].map(([k, n]) => h('button.btn.joker', { class: k === 'dbl' && v.dbl[me] ? 'on' : '', disabled: !v.jokers[k], onclick: () => { api.play('turn'); api.act({ t: 'joker', k }); } }, n))) : null, h('p.hint', v.mine !== null ? `Warte auf ${them} …` : v.done[o] ? `${them} hat schon geantwortet!` : v.dbl[o] ? `${them} riskiert das Doppelte!` : ''));
      if (show && prev?.phase === 'play') { api.play(v.gain[me] > 0 ? 'good' : 'bad'); if (v.gain[me] <= 0) api.buzz(60); }
      return '';
    },
  };
}
