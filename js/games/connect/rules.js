// Vier gewinnt: 7 Spalten, 6 Reihen, Feld = Reihe * 7 + Spalte (Reihe 0 oben).
// Modus "power": je Satz eine Bombe (sprengt 3 x 3) und eine Sperre (blockiert eine Spalte einen Zug lang).
import { count, isInt } from '../util.js';
import { series } from '../series.js';
export function lineAt(b, at) {
  const r0 = Math.floor(at / 7), c0 = at % 7, p = b[at];
  if (p < 0) return null;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [at];
    for (const d of [1, -1]) for (let r = r0 + dr * d, c = c0 + dc * d; r >= 0 && r < 6 && c >= 0 && c < 7 && b[r * 7 + c] === p; r += dr * d, c += dc * d) line.push(r * 7 + c);
    if (line.length >= 4) return line;
  }
  return null;
}
export const landing = (b, c) => { for (let r = 5; r >= 0; r--) if (b[r * 7 + c] < 0) return r * 7 + c; return -1; };
export const openCols = (s, p) => { const free = [0, 1, 2, 3, 4, 5, 6].filter((c) => landing(s.b, c) >= 0), ok = free.filter((c) => !(s.block && s.block.p === p && s.block.c === c)); return ok.length ? ok : free; };
const base = {
  options: { mode: { label: 'Modus', values: [['classic', 'Klassisch'], ['power', 'Mit Bombe & Sperre']], def: 'classic' } },
  create: ({ starter, opt }) => ({ b: Array(42).fill(-1), turn: starter, last: -1, win: null, n: 0, ev: null, block: null, items: opt.mode === 'power' ? [{ bomb: 1, block: 1 }, { bomb: 1, block: 1 }] : null }),
  action(s, p, a) {
    if (p !== s.turn || !isInt(a.c, 0, 6)) return false;
    if (a.use && !s.items?.[p][a.use]) return false;
    if (a.use === 'block') { if (landing(s.b, a.c) < 0) return false; s.items[p].block--; s.block = { c: a.c, p: 1 - p }; s.ev = { k: 'block', c: a.c, n: ++s.n }; return; }
    if (!openCols(s, p).includes(a.c)) return false;
    const at = landing(s.b, a.c);
    s.b[at] = p; s.last = at; s.n++;
    if (s.block?.p === p) s.block = null;
    s.ev = null;
    if (a.use === 'bomb') {
      s.items[p].bomb--;
      const r0 = Math.floor(at / 7);
      s.ev = { k: 'bomb', at, n: s.n };
      for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = a.c - 1; c <= a.c + 1; c++) if (r >= 0 && r < 6 && c >= 0 && c < 7) s.b[r * 7 + c] = -1;
      for (let c = 0; c < 7; c++) { const col = []; for (let r = 5; r >= 0; r--) if (s.b[r * 7 + c] >= 0) col.push(s.b[r * 7 + c]); for (let r = 5; r >= 0; r--) s.b[r * 7 + c] = col[5 - r] ?? -1; }
      s.last = -1;
      const lines = s.b.map((_, i) => lineAt(s.b, i)).filter(Boolean);
      s.win = lines.find((l) => s.b[l[0]] === p) || lines[0] || null;
    } else s.win = lineAt(s.b, at);
    s.turn = 1 - p;
  },
  result(s) {
    if (!s.win) return s.b.includes(-1) ? null : { winner: -1, text: 'Das Feld ist voll' };
    const w = s.b[s.win[0]], d = Math.abs(s.win[1] - s.win[0]), feats = [[], []];
    if (d % 7 !== 0 && d >= 6) feats[w].push('schraeg');
    if (count(s.b, w) <= 5) feats[w].push('blitz');
    return { winner: w, text: 'Vier in einer Reihe', feats, rows: [['Steine gelegt', count(s.b, 0), count(s.b, 1)]] };
  },
  view: (s) => ({ ...s, turn: s.win ? null : s.turn }),
};
export default series(base, { def: 2 });
