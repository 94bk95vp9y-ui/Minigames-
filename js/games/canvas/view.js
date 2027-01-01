// Jeder hat seine eigene Liste von Schritten und schickt Neues. Fehlt etwas, wird es nachgefordert.
// Jeder Strich trägt eine laufende Nummer, damit beide Handys am Ende dieselbe Reihenfolge übereinander malen.
import { h, fill, pc } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { createPad, strokesOf } from '../../ui/pad.js';
import { store } from '../../room/store.js';
import { THEMES } from './themes.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, key = '', sent = 0, dirty = false, clock = 0, mixed = false, busy = 0; const ops = [[], []];
  const num = (st) => st[0][0] === 'b' ? st[0][3] || 0 : st[0][4] || 0;
  const all = () => ops.flatMap((list, p) => strokesOf(list).map((st) => ({ st, p, n: num(st) }))).sort((a, b) => a.n - b.n || a.p - b.p).map((x) => x.st);
  const last = (p) => { const list = ops[p]; for (let i = list.length - 1; i >= 0; i--) if (list[i][0] !== 'p') return num([list[i]]); return 0; };
  const pad = createPad({ trash: false, can: () => v && !v.ok[me] && !api.over(), add(op) { if (op[0] === 'b') op[3] = ++clock; if (op[0] === 'f') op[4] = ++clock; ops[me].push(op); dirty = true; busy = performance.now(); if (op[0] === 'p' && last(o) > last(me)) mixed = true; if (op[0] === 'u') pad.redraw(all()); else pad.run(op, me); if (op[0] !== 'p') flush(); } });
  const tip = h('i.pentip', { class: pc(o) }, them), theme = h('button.theme', { 'aria-label': 'Anderes Thema', onclick: () => { api.play('flip'); api.act({ t: 'theme' }); } }), done = h('button.btn', { onclick: () => { api.play('tap'); api.act({ t: 'ok' }); } }), box = h('div.fit.paperbox', pad.canvas, tip);
  root.append(theme, h('div.fitbox', box), pad.tools, done);
  const flush = () => { if (v && sent < ops[me].length) { api.fx({ k: key, f: sent, o: ops[me].slice(sent) }); sent = ops[me].length; } };
  const beat = setInterval(() => { flush(); if (mixed && performance.now() - busy > 500) { mixed = false; pad.redraw(all()); } tip.classList.toggle('on', performance.now() - tip.at < 900); }, 90);
  const save = () => { if (dirty) { store.set('leinwand', { key, ops: ops[me] }); dirty = false; } };
  const pulse = setInterval(() => { if (!v) return; api.fx({ k: key, n: ops[me].length, h: ops[o].length }); save(); }, 1300); tip.at = -9999;
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', save); // vor dem Wegwischen noch sichern
  function take(op) {
    ops[o].push(op); busy = performance.now();
    const n = op[0] === 'b' ? op[3] : op[0] === 'f' ? op[4] : 0; if (n) { if (n <= clock) mixed = true; clock = Math.max(clock, n); }
    if (op[0] === 'p') { const mineLast = last(me), theirs = last(o); if (mineLast > theirs) mixed = true; } // wandert unter einem neueren Strich weiter
    if (op[0] === 'u' || op[0] === 'c') pad.redraw(all()); else pad.run(op, o);
    if (op[0] === 'p') { const [x, y] = op.slice(-2); tip.style.left = `${x / 9}%`; tip.style.top = `${y / 9}%`; tip.at = performance.now(); tip.classList.add('on'); }
  }
  const fits = (op) => Array.isArray(op) && ((op[0] === 'b' && /^#[0-9a-f]{6}$/.test(op[1]) && op[2] > 0 && op[2] <= 80) || (op[0] === 'p' && op.length % 2 && op.slice(1).every(Number.isFinite)) || (op[0] === 'f' && /^#[0-9a-f]{6}$/.test(op[1]) && op[2] >= 0 && op[3] >= 0) || op[0] === 'u' || op[0] === 'c');
  return {
    picture: () => { const c = h('canvas', { width: 900, height: 900 }); c.getContext('2d').drawImage(pad.canvas, 0, 0); return c; },
    destroy() { clearInterval(beat); clearInterval(pulse); save(); removeEventListener('pagehide', save); document.removeEventListener('visibilitychange', save); },
    fx(d) {
      if (d.k !== key) return;
      if (d.need >= 0) { for (let i = d.need; i < ops[me].length; i += 150) api.fx({ k: key, f: i, o: ops[me].slice(i, i + 150) }); return; }
      if (d.back >= 0) { for (let i = d.back; i < ops[o].length; i += 150) api.fx({ k: key, mine: i, o: ops[o].slice(i, i + 150) }); return; }
      if (d.mine >= 0) { if (d.o && d.mine === ops[me].length) { const own = d.o.filter(fits); ops[me].push(...own); sent = ops[me].length; clock = Math.max(clock, ...strokesOf(own).map(num)); dirty = true; pad.redraw(all()); } return; }
      if (d.h > ops[me].length) api.fx({ k: key, back: ops[me].length }); // der andere kennt mehr von mir als ich selbst
      if (d.o && d.f <= ops[o].length) { for (const op of d.o.slice(ops[o].length - d.f)) if (fits(op)) take(op); } else if ((d.f ?? d.n) > ops[o].length) api.fx({ k: key, need: ops[o].length });
    },
    update(n, prev) {
      v = n;
      if (!key) { key = 'bild' + n.pic; const saved = store.get('leinwand'); if (saved?.key === key) { ops[me] = saved.ops; sent = ops[me].length; clock = Math.max(0, ...strokesOf(ops[me]).map(num)); pad.redraw(all()); } }
      if (!prev || prev.theme !== n.theme) fill(theme, h('span', THEMES[n.theme]), h('i', { svg: I.dice }));
      done.textContent = n.ok[me] ? `Warte auf ${them} … (weitermalen)` : n.ok[o] ? `${them} ist fertig. Du auch?` : 'Fertig'; done.classList.toggle('main', n.ok[o] && !n.ok[me]);
      if (prev && n.ok[o] && !prev.ok[o]) api.play('turn');
      return n.ok[me] ? 'Fertig gemalt' : 'Malt zusammen!';
    },
  };
}
