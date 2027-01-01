// Fingerspitzen: Beide legen einen Finger auf und müssen gleichzeitig auf ihren Kreisen sein.
// Jedes Handy prüft den eigenen Finger und meldet laufend, ob er sitzt. Wer den Balken zuerst voll sieht, meldet die Stufe als geschafft.
import { isInt } from '../util.js';
export const W = 100, H = 130, R = 13, TOTAL = 240000;
// Art, Sekunden zusammen, Überschrift. lead: dieser Spieler (0 = Starter) sieht das Ziel, der andere folgt blind.
export const STAGES = [
  ['meet', 1.6, 'Findet euch'], ['walk', 5, 'Bleibt zusammen'], ['mirror', 5, 'Spiegelbild'], ['follow', 5, 'Blindes Vertrauen', 0], ['orbit', 5.5, 'Tanzt umeinander'], ['follow', 5, 'Jetzt andersrum', 1], ['heart', 6, 'Das Herz'],
];
// Wo Spieler q (0 Starter, 1 anderer) in Stufe n zur Zeit t sein soll. prog: Fortschritt 0 bis 1
export function goal(n, q, t, prog, speed = 1) {
  const [kind] = STAGES[n], a = t * speed;
  if (kind === 'meet') return [50, 62];
  if (kind === 'walk') return [50 + 30 * Math.sin(a * 0.75), 62 + 32 * Math.sin(a * 0.53 + 0.4)];
  if (kind === 'follow') return [50 + 29 * Math.sin(a * 0.62 + n), 62 + 30 * Math.cos(a * 0.47)];
  if (kind === 'mirror') return [50 + (q ? 1 : -1) * (26 + 11 * Math.sin(a * 0.9)), 62 + 34 * Math.sin(a * 0.6)];
  if (kind === 'orbit') return [50 + Math.cos(a * 0.8 + q * Math.PI) * 27, 62 + Math.sin(a * 0.8 + q * Math.PI) * 27];
  const u = Math.PI * prog, x = 16 * Math.sin(u) ** 3, y = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u); // Herzkurve, jeder eine Hälfte
  return [50 + (q ? 1 : -1) * x * 2.35, 58 - y * 2.55];
}
export default {
  options: { speed: { label: 'Tempo', values: [[0.75, 'Gemütlich'], [1.15, 'Flott'], [1.6, 'Wild']], def: 1.15 } },
  create: (x) => ({ i: 0, first: x.starter, speed: x.opt.speed, at: TOTAL, used: 0, over: false, deadline: x.now + TOTAL }),
  action(s, p, a, x) { if (a.t !== 'done' || s.over || !isInt(a.n, s.i, s.i)) return false; const left = Math.max(0, s.deadline - x.now); if (s.at - left < 900) return false; s.used = Math.round((TOTAL - left) / 1000); if (s.i === STAGES.length - 1) s.over = s.good = true; else { s.i++; s.at = left; } },
  timeout(s) { s.over = true; s.used = TOTAL / 1000; },
  result: (s) => (!s.over ? null : s.good ? { co: true, good: true, winner: -1, title: 'Ein Herz und eine Seele', head: ['Ein Herz', 'eine Seele'], text: s.used < 50 ? 'Als wärt ihr im selben Raum.' : 'Ihr habt euch gefunden.', best: [s.used, s.used], rows: [['Zeit', `${s.used} Sekunden`]] } : { co: true, winner: -1, title: 'Zeit ist um', head: ['Zeit', 'ist um'], text: `${s.i} von ${STAGES.length} Aufgaben geschafft.` }),
  view: (s) => ({ i: s.i, first: s.first, speed: s.speed, at: s.at }),
};
