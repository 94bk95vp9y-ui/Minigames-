// Zeitreise: oben das Ereignis, darunter die eigene Reihe. Antippen schiebt die Karte an die Stelle, der Knopf legt sie ab.
import { h, fill, timer } from '../../ui/kit.js';
import { strip, goOn, judge, thinks } from '../party.js';
import { TIME, SHOW } from './rules.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, TIME), duel = strip(api), top = h('div.ztop'), line = h('div.ztline'), box = h('div.ztbox.scroll', line), foot = h('div.foot'); root.append(t.el, top, box, duel.el, foot);
  let v = null, key = '', at = -1, sent = false, was = -1;
  const row = ([y, e, q], i, cls = '') => h('button.ztrow', { class: cls, disabled: v.phase === 'show' || sent, onclick: (ev) => { const b = ev.currentTarget.getBoundingClientRect(); put(ev.clientY && ev.detail ? (ev.clientY < b.top + b.height / 2 ? i : i + 1) : i + 1); } }, h('b', y), h('i', e), h('span', q));
  function put(i) { if (v.phase !== 'play' || sent || api.paused()) return; if (i === at) return; at = i; api.play('tock'); api.buzz(10); paint(); button(); }
  // Solange nichts gewählt ist, zeigen die Lücken, wohin man tippen kann.
  function paint(mark) {
    const sh = v.phase === 'show', rows = v.line.map((c, i) => row(c, i, sh && mark === i ? 'hit' : '')); const ghost = (cls, y) => h('div.ztrow.ghost', { class: cls }, h('b', y ?? '?'), h('i', v.e), h('span', v.q));
    if (!sh && at >= 0) rows.splice(at, 0, ghost('')); if (sh && mark < 0) { const k = v.line.findIndex((c) => c[0] >= v.year), i = k < 0 ? v.line.length : k; rows.splice(i, 0, ghost('bad', v.year)); }
    const gap = (i) => h('button.ztgap', { 'aria-label': i === 0 ? 'Ganz am Anfang' : `Nach ${v.line[i - 1][0]}`, onclick: () => put(i) }, h('i')); fill(line, h('small.ztend', 'früher'), sh || at >= 0 ? rows : rows.flatMap((r, i) => (i === 0 ? [gap(0), r, gap(1)] : [r, gap(i + 1)])), h('small.ztend', 'später'));
    line.classList.toggle('few', v.line.length < 5); line.querySelector('.ghost, .hit')?.scrollIntoView({ block: 'nearest' });
  }
  function button() {
    if (v.phase === 'show') { fill(foot, goOn(api, v.ok, { t: 'next', n: v.n }, SHOW)); return; }
    fill(foot, h('button.btn.main', { disabled: at < 0 || sent, onclick: send }, sent ? `Warte auf ${them} …` : at < 0 ? 'Tippe auf die Stelle' : 'Hier ablegen'));
  }
  function send() { if (sent || at < 0 || v.phase !== 'play') return; sent = true; api.act({ t: 'put', n: v.n, v: at }); api.play('turn'); api.buzz(15); button(); strips(); for (const b of line.querySelectorAll('button')) b.disabled = true; }
  const strips = () => { const sh = v.phase === 'show'; for (const p of [0, 1]) { const done = p === me ? sent : v.done[p]; duel.set(p, sh ? (v.hit[p] ? 'win' : 'miss') : done ? 'done' : 'wait', sh ? (v.hit[p] ? '+1' : '✗') : done ? (p === me ? 'hast gelegt' : 'hat gelegt') : thinks(api, p)); } };
  const clock = setInterval(() => { if (v?.phase === 'play' && !sent && at >= 0 && api.left() > 0 && api.left() < 450) send(); }, 120); // was schon liegt, zählt auch, wenn die Zeit abläuft
  return {
    destroy() { t.stop(); clearInterval(clock); },
    update(n, prev) {
      const fresh = key !== n.n + n.phase, sh = n.phase === 'show'; v = n; key = n.n + n.phase;
      if (fresh) {
        if (!sh) { sent = n.put !== null; at = n.put ?? -1; judge(root, ''); } else was = n.put; fill(top, h('b', n.e), h('div', h('small', n.topic), h('h2', n.q)), h('strong', { class: sh ? 'on' : '' }, sh ? n.year : '?'));
        if (!sh && prev) { api.play('flip'); top.animate?.([{ transform: 'translateY(-40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' }); }
        paint(sh ? (n.hit[me] ? was : -1) : undefined); t.el.style.opacity = sh ? 0 : 1;
        if (sh) { const ok = n.hit[me], el = line.querySelector('.hit, .ghost'); judge(root, ok ? 'good' : 'bad'); if (prev) { if (ok) api.hit(el, { lv: n.run[me] > 5 ? 4 : n.run[me] > 2 ? 3 : 2, k: n.run[me], text: n.run[me] > 2 ? `${n.run[me]}er-Serie!` : String(n.year) }); else { api.play('bad'); api.buzz(60); api.shake(el, 2); } } }
      }
      strips(); button(); const [a, b] = [n.lines[me], n.lines[o]];
      if (!sh) return n.goal - a === 1 || (a >= n.goal && a === b) ? 'Noch eine Karte!' : n.goal - b === 1 ? `${them} fehlt nur noch eine!` : n.done[o] && !sent ? `${them} hat gelegt` : 'Davor oder danach?';
      return n.hit[me] ? (n.hit[o] ? 'Passt bei beiden!' : 'Passt!') : n.put === null ? 'Zu spät!' : n.hit[o] ? 'Leider daneben!' : 'Beide daneben!';
    },
  };
}
