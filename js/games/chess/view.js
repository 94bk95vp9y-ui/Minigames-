import { h, fill } from '../../ui/kit.js';
import { legal, white, VALUE } from './engine.js';
import { piece, NAME } from './pieces.js';
const sq = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 3));
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, sel = -1, moves = [], sent = 0, sure = false, asked = false;
  const cells = Array.from({ length: 64 }, (_, i) => h('button.csq', { class: ((i >> 3) + i) % 2 ? 'dk' : 'lt', onclick: () => tap(i) }));
  const board = h('div.fit.chess'), rows = [o, me].map((p) => ({ p, taken: h('div.taken'), clock: h('b.cclock') })), promo = h('div.promo', { hidden: true }), tools = h('div.two.chesstools');
  const line = (r) => h('div.cplayer', { class: 'p' + r.p }, h('span', r.p === me ? 'Du' : api.names[r.p]), r.taken, r.clock);
  root.append(line(rows[0]), h('div.fitbox', board), promo, line(rows[1]), tools);
  const mine = () => v.turn === me && sent !== v.n + 1;
  const isWhite = () => v.white === me;
  function send(m) { sent = v.n + 1; sel = -1; promo.hidden = true; api.act({ t: 'move', a: m.a, b: m.b, pr: m.pr }); marks(); }
  function tap(i) {
    if (!v || !mine()) return;
    promo.hidden = true;
    const hit = moves.filter((m) => m.a === sel && m.b === i);
    if (sel >= 0 && hit.length > 1) { fill(promo, hit.map((m) => h('button', { 'aria-label': NAME[m.pr], svg: piece(isWhite() ? m.pr.toUpperCase() : m.pr), onclick: () => send(m) }))); promo.hidden = false; return; }
    if (sel >= 0 && hit.length) { send(hit[0]); return; }
    const p = v.pos.b[i]; sel = p !== '.' && white(p) === isWhite() && sel !== i ? i : -1; if (sel >= 0) { api.play('tap'); if (!moves.some((m) => m.a === sel)) api.toast(v.check ? 'Du stehst im Schach!' : 'Diese Figur kann gerade nicht ziehen.', 1100); } marks();
  }
  function marks() { const king = v.check ? v.pos.b.indexOf(v.pos.w ? 'K' : 'k') : -1; cells.forEach((c, i) => { const t = sel >= 0 && moves.some((m) => m.a === sel && m.b === i); c.classList.toggle('sel', i === sel); c.classList.toggle('dot', t && v.pos.b[i] === '.'); c.classList.toggle('cap', t && v.pos.b[i] !== '.'); c.classList.toggle('was', v.last?.a === i || v.last?.b === i); c.classList.toggle('chk', i === king); }); }
  function clocks() { if (!v.time) return; const left = api.left(); rows.forEach((r) => { const ms = v.turn === r.p ? left : v.clock[r.p], s = Math.max(0, Math.ceil(ms / 1000)); r.clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; r.clock.classList.toggle('low', s < 30); r.clock.classList.toggle('run', v.turn === r.p); }); }
  const id = setInterval(() => v && clocks(), 200);
  function buttons() {
    if (v.offer === o) fill(tools, h('button.btn', { onclick: () => api.act({ t: 'nodraw' }) }, 'Weiterspielen'), h('button.btn.main', { onclick: () => api.act({ t: 'draw' }) }, 'Remis annehmen'));
    else fill(tools, h('button.btn', { disabled: v.offer === me || v.turn === null, onclick: () => { api.act({ t: 'draw' }); } }, v.offer === me ? 'Remis angeboten' : 'Remis anbieten'), h('button.btn', { disabled: v.turn === null, onclick: () => { if (!sure) { sure = true; buttons(); setTimeout(() => { sure = false; if (v.turn !== null) buttons(); }, 2500); } else api.act({ t: 'giveup' }); } }, sure ? 'Wirklich?' : 'Aufgeben'));
  }
  return {
    destroy() { clearInterval(id); }, wait: () => 0,
    update(n, prev) {
      v = n; const fresh = prev && n.last && prev.n !== n.n;
      if (!board.children.length) { const order = [...cells.keys()]; board.append(...(isWhite() ? order : order.reverse()).map((i) => cells[i])); cells.forEach((c, i) => { const bottom = isWhite() ? i > 55 : i < 8, side = isWhite() ? i % 8 === 0 : i % 8 === 7; if (bottom) c.dataset.f = sq(i)[0]; if (side) c.dataset.r = sq(i)[1]; }); }
      moves = n.turn === me ? legal(n.pos) : []; if (fresh) { sel = -1; promo.hidden = true; }
      if (!prev || fresh) cells.forEach((c, i) => { const p = n.pos.b[i]; if (c.dataset.p === p) return; c.dataset.p = p; c.innerHTML = p === '.' ? '' : piece(p); c.setAttribute('aria-label', `${sq(i)}${p === '.' ? '' : ` ${NAME[p.toLowerCase()]} ${white(p) ? 'weiß' : 'schwarz'}`}`); });
      if (fresh) {
        const slide = (a, b) => { const x = cells[a], y = cells[b], el = y.firstElementChild; el?.animate?.([{ transform: `translate(${x.offsetLeft - y.offsetLeft}px, ${x.offsetTop - y.offsetTop}px)` }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.3,.8,.4,1)' }); };
        slide(n.last.a, n.last.b); if (n.last.castle) { const r = n.last.b > n.last.a; slide(r ? n.last.a + 3 : n.last.a - 4, (n.last.a + n.last.b) / 2); }
        const mv = white(n.pos.b[n.last.b]) === isWhite(), took = n.last.hit ? VALUE[prev.pos.b[n.last.b].toLowerCase()] || 100 : 0;
        if (n.last.check && !mv) { api.play('bad'); api.buzz([30, 40, 30]); api.shake(board, 2); } else { api.play('drop'); api.buzz(12); }
        if (took || (n.last.check && mv)) setTimeout(() => api.hit(cells[n.last.b], { p: mv ? me : o, mine: mv, lv: took >= 900 ? 3 : took >= 300 || n.last.check ? 2 : 1, text: mv ? (n.last.check ? 'Schach!' : took >= 900 ? 'Dame!' : '') : '' }), 190);
      }
      rows.forEach((r) => { const sum = (p) => n.taken[p].reduce((k, x) => k + VALUE[x.toLowerCase()], 0), d = Math.round((sum(r.p) - sum(1 - r.p)) / 100); fill(r.taken, [...n.taken[r.p]].sort((a, b) => VALUE[b.toLowerCase()] - VALUE[a.toLowerCase()]).map((p) => h('i', { svg: piece(p) })), d > 0 && h('small', `+${d}`)); r.clock.hidden = !n.time; });
      marks(); clocks(); buttons();
      if (n.offer === o && !asked) { api.toast(`${api.names[o]} bietet Remis an.`); api.play('turn'); } asked = n.offer === o;
      return n.turn === null ? undefined : n.check ? (n.turn === me ? 'Schach! Rette deinen König' : 'Schach!') : n.turn === me ? `Du bist dran (${isWhite() ? 'Weiß' : 'Schwarz'})` : undefined;
    },
  };
}
