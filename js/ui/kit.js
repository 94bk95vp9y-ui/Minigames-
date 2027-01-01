// Bausteine, die mehrere Spiele nutzen.
import { h, fill, pc } from './dom.js';
import { play } from './sound.js';

// Zeitbalken. Läuft am Handy weich, maßgeblich ist die Uhr des Erstellers.
export function timer(api, total) {
  const bar = h('i'), num = h('b'), el = h('div.timer', h('div.track', bar), num);
  let last = 0;
  const id = setInterval(() => {
    const left = api.left(), sec = Math.ceil(Math.min(left, total) / 1000);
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
    h('p.hint', !mine && ok[1 - api.me] ? `${api.names[1 - api.me]} ist bereit` : '\u00a0'));
}
// Eigene Tastatur für Textfelder: Sie steht fest auf der Seite, darum verschiebt sich beim Tippen nichts.
// Die Felder bekommen inputMode "none", damit die Tastatur des Handys zu bleibt. Echte Tastaturen gehen weiter.
export function softKeys({ done, label = 'Weiter' }) {
  let cur = null, rep = 0;
  const put = (k) => {
    if (!cur || cur.disabled) return;
    const v = cur.value, on = document.activeElement === cur, a = on ? cur.selectionStart : v.length, b = on ? cur.selectionEnd : v.length;
    if (k === '⌫') { if (!b) return; cur.setRangeText('', a === b ? a - 1 : a, b, 'end'); } else { const c = !a || /[\s-]/.test(v[a - 1]) ? k : k.toLowerCase(); if (v.length - (b - a) + c.length > cur.maxLength) return; cur.setRangeText(c, a, b, 'end'); }
    play('tap'); cur.dispatchEvent(new Event('input', { bubbles: true })); cur.scrollLeft = 1e4;
  };
  const stop = () => clearInterval(rep);
  const key = (k, cls, text, go = () => put(k)) => h('button', { class: cls, tabIndex: -1, 'aria-label': text || k, onpointerdown: (e) => { e.preventDefault(); stop(); go(); if (k === '⌫') { let n = 0; rep = setInterval(() => { if (++n > 5) put(k); }, 75); } }, onpointerup: stop, onpointercancel: stop, onpointerleave: stop, onmousedown: (e) => e.preventDefault() }, k === ' ' ? text : k);
  const ok = key(label, 'enter ok', label, () => done?.(cur)), el = h('div.keys.soft', { role: 'group', 'aria-label': 'Tastatur' }, ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ'].map((r) => h('div', [...r].map((k) => key(k)))), h('div', key('ß'), [...'YXCVBNM'].map((k) => key(k)), key('⌫', 'wide', 'Löschen')), h('div', key('-'), key(' ', 'space', 'Leertaste'), key('’'), ok));
  const use = (i) => { if (cur !== i) { cur?.classList.remove('act'); cur = i; i?.classList.add('act'); } };
  return { el, use, get cur() { return cur; }, focus(i) { use(i); i.focus({ preventScroll: true }); }, field: (i) => { i.inputMode = 'none'; i.addEventListener('focus', () => use(i)); return i; }, stop };
}
export const tag = (api, p) => h('span.tag', { class: pc(p) }, p === api.me ? 'Du' : api.names[p]);
export { h, fill, pc };

// Zeichenfläche in Weltkoordinaten (w x h), scharf auf jedem Display. draw(g) malt neu.
const stages = new Set();
export const wakeStages = (ms) => stages.forEach((s) => s.wake(ms)); // neuer Spielstand oder Live-Daten: kurz wieder malen
document.fonts?.addEventListener?.('loadingdone', () => wakeStages());
export function stage2d(w, ht, draw) {
  const el = h('canvas.fit.canvas', { style: { '--ar': `${w}/${ht}` } }), g = el.getContext('2d');
  let id = 0, dead = false, until = 0, odd = false, busy = null; const layers = {};
  const size = () => { const k = Math.min(window.devicePixelRatio || 1, 2.5), cw = Math.round(el.clientWidth * k), ch = Math.round(el.clientHeight * k); if (cw && ch && (el.width !== cw || el.height !== ch)) { el.width = cw; el.height = ch; } };
  const paint = () => { if (dead || !el.width) return; g.setTransform(el.width / w, 0, 0, el.height / ht, 0, 0); g.clearRect(0, 0, w, ht); draw(g); };
  const ro = new ResizeObserver(() => { size(); paint(); }); ro.observe(el);
  const wake = (ms = 400) => { until = Math.max(until, performance.now() + ms); };
  // loop(f): f sagt je Bild, ob sich etwas bewegt: true malt jedes Bild, 'slow' jedes zweite, false gar nicht. Schont Akku und Handy.
  const loop = (f) => { if (typeof f === 'function') busy = f; if (dead) return; const b = !busy || performance.now() < until || busy(); odd = !odd; if (b === 'slow' ? odd : b) paint(); id = requestAnimationFrame(loop); };
  // Was sich nicht bewegt, wird einmal gemalt und danach nur noch kopiert. Neu gemalt wird, wenn sich key ändert.
  const layer = (name, key, f) => {
    const l = layers[name] ||= { c: document.createElement('canvas') }, full = `${el.width}x${el.height}/${key}`;
    if (l.key !== full) { l.key = full; l.c.width = el.width; l.c.height = el.height; const q = l.c.getContext('2d'); q.setTransform(el.width / w, 0, 0, el.height / ht, 0, 0); f(q); }
    g.drawImage(l.c, 0, 0, w, ht);
  };
  const stage = { wake }; stages.add(stage); wake(); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) el.addEventListener(t, () => wake());
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  return { el, g, paint, loop, wake, layer, stop() { dead = true; stages.delete(stage); cancelAnimationFrame(id); ro.disconnect(); }, px(x, y) { const b = el.getBoundingClientRect(); return [b.left + x / w * b.width, b.top + y / ht * b.height]; }, at(e) { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * w, (e.clientY - b.top) / b.height * ht]; } };
}
export const COL = ['#f23c22', '#2b55f5'], DARK = ['#b5260f', '#1733ad']; // Rot und Blau: nur für die Spieler
