// Rekorde und Siegesserien dieses Handys, je Spiel.
import { store } from './store.js';
const load = () => store.get('stats') || { games: {}, seen: [] };
export const gameStats = (id) => ({ streak: 0, best: null, ...load().games[id] });
// Trägt ein Ergebnis genau einmal ein. Übungsspiele zählen nicht für Serien.
export function record(key, id, me, r, { solo = false, low = false } = {}) {
  const d = load();
  if (d.seen.includes(key)) return null;
  const { streak, best: old } = gameStats(id), best = r.best?.[me], better = Number.isFinite(best) && best > 0 && (old === null || (low ? best < old : best > old));
  const g = { streak: solo ? streak : r.winner === me ? streak + 1 : 0, best: better ? best : old };
  store.set('stats', { games: { ...d.games, [id]: g }, seen: [...d.seen, key].slice(-40) });
  return { record: better && old !== null ? best : null, streak: solo ? 0 : g.streak };
}
