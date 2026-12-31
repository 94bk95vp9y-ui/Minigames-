import { h, pc } from '../../ui/kit.js';
export default function mount(root, api) {
  const me = api.me; let v = null, timers = [];
  const cells = Array.from({ length: 64 }, (_, i) => h('button.rcell', { 'aria-label': `${'ABCDEFGH'[i % 8]}${Math.floor(i / 8) + 1}`, onclick: () => { if (v?.turn === me && v.can.includes(i)) api.act({ i }); else if (v?.turn === me) api.play('bad'); } }));
  const bar = h('div.tug', h('i')), board = h('div.fit.rboard', cells);
  root.append(h('div.fitbox', board), bar);
  const disc = (p) => h('span.disc', { class: pc(p) }, h('i.fa'), h('i.fb'));
  return {
    destroy() { timers.forEach(clearTimeout); }, wait: () => 0,
    update(n, prev) {
      v = n; const fresh = prev && n.last && prev.last?.n !== n.last.n;
      const order = fresh ? [...n.last.f].sort((a, b) => dist(a, n.last.i) - dist(b, n.last.i)) : [];
      n.b.forEach((p, i) => {
        const c = cells[i], d = c.querySelector('.disc');
        if (p >= 0 && !d) { const e = disc(p); if (fresh) e.classList.add('new'); c.append(e); } else if (d && !d.classList.contains(pc(p))) {
          const k = Math.max(0, order.indexOf(i)); timers.push(setTimeout(() => { d.className = `disc ${pc(p)} turn`; if (n.b[n.last.i] !== me) { if (k < 8) api.play('flip'); } else api.step(Math.min(k, 13)); }, 90 + (dist(i, n.last?.i ?? i)) * 90));
        }
        c.classList.toggle('can', n.turn === me && n.can.includes(i)); c.classList.toggle('last', n.last?.i === i);
      });
      if (fresh) { api.play('drop'); api.buzz(12); const f = n.last.f.length, corner = [0, 7, 56, 63].includes(n.last.i), p = n.b[n.last.i]; if (f > 5 || corner) timers.push(setTimeout(() => api.hit(cells[n.last.i], { p, mine: p === me, k: 9, lv: f > 9 ? 3 : 2, text: corner ? 'Ecke!' : `${f} gedreht!` }), 200 + 90 * Math.max(...n.last.f.map((x) => dist(x, n.last.i))))); }
      bar.firstChild.style.width = `${n.points[me] / (n.points[0] + n.points[1]) * 100}%`; bar.className = `tug ${me ? 'm1' : 'm0x'}`;
      if (fresh && n.pass >= 0 && n.turn !== null) api.toast(n.pass === me ? 'Du kannst nicht ziehen und setzt aus.' : `${api.names[n.pass]} kann nicht ziehen. Nochmal du!`);
    },
  };
}
const dist = (a, b) => Math.max(Math.abs(a % 8 - b % 8), Math.abs(Math.floor(a / 8) - Math.floor(b / 8)));
