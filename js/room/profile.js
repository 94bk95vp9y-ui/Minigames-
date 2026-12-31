// Fortschritt dieses Handys: Erfahrung, Ränge, Rekorde und Abzeichen je Spiel.
import { store } from './store.js';
export const RANKS = [[0, 'Neuling'], [300, 'Kenner'], [800, 'Könner'], [1600, 'Profi'], [3000, 'Meister'], [5000, 'Legende']];
const need = (l) => 200 * l + 50 * l * (l - 1); // Erfahrung bis Stufe l+1
const load = () => store.get('stats') || { xp: 0, games: {}, seen: [] };
const blank = () => ({ xp: 0, n: 0, w: 0, streak: 0, top: 0, best: null, feats: [] });
export const gameStats = (id) => ({ ...blank(), ...load().games[id] });
export function rank(xp) { let i = 0; while (RANKS[i + 1] && xp >= RANKS[i + 1][0]) i++; const a = RANKS[i][0], b = RANKS[i + 1]?.[0]; return { i, name: RANKS[i][1], next: RANKS[i + 1]?.[1], left: b ? b - xp : 0, part: b ? (xp - a) / (b - a) : 1 }; }
export function level() { const { xp } = load(); let l = 1; while (xp >= need(l)) l++; const a = l > 1 ? need(l - 1) : 0; return { l, part: (xp - a) / (need(l) - a) }; }
// Trägt ein Ergebnis genau einmal ein und liefert, was es Neues gibt.
// Übungsspiele zählen halb und nicht für Siege und Serien.
export function record(key, id, me, r, { solo = false, low = false } = {}) {
  const d = load();
  if (d.seen.includes(key)) return null;
  const g = d.games[id] = { ...blank(), ...d.games[id] }, before = rank(g.xp), lvl = level().l;
  const won = r.winner === me, feats = r.feats?.[me] || [], fresh = feats.filter((f) => !g.feats.includes(f)), best = r.best?.[me];
  let xp = (won ? 100 : r.winner < 0 ? 70 : 45) + feats.length * 10;
  if (solo) xp = Math.round(xp / 2);
  xp += fresh.length * 50;
  const old = g.best, better = Number.isFinite(best) && best > 0 && (old === null || (low ? best < old : best > old));
  if (better) g.best = best;
  if (!solo) { g.n++; if (won) { g.w++; g.streak++; g.top = Math.max(g.top, g.streak); } else g.streak = 0; }
  g.feats.push(...fresh); g.xp += xp; d.xp += xp; d.seen = [...d.seen, key].slice(-40);
  store.set('stats', d);
  const after = rank(g.xp), now = level().l;
  return { xp, fresh, record: better && old !== null ? best : null, rank: after, up: after.i > before.i ? after.name : null, level: now > lvl ? now : null, streak: g.streak };
}
