import { h, fill, timer, nextButton, softKeys } from '../../ui/kit.js';
import { TIME, LETTER } from './rules.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, key = '';
  const t = timer(api, TIME), kind = h('span.pill'), pic = h('div.epic'), word = h('div.hmask'), tries = h('div.etries'), foot = h('div.foot');
  const keys = softKeys({ label: 'Raten', done: () => send() }), input = keys.field(h('input.field', { maxLength: 40, placeholder: 'Was ist das?', autocomplete: 'off', spellcheck: false, 'aria-label': 'Deine Lösung' }));
  const quit = h('button.btn.quiet', { type: 'button', onclick: () => api.act({ t: 'quit', n: v.i }) }, 'Passe'), form = h('form.guess', { onsubmit: (e) => { e.preventDefault(); send(); } }, input, quit);
  function send() { const w = input.value.trim(); if (!w || v.phase !== 'play') return; input.value = ''; api.act({ t: 'guess', n: v.i, w }); }
  root.append(t.el, h('div.ebox', kind, pic), word, tries, foot);
  return {
    destroy() { t.stop(); keys.stop(); },
    update(n, prev) {
      const was = v; v = n; const sh = n.phase === 'show', k = n.i + n.phase + !!(n.got[me] || n.quit[me]), first = key !== k; key = k; t.el.style.visibility = sh ? 'hidden' : 'visible';
      if (!was || was.i !== n.i) { input.value = ''; pic.textContent = n.e; api.bump(pic, 1.3); if (was) api.play('flip'); } kind.textContent = n.k;
      const len = Math.max(...n.mask.map((c) => c ?? '_').join('').split(' ').map((x) => x.length), 8), parts = [[]]; n.mask.forEach((c) => (c === ' ' ? parts.push([]) : parts.at(-1).push(c))); word.style.setProperty('--len', len);
      fill(word, parts.map((q) => h('span.hword2', q.map((c) => h('i', { class: c && !LETTER.test(c) ? 'gap' : '' }, c || '')))));
      fill(tries, n.tries.map((x) => h('span', { class: x.k }, x.k === 'near' ? `${x.w}: fast!` : x.w)));
      if (first) { if (sh) fill(foot, h('p.gain', n.got[me] ? `+${n.got[me]} Punkte` : 'Diesmal nichts', h('small', ` ${them}: +${n.got[o]}`)), nextButton(api, n.ok, { t: 'next', n: n.i })); else if (n.got[me] || n.quit[me]) fill(foot, h('p.hint.dots', `Warte auf ${them}`)); else { fill(foot, form, keys.el); keys.use(input); } } else if (sh) fill(foot, h('p.gain', n.got[me] ? `+${n.got[me]} Punkte` : 'Diesmal nichts', h('small', ` ${them}: +${n.got[o]}`)), nextButton(api, n.ok, { t: 'next', n: n.i }));
      if (was && was.i === n.i) {
        if (n.got[me] && !was.got[me]) api.hit(pic, { k: 5 + n.run[me], lv: n.got[me] > 145 ? 4 : n.got[me] > 110 ? 3 : 2, text: n.got[me] > 145 ? 'Blitzschnell!' : n.got[o] ? 'Auch gelöst!' : 'Gelöst!' });
        else if (n.tries.length && JSON.stringify(n.tries) !== JSON.stringify(was.tries)) { if (n.tries.at(-1).k === 'near') { api.play('good'); api.bump(tries.lastChild, 1.3); } else { api.play('bad'); api.shake(input, 1); } }
        if (n.got[o] && !was.got[o] && !n.got[me] && !sh) { api.play('turn'); api.buzz([40, 30, 40]); api.toast(`${them} hat es! Noch 12 Sekunden.`, 1600); }
        if (!sh && n.mask.filter(Boolean).length > was.mask.filter(Boolean).length && !n.got[me]) api.play('tock');
      }
      return sh ? `Rätsel ${n.i + 1} von ${n.total}` : n.got[o] && !n.got[me] ? `${them} hat es schon!` : `Rätsel ${n.i + 1} von ${n.total}`;
    },
  };
}
