// Bausteine, die mehrere Spiele nutzen.
import { h, fill, pc } from './dom.js';
import { play } from './sound.js';

// Zeitbalken. Läuft am Handy weich, maßgeblich ist die Uhr des Erstellers.
export function timer(api, total) {
  const bar = h('i'), num = h('b'), el = h('div.timer', h('div.track', bar), num);
  let last = 0;
  const id = setInterval(() => {
    const left = api.left(), sec = Math.ceil(left / 1000);
    el.style.visibility = left ? 'visible' : 'hidden';
    bar.style.transform = `scaleX(${Math.min(1, left / total)})`;
    if (sec !== last) { last = sec; num.textContent = sec; el.classList.toggle('low', sec <= 5); if (sec <= 5 && sec > 0 && !api.paused()) play('tick'); }
  }, 100);
  return { el, stop: () => clearInterval(id), total: (t) => { total = t; } };
}
// "Weiter"-Knopf, auf den beide tippen müssen.
export function nextButton(api, ok, act, label = 'Weiter') {
  const mine = ok[api.me];
  return h('div.nextrow',
    h('button.btn.main', { disabled: mine, onclick: () => api.act(act) }, mine ? `Warte auf ${api.names[1 - api.me]} …` : label),
    !mine && ok[1 - api.me] && h('p.hint', `${api.names[1 - api.me]} ist bereit`));
}
export const tag = (api, p) => h('span.tag', { class: pc(p) }, p === api.me ? 'Du' : api.names[p]);
export { h, fill, pc };
