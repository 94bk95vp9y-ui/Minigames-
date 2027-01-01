// Schiffe von oben, waagerecht, 40 Einheiten je Feld. Bug zeigt nach rechts.
const K = '#17130e', P = '#fff3dc', Y = '#ffc81e';
const gun = (x, d = 1, s = 1) => `<g transform="translate(${x} 20) scale(${d * s} ${s})"><path d="M0-3h17M0 3h17" stroke="${P}" stroke-width="2.6"/><circle r="6.5" fill="${P}"/><circle r="2.6" fill="${K}"/></g>`;
const box = (x, y, w, h, f = P) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const hull = (l, w) => { const e = l * 40, a = 20 - w / 2, b = 20 + w / 2; return `<path d="M5 ${a}L5 ${b}L${e - 34} ${b}C${e - 18} ${b} ${e - 8} 26 ${e - 2} 20 ${e - 8} 14 ${e - 18} ${a} ${e - 34} ${a}z" fill="${K}"/>`; };
const ART = {
  0: `${hull(5, 32)}<path d="M14 20h164" stroke="${Y}" stroke-width="3" stroke-dasharray="14 8"/>${box(92, 25, 36, 7)}${[22, 42, 62, 140].map((x) => `<path d="M${x} 9l12 4-12 4 3-4z" fill="${P}"/>`).join('')}`,
  1: `${hull(4, 28)}${gun(28, -1)}${gun(104)}${gun(124, 1, 0.8)}${box(48, 12, 38, 16)}<circle cx="60" cy="20" r="4.500" fill="${K}"/><circle cx="74" cy="20" r="4.500" fill="${Y}"/>`,
  2: `${hull(3, 25)}${gun(22, -1, 0.85)}${gun(82, 1, 0.85)}${box(38, 12, 28, 16)}<circle cx="52" cy="20" r="4.500" fill="${K}"/>`,
  3: `<path d="M6 20c2-8 10-10 24-10h48c18 0 32 4 38 10-6 6-20 10-38 10H30C16 30 8 28 6 20z" fill="${K}"/><path d="M6 8 16 20M6 32l10-12" stroke="${K}" stroke-width="5"/><rect x="48" y="14" width="26" height="12" rx="6" fill="${P}"/><circle cx="61" cy="20" r="3.200" fill="${K}"/>`,
  4: `${hull(2, 23)}${gun(50, 1, 0.75)}${box(15, 13, 20, 14)}<circle cx="25" cy="20" r="4" fill="${K}"/>`,
};
export const shipSvg = (id, l) => `<svg viewBox="0 0 ${l * 40} 40" fill="none" aria-hidden="true">${ART[id]}</svg>`;
