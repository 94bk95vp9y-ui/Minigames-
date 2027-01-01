import { h, fill, pc, softKeys } from '../../ui/kit.js';
import { ASK, FACES } from './rules.js';
import { face } from './faces.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, mode = '', sent = -1, busy = 0, drawn = '';
  const cards = FACES.map((f, i) => h('button.sbcard', { 'aria-label': f.name, onclick: () => tap(i) }, h('div.sbflip', h('div.sbface', { svg: face(i) }, null), h('div.sbback')), h('small', f.name)));
  const head = h('div.sbhead'), foot = h('div.sbfoot'), over = h('div.sbask');
  const my = () => v.turn === me && v.phase !== 'reply' && sent !== v.n, send = (a) => { sent = v.n; mode = ''; api.act(a); paint(); };
  function tap(i) {
    if (!v || api.over()) return;
    if (mode === 'guess' && my()) { mode = 'sure'; pick = i; api.play('tap'); paint(); return; }
    api.play('flip'); api.act({ t: 'flip', i });
  }
  let pick = -1;
  const keys = softKeys({ label: 'Fragen', done: () => form.requestSubmit() }), input = keys.field(h('input.field', { maxLength: 70, autocomplete: 'off', placeholder: 'Mag sie Ananas auf Pizza?', 'aria-label': 'Deine Frage' }));
  const form = h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = input.value.trim(); if (w.length < 3) { api.shake(input); return; } api.play('good'); input.value = ''; send({ t: 'own', w }); } }, input, h('button.btn.main', { type: 'submit' }, 'Fragen'));
  const back = () => h('button.btn.quiet', { onclick: () => { mode = ''; paint(); } }, 'Zurück');
  function paint() {
    const key = JSON.stringify([mode, pick, v.turn, v.phase, v.n, sent]); if (key === drawn) return; drawn = key;
    const t = v.q; root.classList.toggle('guessing', mode === 'guess');
    fill(head, h('div.sbme', h('span', { svg: face(v.mine) }), h('div', h('small', `${them} sucht`), h('b', FACES[v.mine].name))), h('div.sbq', t ? [h('small', t.by === me ? 'Du' : them), h('b', t.w || (t.g >= 0 ? `Ist es ${FACES[t.g].name}?` : ASK[t.k][1])), t.a !== null && h('em', { class: t.a === 1 ? 'yes' : '' }, ['Nein', 'Ja', 'Weiß nicht'][t.a])] : h('p', 'Finde heraus, welche Person der andere hat.')));
    const reply = v.phase === 'reply' && v.turn === me;
    over.classList.toggle('open', !!(reply || ['ask', 'own', 'sure'].includes(mode)));
    if (reply) fill(over, h('div.sbsure', h('span', { svg: face(v.mine) }), h('h3', t.w)), h('div.two', h('button.btn.main', { onclick: () => send({ t: 'reply', a: 1 }) }, 'Ja'), h('button.btn.main', { onclick: () => send({ t: 'reply', a: 0 }) }, 'Nein')), h('button.btn.quiet', { onclick: () => send({ t: 'reply', a: 2 }) }, 'Schwer zu sagen'));
    else if (mode === 'ask') fill(over, h('div.sbchips', ASK.map(([k], i) => h('button', { onclick: () => { api.play('good'); send({ t: 'ask', q: i }); } }, k))), h('div.two', back(), h('button.btn', { onclick: () => { mode = 'own'; paint(); keys.use(input); } }, 'Eigene Frage')));
    else if (mode === 'own') fill(over, h('p.hint', `${them} antwortet mit Ja oder Nein. Umklappen musst du dann selbst.`), form, keys.el, back());
    else if (mode === 'sure') fill(over, h('div.sbsure', h('span', { svg: face(pick) }), h('h3', `Ist es ${FACES[pick].name}?`)), h('div.two', back(), h('button.btn.main', { onclick: () => send({ t: 'guess', i: pick }) }, 'Ja, sicher')));
    fill(foot, mode === 'guess' ? back() : [h('button.btn.main', { disabled: !my() || v.phase === 'last', onclick: () => { mode = 'ask'; api.play('tap'); paint(); } }, 'Fragen'), h('button.btn', { disabled: !my(), onclick: () => { mode = 'guess'; api.play('tap'); paint(); } }, 'Ich weiß es!')]);
  }
  root.append(head, h('div.fitbox', h('div.fit.sbgrid', { style: { '--ar': '4 / 5.6' } }, cards)), foot, over);
  return {
    destroy: () => keys.stop(), wait: () => Math.max(0, busy - performance.now()),
    update(n, prev) {
      v = n; const fresh = prev && prev.n !== n.n; if (n.turn !== me || n.phase === 'reply') mode = '';
      let k = 0; cards.forEach((c, i) => { const d = n.down[i]; if (c.classList.contains('down') !== d) { c.style.setProperty('--d', `${fresh && n.fresh.includes(i) ? 260 + k++ * 55 : 0}ms`); c.classList.toggle('down', d); } });
      if (n.theirs !== null) { cards[n.theirs].classList.remove('down'); cards[n.theirs].classList.add('found'); }
      if (fresh) {
        const t = n.q; if (t.by === me && t.k >= 0) { busy = performance.now() + 300 + k * 55; for (let i = 0; i < Math.min(k, 14); i++) setTimeout(() => api.play('tock'), 280 + i * 55); if (k > 7) setTimeout(() => api.hit(head, { lv: k > 11 ? 3 : 2, text: `${k} weniger!` }), 300 + k * 55); else setTimeout(() => api.play(t.a ? 'good' : 'flip'), 200); }
        else if (t.g >= 0) { if (t.a) { busy = performance.now() + 800; api.hit(t.by === me ? cards[t.g] : head, { p: t.by, mine: t.by === me, lv: 4, text: 'Erwischt!' }); } else api.play('bad'); } else if (t.by === o) api.play('turn');
      }
      paint();
      if (n.phase === 'last' && n.turn !== null) return n.turn === me ? 'Letzte Chance: Wer ist es?' : `${them} hat noch einen Versuch`;
      if (n.phase === 'reply') return n.turn === me ? `${them} will etwas wissen` : `${them} überlegt …`;
      return n.turn === me ? (prev && n.q?.by === me && n.q.a === 2 ? 'Frag etwas anderes' : `Du bist dran: noch ${n.left[me]}`) : n.turn === o ? `${them} hat noch ${n.left[o]}` : undefined;
    },
  };
}
