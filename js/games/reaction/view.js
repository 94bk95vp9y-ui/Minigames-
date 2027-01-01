import { h, fill, nextButton, pc } from '../../ui/kit.js';
import { seeded } from '../util.js';
const INFO = {
  ampel: ['Ampel', 'Warte auf Grün, dann sofort tippen. Zu früh verliert!'], ziele: ['Zielscheiben', 'Triff zehn Ziele so schnell du kannst.'],
  folge: ['Der Reihe nach', 'Tippe die Zahlen von 1 bis 12 in der richtigen Reihenfolge.'], farbe: ['Farbchaos', 'Passt das Wort zu seiner Farbe? Sechsmal entscheiden, ein Fehler kostet 2 Sekunden.'],
  zaehlen: ['Zählmeister', 'Wie viele Punkte siehst du? Ein Fehler kostet 3 Sekunden.'], stopp: ['Innere Uhr', 'Stoppe möglichst genau bei 5,00 Sekunden. Die Anzeige verschwindet!'],
  rechnen: ['Kopfrechnen', 'Fünf Aufgaben. Ein Fehler kostet 2 Sekunden.'],
  merken: ['Leuchtfolge', 'Merk dir die Reihenfolge der Lichter und tippe sie nach. Es werden immer mehr!'], anders: ['Finde den Anderen', 'Ein Feld hat eine etwas andere Farbe. Fünf Runden, ein Fehler kostet 2 Sekunden.'],
  tippen: ['Tipp-Sturm', 'Tippe so schnell du kannst auf 30.'], pfeile: ['Pfeilgewitter', 'Gelber Pfeil: Tippe seine Richtung. Rosa Pfeil: genau andersherum! Fehler: 1,5 Sekunden.'],
  halten: ['Volltanken', 'Halte gedrückt und lass genau bei der Markierung los.'], groesser: ['Größer!', 'Tippe immer auf die größere Seite. Acht Runden, ein Fehler kostet 2 Sekunden.'], maulwurf: ['Maulwurf', 'Triff zwölf Maulwürfe. Der Igel tut weh: 2 Sekunden!'],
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
    const N = ['Rot', 'Grün', 'Gelb', 'Blau'], C = ['#ff4b33', '#00c27a', '#ffc81e', '#4f86ff'], int = ints(r), t0 = now(); let n = 0, pen = 0;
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
  merken(box, r, done, api) {
    const int = ints(r), seq = Array.from({ length: 7 }, () => int(0, 3)), timers = []; let len = 3, pos = 0, open = false, t0 = 0, used = 0, dead = false;
    const pads = [0, 1, 2, 3].map((k) => { const b = h('button', { class: 'pad k' + k, 'aria-label': `Feld ${k + 1}` }); b.addEventListener('pointerdown', () => { if (!open || dead) return; flash(k); if (seq[pos] !== k) { dead = true; oops(box, api); done((7 - len) * 20000 + 60000 + used, `${len - 1} geschafft`); return; } if (++pos === len) { used += now() - t0; open = false; if (len === 7) done(used); else { len++; timers.push(setTimeout(show, 600)); } } }); return b; });
    const flash = (k) => { pads[k].classList.add('lit'); api.play(['tap', 'drop', 'tick', 'putt'][k]); timers.push(setTimeout(() => pads[k].classList.remove('lit'), 230)); }, num = h('span.count');
    const show = () => { pos = 0; num.textContent = `${len} Lichter`; for (let i = 0; i < len; i++) timers.push(setTimeout(() => flash(seq[i]), 300 + i * 420)); timers.push(setTimeout(() => { open = true; t0 = now(); num.textContent = 'Jetzt du!'; }, 300 + len * 420)); };
    fill(box, num, h('div.pads', pads)); show(); return () => timers.forEach(clearTimeout);
  },
  anders(box, r, done, api) {
    const int = ints(r), t0 = now(); let n = 0, pen = 0;
    const next = () => { if (n === 5) { done(now() - t0 + pen); return; } const size = 3 + Math.min(3, n), odd = int(0, size * size - 1), hue = int(0, 359), d = 17 - n * 2.4; fill(box, h('span.count', `${n + 1}/5`), h('div.odds', { style: { '--n': size } }, Array.from({ length: size * size }, (_, i) => { const b = h('button', { class: i === odd ? 'odd' : '', 'aria-label': `Feld ${i + 1}`, style: { background: `hsl(${hue} 65% ${i === odd ? 52 + d : 52}%)` } }); b.addEventListener('pointerdown', () => { if (i === odd) { api.play('tap'); n++; next(); } else { pen += 2000; oops(box, api); } }); return b; }))); };
    next();
  },
  tippen(box, r, done, api) { let n = 0, t0 = 0; const b = h('button.lamp.go', '30'); b.addEventListener('pointerdown', () => { if (!n) t0 = now(); n++; b.textContent = 30 - n; b.style.scale = 1 + n / 90; if (n % 5 === 0) api.play('tap'); if (n === 30) done(now() - t0); }); fill(box, h('div.clock', 'Los!'), b); },
  pfeile(box, r, done, api) {
    const int = ints(r), t0 = now(), A = ['↑', '→', '↓', '←']; let n = 0, pen = 0;
    const next = () => { if (n === 8) { done(now() - t0 + pen); return; } const d = int(0, 3), flip = r() < 0.4, want = flip ? (d + 2) % 4 : d; const key = (k) => { const b = h('button.akey', { class: 'a' + k, 'data-ok': k === want ? 1 : 0, 'aria-label': ['hoch', 'rechts', 'runter', 'links'][k] }, A[k]); b.addEventListener('pointerdown', () => { if (k !== want) { pen += 1500; oops(box, api); return; } api.play('tap'); n++; next(); }); return b; }; fill(box, h('span.count', `${n + 1}/8`), h('div.arrow', { class: flip ? 'flip' : '' }, A[d]), h('div.cross', [0, 1, 2, 3].map(key))); };
    next();
  },
  halten(box, r, done, api) {
    const goal = 45 + r() * 45, speed = 26 + r() * 16; let t0 = 0, id = 0; const f = h('i'), tank = h('div.tankbar', f, h('u', { style: { bottom: `${goal}%` } })), b = h('button.lamp.go', 'Halten'), val = () => (now() - t0) / 1000 * speed, run = () => { f.style.height = `${Math.min(100, val())}%`; if (val() > 101) { end(); return; } id = requestAnimationFrame(run); };
    const end = () => { if (!t0) return; cancelAnimationFrame(id); const d = Math.abs(val() - goal); t0 = 0; done(d * 1000); }; b.addEventListener('pointerdown', (e) => { if (t0) return; b.setPointerCapture(e.pointerId); t0 = now(); b.textContent = '…'; run(); }); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); fill(box, h('div.fuel', tank, b)); return () => { t0 = 0; cancelAnimationFrame(id); };
  },
  groesser(box, r, done, api) {
    const int = ints(r), t0 = now(); let n = 0, pen = 0;
    const term = () => { const k = int(0, 2); if (k === 0) { const a = int(3, 9), b = int(3, 9); return [`${a} · ${b}`, a * b]; } if (k === 1) { const a = int(11, 60), b = int(3, 19); return [`${a} + ${b}`, a + b]; } const a = int(30, 90), b = int(3, 25); return [`${a} − ${b}`, a - b]; };
    const next = () => { if (n === 8) { done(now() - t0 + pen); return; } let a, b; do { a = term(); b = term(); } while (a[1] === b[1] || Math.abs(a[1] - b[1]) > 18); fill(box, h('span.count', `${n + 1}/8`), h('div.bigger', [[a, b], [b, a]].map(([x, y]) => { const e = h('button', { 'data-ok': x[1] > y[1] ? 1 : 0 }, x[0]); e.addEventListener('pointerdown', () => { if (x[1] > y[1]) api.play('tap'); else { pen += 2000; oops(box, api); } n++; next(); }); return e; }))); };
    next();
  },
  maulwurf(box, r, done, api) {
    const int = ints(r), t0 = now(); let n = 0, pen = 0, cur = -1, bad = -1; const num = h('span.count', '0/12');
    const holes = Array.from({ length: 9 }, (_, i) => { const b = h('button.hole', { 'aria-label': `Loch ${i + 1}` }, h('i')); b.addEventListener('pointerdown', () => { if (i === cur) { n++; num.textContent = `${n}/12`; api.play('drop'); api.buzz(12); if (n === 12) { cur = -1; done(now() - t0 + pen); } else next(); } else if (i === bad) { pen += 2000; oops(box, api); next(); } }); return b; });
    const next = () => { let k; do k = int(0, 8); while (k === cur); cur = k; bad = r() < 0.4 ? (k + int(1, 8)) % 9 : -1; holes.forEach((b, i) => { b.className = `hole${i === cur ? ' up' : i === bad ? ' up bad' : ''}`; b.firstChild.textContent = i === bad ? '🦔' : '🐹'; }); };
    fill(box, num, h('div.holes', holes)); next();
  },
};
const fmt = (r, k) => r.fail || (k === 'halten' ? `${(r.v / 1000).toFixed(1).replace('.', ',')} % daneben` : '') || (k === 'stopp' ? `${(r.v / 1000).toFixed(2).replace('.', ',')} s daneben` : r.v < 2000 ? `${r.v} ms` : `${(r.v / 1000).toFixed(2).replace('.', ',')} s`);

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
      const head = `Aufgabe ${v.i + 1} von ${v.total}${v.final ? ' · zählt doppelt!' : ''}`;
      if (k !== key) {
        key = k;
        if (v.phase !== 'play') clear();
        if (v.phase === 'ready') fill(root, h('div.qbox', h('span.pill', head), h('h2.bigq', name), h('p.lead', text)), nextButton(api, v.ok, { t: 'ok', n: v.i }, 'Bereit'));
        else if (v.phase === 'play') { if (v.done[me]) fill(root, h('p.hint', `Warte auf ${api.names[o]} …`)); else play(v); } else {
          const side = (p, r) => h('div', { class: pc(p) + (v.won === p ? ' best' : '') }, h('div.who', p === me ? 'Du' : api.names[p]), h('div.bigres', fmt(r, v.k)));
          fill(root, h('div.qbox', h('span.pill', name), h('h2.bigq', v.won < 0 ? 'Genau gleich!' : v.won === me ? (v.final ? 'Zwei Punkte für dich!' : 'Punkt für dich!') : `Punkt für ${api.names[o]}!`)), h('div.duel', side(me, v.mine), side(o, v.theirs)), nextButton(api, v.ok, { t: 'ok', n: v.i }));
          if (prev?.phase === 'play') { if (v.won === me) api.hit(root.querySelector('.bigres'), { lv: v.final ? 3 : 2 }); else api.play('bad'); }
        }
      }
      return v.phase === 'play' ? name : head;
    },
  };
}
