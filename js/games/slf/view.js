import { h, fill, timer, nextButton, pc } from '../../ui/kit.js';
import { ROUNDS } from './rules.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, 150000);
  let v = null, inputs = null, key = '', draft = null;
  const letter = h('div.letter'), body = h('div.slf.scroll'), foot = h('div.foot');
  root.append(h('div.lrow', letter, t.el), body, foot);
  root.classList.add('top');
  const words = () => inputs.map((i) => i.value.trim());
  const starts = (w) => { const map = { Ä: 'A', Ö: 'O', Ü: 'U' }, c = w[0]?.toUpperCase(); return (map[c] || c) === v.letter; };
  const refresh = () => { const w = words(), full = w.every(Boolean); inputs.forEach((i, k) => i.classList.toggle('odd', !!w[k] && !starts(w[k]))); stop.disabled = !full || v.phase !== 'write'; };
  const stop = h('button.btn.main', { onclick: () => { api.act({ t: 'stop', n: v.i, w: words() }); stop.disabled = true; } }, 'Stopp!');
  function write() {
    inputs = v.cats.map((c, k) => h('input.field', { value: v.mine[k], maxLength: 28, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, enterkeyhint: k < 4 ? 'next' : 'done', placeholder: `${v.letter} …`, 'aria-label': c,
      oninput: () => { refresh(); clearTimeout(draft); draft = setTimeout(() => { if (['write', 'last'].includes(v.phase)) api.act({ t: 'words', n: v.i, w: words() }); }, 1500); },
      onkeydown: (e) => { if (e.key === 'Enter') { if (k < 4) inputs[k + 1].focus(); else e.target.blur(); } },
      onfocus: (e) => setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250) }));
    fill(body, v.cats.map((c, k) => h('label.slfrow', h('span', c), inputs[k])));
    fill(foot, stop); refresh();
  }
  function judge() {
    const cell = (w, g, struck, props) => h('button.ans', { ...props, class: g ? '' : 'zero' }, h('span', { class: struck ? 'struck' : '' }, w || '–'), h('b', `+${g}`));
    fill(body, h('p.hint', `Tippe auf ein Wort von ${them}, um es zu streichen.`), h('div.jhead', h('span', { class: pc(me) }, 'Du'), h('span', { class: pc(o) }, them)),
      v.cats.map((c, k) => h('div.jrow', h('small', c), cell(v.mine[k], v.gains[0][k], v.vetoed[k], { disabled: true }), cell(v.theirs[k], v.gains[1][k], v.veto[k], { disabled: !v.theirs[k], onclick: () => api.act({ t: 'veto', n: v.i, i: k, on: !v.veto[k] }) }))),
      h('div.jrow.sum', h('small', 'Runde'), h('b', { class: pc(me) }, v.gains[0].reduce((a, b) => a + b)), h('b', { class: pc(o) }, v.gains[1].reduce((a, b) => a + b))));
    fill(foot, nextButton(api, v.ok, { t: 'next', n: v.i }, 'Einverstanden'));
  }
  return {
    destroy() { t.stop(); clearTimeout(draft); },
    update(n, prev) {
      v = n;
      letter.textContent = n.letter;
      const j = n.phase === 'judge', k = n.i + (j ? 'j' : 'w');
      t.total(n.phase === 'write' ? 150000 : 12000); t.el.hidden = j;
      if (!j && key !== k) { key = k; write(); body.scrollTop = 0; }
      if (j) { if (key !== k) { document.activeElement?.blur?.(); key = k; } judge(); return `Runde ${n.i + 1} von ${ROUNDS}: Vergleicht eure Wörter`; }
      refresh();
      if (n.phase === 'last' && prev?.phase === 'write') { api.play('bad'); api.buzz([60, 40, 60]); if (n.by !== me) api.toast(`${them} ruft Stopp! Noch 12 Sekunden.`); }
      if (n.phase === 'collect' && !n.sent[me]) { clearTimeout(draft); api.act({ t: 'words', n: n.i, w: words(), end: true }); }
      inputs.forEach((i) => { i.disabled = n.sent[me] || n.phase === 'collect'; });
      return n.sent[me] ? `Fertig! ${them} schreibt noch …` : n.phase === 'last' ? 'Schnell, letzte Sekunden!' : `Runde ${n.i + 1} von ${ROUNDS}: Alles mit ${n.letter}`;
    },
  };
}
