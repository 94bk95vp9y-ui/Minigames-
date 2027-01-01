// Baut ein Rätsel: vier Gruppen zu je vier Wörtern, möglichst viele Fallen, aber nur eine Lösung.
import { GROUPS } from './groups.js';
const HOME = new Map(); GROUPS.forEach((g, i) => g.words.forEach((w) => { if (!HOME.has(w)) HOME.set(w, []); HOME.get(w).push(i); }));
export const inGroup = (g, w) => GROUPS[g].words.includes(w);
// „…ball“ und „Sonnen…“ sind Wortspiele. Mehr als eins davon macht ein Rätsel zäh.
const pun = (g) => GROUPS[g].name.includes('…');
// Alle Arten, 16 Wörter restlos in vier Gruppen zu teilen. Hört nach zwei auf: Dann ist es nicht eindeutig.
export function solutions(words, max = 2) {
  const at = new Map(words.map((w, i) => [w, i])), sets = new Set(), count = new Map();
  for (const w of words) for (const g of HOME.get(w)) count.set(g, (count.get(g) || 0) | (1 << at.get(w)));
  const bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; }, pools = [...count.values()].filter((m) => bits(m) >= 4);
  const walk = (left, done) => {
    if (!left) { sets.add([...done].sort((a, b) => a - b).join()); return; }
    const low = left & -left;
    for (const pool of pools) {
      if (!(pool & low)) continue;
      const rest = []; for (let m = pool & left & ~low; m; m &= m - 1) rest.push(m & -m);
      for (let a = 0; a < rest.length; a++) for (let b = a + 1; b < rest.length; b++) for (let c = b + 1; c < rest.length; c++) { const q = low | rest[a] | rest[b] | rest[c]; walk(left & ~q, [...done, q]); if (sets.size >= max) return; }
    }
  };
  walk((1 << words.length) - 1, []);
  return [...sets].map((k) => k.split(',').map(Number));
}
const SAME = (a, b) => GROUPS[a].words.filter((w) => inGroup(b, w)).length;
const pick = (x, list) => list[x.int(list.length)];
// first: die Gruppe, um die es geht (kommt aus der Liste der lange nicht gespielten). avoid: Gruppen, die es heute schon gab.
export function puzzle(x, first, avoid = []) {
  let best = null;
  for (let t = 0; t < 60; t++) {
    const gs = [first];
    while (gs.length < 4) { // am liebsten Gruppen, die sich mit den bisherigen ein Wort teilen
      const open = GROUPS.map((_, i) => i).filter((i) => !gs.includes(i) && !avoid.includes(i) && !(pun(i) && gs.some(pun)) && gs.every((g) => SAME(g, i) < 4));
      const near = open.filter((i) => gs.some((g) => SAME(g, i))); gs.push(pick(x, near.length && x.rng() < 0.85 ? near : open));
    }
    const taken = new Set(), sets = gs.map((g) => { // Fallen zuerst: Wörter, die auch in eine andere der vier Gruppen passen
      const free = x.shuffle(GROUPS[g].words.filter((w) => !taken.has(w))), trap = free.filter((w) => gs.some((o) => o !== g && inGroup(o, w))), four = [...trap.slice(0, 2), ...free.filter((w) => !trap.slice(0, 2).includes(w))].slice(0, 4);
      four.forEach((w) => taken.add(w)); return four;
    });
    if (sets.some((q) => q.length < 4)) continue;
    const words = sets.flat(), traps = words.filter((w, i) => gs.some((g, j) => j !== (i >> 2) && inGroup(g, w))).length;
    if (traps > 5 || (best && traps <= best.traps) || solutions(words).length !== 1) continue;
    best = { gs, sets, traps }; if (traps >= 3) break;
  }
  return best;
}
