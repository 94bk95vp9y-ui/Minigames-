import { h, fill, stage2d, pc } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { line } from '../../ui/type.js';
import { MAX, SPIN } from './rules.js';
const TINT = ['#f23c22', '#ffc81e', '#2b55f5', '#ff9fca', '#0c8a5b', '#ff8a2b', '#92c9ff', '#6b1233', '#4fd6a0', '#c5b0ff', '#fff3dc', '#8a4320'], LIGHT = new Set(['#f23c22', '#2b55f5', '#0c8a5b', '#6b1233', '#8a4320']);
export default function mount(root, api) {
  let v = null, from = 0, t0 = 0, last = -1, drag = null, off = 0, edit = false;
  const word = (w) => (w === '@0' ? api.names[0] : w === '@1' ? api.names[1] : w);
  const ang = () => { if (!v) return 0; if (v.phase !== 'spin') return v.turns; const q = Math.min(1, (performance.now() - t0) / (SPIN - 300)); return from + (v.turns - from) * (1 - (1 - q) ** 3.4); };
  const s = stage2d(200, 212, (g) => {
    if (!v) return; const n = v.list.length, a = ang() + off, step = 6.2832 / n, k = Math.floor(a * n); if (k !== last) { if (last >= 0 && v.phase === 'spin') { api.play('tock'); api.buzz(5); } last = k; }
    g.save(); g.translate(100, 112); g.fillStyle = '#17130e'; g.beginPath(); g.arc(0, 0, 99, 0, 7); g.fill(); g.rotate(a * 6.2832 - 1.5708);
    v.list.forEach((w, i) => { const c = TINT[i % 12]; g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 92, i * step, (i + 1) * step); g.fill();
      g.save(); g.rotate((i + 0.5) * step); g.fillStyle = LIGHT.has(c) ? '#fff3dc' : '#17130e'; let px = Math.min(15, 150 / n + 3); g.font = `800 semi-condensed ${px}px Anybody`; const tw = g.measureText(word(w)).width; if (tw > 62) g.font = `800 condensed ${Math.max(6.5, px * 62 / tw)}px Anybody`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(word(w), 86, 0.6); g.restore(); });
    g.restore(); g.fillStyle = '#17130e'; g.beginPath(); g.arc(100, 112, 17, 0, 7); g.fill(); g.fillStyle = '#ffc81e'; g.beginPath(); g.arc(100, 112, 8, 0, 7); g.fill();
    g.fillStyle = '#17130e'; g.beginPath(); g.moveTo(86, 0); g.lineTo(114, 0); g.lineTo(100, 30); g.fill(); g.fillStyle = '#fff3dc'; g.beginPath(); g.moveTo(92, 3); g.lineTo(108, 3); g.lineTo(100, 20); g.fill();
  });
  const out = h('div.wout'), list = h('div.wlist'), foot = h('div.foot'); const box = h('div.fitbox', s.el); root.append(out, box, list, foot); s.loop(() => !!drag || v?.phase === 'spin');
  const spin = () => { if (v.phase === 'idle') api.act({ t: 'spin' }); };
  const ha = (e) => { const [x, y] = s.at(e); return Math.atan2(y - 112, x - 100) / 6.2832; };
  s.el.addEventListener('pointerdown', (e) => { if (v.phase === 'spin') return; s.el.setPointerCapture(e.pointerId); drag = { a: ha(e), d: 0, t: performance.now() }; });
  s.el.addEventListener('pointermove', (e) => { if (!drag) return; let d = ha(e) - drag.a; d -= Math.round(d); drag.a = ha(e); drag.d += d; off = drag.d; });
  const up = () => { if (!drag) return; const d = Math.abs(drag.d); drag = null; if (d > 0.04) spin(); else if (d < 0.01) spin(); off = 0; }; s.el.addEventListener('pointerup', up); s.el.addEventListener('pointercancel', () => { drag = null; off = 0; });
  const input = h('input.field', { placeholder: 'Neuer Vorschlag', maxLength: 18, autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Neuer Vorschlag' });
  const form = h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = input.value.trim(); if (w) { api.act({ t: 'add', w }); input.value = ''; api.play('tap'); } } }, input, h('button.btn.main', { type: 'submit' }, 'Dazu'));
  function low() {
    list.hidden = !edit; box.hidden = edit; out.hidden = edit;
    if (edit) { fill(list, v.list.map((w, i) => h('button', { 'aria-label': `${word(w)} entfernen`, disabled: v.list.length < 3, onclick: () => { api.play('tock'); api.act({ t: 'del', i, w }); } }, word(w), h('i', { svg: I.close })))); if (!form.isConnected) fill(foot, form, h('button.btn', { onclick: () => { edit = false; input.blur(); low(); } }, 'Zurück zum Rad')); input.disabled = v.list.length >= MAX; }
    else fill(foot, h('button.btn.main', { disabled: v.phase === 'spin', onclick: spin }, v.phase === 'spin' ? 'Es dreht sich …' : v.n ? 'Nochmal drehen' : 'Drehen'), h('div.two', h('button.btn', { disabled: v.phase === 'spin', onclick: () => { edit = true; low(); } }, 'Bearbeiten'), h('button.btn', { disabled: v.phase === 'spin', onclick: () => api.act({ t: 'end' }) }, 'Fertig')));
  }
  return {
    destroy: s.stop,
    update(n, prev) {
      if (prev && n.phase === 'spin' && prev.phase !== 'spin') { from = prev.turns + off; off = 0; t0 = performance.now(); last = -1; edit = false; } else if (!prev && n.phase === 'spin') { from = n.turns - 5; t0 = performance.now() - SPIN + api.left(); }
      v = n; low(); const w = n.hit !== null && n.n ? word(n.list[n.hit]) : null;
      fill(out, w ? line(w, 0.17, 1) : h('p.lead', n.title)); if (prev?.phase === 'spin' && n.phase === 'idle') { api.hit(out, { lv: 3 }); api.buzz([20, 30, 60]); }
      return n.phase === 'spin' ? 'Rrrrrrr …' : w ? n.title : 'Wisch oder tippe aufs Rad';
    },
  };
}
