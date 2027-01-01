import { h, fill, nextButton, pc } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { isWord } from '../dict.js';
import { listFor } from './rules.js';
const KEYS = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM<'];
export default function mount(root, api) {
  const me = api.me, o = 1 - me;
  let v = null, cur = '', keyEls = {}, waiting = 0;
  const grid = h('div.wgrid'), mini = h('div.wmini'), foot = h('div.foot'), kb = h('div.keys', KEYS.map((row) => h('div', [...row].map((k) => keyEls[k] = h('button', { class: k === '<' ? 'wide' : '', 'aria-label': k === '<' ? 'Löschen' : undefined, onclick: () => press(k), svg: k === '<' ? I.del : null }, k === '<' ? '' : k)))), h('div.last4', keyEls['>'] = h('button.enter', { 'aria-label': 'Wort prüfen', onclick: () => press('>') }, 'OK'))); // unten wie die Eingabetaste am Handy
  root.append(h('div.wtop', grid, mini), kb, foot);
  const can = () => v?.phase === 'play' && !v.solved[me] && v.mine.length < 6 && waiting <= v.mine.length;
  function press(k) {
    if (!can()) return;
    if (k === '<') cur = cur.slice(0, -1);
    else if (k === '>') {
      if (cur.length < v.len) { api.toast('Es fehlen noch Buchstaben.', 1300); return; }
      if (!isWord(cur) && !listFor(v.len).includes(cur)) { api.toast(`${cur} steht nicht im Wörterbuch.`, 1500); api.play('bad'); grid.classList.remove('shake'); void grid.offsetWidth; grid.classList.add('shake'); return; }
      waiting = v.mine.length + 1; api.act({ t: 'guess', w: cur });
    } else if (cur.length < v.len) cur += k;
    api.play('tap'); paint();
  }
  const onKey = (e) => { if (e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT') return; const k = e.key === 'Enter' ? '>' : e.key === 'Backspace' ? '<' : e.key.toUpperCase(); if (keyEls[k]) { e.preventDefault(); press(k); } };
  addEventListener('keydown', onKey);
  function paint(flip = -1) {
    fill(grid, Array.from({ length: 6 }, (_, r) => {
      const g = v.mine[r], live = r === v.mine.length && v.phase === 'play' && !v.solved[me];
      return h('div', { class: r === flip ? 'flip' : live && waiting > v.mine.length ? 'sent' : '' }, Array.from({ length: v.len }, (_, i) => h('span', { class: g ? 'm' + g.m[i] : live && cur[i] ? 'typed' : live ? 'live' : '', style: { '--i': i } }, g ? g.w[i] : live ? cur[i] || '' : '')));
    }));
    fill(mini, h('small', { class: pc(o) }, api.names[o]), Array.from({ length: 6 }, (_, r) => h('div', Array.from({ length: v.len }, (_, i) => h('span', { class: v.theirs[r] ? 'm' + v.theirs[r].m[i] : '' }, v.theirs[r]?.w?.[i] || '')))));
    const best = {};
    v.mine.forEach((g) => [...g.w].forEach((c, i) => { best[c] = Math.max(best[c] ?? 0, g.m[i]); }));
    for (const [c, el] of Object.entries(keyEls)) if (c !== '<' && c !== '>') el.className = c in best ? 'm' + best[c] : '';
  }
  return {
    destroy() { removeEventListener('keydown', onKey); },
    update(n, prev) {
      const fresh = prev && n.round === prev.round && n.mine.length > prev.mine.length;
      if (prev && n.round !== prev.round) { cur = ''; waiting = 0; }
      if (fresh || (!prev && n.mine.length)) cur = '';
      v = n; root.style.setProperty('--len', n.len);
      if (fresh || !prev || n.phase !== prev.phase || n.round !== prev.round || n.theirs.length !== prev.theirs.length) paint(fresh ? n.mine.length - 1 : -1);
      if (fresh) { // Treffer klingen Kachel für Kachel, gelöste Wörter werden gefeiert
        const at = n.mine.length - 1, last = n.mine[at], cell = (i) => grid.children[at]?.children[i]; let k = 0;
        last.m.forEach((q, i) => setTimeout(() => { if (q === 2) { api.step(k++); if (cell(i)) api.burst(cell(i), { lv: 1, colors: ['#0a7f53', '#ffc81e'] }); } else api.play(q ? 'tap' : 'tock'); }, 200 + i * 110));
        if (n.solved[me] && !prev.solved[me]) setTimeout(() => { if (cell(2)) api.hit(cell(Math.floor(n.len / 2)), { lv: at < 2 ? 4 : at < 4 ? 3 : 2, k: 7, text: ['Unglaublich!', 'Genial!', 'Stark!', 'Sehr gut!', 'Geschafft!', 'Puh, knapp!'][at] }); }, 280 + n.len * 110);
      }
      const show = n.phase === 'show';
      kb.hidden = show; foot.hidden = !show;
      if (show) fill(foot, h('p.gain', 'Gesucht war ', h('b', n.word)), h('p.hint', n.won < 0 ? `Gleichstand: je ${n.gain[me]} Punkte` : `Du +${n.gain[me]} · ${api.names[o]} +${n.gain[o]}`), nextButton(api, n.ok, { t: 'next' }));
      if (show && prev?.phase === 'play') api.play(n.won === me ? 'good' : 'bad');
      const r = `Wort ${n.round + 1} von ${n.total}`;
      return show ? r : n.solved[me] ? `Geschafft! ${api.names[o]} rät noch …` : n.mine.length >= 6 ? `Warte auf ${api.names[o]} …` : n.solved[o] ? `${api.names[o]} hat es schon!` : r;
    },
  };
}
