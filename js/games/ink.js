// Zeichnungen als kurzer Text, damit sie in den Spielstand passen: je Strich Farbe, Breite und Punkte zur Basis 36.
import { COLORS, PAPER, SIZES } from './colors.js';
export const LIMIT = 6500;
const two = (n) => Math.max(0, Math.min(1295, Math.round(n))).toString(36).padStart(2, '0');
export function pack(strokes) {
  for (const min of [5, 9, 14, 20, 30, 45]) { // zu lang? Dann Punkte ausdünnen
    const text = strokes.map((st) => {
      if (st[0][0] === 'f') return `f${COLORS.indexOf(st[0][1])}${two(st[0][2])}${two(st[0][3])}`;
      const [, c, w] = st[0], pts = st.slice(1).flatMap((op) => op.slice(1)), out = []; let x = -99, y = -99;
      for (let i = 0; i < pts.length; i += 2) if (i >= pts.length - 2 || Math.hypot(pts[i] - x, pts[i + 1] - y) >= min) { x = pts[i]; y = pts[i + 1]; out.push(two(x) + two(y)); }
      return (c === PAPER ? 'x0' : `${COLORS.indexOf(c)}${Math.max(0, SIZES.indexOf(w))}`) + out.join('');
    }).join('.');
    if (text.length <= LIMIT) return text;
  }
  return '';
}
export const valid = (t) => typeof t === 'string' && t.length <= LIMIT && /^(([0-9][0-2]|x0|f[0-9])([0-9a-z]{4})+(\.|$))*$/.test(t);
export const unpack = (t) => (t ? t.split('.').filter(Boolean) : []).map((q) => {
  const pts = (q.slice(2).match(/..../g) || []).flatMap((k) => [parseInt(k.slice(0, 2), 36), parseInt(k.slice(2), 36)]);
  return q[0] === 'f' ? [['f', COLORS[q[1]], ...pts.slice(0, 2)]] : [q[0] === 'x' ? ['b', PAPER, 80] : ['b', COLORS[q[0]], SIZES[q[1]]], ['p', ...pts]];
});
