// Raumlogik ohne Netz und ohne Oberfläche. Läuft nur beim Ersteller.
// Spieler 0 = Ersteller, Spieler 1 = Gast.

import { GAMES } from '../games/rules.js';
import { cleanOptions } from '../games/util.js';
import * as evening from './cup.js';

const LEAD_NEW = 12000, LEAD_KNOWN = 5000; // Vorlauf, wenn der Ersteller startet: beim ersten Mal Zeit für die Regeln

export class Room {
  constructor(data, rng = Math.random) {
    this.rng = rng;
    this.d = data;
  }

  static create(code, host) {
    return new Room({
      code, epoch: Date.now(), rev: 1, savedAt: Date.now(),
      players: [host, null], score: [0, 0], tally: {}, memory: {},
      phase: 'lobby', proposal: null, game: null, cup: null, seq: 0, result: null, again: [false, false], starter: 0,
      paused: false, lastK: { sid: '', k: 0 },
    });
  }

  get rules() { return this.d.game && GAMES[this.d.game.id]; }

  #ctx(now) {
    const d = this.d, rng = this.rng;
    return {
      now, rng,
      int: (n) => Math.floor(rng() * n),
      shuffle: (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
      starter: d.starter, opt: d.game?.o || {},
      // Zieht n Nummern aus 0..total-1, die in diesem Raum möglichst lange nicht dran waren.
      // Mit from wird nur aus dieser Auswahl gezogen, gemerkt wird aber alles unter demselben Schlüssel.
      fresh(key, total, n, from = [...Array(total).keys()]) {
        let used = d.memory[key] || []; const mine = used.filter((i) => from.includes(i));
        if (from.length - mine.length < n) { const keep = Math.max(0, Math.min(from.length - n, Math.floor(from.length / 3))), drop = new Set(mine.slice(0, mine.length - keep)); used = used.filter((i) => !drop.has(i)); }
        const free = this.shuffle(from.filter((i) => !used.includes(i))).slice(0, n);
        d.memory[key] = [...used, ...free];
        return free;
      },
    };
  }

  // Gibt true zurück, wenn sich etwas geändert hat.
  act(p, a, now = Date.now()) {
    if (!a || typeof a !== 'object') return false;
    const d = this.d;
    if (!d.players[1]) return false;
    switch (a.t) {
      // Der Ersteller startet: Der Gast sieht das Spiel samt Regeln, nach kurzem Vorlauf geht es von selbst los.
      // Der Gast schlägt vor: Das steht beim Ersteller, bis er startet, ablehnt oder etwas anderes wählt.
      case 'propose': {
        if (d.phase !== 'lobby' || (a.g !== 'cup' && !Object.hasOwn(GAMES, a.g))) return false;
        const old = d.proposal, o = cleanOptions(a.g === 'cup' ? evening.CUP : GAMES[a.g].options, a.o);
        if (old && old.by !== p && old.g === a.g) { if (p === 0) old.o = o; this.#begin(now); return true; } // beide wollen dasselbe
        if (old?.by === 0 && p === 1) return false; // zu spät, es läuft schon an
        d.proposal = { g: a.g, by: p, o, at: p === 0 ? now + (d.tally[a.g] ? LEAD_KNOWN : LEAD_NEW) : 0 };
        return true;
      }
      case 'accept':
        if (d.phase !== 'lobby' || !d.proposal || d.proposal.by === p || d.proposal.g !== a.g) return false;
        this.#begin(now);
        return true;
      case 'decline':
        if (!d.proposal || (a.g && (a.g !== d.proposal.g || a.by !== d.proposal.by))) return false;
        d.proposal = null;
        return true;
      case 'hold': // Der Gast will erst in Ruhe lesen
        if (p !== 1 || !d.proposal?.at || a.g !== d.proposal.g) return false;
        d.proposal.at = 0;
        return true;
      case 'game': {
        if (d.phase !== 'game' || a.seq !== d.seq || !a.a || typeof a.a !== 'object') return false;
        let ok = false;
        try { ok = this.rules.action(d.game.s, p, a.a, this.#ctx(now)) !== false; } catch (e) { console.error(e); }
        if (ok) this.#finish();
        return ok;
      }
      case 'again':
        if (d.phase !== 'result' || a.seq !== d.seq) return false;
        d.again[p] = true;
        if (!d.again[0] || !d.again[1]) return true;
        if (!d.cup) this.#start(d.game.id, d.game.o, now);
        else { evening.next(d.cup); if (d.cup.over) this.#crown(); this.#pause(); }
        return true;
      case 'cup': { // zwischen zwei Spielen eines Spieleabends
        if (d.phase !== 'cup' || a.seq !== d.seq || a.i !== d.cup.i) return false;
        const c = d.cup; if (a.swap) return evening.swap(c, p, this.#ctx(now)) !== false;
        if (c.ok[p]) return false;
        c.ok[p] = true; if (!c.ok[0] || !c.ok[1]) return true;
        if (c.over) { d.cup = evening.create(c.o, this.#ctx(now)); d.seq++; } else { const id = c.ids[c.i]; this.#start(id, cleanOptions(GAMES[id].options, evening.optionsOf(c, id)), now); }
        return true;
      }
      case 'lobby':
        if (d.phase === 'lobby' || a.seq !== d.seq) return false;
        Object.assign(d, { phase: 'lobby', game: null, result: null, proposal: null, cup: null });
        return true;
      default: return false;
    }
  }

  #begin(now) {
    const d = this.d, { g, o } = d.proposal;
    if (g !== 'cup') { this.#start(g, o, now); return; }
    d.cup = evening.create(o, this.#ctx(now)); d.seq++; d.proposal = null; this.#pause();
  }
  #pause() { Object.assign(this.d, { phase: 'cup', game: null, result: null, again: [false, false] }); }
  #crown() { const d = this.d, t = (d.tally.cup ||= { w: [0, 0], last: 0 }); t.w[d.cup.w[0] > d.cup.w[1] ? 0 : 1]++; }

  #start(id, o, now) {
    const d = this.d;
    d.seq++;
    d.starter = d.tally[id] ? 1 - d.tally[id].last : Math.floor(this.rng() * 2);
    d.tally[id] = { w: d.tally[id]?.w || [0, 0], last: d.starter };
    Object.assign(d, { phase: 'game', proposal: null, result: null, again: [false, false] });
    d.game = { id, o, s: null };
    d.game.s = GAMES[id].create(this.#ctx(now));
  }

  #finish() {
    const d = this.d, r = this.rules.result(d.game.s);
    if (!r) return;
    d.phase = 'result';
    d.result = r;
    d.game.s.deadline = 0;
    if (r.winner >= 0) { d.score[r.winner]++; d.tally[d.game.id].w[r.winner]++; }
    if (d.cup) evening.score(d.cup, r.winner);
  }

  // Spieluhren laufen über s.deadline. Pausen verschieben sie nach hinten.
  tick(now, dt, paused) {
    const d = this.d;
    let changed = false;
    if (d.paused !== paused) { d.paused = paused; changed = true; }
    if (d.phase === 'lobby' && d.proposal?.at) {
      if (paused || dt > 1500) d.proposal.at += dt; else if (now >= d.proposal.at) { this.#begin(now); return true; }
      return changed;
    }
    if (d.phase !== 'game') return changed;
    const s = d.game.s;
    if (paused || dt > 1500) {
      if (s.deadline) { s.deadline += dt; if (!paused) changed = true; }
      return changed;
    }
    const ctx = this.#ctx(now);
    if (s.deadline && now >= s.deadline) {
      s.deadline = 0;
      this.rules.timeout(s, ctx);
      changed = true;
    } else if (this.rules.tick?.(s, ctx)) changed = true;
    if (changed) this.#finish();
    return changed;
  }

  view(p, now = Date.now()) {
    const d = this.d;
    return structuredClone({
      code: d.code, epoch: d.epoch, me: p, players: d.players.map((x) => x && { name: x.name }),
      score: d.score, tally: Object.fromEntries(Object.entries(d.tally).map(([k, v]) => [k, v.w])),
      phase: d.phase, proposal: d.proposal && { ...d.proposal, at: 0, left: d.proposal.at ? Math.max(1, d.proposal.at - now) : 0 }, cup: d.cup || null, seq: d.seq, result: d.result, again: d.again, paused: d.paused,
      game: d.game && {
        id: d.game.id, o: d.game.o,
        left: d.game.s.deadline ? Math.max(0, d.game.s.deadline - now) : 0,
        v: this.rules.view(d.game.s, p, d.game.o),
      },
    });
  }
}
