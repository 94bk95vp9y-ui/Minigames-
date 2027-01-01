import { h, fill, pc } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { VALUES, MAX, rank, label } from './rules.js';
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const die = (n, cls = '') => h('span.die', { class: cls + (n === 1 ? ' one' : '') }, Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[n].includes(i) ? 'on' : '' })));
const CUP = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M26 12h68l14 92H12z" fill="#17130e"/><path d="M19.500 54h81l3.500 24h-88z" fill="#ffc81e"/><path d="M8 104h104v12H8z" fill="#17130e"/></svg>';
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, pick = 0;
  const lives = h('div.livesrow'), table = h('div.btable'), foot = h('div.foot');
  root.append(lives, table, foot);
  const heart = (p, prev) => h('div.lives', { class: pc(p) }, h('span', p === me ? 'Du' : api.names[p]), h('div', Array.from({ length: Math.max(v.hearts[p], prev?.hearts[p] || 0, 1) }, (_, i) => h('i', { class: i < v.hearts[p] ? '' : prev && i < prev.hearts[p] ? 'crack' : 'off' }, '♥'))));
  const send = (a, snd = 'tap') => { api.play(snd); api.act({ ...a, n: v.n }); };
  function say() { // ehrlich per Knopf oder einen anderen Wert einstellen
    const truth = rank(v.dice), low = v.last === null ? 0 : v.last + 1, honest = truth >= low; pick = Math.max(low, Math.min(MAX, pick));
    const val = h('b', label(pick)), set = (d) => { pick = Math.max(low, Math.min(MAX, pick + d)); val.textContent = label(pick); go.textContent = pick === truth ? 'Ansagen' : 'Bluffen'; api.play('tock'); }, go = h('button.btn.main', { onclick: () => send({ t: 'say', v: pick }) }, pick === truth ? 'Ansagen' : 'Bluffen');
    return h('div.stack.full', honest && h('button.btn.main', { onclick: () => send({ t: 'say', v: truth }) }, `Ehrlich: ${label(truth)}`), h('div.bsay', h('button', { 'aria-label': 'Niedriger', svg: I.left, onclick: () => set(-1) }), val, h('button', { 'aria-label': 'Höher', svg: I.right, onclick: () => set(1) }), go), !honest && h('p.hint', `Du musst mehr als ${label(v.last)} ansagen.`));
  }
  return {
    update(n, prev) {
      v = n; fill(lives, heart(me, prev), heart(o, prev));
      const mine = n.turn === me, open = n.dice, them = api.names[o];
      if (n.phase === 'say' && prev?.phase === 'roll' && mine) { const t = rank(n.dice), low = n.last === null ? 0 : n.last + 1; pick = t < low ? low : t === MAX ? Math.max(low, t - 1) : t + 1; }
      const claim = n.claim !== null ? n.claim : null;
      fill(table, claim !== null ? h('div.bclaim', { class: pc(n.phase === 'show' ? (n.lost.why === 'lie' ? n.lost.p : 1 - n.lost.p) : 1 - n.turn) }, h('small', n.phase === 'judge' && !mine ? 'Deine Ansage' : n.phase === 'judge' ? `${them} sagt` : 'Angesagt'), h('b', label(claim))) : h('div.bclaim.none', h('small', n.last !== null ? 'Zu schlagen' : 'Neue Runde'), h('b', n.last !== null ? label(n.last) : 'Alles offen')),
        h('div.bcup', { class: open ? 'open' : n.phase === 'roll' ? 'idle' : 'shut' }, h('div.bdice', open ? open.map((k) => die(k, n.phase === 'say' && prev?.phase === 'roll' ? 'spin' : '')) : ''), h('span.bcover', { svg: CUP })));
      if (n.phase === 'roll') fill(foot, mine ? h('button.btn.main', { onclick: () => send({ t: 'roll' }, 'radar') }, 'Würfeln') : h('p.hint', `${them} schüttelt den Becher.`));
      else if (n.phase === 'say') fill(foot, mine ? say() : h('p.hint', `${them} schaut heimlich unter den Becher.`));
      else if (n.phase === 'judge') fill(foot, mine ? h('div.two', h('button.btn', { onclick: () => send({ t: 'trust' }) }, n.claim === MAX ? 'Kneifen (−1)' : 'Glaub ich'), h('button.btn.main', { onclick: () => send({ t: 'doubt' }, 'turn') }, 'Lüge!')) : h('p.hint', `Glaubt ${them} dir das?`));
      else { const l = n.lost, me2 = l.p === me, who = me2 ? 'Du verlierst' : `${api.names[l.p]} verliert`; fill(foot, h('p.gain', l.why === 'lie' ? 'Gelogen! ' : l.why === 'true' ? 'Stimmt! ' : 'Gekniffen! ', h('small', `${who} ${l.k === 1 ? 'ein Herz' : 'zwei Herzen'}`))); }
      if (prev && n.phase === 'show' && prev.phase !== 'show') { const good = n.lost.p === o; if (good) api.hit(table, { lv: n.lost.why === 'lie' ? 3 : 2, text: n.lost.why === 'lie' ? 'Ertappt!' : '' }); else { api.play('bad'); api.shake(root, 2); api.buzz(70); } }
      else if (prev && n.phase === 'judge' && prev.phase !== 'judge') api.play('drop');
      if (n.phase === 'roll') return mine ? 'Du würfelst' : `${them} würfelt`; if (n.phase === 'say') return mine ? 'Was sagst du an?' : `${them} schaut nach …`; if (n.phase === 'judge') return mine ? 'Glaubst du das?' : 'Pokerface!';
      return n.lost.why === 'lie' ? 'Erwischt!' : n.lost.why === 'true' ? 'Die Wahrheit!' : 'Lieber nicht';
    },
  };
}
