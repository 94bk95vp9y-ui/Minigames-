// Chat-Verlauf eines Raums. Beide Handys führen dieselbe kurze Liste und vergleichen sie mit jedem Lebenszeichen.
// Fehlt einem etwas (Funkloch, andere App, Seite neu geladen), schickt das andere seine Liste nochmal.
// Alles liegt nur im Arbeitsspeicher: Verlassen beide den Raum, ist der Verlauf weg.
export const KEEP = 20, LONGEST = 140;
export const clean = (c) => [...String(c).replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('');
const valid = (m) => m && typeof m.id === 'string' && m.id.length < 12 && (m.p === 0 || m.p === 1) && Number.isFinite(m.t) && typeof m.c === 'string' && clean(m.c);

export class Chat {
  log = []; // { id, p: wer, t: wann, c: Text }
  synced = true; // hat das andere Handy denselben Stand?

  constructor(p) { this.p = p; }

  // Kurze Prüfzahl über alle Nachrichten. Gleiche Zahl = gleicher Verlauf.
  get mark() { let n = 7; for (const m of this.log) for (const c of m.id) n = (n * 31 + c.charCodeAt(0)) | 0; return this.log.length ? n : 0; }

  add(text, now = Date.now()) {
    const c = clean(text); if (!c) return null;
    // Die Uhren der Handys gehen nie ganz gleich: Eine Antwort steht trotzdem immer hinter dem, worauf sie antwortet.
    const m = { id: Math.random().toString(36).slice(2, 9), p: this.p, t: Math.max(now, (this.log.at(-1)?.t || 0) + 1), c };
    this.log.push(m); this.log = this.log.slice(-KEEP); this.synced = false;
    return m;
  }

  // Nimmt die Liste des anderen dazu. Zurück kommt, was davon neu und noch ungelesen ist.
  merge(list) {
    const known = new Set(this.log.map((m) => m.id)), more = (Array.isArray(list) ? list.slice(-KEEP) : []).filter((m) => valid(m) && !known.has(m.id)).map(({ id, p, t, c }) => ({ id, p, t, c: clean(c) }));
    if (!more.length) return [];
    this.log = [...this.log, ...more].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)).slice(-KEEP);
    const mine = Math.max(0, ...more.filter((m) => m.p === this.p).map((m) => m.t)); // eigene Nachrichten, die hier fehlen: Die Seite wurde neu geladen, Älteres war schon gelesen
    return this.log.filter((m) => more.includes(m) && m.p !== this.p && m.t > mine);
  }

  clear() { this.log = []; this.synced = true; }
}
