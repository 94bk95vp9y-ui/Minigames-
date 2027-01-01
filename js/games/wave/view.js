import { h, fill, nextButton, softKeys, pc } from '../../ui/kit.js';
import { s as S } from '../../ui/dom.js';
const at = (q, r) => { const a = Math.PI * (1 - q / 100); return [100 + Math.cos(a) * r, 104 - Math.sin(a) * r]; };
const wedge = (a, b, r) => { const [x, y] = at(Math.max(0, a), r), [u, w] = at(Math.min(100, b), r); return `M100 104L${x.toFixed(1)} ${y.toFixed(1)}A${r} ${r} 0 0 1 ${u.toFixed(1)} ${w.toFixed(1)}z`; };
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, pos = 50, hold = false, sent = 0, key = '';
  const goal = S('g'), needle = S('path', { d: 'M97.500 104L100 20L102.500 104z', fill: '#17130e' }), hub = S('circle', { cx: 100, cy: 104, r: 11, fill: '#17130e' }), cover = S('path', { d: wedge(0, 100, 92), class: 'wcover' });
  const svg = S('svg', { viewBox: '0 0 200 116', class: 'wdial', role: 'img', 'aria-label': 'Skala' }, S('path', { d: wedge(0, 100, 97), fill: '#17130e' }), S('path', { d: wedge(0, 100, 92), fill: '#fff3dc' }), goal, cover, needle, hub);
  const clue = h('div.wclue'), ends = h('div.wends'), foot = h('div.foot'), log = h('div.wsum');
  root.append(log, clue, h('div.wbox', svg), ends, foot);
  const turn = (q) => { pos = q; needle.setAttribute('transform', `rotate(${(q - 50) * 1.8} 100 104)`); };
  const mine = () => v?.phase === 'dial' && v.giver !== me;
  const aim = (e) => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 200 - 100, y = 104 - (e.clientY - b.top) / b.height * 116; const q = Math.round(Math.max(0, Math.min(100, (1 - Math.atan2(Math.max(0, y), x) / Math.PI) * 100))); if (Math.abs(q - pos) >= 1) { if (Math.floor(q / 4) !== Math.floor(pos / 4)) { api.play('tock'); api.buzz(6); } turn(q); const n = performance.now(); if (n - sent > 90) { sent = n; api.fx({ i: v.i, q }); } } };
  svg.addEventListener('pointerdown', (e) => { if (!mine()) return; hold = true; svg.setPointerCapture(e.pointerId); aim(e); }); svg.addEventListener('pointermove', (e) => { if (hold && mine()) aim(e); });
  for (const t of ['pointerup', 'pointercancel']) svg.addEventListener(t, () => { if (hold) { hold = false; api.fx({ i: v.i, q: pos }); } }); svg.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  const keys = softKeys({ label: 'Fertig', done: () => form.requestSubmit() }), input = keys.field(h('input.field', { maxLength: 32, autocomplete: 'off', placeholder: 'Dein Hinweis …', 'aria-label': 'Dein Hinweis' }));
  const form = h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = input.value.trim(); if (w.length < 2) { api.shake(input); return; } api.play('good'); api.act({ t: 'clue', n: v.i, w }); } }, input, h('button.btn.main', { type: 'submit' }, 'Fertig'));
  function zones(g) { goal.replaceChildren(...(g === null ? [] : [[16, '#ffc81e'], [10, '#ff8a2b'], [4, '#f23c22']].map(([d, f]) => S('path', { d: wedge(g - d, g + d, 92), fill: f })))); }
  return {
    destroy: () => keys.stop(),
    fx(d) { if (d.i === v?.i && v.phase === 'dial' && v.giver === me && d.q >= 0 && d.q <= 100) turn(d.q); },
    update(n, prev) {
      v = n; const give = n.giver === me, k = n.i + n.phase + n.scale;
      if (k !== key) {
        key = k; fill(ends, h('b', n.scale[0]), h('b', n.scale[1])); ends.classList.toggle('long', n.scale.some((w) => w.split(' ').some((x) => x.length > 12))); zones(n.goal); svg.classList.toggle('open', n.goal !== null); root.classList.toggle('typing', n.phase === 'clue' && give);
        if (n.phase === 'clue') { turn(50); input.value = ''; }
        if (n.phase === 'show') turn(n.dial);
        fill(clue, n.clue ? h('div.wsay', { class: pc(n.giver) }, n.clue) : h('p.hint', give ? 'Was liegt genau hier? Gib einen Hinweis, aber keine Zahl.' : `${them} sieht das Ziel und denkt sich einen Hinweis aus.`));
        if (n.phase === 'clue' && give) { fill(foot, form, keys.el); form.append(h('button.btn.quiet', { type: 'button', onclick: () => api.act({ t: 'swap', n: n.i }) }, 'Andere')); keys.use(input); }
        else if (n.phase === 'dial') fill(foot, give ? h('p.hint', `${them} dreht. Nichts verraten!`) : h('button.btn.main', { onclick: () => api.act({ t: 'set', n: n.i, v: pos }) }, 'Hier ist es'));
      }
      fill(log, h('span', `Runde ${n.i + 1} von ${n.total}`), h('b', `${n.sum} Punkte`));
      if (n.phase === 'clue' && !give) fill(foot);
      if (n.phase === 'show') { fill(foot, h('p.gain', ['Daneben', '', 'Nah dran! +2', 'Fast! +3', 'Volltreffer! +4'][n.gain]), nextButton(api, n.ok, { t: 'next', n: n.i }, n.i === n.total - 1 ? 'Ergebnis' : 'Weiter')); if (prev?.phase === 'dial') { if (n.gain) api.hit(svg, { lv: n.gain, text: n.gain === 4 ? 'Volltreffer!' : `+${n.gain}` }); else api.play('bad'); } } else if (prev && prev.phase !== n.phase) api.play('turn');
      return n.phase === 'clue' ? (give ? 'Beschreib die Stelle' : `${them} überlegt …`) : n.phase === 'dial' ? (give ? 'Mal sehen …' : 'Dreh den Zeiger') : ['Andere Frequenz', '', 'Nah dran', 'Fast!', 'Volltreffer!'][n.gain];
    },
  };
}
