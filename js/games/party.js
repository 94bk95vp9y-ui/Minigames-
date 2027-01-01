// Bausteine der Quizspiele: Streifen mit beiden Personen, „Weiter“ mit ablaufender Zeit, Farbe der großen Zeile.
import { h, pc } from '../ui/kit.js';
export const hearts = (n, all) => '🤍'.repeat(Math.max(0, n)) + '🖤'.repeat(Math.max(0, all - n));
// Links du, rechts die andere Person. state: wait, done, win oder miss
export function strip(api) {
  const me = api.me, name = (p) => (p === me ? 'Du' : api.names[p]), cells = [0, 1].map((p) => { const b = h('b'), small = h('small', name(p)); return { b, small, el: h('div', { class: pc(p) }, small, b) }; });
  return {
    el: h('div.qduel', { 'aria-live': 'polite' }, cells[me].el, cells[1 - me].el), of: (p) => cells[p].el,
    set(p, state, text, label = name(p)) { // label ersetzt den Namen, wenn es eng wird: Farbe und Seite sagen schon, wer gemeint ist
      const { b, small, el } = cells[p], was = el.dataset.s; if (small.textContent !== label) small.textContent = label; if (b.textContent !== text) b.textContent = text; el.dataset.s = state;
      if (was === 'wait' && state === 'done') { api.bump(el, 1.06); if (p !== me) { api.play('tap'); api.buzz(8); } }
    },
  };
}
// Beide tippen auf Weiter, sonst geht es von selbst weiter. Der Balken im Knopf zeigt, wann.
export function goOn(api, ok, act, total, label = 'Weiter') {
  const mine = ok[api.me], them = api.names[1 - api.me], left = api.left();
  return h('button.btn.main.goon', { disabled: mine, onclick: () => api.act(act) }, h('span', mine ? `Warte auf ${them} …` : label, !mine && ok[1 - api.me] && h('small', `${them} ist bereit`)), left > 0 && h('i', { style: { '--t': `${left}ms`, '--from': Math.min(1, left / total) } }));
}
export const judge = (root, v) => { const box = root.closest('.game'); if (box) box.dataset.verdict = v; }; // good, bad oder leer
export const thinks = (api, p, late = 'überlegt …') => (p === api.me ? 'bist dran' : late);
