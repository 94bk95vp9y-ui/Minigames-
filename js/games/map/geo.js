// Kartenmathematik: Breite und Länge auf die Karte und zurück. Passt genau zu den Umrissen in shapes.js.
// laea = flächentreu um eine Mitte herum (Länder und Kontinente), mill = Weltkarte nach Miller
const R = 6371, D = Math.PI / 180;
export const MAPS = {
  de: { name: 'Deutschland', w: 800, h: 1007, l: 10.35, f: 51.25, x: -370, y: 435, s: 1.118881, far: 130, tol: 8 },
  eu: { name: 'Europa', w: 1000, h: 973, l: 13, f: 52.5, x: -2150, y: 2230, s: 0.223214, far: 520, tol: 35 },
  af: { name: 'Afrika', w: 1000, h: 1000, l: 17, f: 2, x: -4000, y: 4300, s: 0.116959, far: 1050, tol: 70 },
  as: { name: 'Asien', w: 1100, h: 782, l: 88, f: 26, x: -5700, y: 3900, s: 0.094828, far: 1250, tol: 90 },
  na: { name: 'Nordamerika', w: 1000, h: 920, l: -96, f: 39, x: -4500, y: 4200, s: 0.113636, far: 1050, tol: 70 },
  sa: { name: 'Südamerika', w: 900, h: 1205, l: -59, f: -21, x: -2900, y: 3900, s: 0.152542, far: 900, tol: 60 },
  wo: { name: 'Die ganze Welt', w: 1600, h: 767, l: 11, f: 0, x: -20015.087, y: 11801.872, s: 0.03997, far: 2100, tol: 170 },
};
export function toMap(k, lat, lon) {
  const m = MAPS[k], b = lat * D; let X, Y;
  if (k === 'wo') { X = R * D * ((lon - m.l + 540) % 360 - 180); Y = R * 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * b)); } else {
    const l = (lon - m.l) * D, s0 = Math.sin(m.f * D), c0 = Math.cos(m.f * D), q = R * Math.sqrt(2 / (1 + s0 * Math.sin(b) + c0 * Math.cos(b) * Math.cos(l)));
    X = q * Math.cos(b) * Math.sin(l); Y = q * (c0 * Math.sin(b) - s0 * Math.cos(b) * Math.cos(l));
  }
  return [(X - m.x) * m.s, (m.y - Y) * m.s];
}
export function toEarth(k, x, y) {
  const m = MAPS[k], X = x / m.s + m.x, Y = m.y - y / m.s;
  if (k === 'wo') return [(Math.atan(Math.exp(Y / R / 1.25)) - Math.PI / 4) / 0.4 / D, ((X / R / D + m.l + 540) % 360) - 180];
  const r = Math.hypot(X, Y); if (r < 1e-9) return [m.f, m.l];
  const c = 2 * Math.asin(Math.min(1, r / 2 / R)), f = m.f * D, sc = Math.sin(c), cc = Math.cos(c);
  return [Math.asin(cc * Math.sin(f) + Y * sc * Math.cos(f) / r) / D, m.l + Math.atan2(X * sc, r * Math.cos(f) * cc - Y * Math.sin(f) * sc) / D];
}
export function km([a, b], [c, d]) { const s = Math.sin((c - a) * D / 2) ** 2 + Math.cos(a * D) * Math.cos(c * D) * Math.sin((d - b) * D / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); }
