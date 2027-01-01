import { h, fill, pc, softKeys } from '../../ui/kit.js';
import { line } from '../../ui/type.js';
import { problem } from './rules.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, drew = -1;
  const pair = h('div.mpair'), past = h('div.mpast'), msg = h('p.hint.mmsg');
  const keys = softKeys({ label: 'Fertig', done: () => form.requestSubmit() });
  const input = keys.field(h('input.field', { maxLength: 24, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, 'aria-label': 'Dein Wort' }));
  const form = h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = input.value.trim(); if (!v || v.mine !== null || v.phase !== 'write') return; const why = problem(v.log, w); if (why) { msg.textContent = why; api.shake(input); api.play('bad'); return; } api.play('drop'); api.act({ t: 'write', n: v.i, w }); } }, input, h('button.btn.main', { type: 'submit' }, 'Fertig'));
  root.append(past, pair, msg, form, keys.el);
  const word = (p, w, cls = '') => h('div.mword', { class: `${pc(p)} ${cls}` }, line(w, 0.2, 1));
  return {
    destroy: () => keys.stop(),
    update(n, prev) {
      v = n; const last = n.log.at(-1), end = n.phase === 'end';
      if (drew !== n.log.length) {
        drew = n.log.length; root.classList.toggle('done', end);
        fill(pair, last ? [word(me, last[me], prev ? 'in' : ''), h('span.mplus', end && n.hit ? '=' : '+'), word(o, last[o], prev ? 'in late' : '')] : h('p.lead', 'Schreibt beide irgendein Wort. Danach trefft ihr euch Schritt für Schritt in der Mitte.'));
        fill(past, n.log.slice(0, -1).slice(-3).map((l) => h('span', `${l[me]} · ${l[o]}`)));
        if (prev && last) { api.play('flip'); if (end && n.hit) setTimeout(() => api.hit(pair, { lv: 4, text: 'Ein Gedanke!' }), 650); else if (!end) api.buzz(15); }
      }
      if (!prev || prev.i !== n.i) { input.value = ''; if (!end) keys.use(input); }
      input.disabled = end || n.mine !== null; input.placeholder = last ? 'Was liegt dazwischen?' : 'Irgendein Wort';
      form.classList.toggle('sent', n.mine !== null); msg.textContent = end ? '' : n.mine !== null ? `Warte auf ${them} …` : n.done[o] ? `${them} hat ein Wort.` : '\u00a0';
      return end ? (n.hit ? 'Gleicher Gedanke!' : 'Zwei Sturköpfe') : n.mine !== null ? 'Abgeschickt' : last ? 'Was verbindet beide?' : 'Irgendein Wort';
    },
  };
}
