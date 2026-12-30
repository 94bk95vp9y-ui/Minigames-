// Kleiner MQTT-3.1.1-Client über WebSocket. Kann nur, was wir brauchen:
// ein Thema abonnieren und darauf senden (QoS 0), mit automatischem Neuaufbau.

const enc = new TextEncoder();
const dec = new TextDecoder();

const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };

function packet(type, ...parts) {
  let len = parts.reduce((n, p) => n + p.length, 0);
  const head = [type];
  do { let b = len % 128; len = Math.floor(len / 128); if (len) b |= 128; head.push(b); } while (len);
  const out = new Uint8Array(head.length + parts.reduce((n, p) => n + p.length, 0));
  out.set(head);
  let at = head.length;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export class MqttLink {
  constructor(url, topic, { onMessage, onState }) {
    Object.assign(this, { url, topic, onMessage, onState });
    this.ready = false; this.stopped = true; this.fails = 0; this.lastRx = 0;
  }

  start() { this.stopped = false; this.#open(); }

  stop() {
    this.stopped = true;
    clearTimeout(this.retry);
    this.#drop();
  }

  // Sofort neu verbinden, z. B. nach Rückkehr aus dem Hintergrund.
  restart() {
    if (this.stopped) return;
    clearTimeout(this.retry);
    this.#drop();
    this.fails = 0;
    this.#open();
  }

  publish(bytes) {
    if (!this.ready || this.ws.readyState !== 1) return false;
    try { this.ws.send(packet(0x30, str(this.topic), bytes)); return true; } catch { return false; }
  }

  #drop() {
    clearInterval(this.keep); clearTimeout(this.timeout);
    const ws = this.ws; this.ws = null;
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* schon zu */ } }
    if (this.ready) { this.ready = false; this.onState(); }
  }

  #fail() {
    this.#drop();
    if (this.stopped) return;
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.#open(), Math.min(15000, 800 * 2 ** this.fails++) * (0.8 + Math.random() * 0.4));
  }

  #open() {
    let ws;
    try { ws = new WebSocket(this.url, 'mqtt'); } catch { this.#fail(); return; }
    this.ws = ws;
    ws.binaryType = 'arraybuffer';
    let buf = new Uint8Array(0);
    this.timeout = setTimeout(() => this.#fail(), 8000);
    ws.onclose = ws.onerror = () => this.#fail();
    ws.onopen = () => {
      const id = 'wz' + [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(16).padStart(2, '0')).join('');
      ws.send(packet(0x10, str('MQTT'), [4, 2, 0, 60], str(id)));
    };
    ws.onmessage = (e) => {
      // Ein Frame kann halbe oder mehrere MQTT-Pakete enthalten.
      const add = new Uint8Array(e.data);
      const all = new Uint8Array(buf.length + add.length);
      all.set(buf); all.set(add, buf.length); buf = all;
      while (this.ws === ws && buf.length >= 2) {
        let len = 0, mul = 1, i = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128 && i < 5);
        if (buf.length < i + len) return;
        const type = buf[0], body = buf.slice(i, i + len);
        buf = buf.slice(i + len);
        this.#handle(ws, type, body);
      }
    };
  }

  #handle(ws, type, body) {
    this.lastRx = Date.now();
    switch (type >> 4) {
      case 2: // CONNACK
        if (body[1] !== 0) { this.#fail(); return; }
        ws.send(packet(0x82, [0, 1], str(this.topic), [0]));
        break;
      case 9: // SUBACK
        if (body[2] === 0x80) { this.#fail(); return; }
        clearTimeout(this.timeout);
        this.ready = true; this.fails = 0;
        this.keep = setInterval(() => { try { ws.send(packet(0xc0)); } catch { /* onclose folgt */ } }, 25000);
        this.onState();
        break;
      case 3: { // PUBLISH
        const n = (body[0] << 8) | body[1];
        const skip = 2 + n + ((type >> 1) & 3 ? 2 : 0);
        if (dec.decode(body.subarray(2, 2 + n)) === this.topic) this.onMessage(body.slice(skip));
        break;
      }
      default:
    }
  }
}
