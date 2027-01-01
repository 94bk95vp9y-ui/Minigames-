import { h, fill, timer, nextButton } from '../../ui/kit.js';
import { createPad, painter, strokesOf } from '../../ui/pad.js';
import { store } from '../../room/store.js';
import { pack, unpack } from '../ink.js';
import { W, H, PEEK, PARTS } from './rules.js';
const part = (d) => { const c = h('canvas', { width: W, height: H }); painter(c.getContext('2d'), W, H).redraw(unpack(d)); return c; };
export default function mount(root, api) {
  const me = api.me, them = api.names[1 - me]; let v = null, ops = [], key = '', dirty = false, sent = false, sheets = null;
  const redraw = () => pad.redraw(strokesOf(ops)), pad = createPad({ W, H, can: () => v?.phase === 'draw' && !v.done[me], add(op) { ops.push(op); dirty = true; if (op[0] === 'u' || op[0] === 'c') redraw(); else pad.run(op); } });
  const t = timer(api, 75000), peek = h('canvas.mpeek', { width: W, height: PEEK }), todo = h('p.hint'), done = h('button.btn.main', { onclick: () => send() }, 'Fertig, umknicken'), foot = h('div.foot', done);
  const box = h('div.fit.mpaper', { style: { '--ar': `${W}/${H + PEEK}` } }, peek, pad.canvas), draw = h('div.mdraw', t.el, h('div.fitbox', box), todo, pad.tools, foot); root.append(draw);
  const send = () => { if (sent || v?.phase !== 'draw' || v.done[me]) return; sent = true; pad.stop(); api.play('drop'); api.act({ t: 'part', n: v.i, d: pack(strokesOf(ops)) }); };
  const beat = setInterval(() => { if (v?.phase !== 'draw') return; if (api.left() > 0 && api.left() < 2800) send(); if (dirty) { store.set('monster', { key, ops }); dirty = false; } }, 500);
  const sheet = (k) => { const c = h('canvas', { width: W, height: H * 3 }), g = c.getContext('2d'); sheets[k].forEach((p, i) => g.drawImage(p, 0, i * H)); return c; };
  return {
    picture() { // beide Monster nebeneinander mit Namen
      const c = h('canvas', { width: 1240, height: 1240 }), g = c.getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 1240, 1240); g.fillStyle = '#17130e'; g.font = '900 58px Anybody'; g.textAlign = 'center';
      [0, 1].forEach((k) => { g.drawImage(sheet(k), 20 + k * 610, 20, 590, 1101); g.fillText(v.names[k], 315 + k * 610, 1196, 570); }); return c;
    },
    destroy() { clearInterval(beat); t.stop(); },
    update(n, prev) {
      v = n; t.total(n.time + 3500);
      if (n.phase === 'show') {
        if (!sheets) {
          sheets = n.sheet.map((l) => l.map(part)); t.stop();
          fill(root, h('div.mshow', n.names.map((name, k) => h('div', h('div.mfold', { class: prev ? 'play' : '' }, sheets[k].map((c, i) => h('div', { style: { '--i': i } }, c))), h('b', name)))), h('div.foot')); if (prev) { api.play('flip'); setTimeout(() => api.play('flip'), 700); setTimeout(() => api.hit(root.firstChild, { lv: 3, text: 'Tadaa!' }), 1500); }
        }
        fill(root.lastChild, nextButton(api, n.ok, { t: 'next' })); return 'Aufgeklappt!';
      }
      const k = `${n.pic}-${n.i}`;
      if (k !== key) {
        key = k; ops = []; sent = false; const saved = store.get('monster'); if (saved?.key === key) ops = saved.ops; redraw(); const g = peek.getContext('2d'); g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, W, PEEK);
        if (n.peek !== null) { g.drawImage(part(n.peek), 0, H - PEEK, W, PEEK, 0, 0, W, PEEK); } peek.classList.toggle('none', n.peek === null);
        todo.textContent = n.i === 0 ? 'Zieh den Hals bis ganz nach unten.' : n.i === 1 ? 'Oben schaut der Hals heraus. Mal die Beine unten an.' : 'Oben schaut der Bauch heraus. Jetzt Beine und Füße!'; if (prev) { api.play('flip'); api.buzz(30); }
      }
      done.disabled = n.done[me]; done.textContent = n.done[me] ? `${them} malt noch …` : 'Fertig, umknicken';
      return n.done[me] ? 'Umgeknickt' : `Mal ${['einen Kopf', 'den Bauch', 'die Beine'][n.i]}`;
    },
  };
}
export { PARTS };
