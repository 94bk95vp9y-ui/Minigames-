import { h, fill, nextButton, softKeys, pc } from '../../ui/kit.js';
import { STEPS, sentence } from './rules.js';
export default function mount(root, api) {
  const me = api.me, them = api.names[1 - me]; let v = null, tab = 0;
  const keys = softKeys({ label: 'Fertig', done: () => form.requestSubmit() }), input = keys.field(h('input.field', { maxLength: 70, autocomplete: 'off', 'aria-label': 'Dein Text' })), ask = h('h2.bigq'), eg = h('p.hint'), strips = h('div.fstrips');
  const form = h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = input.value.trim(); if (w.length < 2) { api.shake(input); return; } if (v.mine === null) { api.play('drop'); api.act({ t: 'write', n: v.i, w }); } } }, input, h('button.btn.main', { type: 'submit' }, 'Fertig'));
  const write = h('div.fwrite', strips, h('div.qbox', ask, eg), form, keys.el), read = h('div.fread'); root.append(write);
  function tale(say) {
    const list = v.text[tab];
    fill(read, h('div.ftabs', [0, 1].map((k) => h('button', { class: k === tab ? 'on' : '', onclick: () => { tab = k; api.play('flip'); tale(true); } }, `Geschichte ${k + 1}`))),
      h('div.fpaper', list.map((x, i) => h('p', { class: say ? 'in' : '', style: { '--i': i } }, sentence(i, x.w), h('i', { class: pc(x.p), title: api.names[x.p] })))), h('div.foot', nextButton(api, v.ok, { t: 'next' }, 'Fertig gelesen')));
  }
  return {
    destroy: () => keys.stop(),
    update(n, prev) {
      v = n;
      if (n.phase === 'read') { if (!read.isConnected) { keys.stop(); root.replaceChildren(read); tale(!!prev); if (prev) { api.play('great'); } } else tale(false); return 'Lest sie euch vor!'; }
      if (!prev || prev.i !== n.i) { ask.textContent = STEPS[n.i][0]; eg.textContent = STEPS[n.i][1]; input.value = ''; fill(strips, Array.from({ length: STEPS.length }, (_, i) => h('i', { class: i < n.i ? 'done' : i === n.i ? 'on' : '' }))); if (prev) api.play('flip'); keys.use(input); }
      input.disabled = n.mine !== null; form.classList.toggle('sent', n.mine !== null);
      if (n.mine !== null) eg.textContent = `Warte auf ${them} …`;
      return n.mine !== null ? 'Umgeknickt und weiter' : `Satz ${n.i + 1} von ${STEPS.length}`;
    },
  };
}
