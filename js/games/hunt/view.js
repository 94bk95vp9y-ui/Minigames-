import { h, fill, timer, nextButton, pc } from '../../ui/kit.js';
import { s } from '../../ui/dom.js';
import { isWord } from '../dict.js';
import { near, POINTS, TIME } from './rules.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, t = timer(api, TIME); let v = null, path = [], tiles = [], round = -1, mine = new Set(), wait = 0, board, line;
  const word = h('div.hword'), list = h('div.hlist.scroll'), stage = h('div.fitbox'), show = h('div.hshow.scroll'), foot = h('div.foot');
  root.classList.add('top'); root.append(t.el, word, stage, list, show, foot);
  const text = () => path.map((i) => v.g[i]).join('');
  const say = (msg, cls) => { clearTimeout(wait); fill(word, h('span', { class: cls }, msg)); wait = setTimeout(() => { if (!path.length) fill(word, h('small', `${mine.size} Wörter`)); }, 900); };
  function build() {
    const n = v.size, c = 100 / n;
    line = s('polyline', { class: 'hline', points: '' });
    tiles = v.g.map((x, i) => h('span.htile', { style: { '--d': (i % 5) * 0.05 + 's' } }, h('b', x)));
    board = h('div.fit.hboard', { style: { 'grid-template': `repeat(${n}, 1fr) / repeat(${n}, 1fr)` } }, tiles, s('svg', { viewBox: '0 0 100 100' }, line));
    const at = (e, tight) => { const b = board.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 100, y = (e.clientY - b.top) / b.height * 100, i = Math.floor(y / c) * n + Math.floor(x / c); if (x < 0 || y < 0 || x >= 100 || y >= 100) return -1; return tight && Math.hypot(x % c - c / 2, y % c - c / 2) > c * 0.41 ? -1 : i; };
    const mark = () => { tiles.forEach((x, i) => x.classList.toggle('on', path.includes(i))); line.setAttribute('points', path.map((i) => `${(i % n + 0.5) * c},${(Math.floor(i / n) + 0.5) * c}`).join(' ')); if (path.length) { clearTimeout(wait); const w = text(), ok = w.length > 2 && isWord(w); fill(word, h('span', { class: mine.has(w) ? 'old' : ok ? 'ok' : '' }, w)); } };
    board.addEventListener('pointerdown', (e) => { if (v.phase !== 'play') return; const i = at(e); if (i < 0) return; board.setPointerCapture(e.pointerId); path = [i]; api.play('tap'); mark(); });
    board.addEventListener('pointermove', (e) => { if (!path.length) return; const i = at(e, true); if (i < 0 || i === path.at(-1)) return; if (i === path.at(-2)) path.pop(); else if (path.length < 8 && !path.includes(i) && near(n, path.at(-1), i)) { path.push(i); api.step(path.length - 2); } else return; mark(); });
    const end = () => {
      if (!path.length) return; const w = text(), p = path; path = []; mark();
      if (p.length < 3) { fill(word, h('small', `${mine.size} Wörter`)); return; }
      if (mine.has(w)) say(`${w} hattest du schon`, 'old'); else if (!isWord(w)) { say(w, 'no'); api.play('bad'); } else { mine.add(w); api.act({ t: 'word', n: v.i, path: p }); say(`${w} +${POINTS[w.length]}`, 'ok'); api.hit(word, { k: w.length, lv: w.length > 6 ? 4 : w.length > 5 ? 3 : w.length > 4 ? 2 : 1, text: ['', '', '', '', '', 'Stark!', 'Super!', 'Wahnsinn!', 'Unfassbar!'][w.length] || '' }); words(); }
    };
    board.addEventListener('pointerup', end); board.addEventListener('pointercancel', () => { path = []; mark(); });
    board.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    fill(stage, board);
  }
  const words = () => fill(list, [...mine].reverse().map((w) => h('span', w)));
  return {
    destroy() { t.stop(); clearTimeout(wait); },
    update(n, prev) {
      v = n; const sh = n.phase === 'show';
      if (round !== n.i) { round = n.i; mine = new Set(n.mine); path = []; build(); words(); fill(word, h('small', 'Wisch über die Buchstaben')); }
      root.classList.toggle('done', sh); t.el.hidden = word.hidden = stage.hidden = list.hidden = sh; show.hidden = foot.hidden = !sh;
      if (sh) {
        const both = n.mine.filter((w) => n.theirs.includes(w)), col = (p, l) => h('div', { class: pc(p) }, h('div.who', p === me ? 'Du' : api.names[p]), h('div.bigres', `+${n.gain[p]}`), [...l].sort((a, b) => b.length - a.length).map((w) => h('span.hw', { class: both.includes(w) ? 'both' : '' }, w, h('b', POINTS[w.length] * (both.includes(w) ? 1 : 2)))));
        fill(show, h('div.duel.words', col(me, n.mine), col(o, n.theirs)), n.missed.length > 0 && h('p.hint', 'Keiner fand: ', n.missed.slice(0, 6).join(', ')));
        fill(foot, nextButton(api, n.ok, { t: 'next' }));
        if (prev?.phase === 'play') (n.gain[me] >= n.gain[o] ? api.hit(show, { lv: 2 }) : api.play('bad'));
        return `Runde ${n.i + 1} von ${n.total}`;
      }
      return `${api.names[o]}: ${n.num[o]} ${n.num[o] === 1 ? 'Wort' : 'Wörter'} · ${n.total2} möglich`;
    },
  };
}
