// Billard: 8-Ball und 9-Ball. Der Ersteller rechnet den Stoß, beide Handys spielen ihn nach.
import { isInt } from '../util.js';
import { series } from '../series.js';
import { R, run, freeSpot } from './physics.js';
const FOOT = [50, 56];
export const group = (i) => (i < 8 ? 0 : 1); // 0 volle, 1 halbe
const left = (s, g) => s.balls.filter((q, i) => q && i && i !== 8 && group(i) === g).length;
export const lowest = (balls) => balls.findIndex((q, i) => i && q);
// Welche Kugeln darf Spieler p zuerst treffen?
export function targets(s, p) {
  if (s.nine) return [lowest(s.balls)];
  const all = s.balls.map((q, i) => (q && i ? i : 0)).filter(Boolean);
  if (s.groups === null) return all.filter((i) => i !== 8);
  const mine = all.filter((i) => i !== 8 && group(i) === s.groups[p]);
  return mine.length ? mine : [8];
}
function rack(x, nine) {
  const balls = Array(nine ? 10 : 16).fill(null), g = 2 * R + 0.06, rows = nine ? [1, 2, 3, 2, 1] : [1, 2, 3, 4, 5], spots = [];
  rows.forEach((n, r) => { for (let k = 0; k < n; k++) spots.push([FOOT[0] + (k - (n - 1) / 2) * g, FOOT[1] - r * g * 0.8661]); });
  const mid = nine ? 9 : 8, rest = x.shuffle(balls.map((_, i) => i).filter((i) => i && i !== mid && !(nine && i === 1)));
  spots.forEach((q, k) => { const i = k === 4 ? mid : nine && k === 0 ? 1 : rest.pop(); balls[i] = [Math.round((q[0] + (x.rng() - 0.5) * 0.04) * 100) / 100, Math.round(q[1] * 100) / 100]; });
  balls[0] = [50, 150];
  return balls;
}
function respot(balls, i) { for (let y = FOOT[1]; ; y = y > 8 ? y - 1 : 190) if (freeSpot(balls, 50, y, i)) { balls[i] = [50, y]; return; } }
const base = {
  options: { mode: { label: 'Spielart', values: [['eight', '8-Ball'], ['nine', '9-Ball']], def: 'eight' } },
  create: (x) => ({ nine: x.opt.mode === 'nine', balls: rack(x, x.opt.mode === 'nine'), turn: x.starter, hand: true, brk: true, groups: null, last: null, n: 0, run: 0, top: [0, 0], pots: [0, 0], fouls: [0, 0], win: null, why: '' }),
  action(s, p, a) {
    if (a.t !== 'shot' || p !== s.turn || s.win !== null || !isInt(a.dx, -10000, 10000) || !isInt(a.dy, -10000, 10000) || (!a.dx && !a.dy) || !isInt(a.pw, 1, 100) || ![-1, 0, 1].includes(a.sp ?? 0)) return false;
    if (a.at && s.hand) {
      const [x, y] = Array.isArray(a.at) ? a.at : [];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !freeSpot(s.balls, x, y) || (s.brk && y < 150)) return false;
      s.balls[0] = [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
    }
    const from = structuredClone(s.balls), shot = { dx: a.dx, dy: a.dy, pw: a.pw, sp: a.sp ?? 0 }, ok = targets(s, p), only8 = !s.nine && ok[0] === 8, r = run(from, shot), o = 1 - p;
    const cue = r.potted.includes(0), foul = cue || !ok.includes(r.first), pots = r.potted.filter(Boolean), key = s.nine ? 9 : 8;
    s.balls = r.balls;
    let again = false, msg = '';
    s.pots[p] += pots.length;
    if (pots.includes(key) && s.nine && !foul) { s.win = p; s.why = 'Die Neun ist versenkt'; }
    else if (pots.includes(key) && !s.nine && !s.brk) { s.win = only8 && !foul ? p : o; s.why = s.win === p ? 'Die Acht ist versenkt' : foul && only8 ? 'Foul beim Stoß auf die Acht' : 'Die Acht fiel zu früh'; }
    else {
      if (pots.includes(key)) respot(s.balls, key);
      const good = pots.filter((i) => i !== key);
      if (!s.nine && s.groups === null && !foul && !s.brk && good.length) { const g = group(good[0]); s.groups = p === 0 ? [g, 1 - g] : [1 - g, g]; msg = 'group'; }
      again = !foul && (s.nine ? good.length > 0 : s.groups ? good.some((i) => group(i) === s.groups[p]) : good.length > 0);
    }
    if (cue) { s.balls[0] = [50, 150]; for (let y = 150; !freeSpot(s.balls, 50, y); y = y < 190 ? y + 1 : 12) s.balls[0] = [50, y + 1]; }
    if (foul) s.fouls[p]++;
    s.run = again || s.win === p ? s.run + pots.length : 0; s.top[p] = Math.max(s.top[p], s.run);
    s.last = { p, from, shot, foul: foul ? (cue ? 'Weiße versenkt' : r.first < 0 ? 'Keine Kugel getroffen' : 'Falsche Kugel zuerst') : '', pots, msg, n: ++s.n };
    s.hand = foul; s.brk = false;
    if (!again && s.win === null) { s.turn = o; s.run = 0; }
  },
  result(s) {
    if (s.win === null) return null;
    const w = s.win, feats = [[], []];
    if (s.top[w] >= 4) feats[w].push('serie');
    if (!s.nine && s.groups && left(s, s.groups[1 - w]) >= 5) feats[w].push('abgeraeumt');
    if (!s.fouls[w]) feats[w].push('sauber');
    return { winner: w, text: s.why, feats, best: s.top, rows: [['Versenkt', ...s.pots], ['Beste Serie', ...s.top], ['Fouls', ...s.fouls]] };
  },
  view: (s, p) => ({ ...s, turn: s.win === null ? s.turn : null, aims: s.win === null ? targets(s, s.turn) : [], points: s.nine ? s.pots : s.groups ? s.groups.map((g) => 7 - left(s, g)) : [0, 0] }),
};
export default series(base);
