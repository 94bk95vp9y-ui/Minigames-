// Kugeln in einer Kiste: einfache, stabile Rechnung in kleinen Schritten (Positionen korrigieren, Tempo daraus ableiten).
import { FRUITS } from './rules.js';
export const W = 100, H = 132, L = 5, RR = 95, FLOOR = 127, LINE = 27, STONE = -1;
export const radius = (l) => (l === STONE ? 5.4 : FRUITS[l][1]);
let id = 0;
export const ball = (l, x, y) => ({ id: ++id, l, r: radius(l), x, y, px: x, py: y, vx: 0, vy: 0, a: 0, age: 0, over: 0, grow: 0 });
// Ein Bild weiter. onMerge(a, b) wird für jedes Paar gleicher Früchte gerufen, die sich berühren.
export function advance(list, dt, onMerge) {
  const SUB = 6, h = dt / SUB;
  for (let k = 0; k < SUB; k++) {
    for (const b of list) { b.vy += 420 * h; b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h; }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r; if (dx > min || dx < -min || dy > min || dy < -min) continue;
          const q = dx * dx + dy * dy; if (q >= min * min) continue;
          if (a.l === b.l && a.l !== STONE && !a.gone && !b.gone) { a.gone = b.gone = true; continue; }
          const d = Math.sqrt(q) || 0.01, ma = a.r * a.r, mb = b.r * b.r, push = (min - d) / d * 0.9 / (ma + mb); a.x -= dx * push * mb; a.y -= dy * push * mb; b.x += dx * push * ma; b.y += dy * push * ma;
        }
        if (a.x < L + a.r) a.x = L + a.r; else if (a.x > RR - a.r) a.x = RR - a.r; if (a.y > FLOOR - a.r) { a.y = FLOOR - a.r; a.x -= (a.x - a.px) * 0.12; }
      }
    }
    for (const b of list) { b.vx = (b.x - b.px) / h * 0.995; b.vy = (b.y - b.py) / h * 0.998; const v = Math.hypot(b.vx, b.vy); if (v > 260) { b.vx *= 260 / v; b.vy *= 260 / v; } if (v < 1.2) b.vx *= 0.8; b.a += (b.x - b.px) / b.r * 0.9; }
  }
  // Verschmelzen: immer das nächste Paar gleicher Sorte
  const gone = list.filter((b) => b.gone);
  while (gone.length) { const a = gone.pop(), i = gone.findIndex((b) => b.l === a.l && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + 1.5); if (i < 0) { a.gone = false; continue; } const [b] = gone.splice(i, 1); list.splice(list.indexOf(a), 1); list.splice(list.indexOf(b), 1); onMerge(a, b); }
  for (const b of list) { b.age += dt; b.over = b.age > 1 && b.y - b.r < LINE ? b.over + dt : 0; }
}
