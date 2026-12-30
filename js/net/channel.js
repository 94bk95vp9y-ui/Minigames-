// Verschlüsselter Kanal eines Raums über mehrere Vermittler gleichzeitig.
// Austauschbar: Spiele und Raumlogik kennen nur send(), onMessage und onState.

import { MqttLink } from './mqtt.js';
import { deriveRoom, seal, open } from './crypto.js';
import { brokers } from '../config.js';

export class Channel {
  constructor(code, { onMessage, onState }) {
    Object.assign(this, { code, onMessage, onState });
    this.sid = crypto.randomUUID().slice(0, 8); // eine Seiten-Sitzung
    this.boot = Date.now();
    this.n = 0; this.links = []; this.seen = new Map();
    this.out = this.in = Promise.resolve();
  }

  async start() {
    const { topic, key } = await deriveRoom(this.code);
    if (this.closed) return;
    this.key = key;
    this.links = brokers().map((url) => new MqttLink(url, topic, {
      onMessage: (b) => { this.in = this.in.then(() => this.#receive(b)).catch(console.error); },
      onState: () => this.onState(),
    }));
    this.links.forEach((l) => l.start());
    this.watch = setInterval(() => this.#check(8000), 2000);
  }

  get online() { return this.links.some((l) => l.ready); }

  send(type, data) {
    const msg = { s: this.sid, b: this.boot, n: ++this.n, t: type, ...data };
    this.out = this.out.then(async () => {
      if (!this.online) return;
      const bytes = await seal(this.key, msg);
      this.links.forEach((l) => l.publish(bytes));
    }).catch(console.error);
    return this.out;
  }

  // Wir hören unsere eigenen Lebenszeichen mit. Bleibt das Echo aus, ist die
  // Leitung tot, auch wenn der Browser sie noch als offen meldet.
  #check(maxAge) {
    if (document.hidden) return;
    for (const l of this.links) if (l.ready && Date.now() - l.lastRx > maxAge) l.restart();
  }

  // Nach Rückkehr aus dem Hintergrund oder per Knopf.
  wake(force = false) {
    for (const l of this.links) if (force || !l.ready || Date.now() - l.lastRx > 5000) l.restart();
  }

  async #receive(bytes) {
    const m = await open(this.key, bytes);
    if (!m || this.closed || m.s === this.sid) return;
    let seen = this.seen.get(m.s);
    if (!seen) this.seen.set(m.s, seen = new Set());
    if (seen.has(m.n)) return; // kam schon über einen anderen Vermittler
    seen.add(m.n);
    if (seen.size > 600) for (const x of [...seen].slice(0, 300)) seen.delete(x);
    this.onMessage(m);
  }

  close() {
    this.closed = true;
    clearInterval(this.watch);
    this.links.forEach((l) => l.stop());
  }
}
