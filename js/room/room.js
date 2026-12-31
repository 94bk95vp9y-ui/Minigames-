// Raumlogik ohne Netz und ohne Oberfläche. Läuft nur beim Ersteller.
// Spieler 0 = Ersteller, Spieler 1 = Gast.

import { GAMES } from '../games/rules.js';
import { cleanOptions } from '../games/util.js';

export class Room {
  constructor(data, rng = Math.random) {
    this.rng = rng;
    this.d = data;
  }

  static create(code, host) {
    return new Room({
      code, epoch: Date.now(), rev: 1, savedAt: Date.now(),
      players: [host, null], score: [0, 0], tally: {}, memory: {},
      phase: 'lobby', proposal: null, game: null, seq: 0, result: null, again: [false, false], starter: 0,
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
      fresh(key, total, n) {
        let used = d.memory[key] || [];
        if (total - used.length < n) { const keep = Math.max(0, Math.min(total - n, Math.floor(total / 3))); used = keep ? used.slice(-keep) : []; }
        const free = this.shuffle([...Array(total).keys()].filter((i) => !used.includes(i))).slice(0, n);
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
      case 'propose':
        if (d.phase !== 'lobby' || !Object.hasOwn(GAMES, a.g)) return false;
        if (d.proposal && d.proposal.by !== p) {
          if (d.proposal.g !== a.g) return false;
          this.#start(a.g, d.proposal.o, now);
        } else d.proposal = { g: a.g, by: p, o: cleanOptions(GAMES[a.g].options, a.o) };
        return true;
      case 'accept':
        if (d.phase !== 'lobby' || !d.proposal || d.proposal.by === p || d.proposal.g !== a.g) return false;
        this.#start(d.proposal.g, d.proposal.o, now);
        return true;
      case 'decline':
        if (!d.proposal) return false;
        d.proposal = null;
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
        if (d.again[0] && d.again[1]) this.#start(d.game.id, d.game.o, now);
        return true;
      case 'lobby':
        if (d.phase === 'lobby' || a.seq !== d.seq) return false;
        Object.assign(d, { phase: 'lobby', game: null, result: null, proposal: null });
        return true;
      default: return false;
    }
  }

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
  }

  // Spieluhren laufen über s.deadline. Pausen verschieben sie nach hinten.
  tick(now, dt, paused) {
    const d = this.d;
    let changed = false;
    if (d.paused !== paused) { d.paused = paused; changed = true; }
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
      phase: d.phase, proposal: d.proposal, seq: d.seq, result: d.result, again: d.again, paused: d.paused,
      game: d.game && {
        id: d.game.id, o: d.game.o,
        left: d.game.s.deadline ? Math.max(0, d.game.s.deadline - now) : 0,
        v: this.rules.view(d.game.s, p, d.game.o),
      },
    });
  }
}
