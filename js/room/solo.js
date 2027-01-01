// Übungsmodus: dieselbe Raumlogik wie online, aber ohne Netz und mit einem Bot als Gast.
// Bietet der Oberfläche dieselben Methoden wie die Sitzungen in session.js.
import { Room } from './room.js';
import { Chat } from './chat.js';
import { botMove } from '../games/bots.js';
import { store } from './store.js';
import { VERSION } from '../config.js';
import { SKETCHES } from '../games/draw/sketches.js';
import { LIVE } from '../games/live.js';

// Ändert sich einer dieser Werte, überlegt der Bot neu.
const KEYS = ['phase', 'step', 'i', 'round', 'turn', 'open', 'drew', 'ok', 'hits', 'n', 'stack', 'num'];

const SAYS = ['Piep. Nachricht angekommen!', 'So sieht es aus, wenn dir jemand schreibt.', 'Ablenken gilt nicht!', 'Ich verstehe kein Wort, aber ich gewinne trotzdem.', 'Beep boop. Du bist dran!'];

export class SoloSession {
  solo = true;
  chat = new Chat(0);
  said = 0;
  code = 'SOLO';

  constructor(me, on) {
    this.on = on;
    this.born = Date.now();
    this.level = store.get('robo') ?? 1; // 0 leicht, 1 mittel, 2 schwer
    this.room = Room.create(this.code, { id: me.id, name: me.name || 'Du' });
    this.room.d.memory = store.seen(VERSION);
    this.room.d.players[1] = { id: 'bot', name: 'Robo' };
  }

  start() {
    this.last = Date.now();
    this.clock = setInterval(() => { const now = Date.now(), dt = now - this.last; this.last = now; if (this.room.tick(now, dt, document.hidden)) this.#changed(); }, 200);
    this.live = setInterval(() => { const d = this.room.d, l = d.phase === 'game' && !document.hidden && this.memo && LIVE[d.game.id]; if (l) l.step(d.game, this.memo, Date.now(), (x) => this.on.fx({ g: d.seq, d: x })); }, 70);
    this.on.link(this.link());
    this.on.view(this.room.view(0));
  }

  link() { return { self: 'online', peer: 'online', ago: 0 }; }
  reconnect() {}
  act(a) { if (this.room.act(0, a)) this.#changed(); }
  leave() { this.closed = true; clearInterval(this.clock); clearInterval(this.pen); clearInterval(this.live); clearTimeout(this.timer); }

  #changed() {
    if (this.closed) return;
    store.set('seen', { v: VERSION, m: this.room.d.memory });
    this.on.view(this.room.view(0));
    this.#think();
    this.#sketch();
  }

  #plan() {
    const d = this.room.d;
    if (d.phase === 'lobby') return d.proposal?.by === 0 ? { key: 'p' + d.proposal.g, ms: 60, a: { t: 'accept', g: d.proposal.g } } : null;
    if (d.phase === 'result') return d.again[0] ? { key: 'again', ms: 900, a: { t: 'again', seq: d.seq } } : null;
    if (d.phase === 'cup') return d.cup.ok[0] ? { key: `cup${d.seq}/${d.cup.i}`, ms: 700, a: { t: 'cup', seq: d.seq, i: d.cup.i } } : null;
    if (this.seq !== d.seq) { this.seq = d.seq; this.memo = {}; }
    this.memo.lv = this.level; this.memo.solo = true;
    const v = this.room.view(1).game.v, m = botMove(d.game.id, v, this.memo, d.game.s, 1);
    return m && { key: JSON.stringify([d.seq, ...KEYS.map((k) => v[k]), v.series?.n, v.series?.ok]), ms: m.ms, before: m.before, a: { t: 'game', seq: d.seq, a: m.a } };
  }

  #think() {
    const plan = this.#plan();
    if (this.timer && plan?.key === this.key) return; // denkt schon darüber nach
    clearTimeout(this.timer);
    this.timer = null; this.key = plan?.key;
    if (!plan) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      plan.before?.();
      if (this.room.act(1, plan.a)) this.#changed(); else this.#think();
    }, plan.ms);
  }

  // Der Bot zeichnet seine Skizze Strich für Strich.
  #sketch() {
    const d = this.room.d, s = d.game?.id === 'draw' ? d.game.s : null, key = s && 'bild' + s.pic;
    const on = d.phase === 'game' && s?.phase === 'draw' && s.drawer === 1;
    if (!on) { clearInterval(this.pen); this.drawing = null; return; }
    if (this.drawing === key) return;
    this.drawing = key; this.ops = [];
    const todo = (SKETCHES[s.word] || []).flatMap(([c, w, pts]) => {
      const out = [['b', c, w], ['p', pts[0], pts[1]]];
      for (let i = 2; i < pts.length; i += 2) { // lange Linien in kleine Schritte teilen
        const [x, y, u, v] = pts.slice(i - 2, i + 2), n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / 28));
        for (let k = 1; k <= n; k++) out.push(['p', Math.round(x + (u - x) * k / n), Math.round(y + (v - y) * k / n)]);
      }
      return out;
    });
    clearInterval(this.pen);
    this.pen = setInterval(() => {
      if (!todo.length) { clearInterval(this.pen); return; }
      const o = todo.splice(0, 1), f = this.ops.length;
      this.ops.push(...o);
      this.on.fx({ g: d.seq, d: { k: key, f, o } });
    }, 75);
  }

  // Robo antwortet kurz, damit man den Chat auch allein ausprobieren kann: auf Reaktionen mit einer Reaktion, sonst mit einem Satz.
  say(text) {
    const m = this.chat.add(text); if (!m) return;
    this.on.chat([]); clearTimeout(this.reply); const face = /^\p{Extended_Pictographic}/u.test(m.c), later = (f, ms) => { this.reply = setTimeout(() => this.closed || f(), ms); };
    const answer = () => { const r = { id: 'r' + this.said, p: 1, t: Date.now() + 1, c: face ? ['😂', '😜', '🔥', '👏'][this.said % 4] : SAYS[this.said % SAYS.length] }; this.said++; this.on.chat(this.chat.merge([r])); };
    later(() => { this.chat.synced = true; this.on.chat([]); if (face) { later(answer, 700); return; } later(() => { this.on.fx({ ty: 1 }); later(answer, 1700); }, 700); }, 350);
  }
  fx(m) { // fehlende Schritte nachliefern
    const d = this.room.d; if (m.d && d.phase === 'game' && this.memo) LIVE[d.game.id]?.fx?.(m.d, this.memo, (x) => this.on.fx({ g: d.seq, d: x }));
    if (m.d?.need >= 0 && m.d.k === this.drawing) this.on.fx({ g: m.g, d: { k: m.d.k, f: m.d.need, o: this.ops.slice(m.d.need) } });
  }
}
