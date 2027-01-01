// Die Zeichnung ist eine Liste von Schritten ("ops"). Die zeichnende Person hat das Original
// und sendet laufend neue Schritte. Fehlt etwas, fordert die andere Seite es nach.
import { h, fill, timer, nextButton, softKeys } from '../../ui/kit.js';
import { createPad, strokesOf } from '../../ui/pad.js';
import { store } from '../../room/store.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o];
  let v = null, ops = [], key = '', sent = 0, dirty = false;
  const canDraw = () => v?.phase === 'draw' && v.drawer === me;
  const run = (op) => (op[0] === 'u' || op[0] === 'c' ? redraw() : pad.run(op)), redraw = () => pad.redraw(strokesOf(ops));
  const pad = createPad({ can: canDraw, add: (op) => { ops.push(op); run(op); dirty = true; if (op[0] !== 'p') flush(); } }), { canvas, tools } = pad;
  const t = timer(api, 90000), word = h('div.mask'), under = h('div.under'), tries = h('div.tries');
  root.classList.add('top');
  root.append(t.el, word, h('div.fitbox', h('div.fit.paperbox', canvas, tries)), under);
  const flush = () => { if (canDraw() && sent < ops.length) { api.fx({ k: key, f: sent, o: ops.slice(sent) }); sent = ops.length; } };
  const beat = setInterval(flush, 90);
  const save = () => { if (dirty) { store.set('draw', { key, ops }); dirty = false; } };
  const pulse = setInterval(() => { if (canDraw()) { api.fx({ k: key, n: ops.length }); save(); } }, 1200);
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', save);

  const keys = softKeys({ label: 'OK', done: (i) => i?.form.requestSubmit() });
  const input = keys.field(h('input.field', { placeholder: 'Was ist das?', maxLength: 30, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, enterkeyhint: 'send', 'aria-label': 'Dein Tipp' }));
  const form = h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = input.value.trim(); if (w) { api.act({ t: 'guess', w }); input.value = ''; } } }, input, h('button.btn.main', { type: 'submit' }, 'Raten'));

  const giveup = h('button.btn.quiet', { onclick: () => api.act({ t: 'giveup' }) }, 'Aufgeben');
  let view = '';
  function layout() {
    const mine = v.drawer === me, k = v.i + v.phase + mine;
    t.el.hidden = v.phase === 'show';
    if (v.phase === 'pick') { if (view !== k) fill(under, mine ? h('div.stack.full', v.options.map((x, i) => h('button.btn.pickw', { class: 't' + x.t, onclick: () => { api.play('good'); api.act({ t: 'pick', o: i }); } }, h('span', x.w), h('small', ['Leicht', 'Mittel', 'Knifflig'][x.t]), h('b', ['×1', '×1,5', '×2'][x.t]))), h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = e.target.querySelector('input').value.trim(); if (w.length > 1) { document.activeElement?.blur?.(); api.act({ t: 'pick', own: w }); } } }, keys.field(h('input.field', { placeholder: 'Eigenes Wort …', maxLength: 24, autocomplete: 'off', spellcheck: false, enterkeyhint: 'go', 'aria-label': 'Eigenes Wort' })), h('button.btn', { type: 'submit' }, 'Nehmen')), keys.el) : h('p.hint', 'Gleich geht es los.')); }
    else if (v.phase === 'show') fill(under, h('p.gain', v.gain ? (v.drawer === me ? `${them} hat es! +${v.share} für dich` : `Erraten! +${v.gain}`) : 'Leider nicht erraten'), nextButton(api, v.ok, { t: 'next' }));
    else if (view !== k) { if (mine) fill(under, tools); else { fill(under, form, keys.el); form.append(giveup); keys.use(input); } }
    if (view !== k && v.phase === 'show') document.activeElement?.blur?.();
    if (view !== k && v.phase === 'pick' && mine) keys.use(under.querySelector('input'));
    view = k; root.classList.toggle('picking', v.phase === 'pick' && mine);
  }
  return {
    destroy() { keys.stop(); clearInterval(beat); clearInterval(pulse); removeEventListener('pagehide', save); document.removeEventListener('visibilitychange', save); t.stop(); },
    fx(d) {
      if (d.k !== key) return;
      if (v.drawer === me) { if (d.need >= 0) for (let i = d.need; i < ops.length; i += 150) api.fx({ k: key, f: i, o: ops.slice(i, Math.min(sent || ops.length, i + 150)) }); return; }
      if (d.o && d.f <= ops.length) { for (const op of d.o.slice(ops.length - d.f)) { ops.push(op); run(op); } } else if ((d.f ?? d.n) > ops.length) api.fx({ k: key, need: ops.length });
    },
    update(n, prev) {
      v = n; t.total(n.phase === 'pick' ? 25000 : n.time);
      const k = 'bild' + n.pic;
      if (k !== key) {
        key = k; pad.stop(); sent = 0; ops = [];
        const saved = store.get('draw');
        if (saved?.key === key && n.drawer === me) { ops = saved.ops; sent = ops.length; }
        redraw();
      }
      const mine = n.drawer === me;
      layout();
      canvas.classList.toggle('mine', mine && n.phase === 'draw');
      fill(word, n.word ? h('b', n.word, n.phase === 'draw' && h('small', ['', ' · ×1,5', ' · ×2'][n.tier])) : n.mask ? [...n.mask.map((c) => h('span', { class: c && !/[a-zäöüß]/i.test(c) ? 'gap' : '' }, c || '')), h('small', n.mask.filter((c) => c === null || /[a-zäöüß]/i.test(c)).length)] : '');
      fill(tries, n.tries.slice(-4).map((x) => h('span', { class: x.hit ? 'hit' : x.near ? 'near' : '' }, x.near ? `${x.text}: fast!` : x.text)));
      if (prev && n.i === prev.i && n.tries.length && JSON.stringify(n.tries.at(-1)) !== JSON.stringify(prev.tries.at(-1))) { const l = n.tries.at(-1); if (l.hit) api.hit(canvas, { p: 1 - n.drawer, lv: 4, text: 'Erraten!' }); else if (l.near) { api.play('good'); api.bump(tries.lastChild, 1.4); } else api.play('tap'); }
      if (prev?.phase === 'pick' && n.phase === 'draw') { api.play('turn'); api.buzz(30); }
      if (prev?.phase === 'draw' && n.phase === 'draw' && !mine && n.mask.filter(Boolean).length > prev.mask.filter(Boolean).length) { api.play('flip'); api.bump(word, 1.1); }
      const r = `Runde ${Math.floor(n.i / 2) + 1} von ${n.total / 2}`;
      return n.phase === 'pick' ? (mine ? 'Such dir ein Wort aus' : `${them} sucht ein Wort aus …`) : n.phase === 'show' ? r : mine ? 'Du zeichnest' : `${them} zeichnet. Rate mit!`;
    },
  };
}
