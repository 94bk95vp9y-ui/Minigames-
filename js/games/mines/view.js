import { h, fill, pc } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { COLS } from './rules.js';
const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v18" stroke="#17130e" stroke-width="2.6"/><path d="M8 3l12 5-12 5.500z" fill="currentColor"/><path d="M3 21h9" stroke="#17130e" stroke-width="2.6"/></svg>';
const MINE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19" stroke="#17130e" stroke-width="2.4"/><circle cx="12" cy="12" r="6.500" fill="#17130e"/><circle cx="9.500" cy="9.500" r="1.800" fill="#fff3dc"/></svg>';
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, cells = [], radar = false; const box = h('div.fitbox'), arms = h('div.arms.c4arms');
  root.append(box, arms);
  const tap = (i) => { if (v?.turn !== me) return; if (radar) { radar = false; api.act({ i, radar: true }); paintArms(); return; } if (v.open[i] < 0) { api.play('tap'); api.act({ i }); } };
  function build(n) { cells = Array.from({ length: n }, (_, i) => h('button.mcell', { class: (i % COLS + Math.floor(i / COLS)) % 2 ? 'alt' : '', 'aria-label': `Feld ${i + 1}`, onclick: () => tap(i) })); fill(box, h('div.fit.mfield', { style: { '--ar': `${COLS}/${n / COLS}`, 'grid-template': `repeat(${n / COLS}, 1fr) / repeat(${COLS}, 1fr)` } }, cells)); }
  function paintArms() { fill(arms, h('span.mleft', `Noch ${v.left} Minen`), h('button', { class: radar ? 'on' : '', disabled: !v.may || v.turn !== me, onclick: () => { radar = !radar; api.play('tap'); paintArms(); } }, h('i', { svg: I.scan }), h('small', v.radar ? 'Radar 3 × 3' : 'Radar weg'))); box.classList.toggle('aim', radar); }
  return {
    update(n, prev) {
      if (!cells.length) build(n.open.length); v = n; if (n.turn !== me) radar = false;
      cells.forEach((el, i) => { const k = n.open[i], isNew = prev && n.fresh.includes(i) && prev.open[i] < 0; if (el.dataset.k !== String(k) || n.rest.includes(i)) { el.dataset.k = k; el.className = `mcell${(i % COLS + Math.floor(i / COLS)) % 2 ? ' alt' : ''}${k >= 0 ? ' open' : ''}${k > 8 ? ' flag ' + pc(k - 9) : k > 0 ? ' n' + k : ''}`; if (k > 8) el.innerHTML = FLAG; else el.textContent = k > 0 ? k : ''; if (n.rest.includes(i)) el.innerHTML = MINE; if (isNew) el.style.setProperty('--d', `${Math.min(300, Math.hypot(i % COLS - n.last % COLS, Math.floor(i / COLS) - Math.floor(n.last / COLS)) * 38)}ms`); } el.classList.toggle('last', i === n.last); });
      paintArms();
      if (prev && n.n !== prev.n) { const el = cells[n.last], got = n.points[n.by] - prev.points[n.by]; if (got) api.hit(el, { p: n.by, mine: n.by === me, k: n.run * 2 - 2, lv: n.run > 3 ? 3 : n.run > 1 ? 2 : 1, text: n.run > 1 ? `${n.run}${n.zone ? ' auf einmal!' : ' in Folge!'}` : '' }); else { api.play(n.fresh.length > 6 ? 'good' : 'flip'); if (n.by === me && n.open[n.last] > 0) api.buzz(8); } }
      if (radar) return 'Wohin mit dem Radar?';
      if (n.turn === me && n.run > 0) return 'Mine! Nochmal!'; if (n.turn === o && n.run > 0 && n.by === o) return `${api.names[o]} hat eine Mine!`;
    },
  };
}
