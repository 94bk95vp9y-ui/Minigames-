import { h, fill } from '../../ui/kit.js';
import { fits } from './rules.js';
const NAME = ['Koralle', 'Türkis', 'Gelb', 'Violett'], SIGN = { skip: '⊘', wild: '✦' };
const SHAPE = ['●', '■', '▲', '◆']; // Farben auch ohne Farbsehen unterscheidbar
const face = (k, col = k.c) => [h('small', col < 4 ? SHAPE[col] : ''), h('b', SIGN[k.v] || k.v), h('small.r', col < 4 ? SHAPE[col] : '')];
const card = (k, props = {}, col = k.c) => h('button.pcard', { ...props, class: `c${col}${k.c === 4 ? ' joker' : ''} ${props.class || ''}`, 'aria-label': `${col < 4 ? NAME[col] : 'Joker'} ${{ skip: 'Aussetzen', wild: 'Farbwahl' }[k.v] || k.v}` }, face(k, col));

export default function mount(root, api) {
  const me = api.me, o = 1 - me;
  let v = null, choosing = null, catchTimer = null;
  const theirs = h('div.theirs'), pile = h('div.under3'), deck = h('button.pcard.backside', { 'aria-label': 'Karte ziehen', onclick: () => { if (v.turn === me && !v.drew) { api.play('tap'); api.act({ t: 'draw' }); } } }, h('b', '+1'));
  const top = h('div.topcard'), info = h('div.cinfo'), extra = h('div.cextra'), hand = h('div.hand');
  root.append(theirs, h('div.table', deck, h('div.pilebox', pile, top), info), extra, hand);
  const playCard = (k) => {
    if (v.turn !== me) { api.toast(`${api.names[o]} ist dran`, 1200); return; }
    if (!fits(k, v.top, v.color, v.stack) || (v.drew && k.id !== v.hand.at(-1).id)) { api.toast(v.drew ? 'Nur die gezogene Karte darf gelegt werden.' : 'Die Karte passt gerade nicht.', 1500); api.play('bad'); return; }
    if (k.c === 4) { choosing = k.id; paint(); return; }
    api.act({ t: 'play', id: k.id });
  };
  function paint() {
    const n = v.theirs;
    fill(theirs, Array.from({ length: Math.min(n, 14) }, (_, i, l) => h('i', { style: { '--a': `${(i - (Math.min(n, 14) - 1) / 2) * 5}deg` } })), h('span', `${n} ${n === 1 ? 'Karte' : 'Karten'}`));
    const my = v.turn === me;
    deck.classList.toggle('can', my && !v.drew); deck.querySelector('b').textContent = v.stack ? `+${v.stack}` : '+1'; deck.classList.toggle('danger', !!v.stack && my);
    const ok = (k) => my && fits(k, v.top, v.color, v.stack) && (!v.drew || k.id === v.hand.at(-1).id);
    const sorted = [...v.hand].sort((a, b) => a.c - b.c || a.v.localeCompare(b.v));
    const w = Math.min(root.clientWidth || 340, 480), small = window.innerHeight < 620, cw = small ? 52 : 62, rowsN = sorted.length > 20 ? 3 : sorted.length > 9 ? 2 : 1, per = Math.ceil(sorted.length / rowsN);
    const lap = per > 1 ? Math.min(5, (w - 8 - per * cw) / (per - 1)) : 0;
    fill(hand, Array.from({ length: rowsN }, (_, r) => h('div.hrow', { class: rowsN > 2 ? 'tight' : '', style: { '--lap': `${lap}px` } }, sorted.slice(r * per, (r + 1) * per).map((k) => card(k, { class: ok(k) ? 'ok' : my ? 'no' : '', onclick: () => playCard(k) })))));
    if (choosing !== null && (!my || !v.hand.some((k) => k.id === choosing))) choosing = null;
    if (choosing !== null) fill(extra, h('div.colors', NAME.map((x, c) => h('button', { class: 'c' + c, 'aria-label': x, onclick: () => { api.act({ t: 'play', id: choosing, c }); choosing = null; paint(); } }, SHAPE[c]))));
    else if (v.open === me) fill(extra, h('button.btn.main.pulse', { onclick: () => api.act({ t: 'call' }) }, 'Letzte Karte!'));
    else if (v.open === o && canCatch) fill(extra, h('button.btn.main.pulse', { onclick: () => api.act({ t: 'catch' }) }, 'Erwischt!'));
    else if (v.drew) fill(extra, h('button.btn', { onclick: () => api.act({ t: 'pass' }) }, 'Behalten und weiter'));
    else fill(extra);
  }
  let canCatch = false, lastEv = 0;
  const repaint = () => { if (v) paint(); };
  addEventListener('resize', repaint);
  return {
    update(n, prev) {
      v = n;
      if (n.open === o && prev?.open !== o) { canCatch = false; clearTimeout(catchTimer); catchTimer = setTimeout(() => { canCatch = true; if (v.open === o && !api.over()) paint(); }, 2200); }
      if (!prev || prev.top.id !== n.top.id) { fill(top, card(n.top, { class: prev ? 'land' : '', tabIndex: -1 }, n.color)); fill(pile, n.under.map((k, i) => h('span', { style: { '--a': `${((k.id * 47) % 50) - 25}deg` } }, card(k, { tabIndex: -1 })))); }
      fill(info, h('span.dot', { class: 'c' + n.color }, SHAPE[n.color]), h('small', NAME[n.color]));
      const e = n.ev;
      if (e && e.n !== lastEv) {
        if (prev) {
          const who = e.p === me ? 'Du' : api.names[e.p];
          api.play(e.k === 'play' ? 'drop' : e.k === 'catch' ? 'bad' : e.k === 'call' ? 'good' : 'tap');
          if (e.k === 'play') setTimeout(() => { api.play('land'); if (e.p === me) api.hit(top, { lv: e.v === '+4' ? 3 : ['+2', 'skip', 'wild'].includes(e.v) ? 2 : 1, text: e.stack ? `+${e.stack}!` : '' }); else if (['+2', '+4', 'skip'].includes(e.v)) api.shake(root, 2); }, 160);
          if (e.k === 'catch') api.toast(e.p === me ? `Erwischt! ${api.names[o]} zieht 2 Karten.` : `${who} hat dich erwischt! Du ziehst 2 Karten.`);
          if (e.k === 'call' && e.p !== me) api.toast(`${who}: Letzte Karte!`);
          if (e.k === 'play' && e.p !== me && ['+2', '+4', 'skip'].includes(e.v) && !e.swap) { api.toast(e.v === 'skip' ? 'Du musst aussetzen!' : e.stack ? `Kontere mit einer Plus-Karte oder zieh ${e.stack}!` : `Du ziehst ${e.v[1]} Karten!`); api.buzz(50); }
          if (e.swap) { api.toast('Sieben! Ihr tauscht die Hände.'); api.play('turn'); }
          if (e.k === 'stack') api.toast(`${who} ${e.p === me ? 'ziehst' : 'zieht'} ${e.c} Karten!`);
        }
        lastEv = e.n;
      }
      paint();
      if (n.turn === me && n.stack) return n.hand.some((k) => fits(k, n.top, n.color, n.stack)) ? `Kontern oder ${n.stack} ziehen!` : `Du musst ${n.stack} Karten ziehen`;
      if (n.turn === me && n.drew) return 'Gezogene Karte passt: legen?';
      if (n.turn === me && !n.hand.some((k) => fits(k, n.top, n.color, n.stack))) return 'Nichts passt: zieh eine Karte';
    },
    destroy() { clearTimeout(catchTimer); removeEventListener('resize', repaint); },
  };
}
