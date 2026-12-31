import { h, fill, timer, nextButton, pc } from '../../ui/kit.js';
import { CATEGORIES, FACTS, GUESSES } from './questions.js';
import { ROUNDS, TIMES, BLITZ, NET, BETS, BASE } from './rules.js';
const SIGN = ['🌍', '🌿', '🔬', '🏛️', '🎭', '🎬', '🍝', '⚽', '🎲'], BADGE = ['🔥', '⚡', '🎯', '📏', '👑'], LEVEL = ['Leicht', 'Mittel', 'Schwer'];
const num = (n, u) => `${u ? n.toLocaleString('de-DE') : n >= 1500 && n < 2030 ? n : n.toLocaleString('de-DE')}${u ? ` ${u}` : ''}`;
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, TIMES[0]), cat = h('span.pill'), q = h('h2.bigq'), opts = h('div.opts'), foot = h('div.foot'), prog = h('div.qprog');
  root.append(prog, t.el, h('div.qbox', cat, q), opts, foot);
  let v = null, sent = -1, key = '', fast = null, tick = 0;
  const pick = (x, extra) => { if (sent === v.i) return false; sent = v.i; api.act({ t: 'pick', n: v.i, o: x, ...extra }); return true; };
  // ----- Blitzrunde: läuft ganz auf dem eigenen Handy, das Ergebnis geht am Ende raus -----
  function blitz() {
    const got = []; let run = 0; const list = v.list, box = h('div.bzcard'), score = h('div.bzscore'), end = () => { if (fast !== api0) return; fast = null; clearInterval(tick); pick(got); fill(opts, h('p.hint.dots', `Fertig! Warte auf ${them}`)); fill(foot); };
    const api0 = { end }; fast = api0;
    const show = () => { if (got.length >= list.length) { end(); return; } fill(box, FACTS[list[got.length]][0]); box.animate?.([{ transform: 'translateY(26px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-out' }); };
    const say = (x) => (e) => { e.preventDefault(); if (fast !== api0) return; const ok = FACTS[list[got.length]][1] === x; got.push(x); run = ok ? run + 1 : 0; score.append(h('i', { class: ok ? 'yes' : 'no' })); if (ok) api.hit(box, { k: run - 1, lv: run > 4 ? 2 : 1, text: run > 4 ? `${run}er-Serie!` : '' }); else { api.play('bad'); api.buzz(40); api.shake(box, 2); } show(); };
    fill(opts, box, h('div.two.bz', h('button.btn.no', { onpointerdown: say(false) }, 'Quatsch'), h('button.btn.yes', { onpointerdown: say(true) }, 'Stimmt')), score); fill(foot); show();
    clearInterval(tick); tick = setInterval(() => { if (!api.paused() && api.left() > 0 && api.left() < NET) end(); }, 80);
  }
  // ----- Schätzen: Regler plus Feinknöpfe -----
  function guess() {
    const [, , u, lo, hi, st] = GUESSES[v.q]; let x = Math.round((lo + hi) / 2 / st) * st + (lo % st); x = lo + Math.round((x - lo) / st) * st;
    const out = h('b.gval'), track = h('div.gtrack', h('i.gfill'), h('i.gknob')), set = (n) => { const y = Math.max(lo, Math.min(hi, lo + Math.round((n - lo) / st) * st)); if (y !== x) api.buzz(4); x = y; out.textContent = num(x, u); track.style.setProperty('--x', (x - lo) / (hi - lo)); };
    const at = (e) => { const b = track.getBoundingClientRect(); set(lo + (e.clientX - b.left) / b.width * (hi - lo)); };
    track.addEventListener('pointerdown', (e) => { track.setPointerCapture(e.pointerId); at(e); }); track.addEventListener('pointermove', (e) => { if (track.hasPointerCapture(e.pointerId)) at(e); });
    const fine = (d, s) => h('button.round', { 'aria-label': d > 0 ? 'Mehr' : 'Weniger', onclick: () => { api.play('tap'); set(x + d * st); } }, s);
    fill(opts, h('div.grow', fine(-1, '−'), out, fine(1, '+')), track, h('div.ends', h('small', num(lo, u)), h('small', num(hi, u))));
    const b = h('button.btn.main', { onclick: () => { if (pick(x)) { api.play('good'); b.disabled = true; b.textContent = `Warte auf ${them} …`; track.classList.add('off'); } } }, 'Einloggen'); fill(foot, b); out.textContent = num(x, u); track.style.setProperty('--x', (x - lo) / (hi - lo));
  }
  function guessShow(first) {
    const [, truth, u, lo, hi] = GUESSES[v.q], pin = (n, cls, name, d) => n !== null && h('span.gpin', { class: cls, style: { '--x': (n - lo) / (hi - lo), '--d': d } }, h('small', name), h('b', num(n, u)));
    fill(opts, h('div.gline', { class: first ? 'go' : '' }, pin(v.mine, pc(me), 'Du', '0s'), pin(v.theirs, pc(o) + ' low', them, '.35s'), pin(truth, 'truth', 'Richtig', '1s')));
  }
  const gain = () => h('p.gain', v.gain[me] > 0 ? `+${v.gain[me]} Punkte` : v.gain[me] < 0 ? `${v.gain[me]} Punkte`.replace('-', '−') : 'Keine Punkte', h('small', ` ${them}: ${v.gain[o] > 0 ? '+' : ''}${v.gain[o]}`.replace('-', '−')));
  return {
    destroy() { t.stop(); clearInterval(tick); fast = null; },
    update(n, prev) {
      const fresh = key !== n.i + n.phase, sh = n.phase === 'show', first = fresh && prev?.phase === 'play' && sh; v = n; key = n.i + n.phase;
      if (fresh) { fast = null; clearInterval(tick); if (!sh) sent = n.mine !== null ? n.i : -1; }
      root.classList.toggle('qintro', n.phase === 'intro'); opts.classList.toggle('mc', n.k === 'mc' && n.phase !== 'intro'); opts.classList.toggle('cats', n.k === 'cat'); prog.style.setProperty('--x', (n.i + (sh ? 1 : 0)) / n.n);
      t.total(n.k === 'mc' ? TIMES[n.l] : n.k === 'blitz' ? BLITZ : n.k === 'est' ? 25000 : 20000); t.el.style.opacity = n.phase === 'play' ? 1 : 0;
      const name = ROUNDS[n.r][0]; cat.className = 'pill';
      if (n.phase === 'intro') { cat.textContent = `Runde ${n.r + 1} von 5`; q.textContent = name; if (fresh) { fill(opts, h('div.rbig', BADGE[n.r]), h('p.lead', ROUNDS[n.r][1])); fill(foot); api.play('radar'); if (prev) api.burst(opts.firstChild, { lv: 2 }); } return ''; }
      if (n.k === 'cat') {
        const my = n.by === me; cat.textContent = name; q.textContent = my ? 'Welches Thema?' : `${them} sucht das Thema aus …`;
        if (fresh) fill(opts, n.cats.map((c) => h('button.opt.catopt', { disabled: !my, onclick: (e) => { if (sent === n.i) return; sent = n.i; e.currentTarget.classList.add('picked', pc(me)); api.play('good'); api.act({ t: 'cat', n: n.i, c }); } }, h('b', SIGN[c]), h('span', CATEGORIES[c])))); fill(foot); return '';
      }
      if (n.k === 'bet') {
        cat.textContent = 'Finale'; cat.classList.add('hot'); q.textContent = `${SIGN[n.cat]} ${CATEGORIES[n.cat]}`;
        const locked = n.mine !== null || sent === n.i; fill(opts, h('p.lead', 'Eine schwere Frage. Wie viel setzt du? Richtig: Gewinn. Falsch: weg.'), ['Vorsichtig', 'Mutig', 'Alles oder nichts'].map((x, k) => h('button.opt.betopt', { disabled: locked, class: n.mine === k ? 'picked ' + pc(me) : '', onclick: (e) => { if (pick(k)) { e.currentTarget.classList.add('picked', pc(me)); api.play('turn'); api.buzz(30); } } }, h('span', x), h('b', Math.max(100, Math.round(n.points[me] * BETS[k]))))));
        fill(foot, h('p.hint', locked ? `Warte auf ${them} …` : n.done[o] ? `${them} hat schon gesetzt!` : '')); return '';
      }
      if (n.k === 'blitz') {
        cat.textContent = name; q.textContent = sh ? 'So lief die Blitzrunde' : 'Stimmt das?';
        if (sh) { fill(opts, h('div.duel', [me, o].map((p) => h('div', { class: pc(p) + (n.gain[p] >= n.gain[1 - p] ? ' best' : '') }, h('div.who', p === me ? 'Du' : them), h('div.bigres', n.hits[p] ? n.hits[p][0] : 0), h('small', `von ${n.hits[p]?.[1] ?? 0} richtig`), h('b', `+${n.gain[p]}`))))); fill(foot, nextButton(api, n.ok, { t: 'next', n: n.i })); if (first) (n.gain[me] >= n.gain[o] && n.gain[me] ? api.hit(opts.querySelector('.bigres'), { lv: 3 }) : api.play('bad')); } else if (n.mine !== null) fill(opts, h('p.hint.dots', `Warte auf ${them}`)); else if (fresh) blitz();
        return '';
      }
      if (n.k === 'est') {
        cat.textContent = name; q.textContent = GUESSES[n.q][0];
        if (sh) { guessShow(first); fill(foot, gain(), nextButton(api, n.ok, { t: 'next', n: n.i })); if (first) setTimeout(() => { if (v !== n || api.over()) return; if (n.gain[me] >= 200) api.hit(opts.querySelector('.truth'), { lv: n.gain[me] >= 300 ? 4 : 2, text: n.gain[me] >= 300 ? 'Volltreffer!' : 'Näher dran!' }); else api.play('bad'); }, 1250); } else if (fresh) { if (n.mine === null) guess(); else { fill(opts, h('p.hint.dots', `Warte auf ${them}`)); fill(foot); } }
        return '';
      }
      cat.textContent = n.fin ? `Finale · dein Einsatz: ${n.bet[me]}` : `${SIGN[n.cat]} ${CATEGORIES[n.cat]} · ${LEVEL[n.l]}, ${BASE[n.l]} Punkte`; cat.classList.toggle('hot', n.fin); q.textContent = n.q;
      const locked = n.mine !== null || sent === n.i;
      fill(opts, n.o.map((text, k) => h('button.opt', { disabled: sh || locked || n.hid?.includes(k), class: [n.mine === k && 'picked ' + pc(me), sh && (k === n.right ? 'right' : 'wrong'), !sh && n.hid?.includes(k) && 'gone', fresh && !sh && 'in'].filter(Boolean).join(' '), style: { '--i': k }, onclick: (e) => { const el = e.currentTarget; if (pick(k, { left: api.left() })) { el.classList.add('picked', pc(me)); api.play('tap'); api.buzz(15); } } }, h('em', 'ABCD'[k]), h('span', text), sh && h('span.who', n.mine === k && h('i', { class: pc(me) }, 'Du'), n.theirs === k && h('i', { class: pc(o) }, them)))));
      if (sh) fill(foot, gain(), nextButton(api, n.ok, { t: 'next', n: n.i }));
      else fill(foot, !locked && !n.fin ? h('div.two', [['half', '50:50'], ['dbl', n.dbl[me] ? 'Risiko läuft!' : 'Risiko ×2']].map(([k, x]) => h('button.btn.joker', { class: k === 'dbl' && n.dbl[me] ? 'on' : '', disabled: !n.jokers[k], onclick: () => { api.play('turn'); api.act({ t: 'joker', n: n.i, k }); } }, x))) : null, h('p.hint', locked ? `Warte auf ${them} …` : n.done[o] ? `${them} hat schon geantwortet!` : n.dbl[o] ? `${them} riskiert das Doppelte!` : '\u00a0'));
      if (first) { const r = n.run[me]; if (n.gain[me] > 0) api.hit(opts.children[n.right], { k: r - 1, lv: n.fin ? 4 : r > 4 || n.gain[me] > 300 ? 3 : 2, text: n.fin ? `+${n.gain[me]}!` : r > 2 ? `${r}er-Serie!` : 'Richtig!' }); else { api.play('bad'); api.buzz(60); api.shake(opts, n.fin ? 3 : 1); } }
      return '';
    },
  };
}
