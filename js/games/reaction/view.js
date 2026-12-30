import { h, fill, nextButton, pc } from '../../ui/kit.js';
import { seeded } from '../util.js';
import { TASKS } from './rules.js';
const INFO = {
  ampel: ['Ampel', 'Warte auf Türkis, dann sofort tippen. Zu früh verliert!'], ziele: ['Zielscheiben', 'Triff zehn Ziele so schnell du kannst.'],
  folge: ['Der Reihe nach', 'Tippe die Zahlen von 1 bis 12 in der richtigen Reihenfolge.'], farbe: ['Farbchaos', 'Passt das Wort zu seiner Farbe? Sechsmal entscheiden, ein Fehler kostet 2 Sekunden.'],
  zaehlen: ['Zählmeister', 'Wie viele Punkte siehst du? Ein Fehler kostet 3 Sekunden.'], stopp: ['Innere Uhr', 'Stoppe möglichst genau bei 5,00 Sekunden. Die Anzeige verschwindet!'],
  rechnen: ['Kopfrechnen', 'Fünf Aufgaben. Ein Fehler kostet 2 Sekunden.'],
};
const now = () => performance.now();
const ints = (r) => (a, b) => a + Math.floor(r() * (b - a + 1));
const mix = (r, a) => a.map((x) => [r(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
// Fehlerstrafe sichtbar machen
const oops = (box, api) => { api.play('bad'); api.buzz(60); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); };

const RUN = {
  ampel(box, r, done) {
    let at = 0;
    const el = h('button.lamp', 'Warten …'), id = setTimeout(() => { el.classList.add('go'); el.textContent = 'JETZT!'; requestAnimationFrame(() => { at = now(); }); }, 1800 + r() * 3200);
    el.addEventListener('pointerdown', () => { if (at) done(now() - at); else { clearTimeout(id); done(1e5, 'Zu früh!'); } }, { once: true });
    fill(box, el);
    return () => clearTimeout(id);
  },
  ziele(box, r, done, api) {
    const t0 = now(); let n = 0;
    const next = () => {
      if (n === 10) { done(now() - t0); return; }
      const t = h('button.target', { style: { left: `${10 + r() * 80}%`, top: `${10 + r() * 80}%` }, 'aria-label': 'Ziel' });
      t.addEventListener('pointerdown', () => { n++; api.play('tap'); next(); }, { once: true });
      fill(box, h('span.count', `${n}/10`), t);
    };
    next();
  },
  folge(box, r, done, api) {
    const t0 = now(); let n = 1;
    fill(box, h('div.nums', mix(r, Array.from({ length: 12 }, (_, i) => i + 1)).map((x) => { const b = h('button', x); b.addEventListener('pointerdown', () => { if (x !== n) { if (x > n) oops(box, api); return; } b.classList.add('off'); api.play('tap'); if (n++ === 12) done(now() - t0); }); return b; })));
  },
  farbe(box, r, done, api) {
    const N = ['Rot', 'Grün', 'Gelb', 'Blau'], C = ['#ff5a5a', '#4fd07a', '#ffd23f', '#4fa8ff'], int = ints(r), t0 = now(); let n = 0, pen = 0;
    const next = () => {
      if (n === 6) { done(now() - t0 + pen); return; }
      const w = int(0, 3), same = r() < 0.5, c = same ? w : (w + int(1, 3)) % 4;
      const ans = (a) => () => { if (a !== same) { pen += 2000; oops(box, api); } else api.play('tap'); n++; next(); };
      fill(box, h('span.count', `${n + 1}/6`), h('div.stroop', { style: { color: C[c] } }, N[w]), h('div.two', h('button.btn', { onclick: ans(false) }, 'Passt nicht'), h('button.btn.main', { onclick: ans(true) }, 'Passt')));
    };
    next();
  },
  zaehlen(box, r, done, api) {
    const int = ints(r), n = int(11, 19), dots = [], t0 = now(); let pen = 0;
    for (let k = 0; dots.length < n && k < 4000; k++) { const p = [6 + r() * 88, 8 + r() * 84]; if (dots.every((d) => Math.hypot(d[0] - p[0], d[1] - p[1]) > 13)) dots.push(p); }
    const first = n - int(0, 3);
    fill(box, h('div.dots-field', dots.map((d) => h('i', { style: { left: `${d[0]}%`, top: `${d[1]}%` } }))), h('div.four', [0, 1, 2, 3].map((k) => h('button.btn', { onclick: (e) => { if (first + k === dots.length) done(now() - t0 + pen); else { pen += 3000; e.currentTarget.disabled = true; oops(box, api); } } }, first + k))));
  },
  stopp(box, r, done) {
    const t0 = now(), num = h('div.clock', '0,00');
    const id = setInterval(() => { const s = (now() - t0) / 1000; num.textContent = s < 2 ? s.toFixed(2).replace('.', ',') : '?'; }, 40);
    const b = h('button.lamp.go', 'Stopp'); b.addEventListener('pointerdown', () => { clearInterval(id); const d = now() - t0; done(Math.abs(d - 5000), null); }, { once: true });
    fill(box, num, b);
    return () => clearInterval(id);
  },
  rechnen(box, r, done, api) {
    const int = ints(r), t0 = now(); let n = 0, pen = 0;
    const next = () => {
      if (n === 5) { done(now() - t0 + pen); return; }
      const mul = r() < 0.4, a = mul ? int(3, 9) : int(12, 58), b = mul ? int(3, 9) : int(6, 29), minus = !mul && r() < 0.5;
      const res = mul ? a * b : minus ? a - b : a + b, opts = mix(r, [res, res + int(1, 3), res - int(1, 3), res + 10]);
      fill(box, h('span.count', `${n + 1}/5`), h('div.stroop', `${a} ${mul ? '·' : minus ? '−' : '+'} ${b}`), h('div.four', opts.map((x) => h('button.btn', { onclick: (e) => { if (x === res) { api.play('tap'); n++; next(); } else { pen += 2000; e.currentTarget.disabled = true; oops(box, api); } } }, x))));
    };
    next();
  },
};
const fmt = (r, k) => r.fail || (k === 'stopp' ? `${(r.v / 1000).toFixed(2).replace('.', ',')} s daneben` : r.v < 2000 ? `${r.v} ms` : `${(r.v / 1000).toFixed(2).replace('.', ',')} s`);

export default function mount(root, api) {
  const me = api.me, o = 1 - me;
  let stop = null, key = '', timers = [];
  const clear = () => { stop?.(); stop = null; timers.forEach(clearTimeout); timers = []; };
  function play(v) {
    const box = h('div.arena'); fill(root, box);
    [3, 2, 1].forEach((n, i) => timers.push(setTimeout(() => { fill(box, h('div.big321', n)); api.play('tick'); }, i * 650)));
    timers.push(setTimeout(() => {
      let over = false;
      stop = RUN[v.k](box, seeded(v.seed), (val, fail) => {
        if (over) return; over = true;
        api.act({ t: 'done', n: v.i, v: Math.round(val), fail });
        api.play(fail ? 'bad' : 'good');
        fill(box, h('div.donebox', h('div.bigres', fmt({ v: Math.round(val), fail }, v.k)), h('p.hint', `Warte auf ${api.names[o]} …`)));
      }, api);
    }, 1950));
  }
  return {
    destroy: clear,
    update(v, prev) {
      const [name, text] = INFO[v.k], k = v.i + v.phase + (v.phase === 'play' ? '' : v.ok);
      const head = `Aufgabe ${v.i + 1} von ${TASKS.length}`;
      if (k !== key) {
        key = k;
        if (v.phase !== 'play') clear();
        if (v.phase === 'ready') fill(root, h('div.qbox', h('span.pill', head), h('h2.bigq', name), h('p.lead', text)), nextButton(api, v.ok, { t: 'ok', n: v.i }, 'Bereit'));
        else if (v.phase === 'play') { if (v.done[me]) fill(root, h('p.hint', `Warte auf ${api.names[o]} …`)); else play(v); } else {
          const side = (p, r) => h('div', { class: pc(p) + (v.won === p ? ' best' : '') }, h('div.who', p === me ? 'Du' : api.names[p]), h('div.bigres', fmt(r, v.k)));
          fill(root, h('div.qbox', h('span.pill', name), h('h2.bigq', v.won < 0 ? 'Genau gleich!' : v.won === me ? 'Punkt für dich!' : `Punkt für ${api.names[o]}!`)), h('div.duel', side(me, v.mine), side(o, v.theirs)), nextButton(api, v.ok, { t: 'ok', n: v.i }));
          if (prev?.phase === 'play') api.play(v.won === me ? 'good' : 'bad');
        }
      }
      return v.phase === 'play' ? name : head;
    },
  };
}
