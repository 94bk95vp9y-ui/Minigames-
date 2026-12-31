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

// Zeichenfläche in Weltkoordinaten (w x h), scharf auf jedem Display. draw(g) malt neu.
export function stage2d(w, ht, draw) {
  const el = h('canvas.fit.canvas', { style: { '--ar': `${w}/${ht}` } }), g = el.getContext('2d');
  let id = 0, dead = false;
  const size = () => { const k = Math.min(window.devicePixelRatio || 1, 2.5), cw = Math.round(el.clientWidth * k), ch = Math.round(el.clientHeight * k); if (cw && ch && (el.width !== cw || el.height !== ch)) { el.width = cw; el.height = ch; } };
  const paint = () => { if (dead || !el.width) return; g.setTransform(el.width / w, 0, 0, el.height / ht, 0, 0); g.clearRect(0, 0, w, ht); draw(g); };
  const ro = new ResizeObserver(() => { size(); paint(); }); ro.observe(el);
  const loop = () => { if (dead) return; paint(); id = requestAnimationFrame(loop); };
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  return { el, g, paint, loop, stop() { dead = true; cancelAnimationFrame(id); ro.disconnect(); }, at(e) { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * w, (e.clientY - b.top) / b.height * ht]; } };
}
export const COL = ['#ff7b67', '#35cdbd'];
