// Aufbau auf jeder Karte gleich: oben das Urteil, dann Zeit, Frage, Antworten, darunter der Duell-Streifen (links du, rechts die andere Person).
import { h, fill, timer, pc } from '../../ui/kit.js';
import { CATEGORIES } from './questions.js';
import { ROUNDS, JOKERS, BLITZ, SLOW, FOG, hintAt, fast } from './rules.js';
import { CARDS, SIGN, flagged } from './cards.js';
const plus = (n) => (n > 0 ? `+${n}` : `${n}`.replace('-', '−')), hearts = (n, all, on = '❤️') => on.repeat(Math.max(0, n)) + '🖤'.repeat(Math.max(0, all - n));
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, 15000), cat = h('span.pill'), q = h('h2.bigq'), extra = h('div.qmore'), opts = h('div.opts'), fog = h('div.qfog', { hidden: true }, h('b', '🌫️'), h('p', `${them} schickt Nebel!`)), foot = h('div.foot'), prog = h('div.qprog');
  const side = (p, name) => { const txt = h('b'), two = h('i.qdbl', '×2'), el = h('div', { class: pc(p) }, h('small', name), txt, two); return { el, txt, two }; }, sides = []; sides[me] = side(me, 'Du'); sides[o] = side(o, them);
  const strip = h('div.qduel', { 'aria-live': 'polite' }, sides[me].el, sides[o].el);
  root.append(prog, t.el, h('div.qbox', cat, q, extra), h('div.qopts', opts, fog), strip, foot);
  let v = null, sent = -1, key = '', misty = -1, mist = 0, mind = -1;
  const mineIn = () => v.mine !== null || sent === v.i;
  const pick = (x, more) => { if (sent === v.i) return false; sent = v.i; api.act({ t: 'pick', n: v.i, o: x, ...more }); duel(); return true; };
  // Der Rahmen, mit dem die Karten in cards.js arbeiten
  const c = { api, me, o, them, root, cat, q, extra, opts, foot, sides, order: [], race: null, tick: 0, keys: null, pick, mineIn, now: () => v, once: () => { if (sent === v.i) return false; sent = v.i; return true; }, say: (text) => text.replaceAll('@', them), next: () => fill(foot, nextRow()) };

  // ----- Duell-Streifen: Wer überlegt noch, wer hat getippt, wer hat Punkte geholt? Im K. o. stehen hier die Herzen. -----
  function duel() {
    const on = ['mc', 'est', 'sort', 'bet', 'all', 'bomb'].includes(v.k) || fast(v.k); strip.hidden = !on || v.phase === 'intro' || v.mode === 'team'; if (strip.hidden) return;
    for (const p of [0, 1]) {
      const { el, txt, two } = sides[p], sh = v.phase === 'show', mine = p === me, done = mine ? mineIn() : v.done[p], g = v.gain[p], was = el.dataset.s, bomb = v.k === 'bomb' && !sh, now = bomb ? (v.by === p ? 'done' : 'wait') : sh ? (g > 0 ? 'win' : 'miss') : done ? 'done' : 'wait';
      txt.textContent = v.mode === 'ko' && v.k === 'mc' ? hearts(v.life[p], v.lives, '🤍') : bomb ? (v.by === p ? '💣' : '') : sh ? `${g > 0 ? '✓' : '✗'} ${plus(g)}` : done ? (v.k === 'bet' ? ['hast gesetzt', 'hat gesetzt'] : v.k === 'mc' ? ['hast getippt', 'hat getippt'] : ['bist fertig', 'ist fertig'])[mine ? 0 : 1] : mine ? 'bist dran' : 'überlegt …';
      two.hidden = !v.two2?.[p]; el.dataset.s = now;
      if (was === 'wait' && now === 'done') { el.animate?.([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); if (p === o && !bomb) { api.play('tap'); api.buzz(8); } }
    }
  }
  const nextRow = () => { const mine = v.ok[me]; return h('button.btn.main', { disabled: mine, onclick: () => api.act({ t: 'next', n: v.i }) }, mine ? `Warte auf ${them} …` : v.phase === 'intro' ? 'Los' : 'Weiter', !mine && v.ok[o] && h('small.qready', `${them} ist bereit`)); };
  // Alles, was von der Uhr abhängt: erst die Frage lesen, dann kommen die Antworten. Beim Rätsel kommen nach und nach Hinweise.
  function clock() {
    if (!v || v.phase === 'intro') return; const sh = v.phase === 'show', wait = !sh && (v.k === 'mc' || v.k === 'sort') && !mineIn() && api.left() > (v.k === 'mc' ? v.ms : SLOW.sort);
    if (opts.classList.contains('hold') !== wait) { opts.classList.toggle('hold', wait); if (!wait && !sh) api.play('tap'); }
    if (v.hints) { const n = sh ? 3 : hintAt(api.left()); if (extra.children.length !== n + 1) { const old = extra.children.length; fill(extra, v.hints.slice(0, n + 1).map((x, i) => h('p.qhint', { class: i === n && old && !sh ? 'qneu' : '' }, x))); if (old && !sh) api.play('turn'); if (!sh) cat.textContent = `🎩 Jetzt noch ${300 - 60 * n} Punkte`; } }
  }
  const clk = setInterval(clock, 80);
  // Das Urteil ganz oben, mit Farbe. Sagt auch, wie es bei der anderen Person lief.
  function verdict(n) {
    const sh = n.phase === 'show', a = n.gain[me], b = n.gain[o];
    if (!sh) {
      if (n.k === 'bomb' && n.phase === 'play') return n.by === me ? 'Schnell, antworte!' : `${them} hat die Bombe!`;
      if (n.mode === 'team' && n.k === 'mc') return n.mine !== null && n.theirs !== null && n.mine !== n.theirs ? 'Einigt euch!' : n.slip ? 'Falsch! Noch ein Versuch' : n.mine !== null && n.theirs === null ? `Und ${them}?` : n.theirs !== null && n.mine === null ? `${them} sagt ${'ABCDE'[n.theirs]}` : '';
      return n.k === 'mc' && n.slip && n.mine === null ? 'Falsch! Noch ein Versuch' : '';
    }
    if (n.mode === 'team') return n.mine !== null && n.mine === n.theirs ? (n.mine === n.right ? 'Richtig!' : 'Falsch, Herz weg!') : 'Nicht geeinigt, Herz weg!';
    if (n.g === 'fib') return n.mine === n.right ? 'Durchschaut!' : n.mine === null ? 'Zu spät!' : n.by[n.mine].includes(o) ? 'Reingefallen!' : 'Alles erfunden!';
    if (n.k === 'mc') { const ok = n.mine === n.right, ok2 = n.theirs === n.right; return n.tie && n.life[me] === 1 && n.life[o] === 1 && !ok && !ok2 ? 'Beide raus? Stechen!' : ok ? (ok2 ? 'Beide richtig!' : n.run[me] > 2 ? `${n.run[me]}er-Serie!` : 'Richtig!') : n.mine === null ? 'Zu spät!' : ok2 ? 'Leider falsch!' : 'Beide falsch!'; }
    if (n.k === 'sort') return n.hits[me][0] === 4 ? 'Alles richtig!' : `${n.hits[me][0]} von 4 richtig`;
    if (n.k === 'bomb') return a ? `Bumm bei ${them}!` : 'Bumm!';
    return a === b ? (a ? 'Gleichstand!' : 'Keine Punkte!') : n.k === 'est' ? (a > b ? 'Du bist näher dran!' : `${them} ist näher dran!`) : a > b ? 'Du warst besser!' : `${them} war besser!`;
  }
  function paint(n, prev, fresh, first) {
    const sh = n.phase === 'show'; cat.className = 'pill';
    if (n.phase === 'intro') {
      const [name, text, badge] = ROUNDS[n.t]; cat.textContent = n.mode === 'show' ? `Runde ${n.r + 1} von ${n.rounds}` : 'Zum Schluss'; q.textContent = name; c.next();
      if (fresh) { fill(opts, h('div.rbig', badge), h('p.lead', c.say(text))); api.play('radar'); if (prev) api.burst(opts.firstChild, { lv: 2 }); } return;
    }
    if (CARDS[n.k]) { CARDS[n.k](c, n, { fresh, sh, first }); return; }
    question(n, fresh, sh, first);
  }
  // ----- Die normale Frage mit Antworten, auch für Flaggen, Rätsel, Vertrauensfrage und die Auswahl der Lügenrunde -----
  function question(n, fresh, sh, first) {
    const sign = n.sign || SIGN[n.cat], name = CATEGORIES[n.cat] || n.cat, locked = mineIn(), team = n.mode === 'team', fib = n.g === 'fib';
    if (fresh || !n.hints) cat.textContent = sh && n.g === 'world' && n.note ? n.note : n.fin ? `👑 Dein Einsatz: ${n.bet[me]}` : team ? `${hearts(n.life[0], n.lives)} Frage ${n.no} von ${n.total}` : n.mode === 'ko' ? `${sign} ${name} · Frage ${n.no}` : n.hints ? (sh ? '🎩 Rätsel' : '🎩 Jetzt noch 300 Punkte') : fib ? '🤥 Was stimmt wirklich?' : n.two ? `⭐ Doppelt! ${n.pts} Punkte` : `${sign} ${name} · ${n.pts} Punkte`;
    cat.classList.toggle('hot', n.fin || n.two); cat.classList.toggle('must', team || fib || n.two); if (fib) { const [a, b] = n.q.split('…'); fill(q, a, h('i.qgap', '?'), b); } else q.textContent = sh && n.g === 'odd' ? n.note : n.q;
    if (fresh && !n.hints) fill(extra, n.big && flagged(n.big)); if (sh && n.note && !n.g) fill(extra, h('p.qnote', n.note));
    if (fresh) mind = -1; if (mind >= 0 && !sh && !locked) { trust(n); return; }
    const spy = !sh && !team && n.on.spy;
    fill(opts, n.o.map((text, k) => h('button.opt', { disabled: sh || (locked && !team) || n.hid?.includes(k) || k === n.own, class: [n.mine === k && 'picked ' + pc(me), sh && (k === n.right ? 'right' : 'qno'), !sh && n.hid?.includes(k) && 'gone', !sh && k === n.own && 'qown', fresh && !sh && 'in'].filter(Boolean).join(' '), style: { '--i': k }, onclick: (e) => choose(n, k, e.currentTarget) },
      h('em', sh && k === n.right ? '✓' : sh && n.mine === k ? '✗' : 'ABCDE'[n.own >= 0 && k > n.own && !sh ? k - 1 : k]), h('span', text, sh && n.by?.[k].length > 0 && h('small', n.by[k].includes(me) ? 'deine Lüge' : `Lüge von ${them}`)), (sh || team || spy) && h('span.who', n.mine === k && h('i', { class: pc(me) }, 'Du'), n.theirs === k && h('i', { class: pc(o) }, them)))));
    if (sh) { c.next(); if (n.g === 'trust') fill(extra, h('p.qnote', n.tip[me] === null ? 'Kein Tipp abgegeben' : `Dein Tipp: ${them} weiß es${n.tip[me] ? '' : ' nicht'}. ${n.tip[me] === (n.theirs === n.right) ? 'Stimmt, +100!' : 'Daneben.'}`)); } else fill(foot, !n.fin && !fib && jokers(n, locked));
    if (first) {
      const r = n.run[me], good = team ? n.gain[me] > 0 : n.mine === n.right;
      if (fib && n.theirs !== null && n.by[n.theirs].includes(me)) { api.hit(opts.children[n.theirs], { lv: 4, text: 'Reingelegt!' }); api.toast(`${them} ist auf deine Lüge reingefallen!`, 2200); } else if (good) api.hit(opts.children[n.right], { k: Math.max(0, r - 1), lv: n.fin ? 4 : r > 4 || n.gain[me] > 300 ? 3 : 2, text: n.fin ? `+${n.gain[me]}!` : n.on.steal ? 'Geklaut!' : '' }); else { api.play('bad'); api.buzz(60); api.shake(opts, n.fin || n.mode === 'ko' ? 3 : 1); }
      if (n.theirOn?.steal && n.theirs === n.right && n.mode !== 'ko') api.toast(`${them} klaut dir 100 Punkte!`, 2200);
    }
  }
  function choose(n, k, el) {
    if (n.g === 'trust') { mind = k; api.play('tap'); trust(n); return; }
    if (n.mode === 'team') { if (n.mine !== k) { api.play('tap'); api.buzz(12); api.act({ t: 'pick', n: n.i, o: k, left: 0 }); } return; }
    if (n.on.again) { if (el.disabled) return; for (const b of opts.children) b.disabled = true; el.classList.add('picked', pc(me)); api.play('tap'); api.act({ t: 'pick', n: n.i, o: k, left: api.left() }); return; } // kann noch falsch sein, darum bleibt die Karte offen
    if (pick(k, { left: api.left() })) { el.classList.add('picked', pc(me)); for (const b of opts.children) b.disabled = true; lockJokers(); api.play('tap'); api.buzz(15); }
  }
  // Zweiter Schritt der Vertrauensfrage
  function trust(n) {
    const say = (w) => () => { if (!pick(mind, { left: api.left(), w })) return; for (const b of opts.querySelectorAll('button')) b.disabled = true; lockJokers(); api.play('turn'); api.buzz(15); };
    fill(opts, h('div.qtrust', h('button.opt.picked', { class: pc(me), onclick: () => { mind = -1; question(n, false, false, false); } }, h('em', 'ABCD'[mind]), h('span', n.o[mind]), h('small', 'ändern')), h('p.lead', `Weiß ${them} das auch?`), h('div.two.bz', h('button.btn.no', { onclick: say(false) }, 'Nein'), h('button.btn.yes', { onclick: say(true) }, 'Ja')))); lockJokers();
  }
  // ----- Joker: die, die man sich vorher ausgesucht hat -----
  const NOW = { again: 'aktiv', spy: 'aktiv', dbl: 'läuft!', steal: 'läuft!' };
  const jokers = (n, locked) => { const all = Object.keys(n.jokers); return all.length > 0 && h('div.qjok', { style: { '--n': all.length } }, all.map((k) => { const on = !!n.on[k], late = k === 'fog' && n.done[o]; return h('button.btn.joker', { class: on && NOW[k] ? 'on' : '', 'aria-label': `${JOKERS[k][1]}: ${c.say(JOKERS[k][2])}`, disabled: !n.jokers[k] || (locked && n.mode !== 'team') || late, onclick: () => { api.play(k === 'fog' ? 'splash' : 'turn'); api.buzz(20); api.act({ t: 'joker', n: n.i, k }); } }, h('b', JOKERS[k][0]), h('small', on && NOW[k] ? NOW[k] : n.jokers[k] ? JOKERS[k][1] : 'weg')); })); };
  const lockJokers = () => { for (const b of foot.querySelectorAll('.joker')) b.disabled = true; };
  // Nebel: Die Antworten sind fünf Sekunden lang verdeckt.
  function weather(n) { const on = n.k === 'mc' && n.phase === 'play' && n.fog && !mineIn(); if (!on) { clearTimeout(mist); fog.hidden = true; return; } if (misty === n.i) return; misty = n.i; fog.hidden = false; api.play('splash'); api.buzz([30, 30, 60]); mist = setTimeout(() => { fog.hidden = true; }, FOG); }
  return {
    destroy() { t.stop(); clearInterval(c.tick); clearInterval(clk); clearTimeout(mist); c.keys?.stop(); c.race = null; },
    update(n, prev) {
      const fresh = key !== n.i + n.phase, sh = n.phase === 'show', first = fresh && prev?.phase === 'play' && prev.i === n.i && sh; v = n; key = n.i + n.phase;
      if (fresh) { c.race = null; clearInterval(c.tick); c.keys?.stop(); c.keys = null; if (!sh) sent = n.mine !== null ? n.i : -1; if (!sh || !n.hints) fill(extra); c.order = []; opts.classList.remove('qlock'); } else if (n.mine === null && n.k === 'mc' && n.slip && sent === n.i) sent = -1;
      root.classList.toggle('qintro', n.phase === 'intro'); for (const [k, on] of [['mc', n.k === 'mc' && n.phase !== 'intro'], ['cats', n.k === 'cat'], ['qtiles', n.k === 'load' || n.k === 'topics'], ['qthin', n.k === 'topics']]) opts.classList.toggle(k, on); root.classList.toggle('qriddle', !!n.hints); root.classList.toggle('qtyping', n.k === 'fib' && n.mine === null); prog.style.setProperty('--x', Math.max(0, n.at)); prog.hidden = n.at < 0;
      t.total(n.phase === 'intro' ? 6000 : n.k === 'mc' ? n.ms : fast(n.k) ? BLITZ : n.k === 'bomb' ? 0 : SLOW[n.k] || 20000); t.el.style.opacity = n.phase === 'play' && n.k !== 'bomb' ? 1 : 0;
      paint(n, prev, fresh, first); duel(); clock(); weather(n);
      const box = root.closest('.game'); if (box) box.dataset.verdict = !sh ? '' : (n.mode === 'team' ? n.gain[me] > 0 : n.k === 'mc' ? n.mine === n.right : n.k === 'sort' ? n.hits[me][0] > 1 : n.gain[me] >= n.gain[o] && n.gain[me] > 0) ? 'good' : 'bad';
      return verdict(n);
    },
  };
}
