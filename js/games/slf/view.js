import { h, fill, timer, nextButton, pc, softKeys } from '../../ui/kit.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, 180000);
  let v = null, inputs = null, key = '', draft = null;
  const letter = h('div.letter'), body = h('div.slf.scroll'), foot = h('div.foot');
  root.classList.add('top');
  const stop = h('button.btn.main', { onclick: () => { api.act({ t: 'stop', n: v.i, w: words() }); stop.disabled = true; } }, 'Stopp!');
  const words = () => inputs.map((i) => i.value.trim());
  const starts = (w) => { const map = { Ä: 'A', Ö: 'O', Ü: 'U' }, c = w[0]?.toUpperCase(); return (map[c] || c) === v.letter; };
  const refresh = () => { const w = words(), full = w.every(Boolean); inputs.forEach((i, k) => i.classList.toggle('odd', !!w[k] && !starts(w[k]))); stop.disabled = !full || v.phase !== 'write'; };
  // Weiter: nächstes leeres Feld, sonst einfach das nächste
  const step = (from) => { const k = inputs.indexOf(from), n = inputs.length, order = Array.from({ length: n }, (_, i) => (k + 1 + i) % n), to = order.find((i) => !inputs[i].value.trim()); if (to === undefined) { api.bump(stop, 1.15); return; } keys.focus(inputs[to]); };
  const keys = softKeys({ done: step });
  root.append(h('div.lrow', letter, t.el, stop), body, foot, keys.el);
  // Nur die Liste rollt, und nur wenn das Feld sonst verdeckt wäre
  const reveal = (el) => { const a = el.closest('.slfrow'), t = a.offsetTop - body.offsetTop, b = t + a.offsetHeight; if (t < body.scrollTop) body.scrollTo({ top: t - 6, behavior: 'smooth' }); else if (b > body.scrollTop + body.clientHeight) body.scrollTo({ top: b - body.clientHeight + 6, behavior: 'smooth' }); };
  function write() {
    inputs = v.cats.map((c, k) => keys.field(h('input.field', { value: v.mine[k], maxLength: 28, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, enterkeyhint: k < v.cats.length - 1 ? 'next' : 'done', placeholder: `${v.letter} …`, 'aria-label': c,
      oninput: () => { refresh(); clearTimeout(draft); draft = setTimeout(() => { if (['write', 'last'].includes(v.phase)) api.act({ t: 'words', n: v.i, w: words() }); }, 1500); },
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); step(e.target); } },
      onfocus: (e) => reveal(e.target) })));
    fill(body, v.cats.map((c, k) => h('label.slfrow', h('span', c), inputs[k])));
    fill(foot); refresh(); keys.use(inputs[0]);
  }
  function judge() {
    const top = body.scrollTop, cell = (w, g, struck, props) => h('button.ans', { ...props, class: g ? '' : 'zero' }, h('span', { class: struck ? 'struck' : '' }, w || '–'), h('b', `+${g}`));
    fill(body, h('p.hint', `Tippe auf ein Wort von ${them}, um es zu streichen.`), h('div.jhead', h('span', { class: pc(me) }, 'Du'), h('span', { class: pc(o) }, them)),
      v.cats.map((c, k) => h('div.jrow', h('small', c), cell(v.mine[k], v.gains[0][k], v.vetoed[k], { disabled: true }), cell(v.theirs[k], v.gains[1][k], v.veto[k], { disabled: !v.theirs[k], onclick: () => api.act({ t: 'veto', n: v.i, i: k, on: !v.veto[k] }) }))),
      h('div.jrow.sum', h('small', 'Runde'), h('b', { class: pc(me) }, v.gains[0].reduce((a, b) => a + b)), h('b', { class: pc(o) }, v.gains[1].reduce((a, b) => a + b))));
    body.scrollTop = top; fill(foot, nextButton(api, v.ok, { t: 'next', n: v.i }, 'Einverstanden'));
  }
  return {
    destroy() { t.stop(); keys.stop(); clearTimeout(draft); },
    update(n, prev) {
      v = n;
      letter.textContent = n.letter;
      const j = n.phase === 'judge', k = n.i + (j ? 'j' : 'w');
      t.total(n.phase === 'write' ? 180000 : 12000); t.el.hidden = stop.hidden = keys.el.hidden = j; foot.hidden = !j; letter.classList.toggle('small', j);
      if (!j && key !== k) { key = k; write(); body.scrollTop = 0; }
      if (j) { const first = key !== k; if (first) { document.activeElement?.blur?.(); key = k; } judge(); if (first) { body.scrollTop = 0; if (prev) { let q = 0; [...body.querySelectorAll('.jrow:not(.sum)')].forEach((r, i) => { const g = n.gains[0][i]; if (g) setTimeout(() => { if (r.isConnected) api.hit(r.querySelector('.ans b'), { k: q++, lv: g === 20 ? 2 : 1, text: g === 20 ? 'Nur du!' : '' }); }, 250 + i * 240); }); } } return `Runde ${n.i + 1} von ${n.total}: Vergleicht eure Wörter`; }
      refresh();
      if (n.phase === 'last' && prev?.phase === 'write') { api.play('bad'); api.buzz([60, 40, 60]); if (n.by !== me) api.toast(`${them} ruft Stopp! Noch 12 Sekunden.`); }
      if (n.phase === 'collect' && !n.sent[me]) { clearTimeout(draft); api.act({ t: 'words', n: n.i, w: words(), end: true }); }
      inputs.forEach((i) => { i.disabled = n.sent[me] || n.phase === 'collect'; });
      return n.sent[me] ? `Fertig! ${them} schreibt noch …` : n.phase === 'last' ? 'Schnell, letzte Sekunden!' : `Runde ${n.i + 1} von ${n.total}: Alles mit ${n.letter}`;
    },
  };
}
