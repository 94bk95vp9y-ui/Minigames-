// Verbindet Raumlogik und Netz. HostSession führt den Spielstand,
// GuestSession schickt Aktionen und zeigt den empfangenen Stand.

import { Channel } from '../net/channel.js';
import { Room } from './room.js';
import { Chat } from './chat.js';
import { store } from './store.js';
import { VERSION, PING_MS, SHAKY_MS, OFFLINE_MS } from '../config.js';

class Session {
  constructor(code, me, on) {
    Object.assign(this, { code, me, on });
    this.toldAt = 0;
    this.peerSeen = 0; this.peerHidden = false; this.peerLeft = false; this.lastLink = '';
    this.ch = new Channel(code, { onMessage: (m) => this.#receive(m), onState: () => { this.ping(); this.checkLink(); } });
  }

  start() {
    this.startedAt = Date.now();
    this.ch.start();
    this.timers = [setInterval(() => this.ping(), PING_MS), setInterval(() => this.checkLink(), 500)];
    this.onVis = () => {
      if (document.hidden) this.ping();
      else setTimeout(() => { if (!this.closed) { this.ch.wake(); this.ping(); } }, 250);
    };
    this.onNet = () => this.ch.wake(true);
    document.addEventListener('visibilitychange', this.onVis);
    window.addEventListener('pageshow', this.onVis);
    window.addEventListener('online', this.onNet);
    this.checkLink();
  }

  ping() { this.ch.send('ping', { r: this.role, i: this.me.id, h: document.hidden, c: this.chat.mark, ...this.pingData() }); }

  link() {
    const age = Date.now() - this.peerSeen;
    const self = this.ch.online ? 'online' : Date.now() - this.startedAt < 9000 ? 'connecting' : 'offline';
    let peer = 'none';
    if (this.peerSeen) peer = this.peerLeft ? 'left' : age > OFFLINE_MS ? 'offline' : this.peerHidden ? 'away' : age > SHAKY_MS ? 'shaky' : 'online';
    // gone: Die andere Person kann gerade nicht mitspielen. Man bleibt trotzdem, wo man ist, und das Spiel wartet.
    return { self, peer, ago: Date.now() - this.startedAt, gone: self !== 'online' || !['online', 'shaky'].includes(peer), min: this.peerSeen ? Math.floor(age / 60000) : 0 };
  }

  checkLink() {
    const l = this.link(), key = l.self + l.peer + l.min + (l.ago > 9000);
    if (key !== this.lastLink) { this.lastLink = key; this.on.link(l); }
  }

  seen(m) { this.peerSeen = Date.now(); this.peerHidden = !!m.h; this.peerLeft = false; this.checkLink(); }

  #receive(m) {
    if (this.closed) return;
    // Gleiche Rolle und gleiches Gerät: Die Seite ist doppelt offen, der neuere Tab gewinnt.
    if (m.r === this.role) {
      if (m.i === this.me.id && m.b > this.ch.boot) this.stop('duplicate');
      return;
    }
    this.receive(m);
  }

  reconnect() { this.ch.wake(true); this.ping(); }
  fx(data) { this.ch.send('fx', { r: this.role, i: this.me.id, d: data }); }

  // Chat: eigene Nachricht anhängen und verschicken
  say(text) { if (!this.chat.add(text)) return; this.#tell(true); this.on.chat([]); }
  #tell(full) { if (full) this.toldAt = Date.now(); this.ch.send('chat', { r: this.role, i: this.me.id, h: document.hidden, to: this.peerId, c: this.chat.mark, ...(full && { l: this.chat.log }) }); }
  // Lebenszeichen und Chat-Nachrichten tragen die Prüfzahl des anderen. Passt sie nicht, geht die ganze Liste nochmal raus.
  hear(m) {
    const news = m.l ? this.chat.merge(m.l) : [], same = m.c === this.chat.mark, was = this.chat.synced; this.chat.synced = same;
    if (same ? m.l : Date.now() - this.toldAt > (m.l ? 250 : 1500)) this.#tell(!same);
    if (m.l || was !== same) this.on.chat(news);
  }

  // Beendet die Sitzung wegen eines Problems und meldet es der Oberfläche.
  stop(problem, older) { this.close(); this.on.problem(problem, older); }

  leave() {
    const done = this.ch.send('bye', { r: this.role, i: this.me.id });
    this.close(done);
  }

  close(after = Promise.resolve()) {
    if (this.closed) return;
    this.closed = true;
    this.timers?.forEach(clearInterval);
    document.removeEventListener('visibilitychange', this.onVis);
    window.removeEventListener('pageshow', this.onVis);
    window.removeEventListener('online', this.onNet);
    after.then(() => setTimeout(() => this.ch.close(), 300));
  }
}

export class HostSession extends Session {
  role = 'h';
  chat = new Chat(0);
  get peerId() { return this.room?.d.players[1]?.id; }

  constructor(code, me, on) {
    super(code, me, on);
    const saved = store.get('room:' + code);
    if (saved) {
      const gap = Date.now() - saved.savedAt;
      if (saved.game?.s.deadline) saved.game.s.deadline += gap;
      if (saved.proposal?.at) saved.proposal.at += gap;
      saved.rev += 100;
      // Laufende Partien aus älteren Versionen passen nicht mehr zu den Regeln.
      if (saved.v !== VERSION) Object.assign(saved, { v: VERSION, phase: 'lobby', game: null, result: null, proposal: null, cup: null, memory: {} });
      saved.players[0] = { id: me.id, name: me.name };
    }
    this.room = saved ? new Room(saved) : Room.create(code, { id: me.id, name: me.name });
    this.room.d.v = VERSION; this.room.d.memory = store.seen(VERSION);
    this.lastTick = Date.now(); this.sentAt = 0;
  }

  start() {
    super.start();
    this.timers.push(setInterval(() => this.#tick(), 200));
    this.#save();
    this.on.view(this.room.view(0));
  }

  pingData() { return { rev: this.room.d.rev, ep: this.room.d.epoch, v: VERSION }; }

  #tick() {
    const now = Date.now(), dt = now - this.lastTick;
    this.lastTick = now;
    const { peer } = this.link();
    if (this.room.tick(now, dt, !['online', 'shaky'].includes(peer))) this.#changed();
  }

  #save() { this.room.d.savedAt = Date.now(); store.set('room:' + this.code, this.room.d); store.set('seen', { v: VERSION, m: this.room.d.memory }); }

  #changed() {
    this.room.d.rev++;
    this.#save();
    this.#broadcast();
    this.on.view(this.room.view(0));
  }

  #broadcast() {
    const d = this.room.d;
    if (!d.players[1]) return;
    this.sentAt = Date.now();
    this.ch.send('state', { r: 'h', i: this.me.id, to: d.players[1].id, rev: d.rev, ep: d.epoch, ack: d.lastK, view: this.room.view(1) });
  }

  act(a) { if (this.room.act(0, a)) this.#changed(); }

  receive(m) {
    const d = this.room.d, seat = d.players[1];
    if (m.t === 'ping' && m.v !== VERSION) { this.ch.send('no', { r: 'h', i: this.me.id, to: m.i, why: 'version', v: VERSION }); this.on.problem('version-peer', m.v > VERSION); return; }
    if (!seat || seat.id !== m.i) {
      if (m.t !== 'ping') return;
      // Ein neues Gerät darf den Platz übernehmen, wenn der bisherige Gast weg ist
      // (z. B. Link erst in WhatsApp, dann in Safari geöffnet).
      if (seat && ['online', 'shaky', 'away'].includes(this.link().peer)) {
        this.ch.send('no', { r: 'h', i: this.me.id, to: m.i, why: 'full' });
        return;
      }
      this.chat.clear(); // ein anderes Gerät: Der alte Verlauf geht es nichts an
      d.players[1] = { id: m.i, name: String(m.name || 'Gast').slice(0, 14) };
      d.lastK = { sid: '', k: 0 };
      this.seen(m);
      this.#changed();
      this.on.joined?.(d.players[1].name);
      return;
    }
    if (m.t === 'bye') { this.peerLeft = true; this.checkLink(); return; }
    this.seen(m);
    if (m.t === 'chat' || (m.t === 'ping' && m.c !== undefined)) this.hear(m);
    if (m.t === 'ping') {
      const name = String(m.name || 'Gast').slice(0, 14);
      if (name !== seat.name) { seat.name = name; this.#changed(); }
      else if ((m.ep !== d.epoch || m.rev < d.rev) && Date.now() - this.sentAt > 500) this.#broadcast();
    } else if (m.t === 'act') {
      let changed = false, fresh = false;
      for (const { k, a } of m.list) {
        if (d.lastK.sid === m.s && k <= d.lastK.k) continue;
        d.lastK = { sid: m.s, k };
        fresh = true;
        if (this.room.act(1, a)) changed = true;
      }
      if (changed || fresh) this.#changed(); // auch Abgelehntes bestätigen
      else this.#broadcast();
    } else if (m.t === 'fx') this.on.fx(m.d);
  }
}

// Was der Gast schon entschieden hat, der Ersteller aber noch nicht weiß, zeigt sein Handy vorab: zurück zur Lobby, Revanche, Vorschlag.
export function expect(view, acts) {
  const v = structuredClone(view);
  for (const { a } of acts) {
    const same = a.seq === v.seq;
    if (a.t === 'lobby' && same && v.phase !== 'lobby') Object.assign(v, { phase: 'lobby', game: null, result: null, proposal: null, cup: null });
    else if (a.t === 'again' && same && v.phase === 'result') v.again[1] = true;
    else if (a.t === 'cup' && same && v.phase === 'cup' && a.i === v.cup.i && !a.swap) v.cup.ok[1] = true;
    else if (a.t === 'game' && same && a.a?.t === '_next' && v.game?.v.series?.show) v.game.v.series.ok[1] = true;
    else if (a.t === 'propose' && v.phase === 'lobby' && v.proposal?.by !== 0) v.proposal = { g: a.g, by: 1, o: a.o, at: 0, left: 0 };
    else if (a.t === 'decline' && v.proposal?.by === 1 && v.proposal.g === a.g) v.proposal = null;
  }
  return v;
}

export class GuestSession extends Session {
  role = 'g';
  chat = new Chat(1);
  rev = 0; epoch = 0; k = 0; pending = []; sentAt = 0;

  constructor(code, me, on) {
    super(code, me, on);
    // Den letzten Stand merkt sich auch der Gast. So ist er nach dem Neuladen sofort wieder drin, auch wenn der Ersteller gerade weg ist.
    const old = store.get('guest'); if (old?.code === code && old.id === me.id && old.v === VERSION) this.view = { ...old.view, paused: true };
  }

  start() {
    super.start();
    this.timers.push(setInterval(() => this.#resend(), 400));
    if (this.view) this.on.view(this.view);
  }

  pingData() { return { rev: this.rev, ep: this.epoch, v: VERSION, name: this.me.name }; }

  act(a) {
    this.pending.push({ k: ++this.k, a });
    this.#send();
    if (this.view && this.link().gone) this.on.view(expect(this.view, this.pending)); // wartet, bis der Ersteller zurück ist
  }

  #keep() {
    if (this.saving) return;
    const save = () => { clearTimeout(this.saving); this.saving = 0; document.removeEventListener('visibilitychange', save); store.set('guest', { code: this.code, id: this.me.id, v: VERSION, view: this.view }); };
    this.saving = setTimeout(save, 700); document.addEventListener('visibilitychange', save);
  }

  #send() {
    this.sentAt = Date.now();
    this.ch.send('act', { r: 'g', i: this.me.id, list: this.pending });
  }

  // Aktionen wiederholen, bis der Ersteller sie bestätigt.
  #resend() { if (this.pending.length && this.ch.online && Date.now() - this.sentAt > 1300) this.#send(); }

  receive(m) {
    if (m.t === 'no') {
      if (m.to !== this.me.id) return;
      if (m.why === 'full' && this.live) return;
      this.stop(m.why, m.v > VERSION);
      return;
    }
    if (m.t === 'bye') { this.peerLeft = true; this.checkLink(); return; }
    this.seen(m);
    if (this.live && (m.t === 'ping' || (m.t === 'chat' && m.to === this.me.id))) this.hear(m);
    if (m.t === 'ping') {
      if (m.v !== VERSION) { this.stop('version', m.v > VERSION); return; }
      if (m.rev !== this.rev || m.ep !== this.epoch) this.ping();
    } else if (m.t === 'state' && m.to === this.me.id) {
      if (m.ep === this.epoch && m.rev <= this.rev) return;
      this.rev = m.rev; this.epoch = m.ep;
      if (m.ack.sid === this.ch.sid) this.pending = this.pending.filter((x) => x.k > m.ack.k);
      this.view = m.view; this.live = true; this.#keep();
      this.on.view(this.pending.length ? expect(m.view, this.pending) : m.view);
    } else if (m.t === 'fx') this.on.fx(m.d);
  }
}
