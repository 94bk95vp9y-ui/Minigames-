import { h, fill, timer, nextButton, pc, softKeys } from '../../ui/kit.js';
import { LIVES, LETTER, clean, letters } from './rules.js';
const KEYS = ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM'], TINT = ['#ff7b67', '#ffc65c', '#35cdbd', '#a98bff', '#ff8fc0', '#7cc7ff', '#8be07a', '#ff9d2e'];
// Statt am Galgen hängt das Männchen an acht Ballons. Jeder Fehler lässt einen platzen, unten wartet das Krokodil.
const AT = [[70, 34], [92, 22], [116, 18], [140, 24], [160, 38], [84, 54], [115, 48], [146, 56]];
const scene = (n, state) => `<svg viewBox="0 0 230 190" fill="none" aria-hidden="true"><path d="M0 172q14-9 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0V190H0z" fill="#2b7fb0"/><g class="croc" stroke-linejoin="round"><path d="M62 178c10-22 34-24 50-14l${state === 'no' ? '40-26 6 8-34 30' : '52-4 2 8-50 10'}z" fill="#4fae55" stroke="#1b1222" stroke-width="3"/><circle cx="96" cy="156" r="7" fill="#fff4ea" stroke="#1b1222" stroke-width="3"/><circle cx="98" cy="156" r="2.500" fill="#1b1222"/></g><g class="dangle">${AT.slice(0, n).map(([x, y], i) => `<path d="M${x} ${y + 15}L115 100" stroke="#fff8" stroke-width="1.500"/><g class="bal"><ellipse cx="${x}" cy="${y}" rx="13" ry="16" fill="${TINT[i]}"/><ellipse cx="${x - 4}" cy="${y - 6}" rx="3" ry="5" fill="#fff8"/></g>`).join('')}<g stroke="#fff4ea" stroke-width="4.500" stroke-linecap="round"><path d="M115 100v-4M115 113v16M115 118l-10-14M115 118l10-14M115 129l-7 12M115 129l7 12"/></g><circle cx="115" cy="106" r="9.500" fill="#ffd9b8" stroke="#1b1222" stroke-width="2.500"/><path d="${state === 'yes' ? 'M111 108q4 4 8 0' : n < 4 ? 'M111 111q4-4 8 0' : 'M112 110h6'}M112 104v.01M118 104v.01" stroke="#1b1222" stroke-width="2.200" stroke-linecap="round"/></g></svg>`;
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, key = '', els = {}, sent = '', depth = 0;
  const t = timer(api, 120000), pic = h('div.hpic'), word = h('div.hmask'), foot = h('div.foot'), board = h('div.keys.hkeys', KEYS.map((r) => h('div', [...r].map((c) => els[c] = h('button', { onpointerdown: (e) => { e.preventDefault(); press(c); } }, c))))), side = h('p.hint.hside');
  root.append(t.el, side, h('div.fitbox', pic), word, foot, board);
  function press(c) { if (v?.phase !== 'play' || v.done[me] || v.got.includes(c) || sent === c) return; sent = c; els[c].classList.add('wait'); api.act({ t: 'guess', n: v.i, c }); }
  const onKey = (e) => { if (e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT') return; const c = e.key.toUpperCase(); if (els[c]) press(c); }; addEventListener('keydown', onKey);
  const keys = softKeys({ label: 'Fertig', done: () => form.requestSubmit() });
  const input = keys.field(h('input.field', { maxLength: 24, placeholder: 'Dein Wort …', autocomplete: 'off', spellcheck: false, 'aria-label': `Wort für ${them}` }));
  const form = h('form.stack.full', { onsubmit: (e) => { e.preventDefault(); const w = clean(input.value); if (letters(w).length < 2) { api.toast('Mindestens zwei verschiedene Buchstaben.'); api.shake(input, 1); return; } api.play('good'); api.act({ t: 'write', n: v.i, w }); input.value = ''; } }, h('h2.bigq', `Denk dir ein Wort für ${them} aus`), h('p.hint', 'Es darf knifflig sein. Schafft es niemand, bekommst du 40 Punkte.'), input, keys.el);
  const mask = (m, cls) => { const parts = [[]]; m.forEach((c) => (c === ' ' ? parts.push([]) : parts.at(-1).push(c))); return parts.map((q) => h('span.hword2', { class: cls }, q.map((c) => h('i', { class: c && !LETTER.test(c) ? 'gap' : '' }, c || '')))); };
  return {
    destroy() { t.stop(); keys.stop(); removeEventListener('keydown', onKey); },
    update(n, prev) {
      const was = v; v = n; const k = n.i + n.phase, first = key !== k, write = n.phase === 'write', sh = n.phase === 'show'; key = k; sent = '';
      t.total(write ? 60000 : 120000); t.el.hidden = sh; for (const e of [side, pic.parentElement, word]) e.hidden = write; board.hidden = n.phase !== 'play'; foot.hidden = n.phase === 'play';
      if (write) { if (n.sentWord) fill(foot, h('p.hint.dots', `Warte auf ${them}`)); else if (first) { fill(foot, form); keys.use(input); } return `Runde ${n.i + 1} von ${n.total}`; }
      const state = n.done[me], left = LIVES - n.miss[me]; pic.innerHTML = scene(left, state); { const hero = pic.querySelector('.dangle'), y = state === 'no' ? 62 : state === 'yes' ? -14 : (LIVES - left) * 2.5; hero.style.transform = `translateY(${y}px)`; if (y !== depth) hero.animate([{ transform: `translateY(${depth}px)` }, { transform: `translateY(${y}px)` }], { duration: 450, easing: 'cubic-bezier(.4, 0, .4, 1.4)' }); depth = y; pic.querySelectorAll('.bal').forEach((e, i) => { e.style.animationDelay = `${i * -0.37}s`; }); }
      const best = Math.max(...n.mask.join('').length ? n.mask.map((c) => c ?? ' ').join('').split(' ').map((q) => q.length) : [1], 1), len = Math.max(...[...n.mask.reduce((a, c) => (c === ' ' ? [...a, 0] : [...a.slice(0, -1), a.at(-1) + 1]), [0])], best); word.style.setProperty('--len', Math.max(8, len)); fill(word, mask(n.mask, state === 'no' ? 'lost' : ''));
      for (const [c, e] of Object.entries(els)) { const g = n.got.includes(c); e.className = g ? (n.hits.includes(c) ? 'yes' : 'no') : ''; e.disabled = g || !!state; }
      side.textContent = n.own && n.theirs && !sh ? `${them} rät ${n.theirs.map((c) => (!LETTER.test(c) || n.theirGot.includes(c) ? c : '·')).join('')} · ${LIVES - n.miss[o]} Ballons` : sh ? '' : `${them}: ${LIVES - n.miss[o]} Ballons`;
      if (prev?.phase === 'play' && was.i === n.i && n.got.length > was.got.length) {
        const c = n.got.at(-1), at = n.mask.map((x, i) => (x === c && !was.mask[i] ? i : -1)).filter((i) => i >= 0), good = n.miss[me] === was.miss[me], cells = [...word.querySelectorAll('i')], flat = n.mask.map((x, i) => (x === ' ' ? null : i)).filter((i) => i !== null);
        if (good) at.filter(() => !state).forEach((i, q) => setTimeout(() => { const e = cells[flat.indexOf(i)]; if (e) { api.hit(e, { lv: 1 }); api.bump(e, 1.4); } }, q * 90)); else { api.play('pot'); api.play('bad'); api.buzz([30, 30, 50]); const b = pic.querySelector('svg').getBoundingClientRect(), [x, y] = AT[left] || [115, 60], z = b.width / 230; api.burst([b.left + x * z, b.top + (y + (LIVES - left) * 2.5) * z], { lv: 2, colors: [TINT[left] || '#fff', '#fff4ea'] }); }
        if (state === 'yes') { const e = n.miss[me]; setTimeout(() => api.hit(word, { lv: e < 1 ? 4 : e < 4 ? 3 : 2, k: 8, text: e < 1 ? 'Fehlerfrei!' : e > 6 ? 'Gerettet!' : 'Gelöst!' }), 120); } else if (state === 'no') { api.play('splash'); api.shake(root, 2); }
      }
      if (sh) fill(foot, h('p.gain', `Du +${n.gain[me]}`, h('small', ` ${them} +${n.gain[o]}`)), nextButton(api, n.ok, { t: 'next', n: n.i }));
      return sh ? (state === 'yes' ? 'Geschafft!' : 'Das war das Wort') : state === 'yes' ? `Gelöst! ${them} rät noch …` : state === 'no' ? `Platsch! ${them} rät noch …` : `Runde ${n.i + 1} von ${n.total}: Rate Buchstaben`;
    },
  };
}
