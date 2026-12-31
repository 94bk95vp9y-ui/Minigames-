import { h } from '../../ui/kit.js';
import { s } from '../../ui/dom.js';
export default function mount(root, api) {
  let v = null, aim = null, S = 5, svg, lines = { h: [], v: [] }, boxes = [], marks = [], K, total;
  const X = (n) => 9 + n * K, edge = (d, i) => { const w = d === 'h' ? S : S + 1, r = Math.floor(i / w), c = i % w; return { x1: X(c), y1: X(r), x2: X(c + (d === 'h')), y2: X(r + (d === 'v')) }; };
  // leicht krumme Striche wie von Hand gezogen
  const hand = (d, i) => { const e = edge(d, i), k = ((i * 37 + (d === 'h' ? 11 : 5)) % 9 - 4) * 0.12; return d === 'h' ? `M${e.x1} ${e.y1}Q${(e.x1 + e.x2) / 2} ${e.y1 + k} ${e.x2} ${e.y2}` : `M${e.x1} ${e.y1}Q${e.x1 + k} ${(e.y1 + e.y2) / 2} ${e.x2} ${e.y2}`; };
  function build(n) {
    S = n; K = 102 / n; total = n * (n + 1);
    boxes = Array.from({ length: n * n }, (_, i) => { const x = X(i % n), y = X(Math.floor(i / n)), q = K * 0.5; let p = ''; for (let t = 0.16; t < 1.95; t += 0.22) { const a = Math.max(0.08, t - 0.92), b = Math.min(0.92, t); p += `M${x + a * K} ${y + b * K}L${x + b * K} ${y + a * K}`; } const g = s('g', { class: 'kb-box' }, s('rect', { x: x + 0.6, y: y + 0.6, width: K - 1.2, height: K - 1.2 }), s('path', { d: p })); marks.push(v.val[i] === 1 ? null : s('text', { x: x + q, y: y + q + K * 0.17, class: `kb-val ${v.val[i] > 0 ? 'gold' : 'trap'}`, 'font-size': K * 0.48 }, v.val[i] > 0 ? '★' : '✖')); return g; });
    for (const d of ['h', 'v']) for (let i = 0; i < total; i++) lines[d].push(s('path', { d: hand(d, i), class: 'kb-line' }));
    const dots = Array.from({ length: (n + 1) ** 2 }, (_, i) => s('circle', { cx: X(i % (n + 1)), cy: X(Math.floor(i / (n + 1))), r: Math.max(1.2, K * 0.1), class: 'kb-dot' }));
    svg = s('svg', { viewBox: '0 0 120 120', class: 'fit paperpad', role: 'img', 'aria-label': 'Käsekästchen-Feld' }, ...boxes, ...marks.filter(Boolean), ...lines.h, ...lines.v, ...dots);
    root.append(h('div.fitbox', svg));
    svg.addEventListener('pointerdown', (e) => { if (v?.turn !== api.me) return; svg.setPointerCapture(e.pointerId); mark(nearest(e)); });
    svg.addEventListener('pointermove', (e) => { if (v?.turn === api.me && (aim || svg.hasPointerCapture(e.pointerId))) mark(nearest(e)); });
    svg.addEventListener('pointerup', (e) => { const a = nearest(e); if (aim && a) api.act(a); mark(null); });
    svg.addEventListener('pointercancel', () => mark(null));
  }
  const mark = (e) => { if (aim) lines[aim.d][aim.i].classList.remove('aim', 'p0', 'p1'); aim = e; if (e) lines[e.d][e.i].classList.add('aim', 'p' + api.me); };
  const nearest = (ev) => {
    const b = svg.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * 120, y = (ev.clientY - b.top) / b.height * 120; let best = null, min = K * 0.66;
    for (const d of ['h', 'v']) for (let i = 0; i < total; i++) { if (v[d][i] !== -1) continue; const e = edge(d, i), dist = Math.hypot(Math.max(e.x1, Math.min(e.x2, x)) - x, Math.max(e.y1, Math.min(e.y2, y)) - y); if (dist < min) { min = dist; best = { d, i }; } }
    return best;
  };
  return {
    update(n, prev) {
      v = n; if (!svg) build(n.size); const fresh = prev && JSON.stringify(prev.last) !== JSON.stringify(n.last);
      for (const d of ['h', 'v']) n[d].forEach((p, i) => lines[d][i].setAttribute('class', `kb-line${p < 0 ? '' : ' set p' + p}${n.last?.d === d && n.last.i === i ? ' last' : ''}`));
      n.box.forEach((p, i) => boxes[i].setAttribute('class', `kb-box${p < 0 ? '' : ' set p' + p}`));
      if (fresh) { const got = prev ? n.box.map((p, i) => (p >= 0 && prev.box[i] < 0 ? i : -1)).filter((i) => i >= 0) : [], r = n.last.run; if (!got.length) api.play('tap'); got.forEach((i, k) => setTimeout(() => api.hit(boxes[i], { p: n.box[i], mine: n.box[i] === api.me, k: r - got.length + k, lv: r >= 8 ? 3 : r >= 4 ? 2 : 1, text: r > 2 && k === got.length - 1 ? `${r}er-Kette!` : '' }), k * 110)); }
    },
  };
}
