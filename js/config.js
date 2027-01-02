// Zentrale Einstellungen.

// Bei Änderungen am Nachrichtenformat oder an Spielregeln erhöhen. Haben beide
// Handys verschiedene Versionen, erscheint ein Hinweis zum Neuladen.
export const VERSION = 10;

// Öffentliche Vermittlungsdienste (MQTT über WebSocket). Alle werden gleichzeitig
// genutzt; einer reicht zum Spielen. Neue Adressen auch in index.html (CSP) eintragen.
const PUBLIC_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];

// Nur für lokale Tests: http://localhost:8000/?broker=ws://localhost:9001
export function brokers() {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const custom = new URLSearchParams(location.search).get('broker');
  return local && custom ? custom.split(',') : PUBLIC_BROKERS;
}

export const PING_MS = 2500;      // Lebenszeichen
export const SHAKY_MS = 6000;     // ab hier: "Verbindung wackelt"
export const OFFLINE_MS = 10000;  // ab hier: "Verbindung verloren"

// Ohne verwechselbare Zeichen (0/O, 1/I/L).
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

export function newCode() {
  let out = '';
  while (out.length < CODE_LENGTH) {
    const b = crypto.getRandomValues(new Uint8Array(1))[0];
    if (b < 248) out += CODE_ALPHABET[b % CODE_ALPHABET.length]; // 248 = 8 * 31, gleichverteilt
  }
  return out;
}

export const cleanCode = (s) =>
  [...String(s).toUpperCase()].filter((c) => CODE_ALPHABET.includes(c)).join('').slice(0, CODE_LENGTH);
