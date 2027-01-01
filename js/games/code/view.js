import { h, fill, pc, softKeys } from '../../ui/kit.js';
import { fit } from '../../ui/type.js';
import { problem, ALL } from './rules.js';
const BOMB = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="14" r="7.500" fill="currentColor"/><path d="M15 8l3-4 3 1" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o]; let v = null, num = 1, drawn = '', sent = '', busy = 0;
  const cells = Array.from({ length: 20 }, (_, i) => h('button.fword', { onclick: () => tap(i) })), info = h('div.finfo'), bar = h('div.fbar');
  const keys = softKeys({ label: 'Funken', done: () => form.requestSubmit() }), input = keys.field(h('input.field', { maxLength: 24, autocomplete: 'off', spellcheck: false, placeholder: 'Ein Wort …', 'aria-label': 'Dein Hinweis' })), msg = h('p.fmsg');
  const nums = h('div.fnums', { role: 'group', 'aria-label': 'Für wie viele Wörter?' }, [1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', 'aria-label': `${n} Wörter`, onclick: () => { num = n; api.play('tap'); marks(); } }, n)));
  const form = h('form.fform', { onsubmit: (e) => { e.preventDefault(); const w = input.value.trim(), why = problem(v.words, v.found, w); if (why) { msg.textContent = why; api.shake(input); api.play('bad'); return; } api.play('good'); input.value = ''; api.act({ t: 'clue', i: v.i, w, n: num }); } }, h('div.guess', input, h('button.btn.main', { type: 'submit' }, 'Funken')), nums);
  const marks = () => [...nums.children].forEach((b, i) => { b.classList.toggle('on', i + 1 === num); b.disabled = i + 1 > v.open; });
  const key = () => `${v.i}/${v.picks.length}`;
  function tap(i) { if (v.phase !== 'guess' || v.giver === me || v.found[i] || v.miss[me][i] || sent === key()) return; sent = key(); api.act({ t: 'pick', i: v.i, k: i }); }
  root.append(info, h('div.fgrid', cells), bar, form, msg, keys.el);
  return {
    destroy: () => keys.stop(), wait: () => Math.max(0, busy - performance.now()),
    update(n, prev) {
      v = n; const give = n.giver === me, writing = n.phase === 'hint' && give, guessing = n.phase === 'guess' && !give, show = n.phase !== 'end' && !guessing; root.classList.toggle('typing', writing); root.classList.toggle('aiming', guessing);
      cells.forEach((el, i) => {
        if (el.dataset.w !== n.words[i]) { el.dataset.w = n.words[i]; const [st, k] = fit(n.words[i].toUpperCase(), 4.3, 1.12); fill(el, h('span', { style: { 'font-stretch': `${st}%`, '--z': k.toFixed(3) } }, n.words[i]), h('i')); }
        const k = n.key[i], q = n.other?.[i], f = n.found[i], c = f ? 'got' : n.phase === 'end' ? (k === 2 || q === 2 ? 'trap' : k === 1 || q === 1 ? 'aim' : '') : show && k === 1 ? 'aim' : show && k === 2 ? 'trap' : n.miss[me][i] && !show ? 'miss' : show && n.miss[o][i] ? 'miss' : ''; el.className = `fword ${c}${n.how === 'bombe' && n.last?.k === i ? ' boom' : ''}`; el.lastChild.innerHTML = c === 'trap' ? BOMB : ''; el.disabled = !guessing || f || n.miss[me][i];
      });
      fill(info, h('div', h('b', `${n.n}/${ALL}`), h('small', 'gefunden')), h('div.ffuel', Array.from({ length: Math.max(n.left, n.i + n.left) }, (_, i) => h('i', { class: i < n.left ? 'on' : '' }))), h('div', h('b', n.left), h('small', n.left === 1 ? 'Funkspruch' : 'Funksprüche')));
      const k = JSON.stringify([n.phase, n.i, n.picks.length, n.giver]);
      if (k !== drawn) {
        drawn = k; msg.textContent = '';
        if (writing) { num = Math.min(num, n.open); num = Math.max(1, Math.min(2, n.open)); marks(); keys.use(input); fill(bar, h('p.hint', `Grün soll ${them} finden, Schwarz ist die Bombe. Welches Wort passt zu mehreren?`)); }
        else if (n.clue) fill(bar, h('div.fclue', { class: pc(n.giver) }, h('b', n.clue.w), h('em', n.clue.n)), guessing && h('button.btn', { disabled: !n.picks.length, onclick: () => api.act({ t: 'stop', i: n.i }) }, 'Genug'));
        else fill(bar, n.phase === 'end' ? '' : h('p.hint', `Das sind deine Ziele für später. Gerade überlegt ${them}.`));
      }
      const l = n.last; if (prev && l && JSON.stringify(l) !== JSON.stringify(prev.last)) {
        const el = cells[l.k]; if (l.v === 1) api.hit(el, { k: n.picks.length * 2, lv: n.how === 'sieg' ? 4 : n.picks.length > 2 ? 3 : 2, text: n.how === 'sieg' ? 'Alle!' : 'Richtig!' }); else if (l.v === 2) { busy = performance.now() + 900; api.play('boom'); api.shake(root, 3); api.burst(el, { lv: 3, colors: ['#ff8a2b', '#ffc81e', '#17130e'] }); api.buzz([80, 40, 160]); } else { api.play('bad'); api.shake(el, 1.5); }
      } else if (prev && prev.phase !== n.phase && n.turn === me) { api.play('turn'); api.buzz(25); }
      if (n.phase === 'end') return n.how === 'sieg' ? 'Mission erfüllt!' : n.how === 'bombe' ? 'Bumm!' : 'Keine Funksprüche mehr';
      if (writing) return 'Gib einen Hinweis'; if (n.phase === 'hint') return `${them} funkt gleich`; return guessing ? 'Was ist gemeint?' : `${them} rät`;
    },
  };
}
