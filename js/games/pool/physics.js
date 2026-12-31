// Billard-Physik. Nutzt nur Grundrechenarten und Wurzeln, damit beide Handys gleich rechnen.
// Tisch 100 x 200, Kugel 0 ist die weiße.
export const W = 100, H = 200, R = 2.7;
const DT = 1 / 240;
export const POCKETS = [[-0.4, -0.4, 5.9], [W + 0.4, -0.4, 5.9], [-2.4, H / 2, 5.4], [W + 2.4, H / 2, 5.4], [-0.4, H + 0.4, 5.9], [W + 0.4, H + 0.4, 5.9]];
const round = (v) => Math.round(v * 100) / 100;
export function start(balls, shot) {
  const len = Math.sqrt(shot.dx * shot.dx + shot.dy * shot.dy) || 1, v = 20 + (shot.pw / 100) * 400;
  const b = balls.map((q) => q && { x: q[0], y: q[1], vx: 0, vy: 0 });
  b[0].vx = shot.dx / len * v; b[0].vy = shot.dy / len * v;
  return { b, first: -1, potted: [], hits: 0, bank: 0, sp: shot.sp || 0, steps: 0, fall: [] };
}
// Ein Rechenschritt. Gibt false zurück, wenn alles liegt.
export function step(s) {
  const { b } = s; let moving = false; s.steps++;
  for (let i = 0; i < b.length; i++) {
    const q = b[i]; if (!q || (!q.vx && !q.vy)) continue;
    const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy), n = Math.max(0, v - (26 + v * 0.42) * DT);
    if (n < 1.5) { q.vx = q.vy = 0; continue; }
    q.vx *= n / v; q.vy *= n / v; q.x += q.vx * DT; q.y += q.vy * DT; moving = true;
    let gone = -1;
    for (let k = 0; k < 6; k++) { const p = POCKETS[k], dx = q.x - p[0], dy = q.y - p[1]; if (dx * dx + dy * dy < p[2] * p[2]) gone = k; }
    if (gone >= 0) { s.potted.push(i); s.fall.push([i, gone, s.steps]); b[i] = null; continue; }
    const mouth = Math.abs(q.y - H / 2) < 4.7;
    if (q.x < R && q.vx < 0 && !mouth) { q.x = R; q.vx *= -0.78; s.bank = v; } else if (q.x > W - R && q.vx > 0 && !mouth) { q.x = W - R; q.vx *= -0.78; s.bank = v; }
    if (q.y < R && q.vy < 0) { q.y = R; q.vy *= -0.78; s.bank = v; } else if (q.y > H - R && q.vy > 0) { q.y = H - R; q.vy *= -0.78; s.bank = v; }
  }
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const p = b[i], q = b[j]; if (!p || !q) continue;
    const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
    if (d2 >= 4 * R * R || d2 === 0) continue;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, over = (2 * R - d) / 2, rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
    p.x -= nx * over; p.y -= ny * over; q.x += nx * over; q.y += ny * over;
    if (rel <= 0) continue;
    const vx = p.vx, vy = p.vy, k = rel * 0.975;
    p.vx -= k * nx; p.vy -= k * ny; q.vx += k * nx; q.vy += k * ny; moving = true;
    s.hits = Math.max(s.hits, rel);
    if (i === 0 && s.first < 0) { s.first = j; p.vx += vx * s.sp * 0.32; p.vy += vy * s.sp * 0.32; }
  }
  return moving && s.steps < 240 * 22;
}
export function run(balls, shot) { const s = start(balls, shot); while (step(s)); return { balls: s.b.map((q) => q && [round(q.x), round(q.y)]), first: s.first, potted: s.potted }; }
export const freeSpot = (balls, x, y, skip = 0) => x >= R && x <= W - R && y >= R && y <= H - R && balls.every((q, i) => !q || i === skip || (q[0] - x) ** 2 + (q[1] - y) ** 2 >= 4 * R * R) && POCKETS.every((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 > (p[2] + 0.5) ** 2);
