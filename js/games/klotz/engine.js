// Spielkern von Klotzen: Steine, Drehen, volle Reihen, Strafreihen. Ohne Anzeige und ohne Netz, damit Handy, Robo und Tests dasselbe benutzen.
// Ein Feld ist eine Liste von Reihen von oben nach unten. Die obersten TOP Reihen liegen verdeckt über dem Rand.
import { seeded } from '../util.js';
export const TOP = 3, H = 16, DUEL = 10, TEAM = 12;
// Zahlen im Feld: 0 leer, 1–7 Steine, 8 Strafreihe, 9 dicker Klotz, 10 Stern, 11/12 Steine von Spieler 1/2 (Zusammen)
export const JUNK = 8, FAT = 9, STAR = 10, MINE = 11;
const RAW = {
  1: [4, [[0, 1], [1, 1], [2, 1], [3, 1]]], 2: [2, [[0, 0], [1, 0], [0, 1], [1, 1]]], 3: [3, [[1, 0], [0, 1], [1, 1], [2, 1]]],
  4: [3, [[2, 0], [0, 1], [1, 1], [2, 1]]], 5: [3, [[0, 0], [0, 1], [1, 1], [2, 1]]], 6: [3, [[1, 0], [2, 0], [0, 1], [1, 1]]], 7: [3, [[0, 0], [1, 0], [1, 1], [2, 1]]],
  9: [3, [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]]],
};
export const SIZE = Object.fromEntries(Object.entries(RAW).map(([t, [n]]) => [t, n]));
export const SHAPES = Object.fromEntries(Object.entries(RAW).map(([t, [n, c]]) => { const out = [c]; for (let r = 1; r < 4; r++) out.push(out[r - 1].map(([x, y]) => [n - 1 - y, x])); return [t, out]; }));

export const empty = (w, h = H + TOP) => Array.from({ length: h }, () => Array(w).fill(0));
export const pack = (rows) => rows.map((r) => r.map((c) => c.toString(36)).join('')).join('');
export const unpack = (s, w) => Array.from({ length: s.length / w }, (_, y) => Array.from(s.slice(y * w, y * w + w), (c) => parseInt(c, 36)));
export const free = (rows, cells, x, y) => cells.every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && X < rows[0].length && Y < rows.length && (Y < 0 || !rows[Y][X]); });
export const fall = (rows, cells, x, y) => { while (free(rows, cells, x, y + 1)) y++; return y; };
export const height = (rows) => { const y = rows.findIndex((r) => r.some(Boolean)); return y < 0 ? 0 : rows.length - y; };
export const full = (rows) => rows.flatMap((r, y) => (r.every(Boolean) ? [y] : []));
export function cut(rows, ys) { const w = rows[0].length; for (const y of ys) { rows.splice(y, 1); rows.unshift(Array(w).fill(0)); } } // ys von oben nach unten
export function rise(rows, n, hole) { const w = rows[0].length; for (let i = 0; i < n; i++) { rows.shift(); rows.push(Array.from({ length: w }, (_, x) => (x === hole ? 0 : JUNK))); } }
// Wo ein neuer Stein erscheint. Ist es eng, rutscht er nach oben. null: kein Platz mehr
export function door(rows, t, mid) { const c = SHAPES[t][0], x = mid - Math.ceil(SIZE[t] / 2); for (let y = TOP - 1; y >= TOP - 3; y--) if (free(rows, c, x, y)) return { x, y }; return null; }
// Drehen: Passt es nicht, probiert der Stein die Nachbarplätze, auch nach oben
const KICKS = [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]];
export function turned(rows, t, r, x, y, d = 1) { if (t === 2 || t === FAT) return null; const q = (r + d + 4) % 4, c = SHAPES[t][q]; for (const [a, b] of KICKS) if (free(rows, c, x + a, y + b)) return { r: q, x: x + a, y: y + b }; return null; }
// Endlage eines Steins, auch wenn sich inzwischen etwas verändert hat: Er rutscht ins Feld, steckt er fest, geht es hoch, schwebt er, geht es runter.
// So gibt es für jeden Stein eine Lage, und kein Handy läuft dem anderen davon.
export function settle(rows, cells, x, y) { const xs = cells.map((c) => c[0]); x = Math.max(-Math.min(...xs), Math.min(rows[0].length - 1 - Math.max(...xs), x)); while (!free(rows, cells, x, y)) y--; return { x, y: fall(rows, cells, x, y) }; }

// Immer sieben verschiedene Steine in zufälliger Folge, für beide dieselbe. Ab dem vierten trägt etwa jeder sechste einen Stern.
export function sequence(seed) {
  const r = seeded(seed), types = [], stars = []; let next = 4 + Math.floor(r() * 3);
  return (i) => {
    while (types.length <= i) { const bag = [1, 2, 3, 4, 5, 6, 7]; while (bag.length) { types.push(bag.splice(Math.floor(r() * bag.length), 1)[0]); const k = types.length - 1; if (k === next) { stars[k] = Math.floor(r() * 4); next += 5 + Math.floor(r() * 3); } else stars[k] = -1; } }
    return { t: types[i], star: stars[i] };
  };
}
// Zeit je Reihe beim Fallen. Im Duell zählt die Uhr, zusammen die Stufe.
export const pace = (sec) => Math.max(65, 800 * 0.84 ** (sec / 15));
export const teamPace = (level) => Math.max(80, 880 * 0.86 ** level);
// Ab zwei Minuten steigt der Boden, damit jede Runde ein Ende findet
export const FLOOD = 120, flood = (sec) => (sec < FLOOD ? 0 : 1 + Math.floor((sec - FLOOD) / 12) + (sec > 180 ? Math.floor((sec - 180) / 12) : 0));
export const HEX = ['fog', 'flip', 'fast', 'fat', 'quake', 'broom'], BUFFER = 6;

// Ein Feld mit einem fallenden Stein
class Faller {
  out = false; t = 0; r = 0; x = 0; y = 0; star = -1;
  get cells() { return SHAPES[this.t][this.r]; }
  put(t, star = -1) { this.t = t; this.star = star; this.r = 0; const d = door(this.rows, t, this.mid); if (d) Object.assign(this, d); else { this.out = true; this.x = Math.floor(this.mid) - 2; this.y = 0; } }
  move(d) { if (this.out || !free(this.rows, this.cells, this.x + d, this.y)) return false; this.x += d; return true; }
  down() { if (this.out || !free(this.rows, this.cells, this.x, this.y + 1)) return false; this.y++; return true; }
  turn(d = 1) { const q = !this.out && turned(this.rows, this.t, this.r, this.x, this.y, d); if (!q) return false; Object.assign(this, q); return true; }
  ghost() { return fall(this.rows, this.cells, this.x, this.y); }
  loosen() { for (let k = 0; k < 24 && !free(this.rows, this.cells, this.x, this.y); k++) this.y--; } // hat sich das Feld verändert, darf der Stein nirgends feststecken
  get high() { return height(this.rows) >= 12; }
}
// Ein Feld im Duell
export class Well extends Faller {
  mid = DUEL / 2;
  constructor(seed, old) {
    super(); this.seq = sequence(seed);
    Object.assign(this, { rows: empty(DUEL), i: 0, hold: 0, holdStar: -1, used: false, lines: 0, sent: 0, taken: 0, flood: 0, combo: 0, best: 0, b2b: false, fat: 0, trick: '', count: 0 });
    if (old) { Object.assign(this, old, { rows: unpack(old.rows, DUEL) }); this.i--; }
    this.spawn();
  }
  save() { const { i, hold, holdStar, lines, sent, taken, flood: f, combo, best, b2b, fat, trick, count } = this; return { i, hold, holdStar, lines, sent, taken, flood: f, combo, best, b2b, fat, trick, count, rows: pack(this.rows) }; }
  spawn() { this.used = false; if (this.fat > 0 && this.count) { this.fat--; this.put(FAT, -1); return; } const q = this.seq(this.i++); this.put(q.t, q.star); }
  ahead(n) { const out = []; for (let k = 0; k < Math.min(n, this.fat); k++) out.push({ t: FAT, star: -1 }); for (let k = 0; out.length < n; k++) out.push(this.seq(this.i + k)); return out; }
  park() { if (this.out || this.used) return false; const { t, star } = this; if (this.hold) this.put(this.hold, this.holdStar); else this.spawn(); this.hold = t; this.holdStar = star; this.used = true; return true; }
  pending(junk) { return Math.max(0, junk + this.flood - this.taken); }
  // Der Stein liegt. junk: alle Strafreihen, die der andere bisher geschickt hat. Liefert, was passiert ist.
  lock(junk, rnd = Math.random) {
    const { t, star } = this, cells = this.cells.map(([a, b]) => [this.x + a, this.y + b]), above = cells.every(([, y]) => y < TOP); this.count++;
    cells.forEach(([x, y], k) => { if (y >= 0) this.rows[y][x] = k === star ? STAR : t; });
    const ys = full(this.rows), n = ys.length, gone = ys.map((y) => [...this.rows[y]]), ev = { cells, t, ys, n, gone, atk: 0, block: 0, rise: 0, star: gone.some((r) => r.includes(STAR)), clean: false, b2b: false, combo: 0 };
    if (n) {
      cut(this.rows, ys); this.combo++; this.best = Math.max(this.best, this.combo); ev.combo = this.combo; ev.clean = !height(this.rows); ev.b2b = n > 3 && this.b2b; this.b2b = n > 3;
      ev.atk = [0, 0, 1, 2, 4][Math.min(4, n)] + (ev.b2b ? 1 : 0) + (this.combo > 6 ? 3 : this.combo > 3 ? 2 : this.combo > 1 ? 1 : 0) + (ev.clean ? 5 : 0);
      ev.block = Math.min(Math.max(n, ev.atk), this.pending(junk)); ev.atk = Math.max(0, ev.atk - ev.block); this.taken += ev.block; this.lines += n; this.sent += ev.atk; // Jede volle Reihe wehrt ab, erst was übrig ist, greift an
    } else {
      this.combo = 0; ev.rise = Math.min(BUFFER, this.pending(junk)); this.taken += ev.rise;
      if (ev.rise) { const lost = this.rows.slice(0, ev.rise).some((r) => r.some(Boolean)); rise(this.rows, ev.rise, Math.floor(rnd() * DUEL)); if (lost) this.out = true; }
    }
    if (above && !n) this.out = true;
    if (!this.out) this.spawn();
    return ev;
  }
  // Gemeinheiten, die das Feld selbst verändern
  quake(rnd = Math.random) { this.rows = this.rows.map((r) => { const d = [-2, -1, 1, 2][Math.floor(rnd() * 4)]; return r.some(Boolean) ? r.map((_, x) => r[(x - d + DUEL) % DUEL]) : r; }); this.loosen(); }
  sweep(n = 3) { this.rows.splice(-n); this.rows.unshift(...empty(DUEL, n)); this.loosen(); }
}
// Der gemeinsame Schacht auf einem Handy. Maßgeblich ist das Feld des Erstellers (v.b).
// Eigene Steine liegen hier sofort, auch wenn er sie noch nicht bestätigt hat (pend).
export class Shaft extends Faller {
  constructor(me, mid) { super(); this.me = me; this.mid = mid; Object.assign(this, { rows: empty(TEAM), pend: [], queue: [], i: -1, sw: 0, used: false }); this.out = true; }
  lay(rows, q) { const cells = SHAPES[q.t][q.r], { x: x0, y: y0 } = settle(rows, cells, q.x, q.y), put = cells.map(([a, b]) => [x0 + a, y0 + b]); for (const [x, y1] of put) if (y1 >= 0) rows[y1][x] = MINE + this.me; const ys = full(rows), gone = ys.map((k) => [...rows[k]]); cut(rows, ys); return { cells: put, t: q.t, ys, n: ys.length, gone }; }
  sync(v) {
    this.pend = this.pend.filter((q) => q.i >= v.i); const k = this.pend.length, all = [v.cur[this.me], ...v.next], rows = unpack(v.b, TEAM), fresh = this.i !== v.i + k || this.sw !== v.sw || this.out; for (const q of this.pend) this.lay(rows, q);
    this.rows = rows; this.queue = all.slice(k + 1); this.sw = v.sw; this.i = v.i + k; this.used = !k && v.used; if (fresh && all[k]) { this.out = false; this.put(all[k]); } else this.loosen(); return fresh;
  }
  ahead(n) { return this.queue.slice(0, n).map((t) => ({ t, star: -1 })); }
  lock() { const q = { i: this.i, t: this.t, r: this.r, x: this.x, y: this.y }; this.pend.push(q); const ev = this.lay(this.rows, q); this.i++; this.used = false; const t = this.queue.shift(); if (t) this.put(t); else this.out = true; return { ...ev, put: q }; }
}
// Welche Gemeinheit im Stern steckt: Wer in Not ist, findet öfter den Besen und die harten Sachen
export const draw = (mine, theirs, rnd = Math.random) => { const need = Math.max(-1, Math.min(1, (mine - theirs) / 7)), w = [3, 2.5, 2.5, 2 + need, 1.6 + need, mine > 5 ? 1.4 + need * 1.4 : 0]; let k = rnd() * w.reduce((a, b) => a + Math.max(0, b), 0); return HEX[w.findIndex((x) => (k -= Math.max(0, x)) < 0)] || 'fog'; };

// Robos Blick: jede Lage durchprobieren und die glatteste nehmen. want: wie sehr er auf mehrere Reihen auf einmal wartet
export function best(rows, t, { noise = 0, want = 0, mid = rows[0].length / 2, near = 0 } = {}) {
  const w = rows[0].length, h = rows.length, high = height(rows); let top = null;
  for (let r = 0; r < (t === 2 || t === FAT ? 1 : t === 1 || t === 6 || t === 7 ? 2 : 4); r++) for (let x = -2; x < w; x++) {
    const c = SHAPES[t][r]; if (!free(rows, c, x, 0)) continue;
    const y = fall(rows, c, x, 0), q = rows.map((a) => [...a]); for (const [a, b] of c) q[y + b][x + a] = t;
    const ys = full(q), n = ys.length; cut(q, ys);
    let sum = 0, holes = 0, rough = 0, old = 0;
    for (let a = 0; a < w; a++) { let b = 0; while (b < h && !q[b][a]) b++; const z = h - b; sum += z; if (a) rough += Math.abs(z - old); old = z; for (; b < h; b++) if (!q[b][a]) holes++; }
    const calm = high < 8 ? want : 0, v = -0.51 * sum - 0.76 * holes - 0.18 * rough + (n > 1 ? 0.76 * n + calm * (n - 1) * 1.6 : n * (0.76 - calm)) - near * Math.abs(x + 1 - mid) * 0.02 - (c.some(([, b]) => y + b < TOP) ? 8 : 0) + (Math.random() - 0.5) * noise;
    if (!top || v > top.v) top = { v, r, x, y };
  }
  return top || { r: 0, x: Math.max(0, Math.floor(mid) - 2), y: 0 };
}
