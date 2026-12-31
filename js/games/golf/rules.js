// Minigolf: Beide spielen dieselbe Bahn gleichzeitig und sehen den Ball des anderen.
import { isInt } from '../util.js';
import { COURSES } from './courses.js';
export const W = 100, H = 150, R = 2.1, HOLE = 3.7, MAX = 8;
const DT = 1 / 240, inBox = (b, x, y) => x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3];
// Rechnet einen Schlag. path: gerundete Punkte ×10, alle 6 Schritte (1/40 s).
export function putt(c, from, shot) {
  const len = Math.sqrt(shot.dx * shot.dx + shot.dy * shot.dy) || 1, v0 = 14 + shot.pw * 2.5;
  let [x, y] = from, vx = shot.dx / len * v0, vy = shot.dy / len * v0, tele = 0, state = 'stop', bounces = 0;
  const path = [Math.round(x * 10), Math.round(y * 10)], jumps = [];
  for (let n = 1; n < 240 * 14; n++) {
    let v = Math.sqrt(vx * vx + vy * vy);
    const sand = c.sand?.some((b) => inBox(b, x, y)), push = c.push?.find((b) => inBox(b, x, y));
    const m = Math.max(0, v - ((sand ? 130 : 34) + v * (sand ? 2.4 : 0.55)) * DT);
    if (v) { vx *= m / v; vy *= m / v; }
    if (push) { vx += push[4] * DT; vy += push[5] * DT; }
    v = Math.sqrt(vx * vx + vy * vy);
    if (v < 2 && !push) break;
    x += vx * DT; y += vy * DT;
    if (x < R) { x = R; vx = Math.abs(vx) * 0.78; bounces++; } if (x > W - R) { x = W - R; vx = -Math.abs(vx) * 0.78; bounces++; }
    if (y < R) { y = R; vy = Math.abs(vy) * 0.78; bounces++; } if (y > H - R) { y = H - R; vy = -Math.abs(vy) * 0.78; bounces++; }
    for (const [ax, ay, bx, by] of c.w) {
      const lx = bx - ax, ly = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * lx + (y - ay) * ly) / (lx * lx + ly * ly))), dx = x - ax - t * lx, dy = y - ay - t * ly, d = Math.sqrt(dx * dx + dy * dy), min = R + 1.5;
      if (d >= min || !d) continue;
      const nx = dx / d, ny = dy / d, k = vx * nx + vy * ny;
      x += nx * (min - d); y += ny * (min - d);
      if (k < 0) { vx -= 1.78 * k * nx; vy -= 1.78 * k * ny; bounces++; }
    }
    for (const [bx, by, r] of c.bump || []) {
      const dx = x - bx, dy = y - by, d = Math.sqrt(dx * dx + dy * dy);
      if (d >= r + R || !d) continue;
      const nx = dx / d, ny = dy / d, k = vx * nx + vy * ny;
      x = bx + nx * (r + R); y = by + ny * (r + R);
      if (k < 0) { vx -= 2.15 * k * nx; vy -= 2.15 * k * ny; bounces++; }
    }
    if (tele) tele--;
    else for (const [a, b, d, e] of c.port || []) for (const [p, q, tx, ty] of [[a, b, d, e], [d, e, a, b]]) if ((x - p) ** 2 + (y - q) ** 2 < 16) { x = tx; y = ty; tele = 200; jumps.push(path.length / 2); path.push(Math.round(x * 10), Math.round(y * 10)); break; }
    if (n % 6 === 0) path.push(Math.round(x * 10), Math.round(y * 10));
    if (c.water?.some((b) => inBox(b, x, y))) { state = 'water'; break; }
    const hd = (x - c.hole[0]) ** 2 + (y - c.hole[1]) ** 2;
    if (hd < HOLE * HOLE * 0.72 && v < 130) { state = 'in'; x = c.hole[0]; y = c.hole[1]; break; }
  }
  path.push(Math.round(x * 10), Math.round(y * 10));
  return { path, jumps, state, bounces, at: state === 'water' ? from : [Math.round(x * 100) / 100, Math.round(y * 100) / 100] };
}
const begin = (s) => { const t = COURSES[s.list[s.i]].tee; return Object.assign(s, { phase: 'play', ball: [[...t], [...t]], hits: [0, 0], done: [false, false], last: [null, null], ok: [false, false] }); };
export default {
  options: { holes: { label: 'Bahnen', values: [[4, '4 Bahnen'], [8, '8 Bahnen'], [12, 'Alle 12']], def: 8 } },
  create: (x) => begin({ list: x.shuffle(COURSES.map((_, i) => i)).slice(0, x.opt.holes).sort((a, b) => a - b), i: 0, sum: [0, 0], card: [], aces: [0, 0], under: [0, 0], n: 0, over: false }),
  action(s, p, a) {
    if (a.t === 'hit') {
      if (s.phase !== 'play' || s.done[p] || !isInt(a.dx, -10000, 10000) || !isInt(a.dy, -10000, 10000) || (!a.dx && !a.dy) || !isInt(a.pw, 1, 100)) return false;
      const c = COURSES[s.list[s.i]], r = putt(c, s.ball[p], a);
      s.ball[p] = r.at; s.hits[p] += r.state === 'water' ? 2 : 1;
      s.last[p] = { path: r.path, jumps: r.jumps, state: r.state, n: ++s.n };
      if (r.state === 'in') s.done[p] = true;
      if (s.hits[p] >= MAX) { s.done[p] = true; s.hits[p] = MAX; }
      if (r.state === 'in' && s.hits[p] === 1) s.aces[p]++;
      if (r.state === 'in' && s.hits[p] < c.par) s.under[p]++;
      if (s.done[0] && s.done[1]) { s.phase = 'show'; s.card.push([...s.hits]); s.sum = s.sum.map((v, q) => v + s.hits[q]); }
    } else if (a.t === 'next') {
      if (s.phase !== 'show' || s.ok[p]) return false;
      s.ok[p] = true;
      if (s.ok[0] && s.ok[1]) { if (s.i === s.list.length - 1) s.over = true; else { s.i++; begin(s); } }
    } else return false;
  },
  timeout() {},
  result(s) {
    if (!s.over) return null;
    const [a, b] = s.sum, par = s.list.reduce((n, i) => n + COURSES[i].par, 0);
    return { winner: a === b ? -1 : a < b ? 0 : 1, text: `${s.list.length} Bahnen, Par ${par}`, best: s.under, feats: [0, 1].map((p) => [s.aces[p] && 'ass', s.sum[p] <= par && 'par', s.under[p] >= 3 && 'birdie'].filter(Boolean)), rows: [['Schläge', a, b], ['Unter Par', ...s.under], ['Asse', ...s.aces]] };
  },
  view: (s) => ({ i: s.i, total: s.list.length, c: s.list[s.i], phase: s.phase, ball: s.ball, hits: s.hits, done: s.done, last: s.last, ok: s.ok, card: s.card, points: s.phase === 'show' ? s.sum : s.sum.map((v, p) => v + s.hits[p]) }),
};
