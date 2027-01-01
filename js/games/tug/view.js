// Tauziehen: Du ziehst immer nach links. Antworten wertet das eigene Handy sofort, der Rest läuft nebenher übers Netz.
import { h, fill, timer, pc } from '../../ui/kit.js';
import { TIME, LOCK } from './rules.js';
// Zwei Figuren am Seil; der Knoten wandert mit. Alles in einer Gruppe, damit ein einziger Schub reicht.
const man = (p, flip) => `<g class="tgman ${pc(p)}" transform="translate(${flip ? 214 : 66} 62)${flip ? ' scale(-1 1)' : ''}"><g class="tgpull"><path d="M4-26L26-20" stroke="var(--me)" stroke-width="7" stroke-linecap="round"/><path d="M0 0L-14 21M0 0L14 17" stroke="var(--me)" stroke-width="8" stroke-linecap="round"/><path d="M-6-28L0-2" stroke="var(--me)" stroke-width="13" stroke-linecap="round"/><circle cx="-10" cy="-42" r="9.5" fill="var(--me)"/></g></g>`;
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], dir = me === 0 ? 1 : -1, t = timer(api, TIME);
  const field = h('div.tgfield', { 'aria-hidden': 'true', svg: `<svg viewBox="0 0 280 92"><path d="M0 86H280" stroke="var(--fg)" stroke-width="6"/><path d="M76 78V92M204 78V92" stroke="var(--fg)" stroke-width="5"/><path d="M140 70V92" stroke="var(--fg)" stroke-width="2" stroke-dasharray="4 4"/><g class="tgrope"><path d="M-120 42H400" stroke="#8a4320" stroke-width="5"/>${man(me)}${man(o, true)}<path d="M133 36h14v26l-7-8-7 8z" fill="var(--ac)" stroke="var(--fg)" stroke-width="2"/></g></svg>` }), rope = field.querySelector('.tgrope');
  const kind = h('p.pill.must'), q = h('div.tgq'), run = h('small.tgrun'), b0 = h('button.btn.tgbtn'), b1 = h('button.btn.tgbtn'), btns = h('div.tgbtns', b0, b1); root.append(t.el, field, h('div.tgbox', kind, q, run), btns);
  [b0, b1].forEach((b, i) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); answer(i); }); b.addEventListener('click', (e) => { if (e.detail === 0) answer(i); }); });
  let v = null, i = -1, lock = 0, shown = '', streak = 0, flash = 0, sent = 0, sort = '';
  const task = () => v.next[i - v.from];
  function paint() {
    const go = v.phase === 'play', x = task(), k = go ? `${i}` : 'count'; if (shown === k && x) return; if (!go || !x) { shown = ''; kind.textContent = go ? '' : 'Gleich geht es los'; fill(q, go ? h('span.hint.dots', 'Moment') : h('b.big')); for (const b of [b0, b1]) { b.textContent = ''; b.disabled = true; } return; }
    shown = k; const [name, text, l, r, , more] = x, was = sort; sort = name; kind.textContent = text ? name : ''; if (was !== name) { const el = text ? kind : q; if (was) api.bump(el, 1.2); el.classList.add('neu'); setTimeout(() => el.classList.remove('neu'), 700); } // ohne eigenen Text ist die Anweisung selbst die Frage
    q.className = `tgq ${more || ''} ${!text ? 'satz' : text.length > 22 ? 'long' : text.length > 12 && !text.includes(' ') ? 'wort' : ''}`; q.textContent = text || name; b0.textContent = l; b1.textContent = r; for (const b of [b0, b1]) { b.disabled = false; b.className = 'btn tgbtn'; b.style.setProperty('--len', Math.max(6, ...b.textContent.split(' ').map((w) => w.length))); }
  }
  function answer(a) {
    const x = v && v.phase === 'play' && task(); if (!x || performance.now() < lock || api.paused() || api.over() || v.series?.show) return; const ok = x[4] === a, b = [b0, b1][a];
    const k = i++; sent = performance.now(); clearTimeout(flash); api.act({ t: 'go', i: k, v: a }); // erst weiterzählen: Beim Ersteller kommt die Antwort sofort zurück b.classList.add(ok ? 'yes' : 'no');
    if (ok) { streak++; api.step(Math.min(12, streak - 1)); api.buzz(8); if (streak % 5 === 0) api.hit(b, { lv: streak > 9 ? 3 : 2, text: `${streak} am Stück!`, k: streak }); pull(); flash = setTimeout(paint, 70); } else { streak = 0; lock = performance.now() + LOCK; [b0, b1][1 - a].classList.add('yes'); b0.disabled = b1.disabled = true; api.play('bad'); api.buzz(70); api.shake(btns, 2); flash = setTimeout(paint, LOCK); }
    run.textContent = streak > 2 ? `${streak} am Stück` : '';
  }
  const pull = () => { for (const m of rope.querySelectorAll('.tgpull')) m.animate?.([{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(0)' }], { duration: 260, easing: 'ease-out' }); };
  const beat = setInterval(() => { if (v?.phase === 'play' && i > v.from && performance.now() - sent > 3500) { i = v.from; shown = ''; paint(); } if (v?.phase !== 'count' || api.over()) return; const n = Math.ceil((api.left() - 600) / 1000), big = q.querySelector('.big'), text = n > 0 ? String(Math.min(3, n)) : 'Los!'; if (big && big.textContent !== text) { big.textContent = text; api.bump(big, 1.3); api.play(n > 0 ? 'tick' : 'good'); } }, 60);
  return {
    destroy() { t.stop(); clearInterval(beat); clearTimeout(flash); },
    update(n, prev) {
      v = n; if (i < n.from || !prev) i = n.from; const x = n.rope * dir; rope.style.transform = `translateX(${x * 8}px)`; field.classList.toggle('hot', Math.abs(x) >= n.pull - 2);
      if (prev && n.rope !== prev.rope && n.last?.p === o && n.last.ok) pull(); if (n.phase === 'play' && prev?.phase === 'count') { shown = ''; }
      if (performance.now() >= lock || !prev) { if (!(flash && shown === `${i - 1}`)) paint(); else if (!task()) paint(); }
      t.total(TIME); t.el.style.opacity = n.phase === 'play' ? 1 : 0;
      if (n.phase === 'count') return `Du ziehst nach links!`; return x <= 2 - n.pull ? 'Gleich hast du es!' : x >= n.pull - 2 ? 'Halt dagegen!' : x < 0 ? 'Du ziehst!' : x > 0 ? `${them} zieht!` : 'Zieh!';
    },
  };
}
