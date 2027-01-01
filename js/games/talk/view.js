import { h, fill, pc } from '../../ui/kit.js';
import { MOODS } from './cards.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, lock = 0, key = ''; const box = h('div.tbox'), love = h('button.tlove', { onclick: () => { api.play('tap'); api.act({ t: 'love', n: v.i }); } }), foot = h('div.foot', h('div.two', h('button.btn', { onclick: () => go('swap') }, 'Andere Frage'), h('button.btn.main', { onclick: () => go('next') }, 'Nächste')));
  const go = (t) => { if (performance.now() < lock) return; lock = performance.now() + 700; api.act({ t, n: v.i }); }; // beide tippen leicht gleichzeitig
  root.append(box, love, foot);
  return {
    update(n, prev) {
      v = n; const k = n.i + n.q;
      if (k !== key) { key = k; lock = performance.now() + (prev ? 500 : 0); fill(box, h('div.tcard', { class: prev ? 'in' : '' }, h('small', `${MOODS[n.mood]} · ${n.i + 1} von ${n.total}`), h('p', n.q), h('span.tfirst', { class: pc(n.starts) }, n.starts === me ? 'Du fängst an' : `${api.names[n.starts]} fängt an`))); if (prev) api.play('flip'); foot.querySelector('.main').textContent = n.i === n.total - 1 ? 'Fertig' : 'Nächste'; }
      love.className = `tlove${n.love[me] ? ' on' : ''}${n.love[0] && n.love[1] ? ' both' : ''}`; fill(love, h('i', '♥'), n.love[0] && n.love[1] ? 'Mögt ihr beide' : n.love[o] ? `${api.names[o]} mag die Frage` : n.love[me] ? 'Gemerkt' : 'Gute Frage!');
      if (prev && n.love[0] && n.love[1] && !(prev.love[0] && prev.love[1])) api.hit(love, { lv: 2 });
      return n.starts === me ? 'Erzähl mal!' : 'Hör gut zu';
    },
  };
}
