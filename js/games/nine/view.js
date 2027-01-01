import { h, pc } from '../../ui/kit.js';
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="5.500"/></svg>', O = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.300" fill="none" stroke="currentColor" stroke-width="5"/></svg>';
const MARK = [X, O];
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, sent = -1, busy = 0;
  const cells = Array.from({ length: 81 }, (_, i) => h('button.ncell', { 'aria-label': `Feld ${Math.floor(i / 9) + 1}, Stelle ${i % 9 + 1}`, onclick: () => tap(i) })), boards = Array.from({ length: 9 }, (_, b) => h('div.nboard', cells.slice(b * 9, b * 9 + 9)));
  root.append(h('div.fitbox', h('div.fit.nfield', boards)));
  const open = (i) => v.turn === me && sent !== v.n && v.c[i] < 0 && v.w[Math.floor(i / 9)] < 0;
  function tap(i) {
    if (!open(i)) return;
    if (v.go >= 0 && Math.floor(i / 9) !== v.go) { api.play('bad'); api.shake(boards[v.go], 1); api.toast('Du musst im gelben Feld spielen.', 1400); return; }
    sent = v.n; api.act({ i });
  }
  return {
    wait: () => Math.max(0, busy - performance.now()),
    update(n, prev) {
      v = n; const fresh = prev && prev.n !== n.n;
      cells.forEach((el, i) => { if (el.dataset.v !== String(n.c[i])) { el.dataset.v = n.c[i]; el.className = `ncell${n.c[i] >= 0 ? ' ' + pc(n.c[i]) : ''}`; el.innerHTML = MARK[n.c[i]] || ''; } el.classList.toggle('last', i === n.last); });
      boards.forEach((el, b) => {
        const on = n.turn !== null && n.w[b] < 0 && (n.go < 0 || n.go === b); el.classList.toggle('on', on); el.classList.toggle('me', on && n.turn === me);
        el.classList.toggle('dead', n.w[b] >= 0); el.classList.toggle('win', n.line.includes(b));
        if (n.w[b] >= 0 && !el.querySelector('.nbig')) { const m = h('div.nbig', { class: n.w[b] < 2 ? pc(n.w[b]) : 'none', svg: MARK[n.w[b]] || '' }); el.append(m); if (fresh && n.w[b] < 2) { busy = performance.now() + 650; setTimeout(() => api.hit(el, { p: n.w[b], mine: n.w[b] === me, lv: 3, text: 'Feld!' }), 120); } }
      });
      if (fresh) { api.play('land'); api.buzz(10); if (n.turn === me && n.go >= 0) setTimeout(() => api.bump(boards[n.go], 1.05), 180); }
      if (n.turn === me) return n.go < 0 ? 'Setz, wo du willst!' : 'Spiel im gelben Feld'; if (n.turn === o && n.go < 0) return `${api.names[o]} hat freie Wahl`;
    },
  };
}
