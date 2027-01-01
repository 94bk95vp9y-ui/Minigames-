// Aufbau auf jeder Karte gleich: oben das Urteil, dann Zeit, Frage, Antworten, darunter der Duell-Streifen (links du, rechts die andere Person).
import { h, fill, timer, pc } from '../../ui/kit.js';
import { CATEGORIES } from './questions.js';
import { FACTS, GUESSES, TABLES } from './shows.js';
import { ROUNDS, BLITZ, NET, BASE, SLOW, span, truth, ranked, hintAt, stake } from './rules.js';
const SIGN = ['🌍', '🌿', '🔬', '🏛️', '🎭', '🎬', '🍝', '⚽', '🎲', '🎵', '💻', '💬'];
const num = (n, u) => `${u ? n.toLocaleString('de-DE') : n >= 1500 && n < 2030 ? n : n.toLocaleString('de-DE')}${u ? ` ${u}` : ''}`;
const plus = (n) => (n > 0 ? `+${n}` : `${n}`.replace('-', '−'));
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, 15000), cat = h('span.pill'), q = h('h2.bigq'), extra = h('div.qmore'), opts = h('div.opts'), foot = h('div.foot'), prog = h('div.qprog');
  const side = (p, name) => { const txt = h('b'), two = h('i.qdbl', '×2'), el = h('div', { class: pc(p) }, h('small', name), txt, two); return { el, txt, two }; }, sides = []; sides[me] = side(me, 'Du'); sides[o] = side(o, them);
  const strip = h('div.qduel', { 'aria-live': 'polite' }, sides[me].el, sides[o].el);
  root.append(prog, t.el, h('div.qbox', cat, q, extra), opts, strip, foot);
  let v = null, sent = -1, key = '', fast = null, tick = 0, order = [];
  const pick = (x, more) => { if (sent === v.i) return false; sent = v.i; api.act({ t: 'pick', n: v.i, o: x, ...more }); duel(); return true; };
  const mineIn = () => v.mine !== null || sent === v.i;

  // ----- Duell-Streifen: Wer überlegt noch, wer hat getippt, wer hat Punkte geholt? -----
  function duel() {
    const on = ['mc', 'est', 'sort', 'bet', 'blitz', 'more'].includes(v.k) && v.phase !== 'intro'; strip.hidden = !on; if (!on) return;
    for (const p of [0, 1]) {
      const { el, txt, two } = sides[p], sh = v.phase === 'show', done = p === me ? mineIn() : v.done[p], g = v.gain[p], was = el.dataset.s, now = sh ? (g > 0 ? 'win' : 'miss') : done ? 'done' : 'wait';
      txt.textContent = sh ? `${g > 0 ? '✓' : '✗'} ${plus(g)}` : done ? (v.k === 'bet' ? ['hast gesetzt', 'hat gesetzt'] : v.k === 'mc' ? ['hast getippt', 'hat getippt'] : ['bist fertig', 'ist fertig'])[p === me ? 0 : 1] : p === me ? 'bist dran' : 'überlegt …';
      two.hidden = !v.dbl?.[p]; el.dataset.s = now;
      if (was === 'wait' && now === 'done') { el.animate?.([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); if (p === o) { api.play('tap'); api.buzz(8); } }
    }
  }
  const nextRow = () => { const mine = v.ok[me]; return h('button.btn.main', { disabled: mine, onclick: () => api.act({ t: 'next', n: v.i }) }, mine ? `Warte auf ${them} …` : v.phase === 'intro' ? 'Los' : 'Weiter', !mine && v.ok[o] && h('small.qready', `${them} ist bereit`)); };
  // ----- Blitzrunden laufen ganz auf dem eigenen Handy, das Ergebnis geht am Ende raus -----
  function blitz() {
    const got = [], pairs = v.k === 'more', list = v.list, box = h('div.bzcard'), score = h('div.bzscore'), last = h('p.qlast', '\u00a0'), me0 = {}; let run = 0; fast = me0;
    const end = () => { if (fast !== me0) return; fast = null; clearInterval(tick); pick(got); fill(opts, h('div.rbig', '🏁'), h('p.lead', 'Fertig! Gleich kommt das Ergebnis.')); };
    const A = h('button.btn.yes'), B = h('button.btn.no');
    const show = () => {
      if (got.length >= list.length) { end(); return; }
      const e = list[got.length];
      if (!pairs) fill(box, FACTS[e][0]); else { const tb = TABLES[e[0]], neu = !got.length || list[got.length - 1][0] !== e[0]; q.textContent = tb.ask; if (neu && got.length) { api.play('turn'); q.animate?.([{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); } A.textContent = tb.rows[e[1]][0]; B.textContent = tb.rows[e[2]][0]; }
      (pairs ? A.parentNode : box).animate?.([{ transform: 'translateY(26px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-out' });
    };
    const say = (x) => (ev) => {
      ev.preventDefault(); if (fast !== me0) return; const e = list[got.length], ok = truth(v.k, e) === x; got.push(x); run = ok ? run + 1 : 0; score.append(h('i', { class: ok ? 'yes' : 'no' }));
      if (pairs) { const tb = TABLES[e[0]], [a, b] = [e[1], e[2]].map((r) => tb.rows[r]); last.textContent = `${ok ? '✓' : '✗'} ${a[0]}: ${tb.show(a[1])}, ${b[0]}: ${tb.show(b[1])}`; last.className = `qlast ${ok ? 'good' : 'bad'}`; }
      if (ok) api.hit(pairs ? ev.currentTarget : box, { k: run - 1, lv: run > 4 ? 2 : 1, text: run > 4 ? `${run}er-Serie!` : '' }); else { api.play('bad'); api.buzz(40); api.shake(pairs ? A.parentNode : box, 2); } show();
    };
    if (pairs) { A.addEventListener('pointerdown', say(true)); B.addEventListener('pointerdown', say(false)); A.classList.replace('yes', 'pa1'); B.classList.replace('no', 'pa2'); fill(opts, h('div.qpair', A, B), last, score); } else { A.textContent = 'Stimmt'; B.textContent = 'Quatsch'; A.addEventListener('pointerdown', say(true)); B.addEventListener('pointerdown', say(false)); fill(opts, box, h('div.two.bz', B, A), score); }
    show(); tick = setInterval(() => { if (!api.paused() && api.left() > 0 && api.left() < NET) end(); }, 80);
  }
  // ----- Schätzen: Regler plus Feinknöpfe -----
  function guess() {
    const [, , u, lo, hi, st] = GUESSES[v.q]; let x = lo + Math.round((hi - lo) / 2 / st) * st;
    const out = h('b.gval'), track = h('div.gtrack', h('i.gfill'), h('i.gknob')), put = () => { out.textContent = num(x, u); track.style.setProperty('--x', (x - lo) / (hi - lo)); }, set = (n) => { const y = Math.max(lo, Math.min(hi, lo + Math.round((n - lo) / st) * st)); if (y !== x) api.buzz(4); x = y; put(); };
    const at = (e) => { const b = track.getBoundingClientRect(); set(lo + (e.clientX - b.left) / b.width * (hi - lo)); };
    track.addEventListener('pointerdown', (e) => { track.setPointerCapture(e.pointerId); at(e); }); track.addEventListener('pointermove', (e) => { if (track.hasPointerCapture(e.pointerId)) at(e); });
    const fine = (d, s) => h('button.round', { 'aria-label': d > 0 ? 'Mehr' : 'Weniger', onclick: () => { api.play('tap'); set(x + d * st); } }, s);
    fill(opts, h('div.grow', fine(-1, '−'), out, fine(1, '+')), track, h('div.ends', h('small', num(lo, u)), h('small', num(hi, u))));
    const b = h('button.btn.main', { onclick: () => { if (pick(x)) { api.play('good'); b.disabled = true; b.textContent = `Warte auf ${them} …`; opts.classList.add('qlock'); } } }, 'Einloggen'); fill(foot, b); put();
  }
  function guessShow(first) {
    const [, real, u, lo, hi] = GUESSES[v.q], pin = (n, cls, name, d) => n !== null && h('span.gpin', { class: cls, style: { '--x': (n - lo) / (hi - lo), '--d': d } }, h('small', name), h('b', num(n, u)));
    fill(opts, h('div.gline', { class: first ? 'go' : '' }, pin(v.mine, pc(me), 'Du', '0s'), pin(v.theirs, pc(o) + ' low', them, '.35s'), pin(real, 'truth', 'Richtig', '1s')));
  }
  // ----- Sortieren: in der richtigen Reihenfolge antippen, nochmal tippen nimmt zurück -----
  function sorter() {
    const tb = TABLES[v.q.t], lock = mineIn(), chosen = v.mine || order, say = ['Tippe an, was auf Platz 1 gehört', 'Und auf Platz 2?', 'Und auf Platz 3?', 'Und zuletzt?', 'Passt alles? Dann gib ab.'][chosen.length]; fill(extra, h('p.qstep', lock ? 'Abgegeben' : say));
    fill(opts, v.q.rows.map((r) => { const n = chosen.indexOf(r); return h('button.opt.srt', { disabled: lock, class: n >= 0 ? 'picked ' + pc(me) : '', onclick: () => { if (n >= 0) { order = order.slice(0, n); api.play('tap'); } else { order.push(r); api.play('good'); api.buzz(12); } sorter(); } }, h('em', n >= 0 ? n + 1 : ''), h('span', tb.rows[r][0])); }));
    fill(foot, h('button.btn.main', { disabled: lock || order.length < 4, onclick: () => { if (pick(order)) { api.play('turn'); sorter(); } } }, lock ? `Warte auf ${them} …` : 'Abgeben'));
  }
  function sortShow() {
    const tb = TABLES[v.q.t]; fill(extra);
    fill(opts, ranked(v.q).map((r, i) => { const hit = (l) => l?.[i] === r; return h('div.opt.srt.in', { class: hit(v.mine) ? 'right' : 'qno', style: { '--i': i } }, h('em', i + 1), h('span', tb.rows[r][0], h('small', tb.show(tb.rows[r][1]))), h('span.who', hit(v.mine) && h('i', { class: pc(me) }, '✓ Du'), hit(v.theirs) && h('i', { class: pc(o) }, `✓ ${them}`))); }));
  }
  // Alles, was von der Uhr abhängt: erst die Frage lesen, dann kommen die Antworten. Beim Rätsel kommen nach und nach Hinweise.
  function clock() {
    if (!v || v.phase === 'intro') return; const sh = v.phase === 'show', wait = !sh && (v.k === 'mc' || v.k === 'sort') && !mineIn() && api.left() > (v.k === 'mc' ? span(v) : SLOW.sort);
    if (opts.classList.contains('hold') !== wait) { opts.classList.toggle('hold', wait); if (!wait && !sh) api.play('tap'); }
    if (v.hints) { const n = sh ? 3 : hintAt(api.left()); if (extra.children.length !== n + 1) { const old = extra.children.length; fill(extra, v.hints.slice(0, n + 1).map((x, i) => h('p.qhint', { class: i === n && old && !sh ? 'qneu' : '' }, x))); if (old && !sh) api.play('turn'); if (!sh) cat.textContent = `🎩 Jetzt noch ${300 - 60 * n} Punkte`; } }
  }
  const clk = setInterval(clock, 80);
  // Das Urteil ganz oben, mit Farbe. Sagt auch, wie es bei der anderen Person lief.
  function verdict(n) {
    if (n.phase !== 'show') return ''; const a = n.gain[me], b = n.gain[o];
    if (n.k === 'mc') { const ok = n.mine === n.right, ok2 = n.theirs === n.right; return ok ? (ok2 ? 'Beide richtig!' : n.run[me] > 2 ? `${n.run[me]}er-Serie!` : 'Richtig!') : n.mine === null ? 'Zu spät!' : ok2 ? 'Leider falsch!' : 'Beide falsch!'; }
    if (n.k === 'sort') return n.hits[me][0] === 4 ? 'Alles richtig!' : `${n.hits[me][0]} von 4 richtig`;
    return a === b ? (a ? 'Gleichstand!' : 'Keine Punkte!') : n.k === 'est' ? (a > b ? 'Du bist näher dran!' : `${them} ist näher dran!`) : a > b ? 'Du warst besser!' : `${them} war besser!`;
  }
  function paint(n, prev, fresh, first) {
    const sh = n.phase === 'show'; cat.className = 'pill';
    if (n.phase === 'intro') {
      const [name, text, badge] = ROUNDS[n.t]; cat.textContent = `Runde ${n.r + 1} von ${n.rounds}`; q.textContent = name; fill(foot, nextRow());
      if (fresh) { fill(opts, h('div.rbig', badge), h('p.lead', text)); api.play('radar'); if (prev) api.burst(opts.firstChild, { lv: 2 }); } return;
    }
    if (n.k === 'cat') {
      const my = n.by === me; cat.textContent = 'Themenrunde'; q.textContent = my ? 'Welches Thema?' : `${them} sucht das Thema aus …`;
      if (fresh) fill(opts, n.cats.map((c) => h('button.opt.catopt', { disabled: !my, onclick: (e) => { if (sent === n.i) return; sent = n.i; e.currentTarget.classList.add('picked', pc(me)); api.play('good'); api.act({ t: 'cat', n: n.i, c }); } }, h('b', SIGN[c]), h('span', CATEGORIES[c])))); fill(foot); return;
    }
    if (n.k === 'bet') {
      cat.textContent = 'Wie viel setzt du?'; cat.classList.add('hot'); q.textContent = `${SIGN[n.cat]} ${CATEGORIES[n.cat]}`; const locked = mineIn();
      fill(opts, h('p.lead', 'Richtig: Du gewinnst den Einsatz. Falsch: Er ist weg.'), ['Vorsichtig', 'Mutig', 'Alles oder nichts'].map((x, k) => h('button.opt.betopt', { disabled: locked, class: n.mine === k ? 'picked ' + pc(me) : '', onclick: (e) => { if (pick(k)) { e.currentTarget.classList.add('picked', pc(me)); api.play('turn'); api.buzz(30); } } }, h('span', x), h('b', stake(n.points[me], k))))); fill(foot); return;
    }
    if (n.k === 'blitz' || n.k === 'more') {
      cat.textContent = ROUNDS[n.t][0];
      if (sh) { q.textContent = 'So viele waren richtig'; fill(opts, h('div.duel', [me, o].map((p) => h('div', { class: pc(p) + (n.gain[p] >= n.gain[1 - p] ? ' best' : '') }, h('div.bigres', n.hits[p] ? n.hits[p][0] : 0), h('small', `von ${n.hits[p]?.[1] ?? 0}`))))); fill(foot, nextRow()); if (first) (n.gain[me] >= n.gain[o] && n.gain[me] ? api.hit(opts.querySelector('.bigres'), { lv: 3 }) : api.play('bad')); } else if (n.mine !== null) fill(opts, h('div.rbig', '🏁'), h('p.lead', 'Fertig! Gleich kommt das Ergebnis.')); else if (fresh) { q.textContent = 'Stimmt das?'; fill(foot); blitz(); }
      return;
    }
    if (n.k === 'est') {
      cat.textContent = ROUNDS.est[0]; q.textContent = GUESSES[n.q][0];
      if (sh) { guessShow(first); fill(foot, nextRow()); if (first) setTimeout(() => { if (v.i !== n.i || api.over()) return; if (n.gain[me] >= 200) api.hit(opts.querySelector('.truth'), { lv: n.gain[me] >= 300 ? 4 : 2, text: n.gain[me] >= 300 ? 'Volltreffer!' : '' }); else api.play('bad'); }, 1250); } else if (fresh) { if (n.mine === null) guess(); else { fill(opts, h('p.lead', `Abgegeben: ${num(n.mine, GUESSES[n.q][2])}`)); fill(foot); } }
      return;
    }
    if (n.k === 'sort') {
      cat.textContent = 'Der Reihe nach'; q.textContent = TABLES[n.q.t].sort;
      if (sh) { sortShow(); fill(foot, nextRow()); if (first) { if (n.hits[me][0] > 1) api.hit(opts.querySelector('.right') || opts, { lv: n.hits[me][0], text: n.hits[me][0] === 4 ? 'Perfekt!' : '' }); else api.play('bad'); } } else if (fresh || n.mine !== null) sorter();
      return;
    }
    const sign = n.sign || SIGN[n.cat], name = CATEGORIES[n.cat] || n.cat, locked = mineIn();
    if (fresh || !n.hints) cat.textContent = sh && n.note && n.g === 'world' ? n.note : n.fin ? `👑 Dein Einsatz: ${n.bet[me]}` : n.hints ? (sh ? '🎩 Rätsel' : '🎩 Jetzt noch 300 Punkte') : `${sign} ${name} · ${BASE[n.l]} Punkte`; cat.classList.toggle('hot', n.fin); q.textContent = sh && n.g === 'odd' ? n.note : n.q;
    if (fresh && !n.hints) fill(extra, n.big && h('div.qbig', n.big));
    fill(opts, n.o.map((text, k) => h('button.opt', { disabled: sh || locked || n.hid?.includes(k), class: [n.mine === k && 'picked ' + pc(me), sh && (k === n.right ? 'right' : 'qno'), !sh && n.hid?.includes(k) && 'gone', fresh && !sh && 'in'].filter(Boolean).join(' '), style: { '--i': k }, onclick: (e) => { const el = e.currentTarget; if (pick(k, { left: api.left() })) { el.classList.add('picked', pc(me)); for (const b of opts.children) b.disabled = true; lockJokers(); api.play('tap'); api.buzz(15); } } }, h('em', sh && k === n.right ? '✓' : sh && n.mine === k ? '✗' : 'ABCD'[k]), h('span', text), sh && h('span.who', n.mine === k && h('i', { class: pc(me) }, 'Du'), n.theirs === k && h('i', { class: pc(o) }, them)))));
    if (sh) fill(foot, nextRow());
    else fill(foot, n.fin ? null : h('div.two.qjok', [['half', '50:50', 'zwei Antworten weg'], ['dbl', n.dbl[me] ? 'Risiko läuft!' : 'Risiko ×2', n.dbl[me] ? 'Jetzt richtig tippen' : 'falsch kostet Punkte']].map(([k, x, sub]) => h('button.btn.joker', { class: k === 'dbl' && n.dbl[me] ? 'on' : '', disabled: !n.jokers[k] || locked, onclick: () => { api.play('turn'); api.act({ t: 'joker', n: n.i, k }); } }, x, h('small', n.jokers[k] || (k === 'dbl' && n.dbl[me]) ? sub : 'schon benutzt')))));
    if (first) { const r = n.run[me]; if (n.gain[me] > 0) api.hit(opts.children[n.right], { k: r - 1, lv: n.fin ? 4 : r > 4 || n.gain[me] > 300 ? 3 : 2, text: n.fin ? `+${n.gain[me]}!` : '' }); else { api.play('bad'); api.buzz(60); api.shake(opts, n.fin ? 3 : 1); } }
  }
  const lockJokers = () => { for (const b of foot.querySelectorAll('.joker')) b.disabled = true; };
  return {
    destroy() { t.stop(); clearInterval(tick); clearInterval(clk); fast = null; },
    update(n, prev) {
      const fresh = key !== n.i + n.phase, sh = n.phase === 'show', first = fresh && prev?.phase === 'play' && sh; v = n; key = n.i + n.phase;
      if (fresh) { fast = null; clearInterval(tick); if (!sh) sent = n.mine !== null ? n.i : -1; if (!sh || !n.hints) fill(extra); order = []; opts.classList.remove('qlock'); }
      root.classList.toggle('qintro', n.phase === 'intro'); opts.classList.toggle('mc', n.k === 'mc' && n.phase !== 'intro'); opts.classList.toggle('cats', n.k === 'cat'); root.classList.toggle('qriddle', !!n.hints); prog.style.setProperty('--x', (n.i + (sh ? 1 : 0)) / n.n);
      t.total(n.k === 'mc' && n.phase !== 'intro' ? span(n) : n.k === 'blitz' || n.k === 'more' ? BLITZ : SLOW[n.k] || 20000); t.el.style.opacity = n.phase === 'play' ? 1 : 0;
      paint(n, prev, fresh, first); duel(); clock();
      const box = root.closest('.game'); if (box) box.dataset.verdict = !sh ? '' : (n.k === 'mc' ? n.mine === n.right : n.k === 'sort' ? n.hits[me][0] > 1 : n.gain[me] >= n.gain[o] && n.gain[me] > 0) ? 'good' : 'bad';
      return verdict(n);
    },
  };
}
