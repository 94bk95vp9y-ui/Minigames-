import { h, fill, pc } from '../../ui/kit.js';
import { read, LONG } from './rules.js';
import { load, MAX } from './words.js';
const NET = 700, KEYS = ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM<'];
const BOMB = `<svg viewBox="0 0 200 200" fill="none" aria-hidden="true"><path class="wick" d="M128 48C140 18 168 20 172 42S190 60 194 34" stroke="#fff3dc" stroke-width="9" pathLength="100"/><path d="M104 30l38 20-12 24-38-20z" fill="#17130e"/><circle cx="96" cy="118" r="76" fill="#17130e"/><path d="M41 96c7-22 20-34 38-40" stroke="#fff3dc" stroke-width="9"/><g class="spark"><path d="M0-26 6-9 22-14 12 0 22 14 6 9 0 26-6 9-22 14-12 0-22-14-6-9z" fill="#ffc81e"/><circle r="6" fill="#fff3dc"/></g></svg>`;
export default function mount(root, api) {
  const me = api.me, o = 1 - me; let v = null, cur = '', sent = -1, seenWord = 0, boomAt = -1e4, dead = false, ready = false, live = '', beat = 0, tried = -1, told = '', keyEls = {};
  const lives = [me, o].map((p) => ({ p, el: h('div.lives', { class: pc(p) }) })), bomb = h('div.bomb', { svg: BOMB }), pre = h('b.bpre'), field = h('div.btype'), msg = h('p.hint.bmsg'), hist = h('div.bhist'), chain = h('span.bchain');
  const skip = h('button.bskip', { onclick: () => { if (mine() && v.skips[me]) { sent = v.n; api.play('turn'); api.act({ t: 'skip', n: v.n }); } } }), board = h('div.barena', bomb, chain);
  bomb.append(pre); const wick = bomb.querySelector('.wick'), spark = bomb.querySelector('.spark');
  const key = (k, text, cls, name) => h('button', { class: cls, 'aria-label': name, onpointerdown: (e) => { e.preventDefault(); press(k); } }, text);
  const kb = h('div.keys.bkeys', KEYS.map((row) => h('div', [...row].map((k) => keyEls[k] = key(k, k === '<' ? '⌫' : k, k === '<' ? 'wide' : '', k === '<' ? 'Löschen' : undefined)))), h('div.last4', skip, keyEls['>'] = key('>', 'OK', 'enter', 'Wort abschicken'))); // unten rechts sitzt OK wie die Eingabetaste am Handy
  root.classList.add('bombstage'); root.append(h('div.livesrow', lives.map((l) => l.el)), board, field, msg, hist, kb);
  const mine = () => v?.phase === 'play' && v.turn === me && sent !== v.n && !dead, left = () => Math.max(0, api.left() - NET);
  function show() {
    const my = v.phase === 'play' && v.turn === me, word = my ? v.pre + cur : v.pre + live;
    field.className = `btype ${v.phase === 'play' ? pc(v.turn) : ''}`; fill(field, v.phase === 'play' ? [...word].map((c, i) => h('span', { class: i < v.pre.length ? 'fix' : '' }, c)) : '', my && h('i.caret')); field.style.setProperty('--len', Math.max(9, word.length + 1));
    if (my && word !== told) { told = word; api.fx({ n: v.n, w: cur }); }
  }
  function no(text) { msg.textContent = text; api.play('bad'); api.shake(field, 2); }
  function press(k) {
    if (!mine()) return;
    if (k === '<') { cur = cur.slice(0, -1); api.play('tap'); } else if (k === '>') { go(); return; } else if (v.pre.length + cur.length < MAX) { cur += k; api.play('tap'); }
    msg.textContent = ''; show();
  }
  function go(max) { const { w, from, bad } = read(v, v.pre + cur, max); if (bad) { no(bad); return false; } sent = v.n; api.act({ t: 'word', n: v.n, w, from }); const n = v.n; setTimeout(() => { if (sent === n && v.n === n) sent = -1; }, 2500); return true; }
  const onKey = (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; const k = e.key === 'Enter' ? '>' : e.key === 'Backspace' ? '<' : e.key === 'ß' ? 'ß' : e.key.toUpperCase(); if (k === 'ß') { press('S'); press('S'); } else if (keyEls[k]) { e.preventDefault(); press(k); } };
  addEventListener('keydown', onKey);
  // Zündschnur, Wackeln und Ticken folgen der Restzeit
  const clock = setInterval(() => {
    if (!v || v.phase !== 'play' || api.over()) return;
    const l = left(), q = Math.min(1, l / v.fuse), now = performance.now(); wick.style.strokeDasharray = `${q * 100} 200`;
    const pt = wick.getPointAtLength(wick.getTotalLength() * q); spark.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${now / 4 % 360}) scale(${0.85 + Math.random() * 0.4})`);
    board.style.setProperty('--heat', (1 - q).toFixed(2)); bomb.classList.toggle('hot', q < 0.35);
    if (!api.paused() && now > beat) { beat = now + (q < 0.2 ? 170 : q < 0.4 ? 330 : 800); api.play(q < 0.4 ? 'tick' : 'tock'); if (q < 0.4) api.bump(bomb, 1.06); }
    // Letzte Rettung: ein fertig getipptes Wort zählt noch, auch mit einem Tippfehler
    if (l < 180 && mine() && cur && tried !== v.n) { tried = v.n; if (!read(v, v.pre + cur, 1).bad) go(1); }
  }, 60);
  const boot = () => load().then(() => { ready = true; if (!dead && v?.phase === 'load' && !v.ok[me]) api.act({ t: 'ok' }); }).catch(() => { if (!dead) { msg.textContent = 'Wörterbuch lädt nicht. Neuer Versuch …'; setTimeout(boot, 3000); } });
  boot();
  return {
    destroy() { dead = true; clearInterval(clock); removeEventListener('keydown', onKey); },
    wait: () => Math.max(0, boomAt + 1500 - performance.now()),
    fx(d) { if (v?.phase === 'play' && v.turn === o && d.n === v.n && typeof d.w === 'string') { live = d.w.slice(0, MAX); show(); } },
    update(n, prev) {
      v = n; const word = prev && n.last && n.last.n !== seenWord ? n.last : null; seenWord = n.last?.n || 0;
      if (n.phase === 'load' && ready && !n.ok[me]) api.act({ t: 'ok' });
      if (!prev || prev.n !== n.n) { cur = ''; live = ''; told = ''; msg.textContent = ''; }
      const boom = prev && n.phase === 'boom' && prev.phase !== 'boom', used = n.phase === 'play';
      for (const l of lives) fill(l.el, h('span', l.p === me ? 'Du' : api.names[l.p]), h('div', Array.from({ length: n.max }, (_, i) => h('i', { class: i < n.hearts[l.p] ? '' : boom && n.lost === l.p && i === n.hearts[l.p] ? 'off crack' : 'off' }, '♥'))));
      if (!used) board.style.setProperty('--heat', 0); board.className = `barena ${n.phase} ${used ? (n.turn === me ? 'left' : 'right') : ''}`; pre.textContent = n.phase === 'load' ? '…' : n.pre; pre.className = `bpre l${n.pre.length}`;
      if (prev && prev.pre !== n.pre) api.bump(pre, 1.6);
      fill(chain, n.rally > 2 ? `Kette ${n.rally}` : ''); if (prev && n.rally > 2 && n.rally !== prev.rally) api.bump(chain, 1.4);
      const list = n.used.slice(-3).map((w) => h('span', w)); fill(hist, n.phase === 'boom' ? [h('small', 'Möglich war zum Beispiel'), n.tips.map((w) => h('span.tip', w))] : list);
      kb.classList.toggle('rest', !(used && n.turn === me)); skip.disabled = !(used && n.turn === me && n.skips[me]); skip.textContent = n.skips[me] ? 'Joker: neue Buchstaben' : 'Joker verbraucht';
      if (word) { // Je länger das Wort, desto größer der Moment. Die Kette macht den Ton höher.
        const my = word.p === me, l = word.w.length, close = my && prev && api.lastLeft > 0 && api.lastLeft < 1600;
        api.hit(my ? field : bomb, { p: word.p, mine: my, k: Math.min(14, n.rally - 1), lv: word.cut ? 3 : close || l > 7 ? 2 : 1, text: my ? (word.cut ? 'Riesenwort!' : close ? 'Gerade noch!' : l > 7 ? 'Stark!' : '') : '' });
        if (word.from) { const at = [...hist.children].at(-1); at?.classList.add('fixed'); msg.textContent = `${word.from} → ${word.w}`; } // ausgebessert: zeigen, was gezählt wurde
        else if (word.cut) msg.textContent = my ? `${LONG}+ Buchstaben: ${api.names[o]} hat 2 Sekunden weniger!` : 'Langes Wort! Du hast 2 Sekunden weniger.';
      }
      if (boom) { boomAt = performance.now(); api.play('boom'); api.play('bad'); api.buzz([90, 40, 140]); api.shake(root, 4); api.burst(bomb, { lv: 4, colors: ['#ffd35c', '#ff8a2e', '#ff4f3c', '#fff4ea', '#5b4a55'] }); board.append(h('span.blast.bblast')); setTimeout(() => board.querySelector('.bblast')?.remove(), 600); }
      if (used && prev && (prev.phase === 'count' || prev.phase === 'boom')) api.play('shoot');
      show();
      return n.phase === 'load' ? (n.ok[me] ? `Warte auf ${api.names[o]} …` : 'Wörterbuch wird geladen …') : n.phase === 'count' ? 'Gleich geht es los!' : n.phase === 'boom' ? (n.lost === me ? 'BUMM! Du verlierst ein Herz' : `BUMM! ${api.names[o]} verliert ein Herz`) : n.turn === me ? `Dein Wort mit ${n.pre} …` : `${api.names[o]} überlegt …`;
    },
  };
}
