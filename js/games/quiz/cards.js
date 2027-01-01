// Die einzelnen Kartenarten außer der normalen Frage. Jede bekommt den Rahmen c (Elemente, Namen, Hilfen) und die Sicht n,
// dazu f.fresh (Karte ist neu), f.sh (Auflösung) und f.first (Auflösung kam gerade).
import { h, fill, pc, softKeys } from '../../ui/kit.js';
import { store } from '../../room/store.js';
import { CATEGORIES } from './questions.js';
import { FACTS, GUESSES, TABLES } from './shows.js';
import { LIES, DUOS } from './fun.js';
import { ROUNDS, JOKERS, BAG, TAKE, WALL, NET, LIE, truth, ranked, stake, either } from './rules.js';
export const SIGN = ['🌍', '🌿', '🔬', '🏛️', '🎭', '🎬', '🍝', '⚽', '🎲', '🎵', '💻', '💬', '🐾', '🦴', '🤯', '🌟', '💍', '🛍️', '🎮', '🏰', '🥨', '🗯️'];
export const num = (n, u) => `${u ? n.toLocaleString('de-DE') : n >= 1500 && n < 2030 ? n : n.toLocaleString('de-DE')}${u ? ` ${u}` : ''}`;
const pop = (el, from = 'scale(1.25)', ms = 300) => el?.animate?.([{ transform: from }, { transform: 'none' }], { duration: ms, easing: 'ease-out' });

// Auswahl zum Antippen: Kacheln an- und ausschalten, bis genug gewählt sind. Ist schon alles voll, fliegt die älteste Wahl raus.
function chooser(c, n, { items, take, start, tile, done }) {
  const sel = [...start], locked = c.mineIn(), go = h('button.btn.main');
  const put = () => { [...c.opts.children].forEach((b, i) => { const on = sel.includes(items[i]); b.classList.toggle('on', on); b.classList.toggle(pc(c.me), on); b.setAttribute('aria-pressed', String(on)); }); go.disabled = locked || sel.length < take; go.textContent = locked ? `Warte auf ${c.them} …` : sel.length < take ? `Noch ${take - sel.length}` : 'Fertig'; };
  fill(c.opts, items.map((k, i) => h('button.qtile', { disabled: locked, style: { '--i': i }, onclick: () => { if (c.mineIn()) return; const at = sel.indexOf(k); if (at >= 0) sel.splice(at, 1); else { if (sel.length >= take) sel.shift(); sel.push(k); } c.api.play(at >= 0 ? 'tap' : 'good'); c.api.buzz(10); put(); } }, tile(k))));
  go.addEventListener('click', () => { if (sel.length === take && c.pick(sel)) { done?.(sel); c.api.play('turn'); for (const b of c.opts.children) b.disabled = true; go.disabled = true; go.textContent = `Warte auf ${c.them} …`; } });
  fill(c.foot, go); put();
}
// Das große Wort unter der Frage. Eine Flagge allein wird noch größer.
export const flagged = (text) => h('div.qbig', { class: /\p{L}/u.test(text) ? '' : 'solo' }, text);
// Auswählen, wenn nur einer dran ist. Der andere sieht dieselben Karten.
const choose = (c, n, x) => (e) => { if (!c.once()) return; e.currentTarget.classList.add('picked', pc(c.me)); c.api.play('good'); c.api.buzz(15); c.api.act({ t: 'choose', n: n.i, c: x }); };

// ----- Blitzrunden laufen ganz auf dem eigenen Handy, das Ergebnis geht am Ende raus -----
function race(c, n) {
  const { api, q, opts } = c, k = n.k, got = [], list = n.list, box = h('div.bzcard'), score = h('div.bzscore'), last = h('p.qlast', '\u00a0'), token = {}; let run = 0; c.race = token;
  const wait = () => fill(opts, h('div.rbig', '🏁'), h('p.lead', 'Fertig! Gleich kommt das Ergebnis.')), end = () => { if (c.race !== token) return; c.race = null; clearInterval(c.tick); c.pick(got); wait(); };
  const A = h('button.btn'), B = h('button.btn');
  const show = () => {
    if (got.length >= list.length) { end(); return; }
    const e = list[got.length], neu = k !== 'blitz' && (!got.length || list[got.length - 1][0] !== e[0]); if (neu && got.length) { api.play('turn'); pop(q); }
    if (k === 'blitz') fill(box, FACTS[e][0]); else if (k === 'dis') { const d = DUOS[e[0]]; q.textContent = either(d); A.textContent = d[0]; B.textContent = d[1]; fill(box, h('b', d[4 + e[1]][e[2]])); } else { const tb = TABLES[e[0]]; q.textContent = tb.ask; A.textContent = tb.rows[e[1]][0]; B.textContent = tb.rows[e[2]][0]; }
    (k === 'more' ? A.parentNode : box).animate?.([{ transform: 'translateY(26px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-out' });
  };
  const say = (x) => (ev) => {
    ev.preventDefault(); if (c.race !== token) return; const e = list[got.length], ok = truth(k, e) === x; got.push(x); run = ok ? run + 1 : 0; score.append(h('i', { class: ok ? 'yes' : 'no' }));
    if (k === 'more') { const tb = TABLES[e[0]], [a, b] = [e[1], e[2]].map((r) => tb.rows[r]); last.textContent = `${ok ? '✓' : '✗'} ${a[0]}: ${tb.show(a[1])}, ${b[0]}: ${tb.show(b[1])}`; last.className = `qlast ${ok ? 'good' : 'bad'}`; }
    const el = k === 'blitz' ? box : ev.currentTarget; if (ok) api.hit(el, { k: run - 1, lv: run > 4 ? 2 : 1, text: run > 4 ? `${run}er-Serie!` : '' }); else { api.play('bad'); api.buzz(40); api.shake(k === 'more' ? A.parentNode : box, 2); } show();
  };
  A.addEventListener('pointerdown', say(true)); B.addEventListener('pointerdown', say(false));
  if (k === 'more') { A.classList.add('pa1'); B.classList.add('pa2'); fill(opts, h('div.qpair', A, B), last, score); } else if (k === 'dis') { A.classList.add('pa1'); B.classList.add('pa2'); fill(opts, box, h('div.two.bz', A, B), score); } else { A.textContent = 'Stimmt'; B.textContent = 'Quatsch'; A.classList.add('yes'); B.classList.add('no'); q.textContent = 'Stimmt das?'; fill(opts, box, h('div.two.bz', B, A), score); }
  show(); c.tick = setInterval(() => { if (!api.paused() && api.left() > 0 && api.left() < NET) end(); }, 80);
}
function raceCard(c, n, f) {
  c.cat.textContent = ROUNDS[n.t][0];
  if (f.sh) { c.q.textContent = 'So viele waren richtig'; fill(c.opts, h('div.duel', [c.me, c.o].map((p) => h('div', { class: pc(p) + (n.gain[p] >= n.gain[1 - p] ? ' best' : '') }, h('div.bigres', n.hits[p] ? n.hits[p][0] : 0), h('small', `von ${n.hits[p]?.[1] ?? 0}`))))); c.next(); if (f.first) { if (n.gain[c.me] >= n.gain[c.o] && n.gain[c.me]) c.api.hit(c.opts.querySelector('.bigres'), { lv: 3 }); else c.api.play('bad'); } } else if (n.mine !== null) fill(c.opts, h('div.rbig', '🏁'), h('p.lead', 'Fertig! Gleich kommt das Ergebnis.')); else if (f.fresh) { fill(c.foot); race(c, n); }
}
// ----- Schätzen: Regler plus Feinknöpfe -----
function guess(c, n) {
  const { api, opts } = c, [, , u, lo, hi, st] = GUESSES[n.q]; let x = lo + Math.round((hi - lo) / 2 / st) * st;
  const out = h('b.gval'), track = h('div.gtrack', h('i.gfill'), h('i.gknob')), put = () => { out.textContent = num(x, u); track.style.setProperty('--x', (x - lo) / (hi - lo)); }, set = (v) => { const y = Math.max(lo, Math.min(hi, lo + Math.round((v - lo) / st) * st)); if (y !== x) api.buzz(4); x = y; put(); };
  const at = (e) => { const b = track.getBoundingClientRect(); set(lo + (e.clientX - b.left) / b.width * (hi - lo)); };
  track.addEventListener('pointerdown', (e) => { track.setPointerCapture(e.pointerId); at(e); }); track.addEventListener('pointermove', (e) => { if (track.hasPointerCapture(e.pointerId)) at(e); });
  const fine = (d, s) => h('button.round', { 'aria-label': d > 0 ? 'Mehr' : 'Weniger', onclick: () => { api.play('tap'); set(x + d * st); } }, s);
  fill(opts, h('div.grow', fine(-1, '−'), out, fine(1, '+')), track, h('div.ends', h('small', num(lo, u)), h('small', num(hi, u))));
  const b = h('button.btn.main', { onclick: () => { if (c.pick(x)) { api.play('good'); b.disabled = true; b.textContent = `Warte auf ${c.them} …`; opts.classList.add('qlock'); } } }, 'Einloggen'); fill(c.foot, b); put();
}
function guessShow(c, n, first) {
  const [, real, u, lo, hi] = GUESSES[n.q], pin = (v, cls, name, d) => v !== null && h('span.gpin', { class: cls, style: { '--x': (v - lo) / (hi - lo), '--d': d } }, h('small', name), h('b', num(v, u)));
  fill(c.opts, h('div.gline', { class: first ? 'go' : '' }, pin(n.mine, pc(c.me), 'Du', '0s'), pin(n.theirs, pc(c.o) + ' low', c.them, '.35s'), pin(real, 'truth', 'Richtig', '1s')));
}
// ----- Sortieren: in der richtigen Reihenfolge antippen, nochmal tippen nimmt zurück -----
function sorter(c, n) {
  const { api } = c, tb = TABLES[n.q.t], lock = c.mineIn(), chosen = n.mine || c.order, say = ['Tippe an, was auf Platz 1 gehört', 'Und auf Platz 2?', 'Und auf Platz 3?', 'Und zuletzt?', 'Passt alles? Dann gib ab.'][chosen.length]; fill(c.extra, h('p.qstep', lock ? 'Abgegeben' : say));
  fill(c.opts, n.q.rows.map((r) => { const k = chosen.indexOf(r); return h('button.opt.srt', { disabled: lock, class: k >= 0 ? 'picked ' + pc(c.me) : '', onclick: () => { if (k >= 0) { c.order = c.order.slice(0, k); api.play('tap'); } else { c.order.push(r); api.play('good'); api.buzz(12); } sorter(c, n); } }, h('em', k >= 0 ? k + 1 : ''), h('span', tb.rows[r][0])); }));
  fill(c.foot, h('button.btn.main', { disabled: lock || c.order.length < 4, onclick: () => { if (c.pick(c.order)) { api.play('turn'); sorter(c, n); } } }, lock ? `Warte auf ${c.them} …` : 'Abgeben'));
}
function sortShow(c, n) {
  const tb = TABLES[n.q.t]; fill(c.extra);
  fill(c.opts, ranked(n.q).map((r, i) => { const hit = (l) => l?.[i] === r; return h('div.opt.srt.in', { class: hit(n.mine) ? 'right' : 'qno', style: { '--i': i } }, h('em', i + 1), h('span', tb.rows[r][0], h('small', tb.show(tb.rows[r][1]))), h('span.who', hit(n.mine) && h('i', { class: pc(c.me) }, '✓ Du'), hit(n.theirs) && h('i', { class: pc(c.o) }, `✓ ${c.them}`))); }));
}

export const CARDS = {
  load(c, n, f) {
    c.cat.textContent = 'Jeder nur einmal einsetzbar'; c.q.textContent = `Such dir ${TAKE[n.mode]} Joker aus`; if (!f.fresh) { if (n.mine === null) return; }
    const bag = BAG[n.mode], old = (store.get('quizjok') || []).filter((k) => bag.includes(k)).slice(-TAKE[n.mode]);
    if (f.fresh) chooser(c, n, { items: bag, take: TAKE[n.mode], start: n.mine || old, tile: (k) => [h('b', JOKERS[k][0]), h('strong', JOKERS[k][1]), h('small', c.say(JOKERS[k][2]))], done: (l) => store.set('quizjok', l) });
  },
  topics(c, n, f) {
    c.cat.textContent = `${c.them} sucht auch ${n.take === 1 ? 'eins' : n.take} aus`; c.q.textContent = n.take === 1 ? 'Welches Thema soll auf die Wand?' : `Welche ${n.take} Themen sollen auf die Wand?`;
    if (f.fresh) chooser(c, n, { items: n.offer, take: n.take, start: n.mine || [], tile: (k) => [h('b', SIGN[k]), h('strong', CATEGORIES[k])] });
  },
  next(c, n, f) {
    const my = n.by === c.me; c.cat.textContent = `Runde ${n.r + 1} von ${n.rounds}`; c.q.textContent = my ? 'Was spielen wir als Nächstes?' : `${c.them} sucht die nächste Runde aus …`;
    if (f.fresh) { fill(c.opts, n.pick.map((t, i) => h('button.qround.in', { disabled: !my, style: { '--i': i }, onclick: choose(c, n, t) }, h('b', ROUNDS[t][2]), h('span', h('strong', ROUNDS[t][0]), h('small', c.say(ROUNDS[t][1])))))); fill(c.foot, h('p.hint', n.tied ? '' : my ? 'Du liegst hinten, darum darfst du wählen.' : `${c.them} liegt hinten und darf darum wählen.`)); }
  },
  cat(c, n, f) {
    const my = n.by === c.me; c.cat.textContent = n.mode === 'team' ? `Themen ${n.r + 1} von ${n.rounds}` : 'Themenrunde'; c.q.textContent = my ? 'Welches Thema?' : `${c.them} sucht das Thema aus …`;
    const key = n.cats.join(); if (!f.fresh && c.cats === key) return; if (!f.fresh) c.api.play('flip'); c.cats = key;
    fill(c.opts, n.cats.map((k, i) => h('button.opt.catopt.in', { disabled: !my, style: { '--i': i }, onclick: choose(c, n, k) }, h('b', SIGN[k]), h('span', CATEGORIES[k]))));
    fill(c.foot, my && h('button.btn.quiet', { disabled: n.spun, onclick: () => c.api.act({ t: 'spin', n: n.i }) }, n.spun ? 'Schon neu gemischt' : 'Andere Themen zeigen'));
  },
  wall(c, n, f) {
    const my = n.by === c.me; c.cat.textContent = `Noch ${n.open.filter(Boolean).length} Felder`; c.q.textContent = my ? 'Such ein Feld aus' : `${c.them} sucht ein Feld aus …`; fill(c.foot);
    if (f.fresh) fill(c.opts, n.cats.map((k, r) => h('div.qwall', h('span', h('b', SIGN[k]), h('small', CATEGORIES[k])), WALL.map((w, i) => h('button', { disabled: !my || !n.open[r * 3 + i], class: n.open[r * 3 + i] ? 'open' : '', 'aria-label': `${CATEGORIES[k]} ${w}`, onclick: choose(c, n, r * 3 + i) }, n.open[r * 3 + i] ? w : '')))));
  },
  bet(c, n) {
    c.cat.textContent = 'Wie viel setzt du?'; c.cat.classList.add('hot'); c.q.textContent = `${SIGN[n.cat]} ${CATEGORIES[n.cat]}`; const locked = c.mineIn();
    fill(c.opts, h('p.lead', 'Richtig: Du gewinnst den Einsatz. Falsch: Er ist weg.'), ['Vorsichtig', 'Mutig', 'Alles oder nichts'].map((x, k) => h('button.opt.betopt', { disabled: locked, class: n.mine === k ? 'picked ' + pc(c.me) : '', onclick: (e) => { if (c.pick(k)) { e.currentTarget.classList.add('picked', pc(c.me)); c.api.play('turn'); c.api.buzz(30); } } }, h('span', x), h('b', stake(n.points[c.me], k))))); fill(c.foot);
  },
  blitz: raceCard, more: raceCard, dis: raceCard,
  est(c, n, f) {
    c.cat.textContent = ROUNDS.est[0]; c.q.textContent = GUESSES[n.q][0];
    if (f.sh) { guessShow(c, n, f.first); c.next(); if (f.first) setTimeout(() => { if (c.now().i !== n.i || c.api.over()) return; if (n.gain[c.me] >= 200) c.api.hit(c.opts.querySelector('.truth'), { lv: n.gain[c.me] >= 300 ? 4 : 2, text: n.gain[c.me] >= 300 ? 'Volltreffer!' : '' }); else c.api.play('bad'); }, 1250); } else if (f.fresh) { if (n.mine === null) guess(c, n); else { fill(c.opts, h('p.lead', `Abgegeben: ${num(n.mine, GUESSES[n.q][2])}`)); fill(c.foot); } }
  },
  sort(c, n, f) {
    c.cat.textContent = 'Der Reihe nach'; c.q.textContent = TABLES[n.q.t].sort;
    if (f.sh) { sortShow(c, n); c.next(); if (f.first) { if (n.hits[c.me][0] > 1) c.api.hit(c.opts.querySelector('.right') || c.opts, { lv: n.hits[c.me][0], text: n.hits[c.me][0] === 4 ? 'Perfekt!' : '' }); else c.api.play('bad'); } } else if (f.fresh || n.mine !== null) sorter(c, n);
  },
  // ----- Alle finden: neun Felder, alles Passende antippen -----
  all(c, n, f) {
    c.cat.textContent = f.sh ? `${n.num} waren richtig` : 'Tippe alle an'; c.cat.classList.add('must'); c.q.textContent = n.ask;
    if (f.sh) {
      const tag = (p, l, i) => l?.includes(i) && h('i', { class: pc(p) }, p === c.me ? 'Du' : c.them);
      fill(c.opts, h('div.qgrid', n.items.map((w, i) => h('div.qcell', { class: n.good[i] ? 'right' : 'qno' }, h('span', w), h('span.who', tag(c.me, n.mine, i), tag(c.o, n.theirs, i)))))); c.next();
      if (f.first) { if (n.gain[c.me] > 0) c.api.hit(c.opts.querySelector('.right'), { lv: n.hits[c.me][0] === n.num ? 4 : 2, text: n.gain[c.me] > n.num * 40 ? 'Alle erwischt!' : '' }); else c.api.play('bad'); } return;
    }
    if (!f.fresh) return; const sel = new Set(n.mine || []), lock = n.mine !== null, go = h('button.btn.main', { disabled: lock }), put = () => { go.textContent = lock ? `Warte auf ${c.them} …` : sel.size ? `${sel.size} abgeben` : 'Abgeben'; go.disabled = lock || !sel.size; };
    fill(c.opts, h('div.qgrid', n.items.map((w, i) => h('button.qcell.in', { disabled: lock, class: sel.has(i) ? 'picked ' + pc(c.me) : '', style: { '--i': i }, onclick: (e) => { const on = !sel.has(i); if (on) sel.add(i); else sel.delete(i); e.currentTarget.classList.toggle('picked', on); e.currentTarget.classList.toggle(pc(c.me), on); c.api.play(on ? 'good' : 'tap'); c.api.buzz(8); put(); } }, h('span', w)))));
    go.addEventListener('click', () => { if (c.pick([...sel])) { c.api.play('turn'); go.disabled = true; go.textContent = `Warte auf ${c.them} …`; c.opts.classList.add('qlock'); } }); fill(c.foot, go); put();
  },
  // ----- Lügenrunde: erst eine falsche Antwort erfinden. Danach kommt die Auswahl als normale Frage. -----
  fib(c, n, f) {
    const [text] = LIES[n.q], [a, b] = text.split('…'); c.cat.textContent = 'Erfinde eine Antwort, die echt klingt'; c.cat.classList.add('must'); fill(c.q, a, h('i.qgap', '?'), b);
    if (n.mine !== null) { if (c.keys) { c.keys.stop(); c.keys = null; } fill(c.opts, h('div.qlie', h('small', 'Deine Lüge'), h('b', { class: pc(c.me) }, n.mine))); fill(c.foot, h('p.hint.dots', `Warte auf ${c.them}`)); return; }
    if (f.fresh) {
      const send = () => { const w = input.value.trim(); if (!w || c.now().mine !== null) return; c.api.act({ t: 'pick', n: n.i, o: w }); };
      const keys = c.keys = softKeys({ label: 'OK', done: send }), input = keys.field(h('input.field', { maxLength: LIE, placeholder: 'Deine Lüge …', autocomplete: 'off', spellcheck: false, 'aria-label': 'Deine erfundene Antwort' }));
      fill(c.opts, h('form.guess', { onsubmit: (e) => { e.preventDefault(); send(); } }, input, h('button.btn.quiet', { type: 'button', onclick: () => { input.value = n.idea; c.api.play('flip'); pop(input, 'scale(1.06)', 200); } }, 'Idee?'))); fill(c.foot, keys.el); keys.use(input); c.field = input; c.near = n.near;
    } else if (n.near > c.near) { c.near = n.near; c.api.play('bad'); c.api.shake(c.field, 2); c.api.toast('Das ist die Wahrheit! Erfinde etwas Falsches.', 2600); c.field.value = ''; }
  },
  // ----- Heiße Bombe: Wer sie hat, antwortet. Richtig gibt sie weiter. -----
  bomb(c, n, f) {
    const my = n.by === c.me;
    if (f.sh) { c.cat.textContent = 'Bumm!'; c.q.textContent = my ? 'Die Bombe war bei dir' : `Die Bombe war bei ${c.them}`; fill(c.extra); fill(c.opts, h('div.qboom', '💥')); c.next(); if (f.first) { c.api.play('boom'); c.api.buzz([60, 40, 160]); c.api.shake(c.root, 4); if (!my) c.api.hit(c.opts.firstChild, { lv: 3, text: '+250' }); } return; }
    const neu = f.fresh || c.m !== n.n, bad = neu && !f.fresh && n.was?.p === c.me && !n.was.ok; c.m = n.n; if (!neu) return;
    c.cat.textContent = my ? '💣 Schnell, bei dir!' : `💣 ${c.them} ist dran`; c.cat.classList.toggle('hot', my); c.q.textContent = n.q.q; fill(c.extra, n.q.big && flagged(n.q.big));
    const open = () => { if (c.now().i === n.i && c.m === n.n) for (const b of c.opts.querySelectorAll('.opt')) b.disabled = false; };
    fill(c.opts, h('div.qgrid.q2', { class: n.q.o.length === 2 ? 'duo' : '' }, n.q.o.map((w, i) => h('button.opt', { disabled: !my || bad, onclick: (e) => { const el = e.currentTarget; if (c.hot === n.n) return; c.hot = n.n; el.classList.add('picked', pc(c.me)); c.api.play('tap'); c.api.act({ t: 'pick', n: n.i, m: n.n, o: i }); } }, h('span', w)))), h('p.qlast', { class: n.was ? (n.was.ok ? 'good' : 'bad') : '' }, n.was && !f.fresh ? (n.was.ok ? `✓ ${n.was.w}` : `✗ Richtig war: ${n.was.w}`) : '\u00a0'));
    if (bad) setTimeout(open, 900); if (f.fresh) { fill(c.foot); c.hot = -1; return; }
    if (n.was.ok) { c.api.play(my ? 'turn' : 'good'); c.api.buzz(my ? [30, 30, 30] : 12); if (!my) c.api.hit(c.sides[c.o].el, { k: n.n, lv: 1 }); } else { c.api.play('bad'); if (bad) { c.api.buzz(50); c.api.shake(c.opts, 2); } }
  },
};
