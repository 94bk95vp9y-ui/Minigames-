// Zeichenfläche mit Farben, Stiften, Füllen, Radierer und Rückgängig.
// Eine Zeichnung ist eine Liste von Schritten: ['b', Farbe, Breite] neuer Strich, ['p', x, y, …] Punkte,
// ['f', Farbe, x, y] füllen, ['u'] rückgängig, ['c'] alles löschen. Koordinaten: 0 bis W und 0 bis H.
import { h, fill } from './dom.js';
import { I } from './icons.js';
import { play } from './sound.js';
import { PAPER, COLORS, SIZES } from '../games/colors.js';
// Löst Rückgängig und Leeren auf und liefert die Striche, die zu sehen sind.
export function strokesOf(ops) {
  const out = [];
  for (const op of ops) {
    if (op[0] === 'b' || op[0] === 'f') out.push([op]); else if (op[0] === 'p') out.at(-1)?.push(op);
    else if (op[0] === 'u') out.pop(); else if (op[0] === 'c') out.length = 0;
  }
  return out;
}
// Malt Schritte auf irgendeine Zeichenfläche. Jeder Schreiber (who) hat einen eigenen Stift.
export function painter(g, W, H) {
  const pens = {};
  function flood(c, x, y) { // Ränder von Strichen sind weich, darum zählt nur eine ähnliche Farbe als Fläche
    const img = g.getImageData(0, 0, W, H), d = new Uint32Array(img.data.buffer), b = img.data, at = y * W + x, [r0, g0, b0] = b.slice(at * 4, at * 4 + 3), n = parseInt(c.slice(1), 16), to = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
    const seen = new Uint8Array(W * H), same = (i) => !seen[i] && Math.abs(b[i * 4] - r0) + Math.abs(b[i * 4 + 1] - g0) + Math.abs(b[i * 4 + 2] - b0) < 90, stack = [at], got = [];
    while (stack.length) { let i = stack.pop(); if (!same(i)) continue; const row = i - i % W; let l = i, r = i; while (l > row && same(l - 1)) l--; while (r < row + W - 1 && same(r + 1)) r++; for (i = l; i <= r; i++) { seen[i] = 1; got.push(i); } for (i = l; i <= r; i++) { if (row > 0 && same(i - W) && (i === l || !same(i - W - 1))) stack.push(i - W); if (row < W * (H - 1) && same(i + W) && (i === l || !same(i + W - 1))) stack.push(i + W); } }
    for (const i of got) { d[i] = to; if (i % W > 0 && !seen[i - 1]) d[i - 1] = to; if (i % W < W - 1 && !seen[i + 1]) d[i + 1] = to; if (i >= W && !seen[i - W]) d[i - W] = to; if (i < W * (H - 1) && !seen[i + W]) d[i + W] = to; }
    g.putImageData(img, 0, 0);
  }
  function run(op, who = 0) {
    const pen = pens[who];
    if (op[0] === 'b') pens[who] = { c: op[1], w: op[2], x: null, y: null };
    else if (op[0] === 'p' && pen) {
      g.strokeStyle = g.fillStyle = pen.c; g.lineWidth = pen.w; g.lineCap = g.lineJoin = 'round';
      if (pen.x === null) { pen.x = op[1]; pen.y = op[2]; g.beginPath(); g.arc(pen.x, pen.y, pen.w / 2, 0, 7); g.fill(); if (op.length === 3) return; }
      g.beginPath(); g.moveTo(pen.x, pen.y); for (let i = 1; i < op.length; i += 2) g.lineTo(pen.x = op[i], pen.y = op[i + 1]); g.stroke();
    } else if (op[0] === 'f') { flood(op[1], Math.max(0, Math.min(W - 1, op[2] | 0)), Math.max(0, Math.min(H - 1, op[3] | 0))); pens[who] = null; }
  }
  return { run, redraw(strokes) { g.fillStyle = PAPER; g.fillRect(0, 0, W, H); strokes.forEach((s) => s.forEach((op) => run(op, 'neu'))); } };
}
// can(): darf gerade gemalt werden?   add(op): neuer eigener Schritt (das Malen selbst übernimmt der Aufrufer über run/redraw)
export function createPad({ W = 900, H = 900, can, add, trash = true }) {
  const canvas = h('canvas.paper', { width: W, height: H }), g = canvas.getContext('2d'), paint = painter(g, W, H), tools = h('div.tools');
  let color = COLORS[0], size = 0, erase = false, fillOn = false, active = null;
  const pos = (e) => { const b = canvas.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * W), Math.round((e.clientY - b.top) / b.height * H)]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (!can() || active) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId); const p = pos(e);
    if (fillOn) { add(['f', color, Math.max(0, Math.min(W - 1, p[0])), Math.max(0, Math.min(H - 1, p[1]))]); play('pot'); return; }
    add(['b', erase ? PAPER : color, erase ? 80 : SIZES[size]]); add(['p', ...p]); active = { id: e.pointerId, last: p };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.id) return;
    const pts = [];
    for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = pos(x); if (Math.hypot(p[0] - active.last[0], p[1] - active.last[1]) < 4) continue; active.last = p; pts.push(...p); }
    if (pts.length) add(['p', ...pts]);
  });
  const up = (e) => { if (active && e.pointerId === active.id) active = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // iOS: kein Scrollen, keine Lupe
  const set = (x) => { ({ color = color, size = size, erase = false, fillOn = false } = x); paintTools(); };
  function paintTools() {
    fill(tools, h('div.pal', COLORS.map((c, i) => h('button', { 'aria-label': `Farbe ${i + 1}`, class: !erase && c === color ? 'on' : '', style: { '--c': c }, onclick: () => set({ color: c, fillOn }) }))),
      h('div.acts', { class: trash ? '' : 'six' }, SIZES.map((s, i) => h('button', { 'aria-label': ['Dünn', 'Mittel', 'Dick'][i], class: !erase && !fillOn && size === i ? 'on' : '', onclick: () => set({ size: i }) }, h('i', { style: { width: `${7 + i * 7}px`, height: `${7 + i * 7}px` } }))),
        h('button', { 'aria-label': 'Füllen', class: fillOn ? 'on' : '', svg: I.bucket, onclick: () => set({ fillOn: true }) }),
        h('button', { 'aria-label': 'Radierer', class: erase ? 'on' : '', svg: I.eraser, onclick: () => set({ erase: true }) }),
        h('button', { 'aria-label': 'Rückgängig', svg: I.undo, onclick: () => { if (can()) add(['u']); } }),
        trash && h('button', { 'aria-label': 'Alles löschen', svg: I.trash, onclick: () => { if (can()) add(['c']); } })));
  }
  paintTools(); paint.redraw([]);
  return { canvas, tools, run: paint.run, redraw: paint.redraw, stop: () => { active = null; } };
}
// Bild auf dem Handy sichern: Teilen-Menü, sonst Herunterladen.
export async function savePicture(canvas, name) {
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png')), file = new File([blob], `${name}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const url = URL.createObjectURL(blob), a = h('a', { href: url, download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 20000);
}
