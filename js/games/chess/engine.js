// Schachregeln. Stellung: { b: 64 Zeichen, w: true wenn Weiß zieht, c: Rochaderechte 'KQkq', e: en-passant-Feld oder -1 }
// Großbuchstaben = Weiß, Feld 0 = a8, Feld 63 = h1.
export const START = { b: 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR', w: true, c: 'KQkq', e: -1 };
const N = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]], K = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const RAYS = { b: B, r: K, q: [...B, ...K] };
export const white = (p) => p !== '.' && p < 'a';
const own = (p, w) => p !== '.' && white(p) === w;
export function attacked(b, sq, byWhite) {
  const r = sq >> 3, c = sq & 7, is = (rr, cc, set) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && own(b[rr * 8 + cc], byWhite) && set.includes(b[rr * 8 + cc].toLowerCase());
  const d = byWhite ? 1 : -1;
  if (is(r + d, c - 1, 'p') || is(r + d, c + 1, 'p')) return true;
  for (const [x, y] of N) if (is(r + x, c + y, 'n')) return true;
  for (const [x, y] of RAYS.q) {
    if (is(r + x, c + y, 'k')) return true;
    const set = x && y ? 'bq' : 'rq';
    for (let i = r + x, j = c + y; i >= 0 && i < 8 && j >= 0 && j < 8; i += x, j += y) { const q = b[i * 8 + j]; if (q === '.') continue; if (own(q, byWhite) && set.includes(q.toLowerCase())) return true; break; }
  }
  return false;
}
export const inCheck = (s, w = s.w) => attacked(s.b, s.b.indexOf(w ? 'K' : 'k'), !w);
export function apply(s, m) {
  const b = [...s.b], p = b[m.a], k = p.toLowerCase(), w = white(p);
  b[m.b] = m.pr ? (w ? m.pr.toUpperCase() : m.pr) : p; b[m.a] = '.';
  if (k === 'p' && m.b === s.e) b[m.b + (w ? 8 : -8)] = '.';
  if (k === 'k' && Math.abs(m.b - m.a) === 2) { const right = m.b > m.a, ro = right ? m.a + 3 : m.a - 4; b[(m.a + m.b) / 2] = b[ro]; b[ro] = '.'; }
  let c = s.c;
  for (const [sq, f] of [[60, 'KQ'], [4, 'kq'], [63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.a === sq || m.b === sq) for (const x of f) c = c.replace(x, '');
  return { b: b.join(''), w: !s.w, c, e: k === 'p' && Math.abs(m.b - m.a) === 16 ? (m.a + m.b) / 2 : -1 };
}
function pseudo(s, caps) {
  const out = [], { b, w } = s;
  const add = (a, t) => out.push({ a, b: t });
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (!own(p, w)) continue;
    const r = i >> 3, c = i & 7, k = p.toLowerCase();
    if (k === 'p') {
      const d = w ? -1 : 1, last = w ? 0 : 7, go = (t) => { if (t >> 3 === last) for (const pr of 'qrbn') out.push({ a: i, b: t, pr }); else add(i, t); };
      const f = i + d * 8;
      if (b[f] === '.' && (!caps || f >> 3 === last)) { go(f); if (r === (w ? 6 : 1) && b[f + d * 8] === '.' && !caps) add(i, f + d * 8); }
      for (const dc of [-1, 1]) if (c + dc >= 0 && c + dc < 8) { const t = f + dc; if (own(b[t], !w) || t === s.e) go(t); }
    } else if (k === 'n' || k === 'k') {
      for (const [x, y] of k === 'n' ? N : RAYS.q) { const rr = r + x, cc = c + y; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const t = rr * 8 + cc; if (caps ? own(b[t], !w) : !own(b[t], w)) add(i, t); } }
      if (k === 'k' && !caps) {
        const [ks, qs] = w ? 'KQ' : 'kq';
        if (s.c.includes(ks) && b[i + 1] === '.' && b[i + 2] === '.' && !attacked(b, i, !w) && !attacked(b, i + 1, !w)) add(i, i + 2);
        if (s.c.includes(qs) && b[i - 1] === '.' && b[i - 2] === '.' && b[i - 3] === '.' && !attacked(b, i, !w) && !attacked(b, i - 1, !w)) add(i, i - 2);
      }
    } else for (const [x, y] of RAYS[k]) for (let rr = r + x, cc = c + y; rr >= 0 && rr < 8 && cc >= 0 && cc < 8; rr += x, cc += y) { const t = rr * 8 + cc; if (own(b[t], w)) break; if (!caps || b[t] !== '.') add(i, t); if (b[t] !== '.') break; }
  }
  return out;
}
export const legal = (s, caps = false) => pseudo(s, caps).filter((m) => !inCheck(apply(s, m), s.w));
export const key = (s) => `${s.b}${s.w}${s.c}${s.e}`;
export const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
export function weak(b) { // zu wenig Material zum Mattsetzen
  const x = [...b].filter((p) => p !== '.' && p.toLowerCase() !== 'k').map((p) => p.toLowerCase());
  return !x.length || (x.length === 1 && 'nb'.includes(x[0]));
}
// ---- Einfache Suche für den Übungsgegner ----
function score(s) {
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.b[i]; if (p === '.') continue;
    const w = white(p), k = p.toLowerCase(), r = w ? 7 - (i >> 3) : i >> 3, c = i & 7, mid = 3.5 - Math.max(Math.abs(3.5 - c), Math.abs(3.5 - (i >> 3)));
    const v = VALUE[k] + (k === 'p' ? r * 6 + mid * 5 : k === 'n' || k === 'b' ? mid * 11 + (r ? 12 : 0) : k === 'k' ? -mid * 12 : mid * 2);
    n += w ? v : -v;
  }
  return s.w ? n : -n;
}
const worth = (s, m) => (s.b[m.b] !== '.' ? VALUE[s.b[m.b].toLowerCase()] * 10 - VALUE[s.b[m.a].toLowerCase()] : 0) + (m.pr === 'q' ? 8000 : 0);
const sorted = (s, l) => l.sort((x, y) => worth(s, y) - worth(s, x));
function quiet(s, a, b, d) {
  const v = score(s); if (v >= b || !d) return v; if (v > a) a = v;
  for (const m of sorted(s, pseudo(s, true))) { const n = apply(s, m); if (inCheck(n, s.w)) continue; const q = -quiet(n, -b, -a, d - 1); if (q >= b) return q; if (q > a) a = q; }
  return a;
}
function search(s, d, a, b) {
  if (!d) return quiet(s, a, b, 4);
  let any = false;
  for (const m of sorted(s, pseudo(s))) { const n = apply(s, m); if (inCheck(n, s.w)) continue; any = true; const q = -search(n, d - 1, -b, -a); if (q >= b) return q; if (q > a) a = q; }
  return any ? a : inCheck(s) ? -90000 - d : 0;
}
export function think(s, depth = 2, noise = 25, rng = Math.random) {
  let best = null, top = -Infinity;
  for (const m of sorted(s, legal(s))) { const v = -search(apply(s, m), depth - 1, -Infinity, -(top - noise)) + rng() * noise; if (v > top) { top = v; best = m; } }
  return best;
}
