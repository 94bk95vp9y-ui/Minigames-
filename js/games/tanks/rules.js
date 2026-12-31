// Panzer-Duell: abwechselnd schießen, Wind beachten, Gelände wird zerstört.
// Welt 240 breit, Boden als Höhen alle 2 Einheiten, y nach oben.
import { isInt, pct } from '../util.js';
import { series } from '../series.js';
export const W = 240, SKY = 200, N = 121;
const G = 62, DT = 1 / 60;
export const ARMS = {
  shell: { name: 'Granate', r: 13, dmg: 36, start: Infinity, text: 'Solide und immer da' },
  triple: { name: 'Dreifach', r: 9, dmg: 19, start: 2, text: 'Drei Geschosse im Fächer' },
  drill: { name: 'Bohrer', r: 14, dmg: 42, start: 1, text: 'Gräbt sich erst durch Erde' },
  big: { name: 'Brocken', r: 25, dmg: 58, start: 1, text: 'Riesiger Krater' },
  wall: { name: 'Erdwall', r: 17, dmg: 0, start: 1, text: 'Schüttet Erde auf' },
  heal: { name: 'Werkstatt', r: 0, dmg: 0, start: 1, text: '30 Leben reparieren' },
};
export const heightAt = (h, x) => { const q = Math.max(0, Math.min(N - 1.001, x / 2)), i = Math.floor(q); return h[i] + (h[i + 1] - h[i]) * (q - i); };
export const muzzle = (s, p, deg) => { const d = p ? -1 : 1, r = deg * Math.PI / 180, x = s.x[p], y = heightAt(s.h, x) + 6; return [x + d * Math.cos(r) * 10, y + Math.sin(r) * 10, d * Math.cos(r), Math.sin(r)]; };
// Flugbahn eines Geschosses. pts: gerundete Punkte ×10, alle 2 Schritte (1/30 s)
export function fly(s, p, deg, pw, drill = false) {
  let [x, y, dx, dy] = muzzle(s, p, deg), vx = dx * pw * 1.62, vy = dy * pw * 1.62, dug = 0; const pts = [];
  for (let n = 0; n < 60 * 20; n++) {
    if (n % 2 === 0) pts.push(Math.round(x * 10), Math.round(y * 10));
    vx += s.wind * 0.55 * DT; vy -= G * DT;
    const k = dug ? 0.35 : 1; x += vx * DT * k; y += vy * DT * k;
    if (x < -30 || x > W + 30 || y < -5) return { pts, hit: null };
    const tank = [0, 1].find((q) => (x - s.x[q]) ** 2 + (y - heightAt(s.h, s.x[q]) - 4) ** 2 < 36 && (q !== p || n > 12));
    const ground = x >= 0 && x <= W && y <= heightAt(s.h, x);
    if (tank !== undefined || (ground && (!drill || ++dug > 26))) { pts.push(Math.round(x * 10), Math.round(y * 10)); return { pts, hit: [Math.round(x * 10) / 10, Math.round(y * 10) / 10] }; }
  }
  return { pts, hit: null };
}
export const blast = (s, q, hit, w) => { const d = Math.sqrt((hit[0] - s.x[q]) ** 2 + (hit[1] - heightAt(s.h, s.x[q]) - 4) ** 2), max = w.r + 6; return d >= max ? 0 : Math.round(w.dmg * (d < 7 ? 1 : 1 - 0.75 * (d - 7) / (max - 7))); };
function crater(h, [cx, cy], r, add) {
  for (let i = 0; i < N; i++) {
    const dx = i * 2 - cx, k = r * r - dx * dx;
    if (k <= 0) continue;
    const d = Math.sqrt(k);
    if (add) h[i] = Math.min(150, Math.round((h[i] + d * 1.25) * 10) / 10);
    else { const lo = cy - d, hi = Math.min(h[i], cy + d); if (hi > lo) h[i] = Math.max(6, Math.round((h[i] - (hi - lo)) * 10) / 10); }
  }
}
function land(x) {
  const a = [1, 2, 3].map((k) => [(8 + x.rng() * 13) / k ** 0.6, k * (0.7 + x.rng() * 0.6), x.rng() * 7]), mid = (x.rng() - 0.35) * 44;
  return Array.from({ length: N }, (_, i) => { const t = i / (N - 1); return Math.round(Math.max(14, Math.min(120, 48 + a.reduce((n, [m, f, o]) => n + m * Math.sin(t * f * 6.28 + o), 0) + mid * Math.exp(-(((t - 0.5) / 0.13) ** 2)))) * 10) / 10; });
}
const wind = (x, k) => (k === 'off' ? 0 : Math.round((x.rng() * 2 - 1) * (k === 'storm' ? 45 : 22)));
const base = {
  options: { wind: { label: 'Wetter', values: [['off', 'Windstill'], ['wind', 'Windig'], ['storm', 'Sturm']], def: 'wind' } },
  create(x) {
    const start = () => Object.fromEntries(Object.entries(ARMS).filter(([k]) => k !== 'shell').map(([k, v]) => [k, v.start]));
    return { h: land(x), x: [22 + x.int(22), W - 22 - x.int(22)], hp: [100, 100], arms: [start(), start()], fuel: [40, 40], turn: x.starter, wind: wind(x, x.opt.wind), crate: null, last: null, n: 0, shots: [0, 0], hits: [0, 0], dealt: [0, 0], max: [0, 0], aim: [[50, 60], [50, 60]] };
  },
  action(s, p, a, x) {
    const o = 1 - p;
    if (p !== s.turn || !s.hp[0] || !s.hp[1]) return false;
    if (a.t === 'move') {
      if (!isInt(a.d, -10, 10) || !a.d || Math.abs(a.d) > s.fuel[p]) return false;
      const nx = s.x[p] + a.d;
      if (nx < 8 || nx > W - 8 || Math.abs(nx - s.x[o]) < 24) return false;
      s.x[p] = nx; s.fuel[p] -= Math.abs(a.d);
      if (s.crate !== null && Math.abs(s.crate - nx) < 8) give(s, p, x);
      return;
    }
    if (a.t !== 'fire' || !Object.hasOwn(ARMS, a.w) || (a.w !== 'shell' && !s.arms[p][a.w]) || !isInt(a.deg, 5, 175) || !isInt(a.pw, 10, 100)) return false;
    const w = ARMS[a.w], ev = { p, w: a.w, shells: [], dmg: [0, 0], n: ++s.n, gift: null };
    if (a.w !== 'shell') s.arms[p][a.w]--;
    s.aim[p] = [a.deg, a.pw];
    if (a.w === 'heal') { const v = Math.min(30, 100 - s.hp[p]); s.hp[p] += v; ev.dmg[p] = -v; } else {
      s.shots[p]++;
      const all = (a.w === 'triple' ? [-5, 0, 5] : [0]).map((d) => fly(s, p, Math.max(1, Math.min(179, a.deg + d)), a.pw, a.w === 'drill'));
      for (const f of all) {
        ev.shells.push({ pts: f.pts, hit: f.hit, r: w.r });
        if (!f.hit) continue;
        if (w.dmg) for (const q of [0, 1]) ev.dmg[q] += blast(s, q, f.hit, w);
        if (s.crate !== null && Math.abs(f.hit[0] - s.crate) < w.r + 5) ev.gift = give(s, p, x);
        crater(s.h, f.hit, w.r, a.w === 'wall');
      }
      for (const q of [0, 1]) s.hp[q] = Math.max(0, s.hp[q] - ev.dmg[q]);
      if (ev.dmg[o]) { s.hits[p]++; s.dealt[p] += ev.dmg[o]; s.max[p] = Math.max(s.max[p], ev.dmg[o]); }
    }
    s.last = ev; s.turn = o; s.wind = wind(x, x.opt.wind);
    if (s.crate === null && s.n % 4 === 0) s.crate = 70 + x.int(100);
  },
  result(s) {
    if (s.hp[0] && s.hp[1]) return null;
    const w = s.hp[0] ? 0 : s.hp[1] ? 1 : -1, feats = [0, 1].map((p) => [s.max[p] >= 50 && 'volltreffer', s.shots[p] >= 3 && pct(s.hits[p], s.shots[p]) >= 70 && 'scharf', w === p && s.hp[p] <= 15 && 'knapp'].filter(Boolean));
    return { winner: w, text: w < 0 ? 'Beide Panzer zerstört' : 'Panzer zerstört', feats, best: s.max, rows: [['Leben übrig', ...s.hp], ['Trefferquote', `${pct(s.hits[0], s.shots[0])} %`, `${pct(s.hits[1], s.shots[1])} %`], ['Bester Schuss', ...s.max]] };
  },
  view: (s, p) => ({ ...s, arms: s.arms[p], points: s.hp, turn: s.hp[0] && s.hp[1] ? s.turn : null }),
};
function give(s, p, x) { const k = ['triple', 'drill', 'big', 'wall', 'heal'][x.int(5)]; s.arms[p][k]++; s.crate = null; s.fuel[p] += 10; return k; }
export default series(base, { def: 2 });
