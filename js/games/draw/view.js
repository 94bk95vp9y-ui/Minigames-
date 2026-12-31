// Die Zeichnung ist eine Liste von Schritten ("ops"). Die zeichnende Person hat das Original
// und sendet laufend neue Schritte. Fehlt etwas, fordert die andere Seite es nach.
import { h, fill, timer, nextButton, softKeys } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { store } from '../../room/store.js';
const PAPER = '#fff8ee';
const COLORS = ['#2b1d33', '#ff5a4e', '#ff9d2e', '#ffd23f', '#3fb667', '#2f9fe0', '#8a5cf0', '#ff8fc0', '#8a5a3b', '#9aa0a8'];
const SIZES = [10, 24, 56];
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o];
  let fillOn = false, v = null, ops = [], key = '', sent = 0, color = COLORS[0], size = 0, erase = false, active = null, dirty = false;
  const canvas = h('canvas.paper', { width: 900, height: 900 }), g = canvas.getContext('2d');
  const t = timer(api, 90000), word = h('div.mask'), tools = h('div.tools'), under = h('div.under'), tries = h('div.tries');
  root.classList.add('top');
  root.append(t.el, word, h('div.fitbox', h('div.fit.paperbox', canvas, tries)), under);

  // ----- Malen -----
  let pen = null;
  function run(op) {
    if (op[0] === 'b') { pen = { c: op[1], w: op[2], x: null, y: null }; } else if (op[0] === 'p' && pen) {
      g.strokeStyle = g.fillStyle = pen.c; g.lineWidth = pen.w; g.lineCap = g.lineJoin = 'round';
      for (let i = 1; i < op.length; i += 2) {
        const x = op[i], y = op[i + 1];
        g.beginPath();
        if (pen.x === null) { g.arc(x, y, pen.w / 2, 0, 7); g.fill(); } else { g.moveTo(pen.x, pen.y); g.lineTo(x, y); g.stroke(); }
        pen.x = x; pen.y = y;
      }
    } else if (op[0] === 'f') flood(op[1], op[2], op[3]); else if (op[0] === 'u' || op[0] === 'c') redraw();
  }
  // Fläche füllen. Ränder von Strichen sind weich, darum zählt nur eine ähnliche Farbe als Fläche.
  function flood(c, x, y) {
    const W = 900, img = g.getImageData(0, 0, W, W), d = new Uint32Array(img.data.buffer), b = img.data, at = y * W + x, [r0, g0, b0] = b.slice(at * 4, at * 4 + 3), n = parseInt(c.slice(1), 16), to = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
    const seen = new Uint8Array(W * W), same = (i) => !seen[i] && Math.abs(b[i * 4] - r0) + Math.abs(b[i * 4 + 1] - g0) + Math.abs(b[i * 4 + 2] - b0) < 90, stack = [at], got = [];
    while (stack.length) { let i = stack.pop(); if (!same(i)) continue; const row = i - i % W; let l = i, r = i; while (l > row && same(l - 1)) l--; while (r < row + W - 1 && same(r + 1)) r++; for (i = l; i <= r; i++) { seen[i] = 1; got.push(i); } for (i = l; i <= r; i++) { if (row > 0 && same(i - W) && (i === l || !same(i - W - 1))) stack.push(i - W); if (row < W * (W - 1) && same(i + W) && (i === l || !same(i + W - 1))) stack.push(i + W); } }
    for (const i of got) { d[i] = to; if (i % W > 0 && !seen[i - 1]) d[i - 1] = to; if (i % W < W - 1 && !seen[i + 1]) d[i + 1] = to; if (i >= W && !seen[i - W]) d[i - W] = to; if (i < W * (W - 1) && !seen[i + W]) d[i + W] = to; }
    g.putImageData(img, 0, 0); pen = null;
  }
  function redraw() {
    // Rückgängig und Leeren erst auflösen, dann den Rest neu malen.
    const strokes = [];
    for (const op of ops) {
      if (op[0] === 'b' || op[0] === 'f') strokes.push([op]); else if (op[0] === 'p') strokes.at(-1)?.push(op);
      else if (op[0] === 'u') strokes.pop(); else if (op[0] === 'c') strokes.length = 0;
    }
    g.fillStyle = PAPER; g.fillRect(0, 0, 900, 900); pen = null;
    strokes.flat().forEach(run);
  }
  const push = (op) => { ops.push(op); run(op); dirty = true; };
  const flush = () => {
    if (v?.phase !== 'draw' || v.drawer !== me) return;
    // Laufende Punkte bündeln
    if (active?.pts.length) { push(['p', ...active.pts]); active.pts = []; }
    if (sent < ops.length) { api.fx({ k: key, f: sent, o: ops.slice(sent) }); sent = ops.length; }
  };
  const beat = setInterval(flush, 90);
  const pulse = setInterval(() => { if (v?.phase === 'draw' && v.drawer === me) { api.fx({ k: key, n: ops.length }); if (dirty) { store.set('draw', { key, ops }); dirty = false; } } }, 1200);

  const pos = (e) => { const b = canvas.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * 900), Math.round((e.clientY - b.top) / b.height * 900)]; };
  const canDraw = () => v?.phase === 'draw' && v.drawer === me;
  canvas.addEventListener('pointerdown', (e) => {
    if (!canDraw() || active) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    if (fillOn) { const [x, y] = pos(e).map((k) => Math.max(0, Math.min(899, k))); push(['f', color, x, y]); flush(); api.play('pot'); return; }
    push(['b', erase ? PAPER : color, erase ? 80 : SIZES[size]]);
    active = { id: e.pointerId, pts: [] };
    const p = pos(e); push(['p', ...p]); active.last = p;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.id) return;
    for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const p = pos(x);
      if (Math.hypot(p[0] - active.last[0], p[1] - active.last[1]) < 4) continue;
      active.last = p; active.pts.push(...p);
    }
    if (active.pts.length) { push(['p', ...active.pts]); active.pts = []; }
  });
  const up = (e) => { if (active && e.pointerId === active.id) { active = null; flush(); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  // iOS: Scrollen und Lupe auf der Zeichenfläche verhindern
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  function paintTools() {
    fill(tools, h('div.pal', COLORS.map((c, i) => h('button', { 'aria-label': `Farbe ${i + 1}`, class: !erase && c === color ? 'on' : '', style: { '--c': c }, onclick: () => { color = c; erase = false; paintTools(); } }))),
      h('div.acts', SIZES.map((s, i) => h('button', { 'aria-label': ['Dünn', 'Mittel', 'Dick'][i], class: !erase && !fillOn && size === i ? 'on' : '', onclick: () => { size = i; erase = fillOn = false; paintTools(); } }, h('i', { style: { width: `${7 + i * 7}px`, height: `${7 + i * 7}px` } }))),
        h('button', { 'aria-label': 'Füllen', class: fillOn ? 'on' : '', svg: I.bucket, onclick: () => { fillOn = true; erase = false; paintTools(); } }),
        h('button', { 'aria-label': 'Radierer', class: erase ? 'on' : '', svg: I.eraser, onclick: () => { erase = true; fillOn = false; paintTools(); } }),
        h('button', { 'aria-label': 'Rückgängig', svg: I.undo, onclick: () => { if (canDraw()) { push(['u']); } } }),
        h('button', { 'aria-label': 'Alles löschen', svg: I.trash, onclick: () => { if (canDraw()) { push(['c']); } } })));
  }
  const keys = softKeys({ label: 'OK', done: (i) => i?.form.requestSubmit() });
  const input = keys.field(h('input.field', { placeholder: 'Was ist das?', maxLength: 30, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, enterkeyhint: 'send', 'aria-label': 'Dein Tipp' }));
  const form = h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = input.value.trim(); if (w) { api.act({ t: 'guess', w }); input.value = ''; } } }, input, h('button.btn.main', { type: 'submit' }, 'Raten'));

  const giveup = h('button.btn.quiet', { onclick: () => api.act({ t: 'giveup' }) }, 'Aufgeben');
  let view = '';
  function layout() {
    const mine = v.drawer === me, k = v.i + v.phase + mine;
    t.el.hidden = v.phase === 'show';
    if (v.phase === 'pick') { if (view !== k) fill(under, mine ? h('div.stack.full', v.options.map((x, i) => h('button.btn.pickw', { class: 't' + x.t, onclick: () => { api.play('good'); api.act({ t: 'pick', o: i }); } }, h('span', x.w), h('small', ['Leicht', 'Mittel', 'Knifflig'][x.t]), h('b', ['×1', '×1,5', '×2'][x.t]))), h('form.guess', { onsubmit: (e) => { e.preventDefault(); const w = e.target.querySelector('input').value.trim(); if (w.length > 1) { document.activeElement?.blur?.(); api.act({ t: 'pick', own: w }); } } }, keys.field(h('input.field', { placeholder: 'Eigenes Wort …', maxLength: 24, autocomplete: 'off', spellcheck: false, enterkeyhint: 'go', 'aria-label': 'Eigenes Wort' })), h('button.btn', { type: 'submit' }, 'Nehmen')), keys.el) : h('p.hint', 'Gleich geht es los.')); }
    else if (v.phase === 'show') fill(under, h('p.gain', v.gain ? (v.drawer === me ? `${them} hat es! +${v.share} für dich` : `Erraten! +${v.gain}`) : 'Leider nicht erraten'), nextButton(api, v.ok, { t: 'next' }));
    else if (view !== k) { if (mine) { paintTools(); fill(under, tools); } else { fill(under, form, keys.el); form.append(giveup); keys.use(input); } }
    if (view !== k && v.phase === 'show') document.activeElement?.blur?.();
    if (view !== k && v.phase === 'pick' && mine) keys.use(under.querySelector('input'));
    view = k; root.classList.toggle('picking', v.phase === 'pick' && mine);
  }
  redraw();
  return {
    destroy() { keys.stop(); clearInterval(beat); clearInterval(pulse); t.stop(); },
    fx(d) {
      if (d.k !== key) return;
      if (v.drawer === me) { if (d.need >= 0) for (let i = d.need; i < ops.length; i += 150) api.fx({ k: key, f: i, o: ops.slice(i, Math.min(sent || ops.length, i + 150)) }); return; }
      if (d.o && d.f <= ops.length) { for (const op of d.o.slice(ops.length - d.f)) { ops.push(op); run(op); } } else if ((d.f ?? d.n) > ops.length) api.fx({ k: key, need: ops.length });
    },
    update(n, prev) {
      v = n; t.total(n.phase === 'pick' ? 25000 : n.time);
      const k = 'bild' + n.pic;
      if (k !== key) {
        key = k; active = null; sent = 0; ops = [];
        const saved = store.get('draw');
        if (saved?.key === key && n.drawer === me) { ops = saved.ops; sent = ops.length; }
        redraw();
      }
      const mine = n.drawer === me;
      layout();
      canvas.classList.toggle('mine', mine && n.phase === 'draw');
      fill(word, n.word ? h('b', n.word, n.phase === 'draw' && h('small', ['', ' · ×1,5', ' · ×2'][n.tier])) : n.mask ? [...n.mask.map((c) => h('span', { class: c && !/[a-zäöüß]/i.test(c) ? 'gap' : '' }, c || '')), h('small', n.mask.filter((c) => c === null || /[a-zäöüß]/i.test(c)).length)] : '');
      fill(tries, n.tries.slice(-4).map((x) => h('span', { class: x.hit ? 'hit' : x.near ? 'near' : '' }, x.near ? `${x.text}: fast!` : x.text)));
      if (prev && n.i === prev.i && n.tries.length && JSON.stringify(n.tries.at(-1)) !== JSON.stringify(prev.tries.at(-1))) { const l = n.tries.at(-1); if (l.hit) api.hit(canvas, { p: 1 - n.drawer, lv: 4, text: 'Erraten!' }); else if (l.near) { api.play('good'); api.bump(tries.lastChild, 1.4); } else api.play('tap'); }
      if (prev?.phase === 'pick' && n.phase === 'draw') { api.play('turn'); api.buzz(30); }
      if (prev?.phase === 'draw' && n.phase === 'draw' && !mine && n.mask.filter(Boolean).length > prev.mask.filter(Boolean).length) { api.play('flip'); api.bump(word, 1.1); }
      const r = `Runde ${Math.floor(n.i / 2) + 1} von ${n.total / 2}`;
      return n.phase === 'pick' ? (mine ? 'Such dir ein Wort aus' : `${them} sucht ein Wort aus …`) : n.phase === 'show' ? r : mine ? 'Du zeichnest' : `${them} zeichnet. Rate mit!`;
    },
  };
}
