import { h, fill, timer, pc } from '../../ui/kit.js';
import { SIGNS } from './rules.js';
const P = '#fff3dc', K = '#17130e', fingers = (x, y, w, l, r) => `<rect x="${x - w / 2}" y="${y - l}" width="${w}" height="${l + 8}" rx="${w / 2}" transform="rotate(${r} ${x} ${y})" fill="${P}" stroke="${K}" stroke-width="4"/>`;
const svg = (x) => `<svg viewBox="0 0 100 100" aria-hidden="true">${x}</svg>`, palm = (y = 52, hh = 40) => `<path d="M26 ${y}q0-8 8-8h32q8 0 8 8v${hh - 20}q0 20-24 20T26 ${y + hh - 20}z" fill="${P}" stroke="${K}" stroke-width="4"/>`, cuff = `<path d="M34 86h32v16H34z" fill="currentColor" stroke="${K}" stroke-width="4"/>`;
export const HANDS = [
  svg(cuff + fingers(40, 52, 13, 40, -12) + fingers(58, 52, 13, 40, 12) + palm(48) + `<path d="M50 62h22M50 72h20" stroke="${K}" stroke-width="4" stroke-linecap="round"/><rect x="28" y="54" width="34" height="13" rx="6.500" transform="rotate(-18 45 60)" fill="${P}" stroke="${K}" stroke-width="4"/>`),
  svg(cuff + palm(40, 48) + `<path d="M38 40v20M50 38v22M62 40v20" stroke="${K}" stroke-width="4" stroke-linecap="round"/><rect x="26" y="58" width="42" height="14" rx="7" transform="rotate(-8 47 65)" fill="${P}" stroke="${K}" stroke-width="4"/>`),
  svg(cuff + fingers(33, 50, 12, 32, -6) + fingers(45, 48, 12, 40, -1) + fingers(57, 48, 12, 39, 3) + fingers(69, 52, 11, 29, 9) + `<rect x="10" y="52" width="32" height="13" rx="6.500" transform="rotate(36 32 60)" fill="${P}" stroke="${K}" stroke-width="4"/><path d="M28 48h46v20q0 20-23 20T28 68z" fill="${P}"/><path d="M28 64q2 24 23 24t24-20V50" fill="none" stroke="${K}" stroke-width="4"/>`),
  svg(`<path d="M18 46h64v44H18z" fill="${P}" stroke="${K}" stroke-width="4"/><path d="M18 60h64M18 75h64M38 46v14M62 46v14M28 60v15M50 60v15M72 60v15M38 75v15M62 75v15" stroke="${K}" stroke-width="3"/><ellipse cx="50" cy="46" rx="33" ry="10" fill="${K}"/><path d="M22 46V16M78 46V16" stroke="${K}" stroke-width="5"/><path d="M12 20 50 4l38 16z" fill="currentColor" stroke="${K}" stroke-width="4"/>`),
];
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, until = 0, seen = 0, hist = [];
  const t = timer(api, 12000), sides = [o, me].map((p) => { const hand = h('div.rhand'); return { p, hand, el: h('div.rside', { class: pc(p) }, hand) }; }), word = h('div.rword'), keys = h('div.rkeys'), log = h('div.rlog');
  root.append(t.el, h('div.rstage', sides[0].el, word, sides[1].el), log, keys);
  const wait = () => Math.max(0, until - performance.now()), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint() {
    const open = v.phase === 'show' && !wait();
    for (const s of sides) { const k = v.phase === 'show' ? (wait() ? 1 : s.p === me ? v.mine : v.theirs) : s.p === me && v.mine !== null ? v.mine : 1; s.hand.innerHTML = HANDS[k]; s.el.className = `rside ${pc(s.p)}${open && v.won === s.p ? ' win' : ''}${open && v.won === 1 - s.p ? ' lost' : ''}${v.phase === 'pick' ? (v.done[s.p] ? ' set' : ' idle') : ''}`; }
    fill(keys, Array.from({ length: v.signs }, (_, k) => h('button', { class: v.mine === k ? 'on ' + pc(me) : '', disabled: v.phase !== 'pick' || v.mine !== null, 'aria-label': SIGNS[k], onclick: () => { api.play('tap'); api.buzz(15); api.act({ o: k, n: v.round }); } }, h('i', { class: pc(me), svg: HANDS[k] }), h('small', SIGNS[k]))));
    fill(log, hist.slice(-9).map((w) => h('i', { class: w < 0 ? '' : pc(w) })));
  }
  function reveal() { // Schnick, Schnack, Schnuck: dreimal schwingen, dann aufdecken
    const step = calm ? 120 : 330, n = v.round; until = performance.now() + step * 3;
    ['Schnick', 'Schnack', 'Schnuck'].forEach((w, i) => setTimeout(() => { if (v.round !== n) return; fill(word, h('b', w)); api.play('tock'); sides.forEach((s) => s.hand.animate?.([{ transform: 'translateY(0)' }, { transform: `translateY(${s.p === me ? -26 : 26}px) rotate(${s.p === me ? -9 : 9}deg)`, offset: 0.5 }, { transform: 'translateY(0)' }], { duration: step })); }, i * step));
    setTimeout(() => { if (v.round !== n) return; hist.push(v.won); paint(); fill(word, h('b', v.how)); if (v.won < 0) { api.play('flip'); return; } api.hit(sides[v.won === me ? 1 : 0].hand, { p: v.won, mine: v.won === me, lv: v.run > 2 ? 3 : 2, text: v.run > 2 ? `${v.run} in Folge!` : '' }); if (v.won === o) api.play('bad'); }, step * 3 + 20);
  }
  return {
    destroy: t.stop, wait,
    update(n, prev) {
      v = n; t.el.hidden = n.phase !== 'pick';
      if (n.phase === 'show' && seen !== n.round) { seen = n.round; if (prev) reveal(); else fill(word, h('b', n.how)); } else if (n.phase === 'pick') fill(word, n.bet ? h('small', `Wer verliert, ${n.bet}`) : '');
      paint(); if (prev && n.phase === 'pick' && prev.phase === 'show') api.play('turn');
      return n.phase === 'pick' ? (n.mine === null ? 'Was nimmst du?' : `${api.names[o]} überlegt …`) : n.won < 0 ? 'Gleichstand!' : n.won === me ? 'Punkt für dich!' : `Punkt für ${api.names[o]}`;
    },
  };
}
