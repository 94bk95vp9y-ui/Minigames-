import { h } from '../../ui/kit.js';
import { s } from '../../ui/dom.js';
const X = (n) => 8 + n * 21; // Punkte im 121er-Raster
export default function mount(root, api) {
  let v = null, aim = null;
  const boxes = Array.from({ length: 25 }, (_, i) => s('rect', { x: X(i % 5) + 1.5, y: X(Math.floor(i / 5)) + 1.5, width: 18, height: 18, rx: 4, class: 'kb-box' }));
  const edge = (d, i) => { const w = d === 'h' ? 5 : 6, r = Math.floor(i / w), c = i % w; return { x1: X(c), y1: X(r), x2: X(c + (d === 'h')), y2: X(r + (d === 'v')) }; };
  const lines = { h: [], v: [] };
  for (const d of ['h', 'v']) for (let i = 0; i < 30; i++) lines[d].push(s('line', { ...edge(d, i), class: 'kb-line' }));
  const dots = Array.from({ length: 36 }, (_, i) => s('circle', { cx: X(i % 6), cy: X(Math.floor(i / 6)), r: 2.6, class: 'kb-dot' }));
  const svg = s('svg', { viewBox: '0 0 121 121', class: 'fit kb', role: 'img', 'aria-label': 'Käsekästchen-Feld' }, ...boxes, ...lines.h, ...lines.v, ...dots);
  root.append(h('div.fitbox', svg));
  const mark = (e) => { if (aim) lines[aim.d][aim.i].classList.remove('aim', 'p0', 'p1'); aim = e; if (e) lines[e.d][e.i].classList.add('aim', 'p' + api.me); };
  const nearest = (ev) => {
    const b = svg.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * 121, y = (ev.clientY - b.top) / b.height * 121;
    let best = null, min = 13;
    for (const d of ['h', 'v']) for (let i = 0; i < 30; i++) {
      if (v[d][i] !== -1) continue;
      const e = edge(d, i), px = Math.max(e.x1, Math.min(e.x2, x)), py = Math.max(e.y1, Math.min(e.y2, y));
      const dist = Math.hypot(px - x, py - y);
      if (dist < min) { min = dist; best = { d, i }; }
    }
    return best;
  };
  svg.addEventListener('pointerdown', (e) => { if (v?.turn !== api.me) return; svg.setPointerCapture(e.pointerId); mark(nearest(e)); });
  svg.addEventListener('pointermove', (e) => { if (aim || svg.hasPointerCapture(e.pointerId)) mark(nearest(e)); });
  svg.addEventListener('pointerup', (e) => { const a = nearest(e); if (aim && a) api.act(a); mark(null); });
  svg.addEventListener('pointercancel', () => mark(null));
  return {
    update(n, prev) {
      v = n;
      for (const d of ['h', 'v']) n[d].forEach((p, i) => lines[d][i].setAttribute('class', `kb-line${p < 0 ? '' : ' set p' + p}${n.last?.d === d && n.last.i === i ? ' last' : ''}`));
      n.box.forEach((p, i) => boxes[i].setAttribute('class', `kb-box${p < 0 ? '' : ' set p' + p}`));
      if (prev && prev.last !== n.last && JSON.stringify(prev.last) !== JSON.stringify(n.last)) api.play(n.points[0] + n.points[1] > prev.points[0] + prev.points[1] ? 'good' : 'tap');
    },
  };
}
