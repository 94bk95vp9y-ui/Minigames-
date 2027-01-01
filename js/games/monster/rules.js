// Faltmonster: Kopf, Bauch und Beine, jeder malt weiter, ohne zu sehen, was der andere gemalt hat.
// Zwei Blätter laufen gleichzeitig: Wer am einen den Kopf malt, malt am anderen den Bauch.
import { valid } from '../ink.js';
export const W = 900, H = 560, PEEK = 64, PARTS = ['Kopf', 'Bauch', 'Beine'];
const NET = 3500, A = ['Schnurz', 'Knorf', 'Wabbel', 'Grummel', 'Flausch', 'Zottel', 'Brumm', 'Krawall', 'Schlabber', 'Murks', 'Plüsch', 'Quietsch', 'Knick', 'Rumpel', 'Blubber', 'Zwirbel'], B = ['bert', 'ina', 'zahn', 'fuß', 'mops', 'otto', 'inchen', 'nase', 'pops', 'lotte', 'willi', 'bauch'];
export default {
  options: { time: { label: 'Zeit je Teil', values: [[45, '45 Sek.'], [75, '75 Sek.'], [150, '2½ Min.']], def: 75 } },
  create: (x) => ({ phase: 'draw', i: 0, time: x.opt.time * 1000, pic: x.int(1e9) + 1, sheet: [[], []], done: [false, false], ok: [false, false], over: false, names: x.shuffle(A).slice(0, 2).map((a) => a + B[x.int(B.length)]), deadline: x.now + x.opt.time * 1000 + NET }),
  action(s, p, a, x) {
    if (a.t === 'part') {
      if (s.phase !== 'draw' || a.n !== s.i || s.done[p] || !valid(a.d)) return false;
      s.sheet[(p + s.i) % 2][s.i] = a.d; s.done[p] = true; if (s.done[0] && s.done[1]) go(s, x);
    } else if (a.t === 'next') { if (s.phase !== 'show' || s.ok[p]) return false; s.ok[p] = true; s.over = s.ok[0] && s.ok[1]; } else return false;
  },
  timeout: go, // Wer nichts geschickt hat, lässt das Feld leer.
  result: (s) => (s.over ? { co: true, good: true, winner: -1, title: 'Darf ich vorstellen?', head: ['Darf ich', 'vorstellen?'], text: s.names.join(' und ') } : null),
  view(s, p) { const k = (p + s.i) % 2; return { phase: s.phase, i: s.i, time: s.time, pic: s.pic, done: s.done, ok: s.ok, names: s.names, peek: s.phase === 'draw' && s.i ? s.sheet[k][s.i - 1] : null, sheet: s.phase === 'show' ? s.sheet : null }; },
};
function go(s, x) { for (const k of [0, 1]) s.sheet[k][s.i] ??= ''; s.done = [false, false]; if (s.i === 2) { s.phase = 'show'; s.deadline = 0; } else { s.i++; s.deadline = x.now + s.time + NET; } }
