// Plakatmotive: flache Druckfarben, einfache Formen, kein Verlauf. Zeichenfläche 120 x 100,
// Motive dürfen über den Rand hinausragen, die Fläche schneidet sie ab.
export const C = { ink: '#17130e', paper: '#fff3dc', sun: '#ffc81e', red: '#f23c22', blue: '#2b55f5', green: '#0c8a5b', mint: '#93dfb8', bottle: '#0b4435', pink: '#ff9fca', sky: '#92c9ff', orange: '#ff8a2b', brown: '#8a4320', wine: '#6b1233', lilac: '#c5b0ff' };
const { ink, paper, sun, red, blue, green, mint, bottle, pink, sky, orange, brown, wine, lilac } = C;
const svg = (x) => `<svg viewBox="0 0 120 100" fill="none" aria-hidden="true">${x}</svg>`;
const c = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const r = (x, y, w, h, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${more}/>`;
const p = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const l = (d, s, w, more = '') => `<path d="${d}" stroke="${s}" stroke-width="${w}" ${more}/>`;
const t = (x, y, size, f, s, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" text-anchor="middle" font-family="Anybody" font-weight="900" ${more}>${s}</text>`;
const g = (tr, x) => `<g transform="${tr}">${x}</g>`;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

const cup = (x, y, s = 1, a = red, b = wine) => g(`translate(${x} ${y}) scale(${s})`, p('M-15 0h30l-4.500 36h-21z', a) + p('M-13 13h26l-1.200 9h-23.600z', b) + r(-17, -4, 34, 7, paper));
const disc = (x, y, a, b, crown) => p(`M${x - 24} ${y}v9a24 9 0 0 0 48 0v-9z`, b) + `<ellipse cx="${x}" cy="${y}" rx="24" ry="9" fill="${a}"/>` + (crown || '');
const die = (pips, a, b) => r(-22, -22, 44, 44, a, 'rx="7"') + pips.map(([x, y]) => c(x * 12, y * 12, 4.8, b)).join('');
const balloon = (x, y, f) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="18" fill="${f}"/>` + p(`M${x - 4} ${y + 22}l4-6 4 6z`, f);

export const ART = {
  cups: svg(cup(44, 62, 1.15) + cup(84, 62, 1.15) + cup(64, 22, 1.15) + c(18, 20, 8.5, paper) + l('M-6 62Q-2 30 12 24', ink, 2.6, 'stroke-dasharray="0.100 6" stroke-linecap="round"')),
  darts: svg(c(76, 62, 62, ink) + c(76, 62, 52, paper) + c(76, 62, 40, red) + c(76, 62, 28, paper) + c(76, 62, 16, green) + c(76, 62, 6, red) + l('M76 62L36 22', ink, 5) + l('M58 44L40 26', sun, 9) + p('M42 28L32 32 14 14 24 10zM42 28l-4-10L20-8 18 8z', sun)),
  pool: svg(l('M-10 104L52 50', sun, 7) + l('M34 65.600L52 50', paper, 7) + c(80, 54, 42, ink) + c(80, 48, 20, paper) + t(80, 59.500, 32, ink, '8') + c(22, 32, 13, red) + c(22, 30, 5.5, paper)),
  golf: svg(c(64, 148, 88, green) + '<ellipse cx="78" cy="76" rx="17" ry="5.500" fill="#17130e"/>' + r(76, 4, 4, 72, paper) + p('M80 4l34 13-34 13z', red) + c(32, 76, 8, paper)),
  tanks: svg(c(88, 34, 24, sun) + p('M-4 84Q30 60 62 74T126 70V104H-4z', ink) + g('rotate(-5 46 64)', r(18, 58, 52, 15, ink, 'rx="7.500"') + p('M28 58a16 16 0 0 1 32 0z', ink) + l('M50 46L82 28', ink, 6) + many(4, (i) => c(26 + i * 12, 65.500, 3.600, orange))) + many(4, (i) => c(90 + i * 7.500, 18 - Math.sin(i * 0.800 + 0.400) * 7, 1.900, paper))),
  reaction: svg(r(22, 72, 76, 40, ink) + p('M30 72a30 30 0 0 1 60 0z', red) + p('M42 62a19 19 0 0 1 12-12l2 5a14 14 0 0 0-9 9z', paper) + l('M60 32V14M34 41L21 28M86 41L99 28M22 62L4 57M98 62L116 57', ink, 6)),
  ships: svg(p('M2 62h112l-14 30H20z', ink) + r(30, 46, 46, 16, paper) + r(42, 30, 13, 16, red) + r(42, 34, 13, 5, paper) + r(62, 36, 9, 10, red) + l('M84 54L104 44', ink, 5) + r(78, 52, 14, 10, ink) + many(3, (i) => c(40 + i * 13, 54, 3.200, blue)) + p('M-10 88' + many(8, () => 'q10-12 20 0') + 'V110H-10z', blue) + p('M-20 96' + many(8, () => 'q10-10 20 0') + 'V114H-20z', sky)),
  chess: svg(r(0, 80, 20, 20, paper) + r(40, 80, 20, 20, paper) + r(80, 80, 20, 20, paper) + p('M34 92c0-22 24-26 22-44L42 56 30 50c-2-8 12-16 18-28l-2-12 14 8c28 2 38 34 30 74z', red) + c(56, 34, 3.600, ink) + p('M74 24c12 12 14 34 9 60h-8c5-26 4-44-7-58z', ink) + r(26, 88, 72, 12, red)),
  checkers: svg(r(0, 74, 30, 30, ink) + r(60, 74, 30, 30, ink) + disc(74, 74, blue, '#1b38b0') + disc(74, 60, blue, '#1b38b0') + disc(74, 46, red, '#b92c1a') + p('M58 38l-4-20 11 8 9-13 9 13 11-8-4 20z', sun) + disc(20, 62, red, '#b92c1a')),
  mill: svg(l('M14 6h92v92H14zM32 24h56v56H32zM60 6v18M60 80v18M14 52h18M88 52h18', sun, 4.500) + c(32, 24, 11, red) + c(60, 24, 11, red) + c(88, 24, 11, red) + c(88, 80, 11, blue) + c(14, 52, 11, blue)),
  mancala: svg(r(-10, 30, 140, 90, brown) + [[26, 56], [72, 56], [118, 56], [26, 92], [72, 92], [118, 92]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="19" ry="14" fill="${ink}"/>`).join('') + [[20, 54, red], [31, 50, sun], [30, 60, sky], [66, 58, mint], [78, 53, red], [22, 90, blue], [65, 92, sun], [75, 88, pink], [76, 97, red], [114, 54, sun], [113, 90, sky]].map(([x, y, f]) => c(x, y, 6, f)).join('') + c(48, 12, 6, red) + c(60, 2, 6, sun) + c(71, 14, 6, sky)),
  connect: svg(r(-4, 20, 130, 90, ink) + many(12, (i) => { const x = i % 4, y = Math.floor(i / 4); return c(15 + x * 30, 37 + y * 29, 11.5, [[0, 0, 0, 1], [0, 2, 1, 2], [2, 1, 1, 2]][y][x] === 1 ? red : [[0, 0, 0, 1], [0, 2, 1, 2], [2, 1, 1, 2]][y][x] === 2 ? blue : sun); }) + c(45, 8, 11.5, red)),
  reversi: svg(l('M30 0v110M70 0v110M110 0v110M-5 20h130M-5 60h130M-5 100h130', green, 3) + c(50, 40, 16, red) + c(90, 80, 16, red) + c(50, 80, 16, blue) + p('M74 40a16 16 0 0 1 32 0z', red) + p('M74 40a16 16 0 0 0 32 0z', blue) + c(10, 80, 16, blue)),
  boxes: svg(many(6, (i) => l(`M${i * 22 + 5} -4v110M-5 ${i * 22 - 4}h130`, sky, 1)) + r(27, 40, 22, 22, red) + r(49, 62, 22, 22, blue) + r(71, 40, 22, 22, red) + r(71, 62, 22, 22, blue) + l('M27 18h22M27 40h22v22H27zM71 40h22v22H71z', red, 4) + l('M49 62h44v22H49zM71 84h22v20', blue, 4) + many(20, (i) => c(27 + (i % 4) * 22, 18 + Math.floor(i / 4) * 22, 3.600, ink))),
  bomb: svg(c(58, 64, 40, ink) + g('rotate(38 58 64)', r(46, 16, 24, 14, ink)) + l('M84 30q10-16 20-8', paper, 5) + p('M106 4l4 10 10-3-5 9 9 6-10 3 2 10-9-6-7 8-1-10-10-1 8-7-6-8 10 1z', sun) + t(58, 78, 38, paper, 'BA') + l('M30 50a31 31 0 0 1 13-13', paper, 5)),
  draw: svg(l('M8 78C10 30 34 20 40 44S22 84 40 86 62 40 74 50 62 88 82 84 96 66 104 68', ink, 7, 'stroke-linecap="round" stroke-linejoin="round"') + g('translate(104 68) rotate(38)', p('M0 0l-9-20h18z', paper) + p('M0 0l-3.600-8h7.200z', ink) + r(-9, -74, 18, 54, red) + r(-9, -74, 6, 54, '#b92c1a') + r(-9, -84, 18, 10, paper))),
  know: svg(c(34, 62, 36, red) + c(90, 62, 36, blue) + p('M62 39a36 36 0 0 1 0 46 36 36 0 0 1 0-46z', ink) + c(44, 52, 6.500, paper) + c(46, 52, 3, ink) + c(80, 52, 6.500, paper) + c(78, 52, 3, ink) + l('M22 72q12 14 26 6M102 72q-12 14-26 6', paper, 4.500, 'stroke-linecap="round"') + p('M62 30c-8-7-13-11-13-17a7 7 0 0 1 13-3 7 7 0 0 1 13 3c0 6-5 10-13 17z', ink)),
  quiz: svg(t(70, 92, 118, sun, '?', 'font-stretch="130%"') + c(16, 86, 20, red) + c(16, 82, 20, '#ff7a66') + p('M-4 82v18h40V82a20 20 0 0 1-40 0z', red)),
  word: svg(['HAUS!', 'KATZE', 'LIEBE'].map((w, y) => [...w].map((k, x) => r(x * 24 + 1, y * 30 + 12, 22, 28, [[0, 1, 0, 0, 0], [0, 1, 0, 0, 2], [2, 2, 2, 2, 2]][y][x] === 2 ? green : [[0, 1, 0, 0, 0], [0, 1, 0, 0, 2], [2, 2, 2, 2, 2]][y][x] ? sun : ink) + t(x * 24 + 12, y * 30 + 33, 20, [[0, 1, 0, 0, 0], [0, 1, 0, 0, 2]][y]?.[x] === 1 ? ink : paper, k)).join('')).join('')),
  hunt: svg(l('M18 26L46 26 74 54 102 82', red, 22, 'stroke-linecap="round" stroke-linejoin="round"') + 'WOKS|IERA|LNTU|BEZT'.split('|').map((w, y) => [...w].map((k, x) => t(18 + x * 28, 34 + y * 28, 22, (y === 0 && x < 2) || (x === 2 && y === 1) || (x === 3 && y === 2) ? paper : ink, k)).join('')).join('')),
  slf: svg(r(-5, 8, 130, 32, sun) + p('M4 40V26h12V14h12v26zM34 40V20h10v20zM50 40l10-26 10 26zM76 40V24h18v16zM100 40V12h8v28z', ink) + r(-5, 40, 130, 28, mint) + p('M-5 68a26 22 0 0 1 52 0zM38 68a34 24 0 0 1 68 0zM94 68a18 16 0 0 1 36 0z', green) + r(-5, 68, 130, 40, blue) + l('M-10 78q10-8 20 0t20 0 20 0 20 0 20 0 20 0 20 0M-10 92q10-8 20 0t20 0 20 0 20 0 20 0 20 0 20 0', paper, 4)),
  emoji: svg(c(62, 62, 46, sun) + p('M34 62a28 28 0 0 0 56 0z', ink) + p('M44 82a22 22 0 0 1 36 0 28 28 0 0 1-36 0z', red) + l('M36 48q8-12 16 0M72 48q8-12 16 0', ink, 6, 'stroke-linecap="round"') + p('M108 14c-7-6-11-10-11-15a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 5-4 9-11 15z', red) + c(12, 20, 9, blue)),
  hangman: svg(l('M34 30L62 66M62 18v48M90 30L62 66', ink, 2) + balloon(34, 20, red) + balloon(90, 20, blue) + balloon(62, 8, sun) + c(62, 66, 7, paper) + l('M62 73v13M62 76L52 64M62 76l10-12M62 86l-7 11M62 86l7 11', paper, 4.500, 'stroke-linecap="round"') + p('M-4 104V88l124-2v18z', green) + p('M8 88l6-10 6 10zM26 88l6-10 6 10zM84 87l6-10 6 10zM102 87l6-10 6 10z', paper)),
  cards: svg(g('rotate(-22 60 130)', r(36, 26, 48, 74, blue, 'rx="6"') + c(60, 63, 15, paper)) + g('rotate(0 60 130)', r(36, 20, 48, 78, sun, 'rx="6"') + p('M60 40l16 30H44z', ink)) + g('rotate(22 60 130)', r(36, 26, 48, 74, paper, 'rx="6"') + t(60, 76, 38, ink, '+2'))),
  dice: svg(g('translate(40 60) rotate(-14) scale(1.180)', die([[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], paper, ink)) + g('translate(92 48) rotate(18) scale(0.960)', die([[-1, -1], [0, 0], [1, 1]], red, paper))),
  memory: svg(many(8, (i) => { const x = i % 4, y = Math.floor(i / 4), up = i === 1 || i === 6, X = -2 + x * 32, Y = 18 + y * 42; return r(X, Y, 28, 38, up ? paper : ink, 'rx="4"') + (up ? p(`M${X + 14} ${Y + 28}c-7-6-10-9-10-13a5.300 5.300 0 0 1 10-2.500 5.300 5.300 0 0 1 10 2.500c0 4-3 7-10 13z`, red) : p(`M${X + 14} ${Y + 9}l8 10-8 10-8-10z`, lilac)); })),
};
// Farbwelt je Spiel: [Fläche, Schrift darauf, Akzent]
export const INK = {
  cups: [pink, ink, red], darts: [bottle, paper, sun], pool: [green, paper, sun], golf: [mint, ink, red], tanks: [orange, ink, paper], reaction: [sun, ink, red],
  ships: [sky, ink, sun], chess: [wine, paper, pink], checkers: [paper, ink, sun], mill: [bottle, paper, sun], mancala: [lilac, ink, sun], connect: [sun, ink, paper], reversi: [mint, ink, sun], boxes: [paper, ink, sun],
  bomb: [orange, ink, paper], draw: [lilac, ink, sun], know: [pink, ink, sun], quiz: [ink, paper, sun], word: [paper, ink, green], hunt: [sky, ink, sun], slf: [mint, ink, sun], emoji: [pink, ink, sun], hangman: [sky, ink, sun],
  cards: [green, paper, sun], dice: [wine, paper, sun], memory: [lilac, ink, sun],
};
// Zeilen auf dem Plakat. Ohne Eintrag steht der ganze Name in einer Zeile.
export const TITLE = {
  cups: ['Becher', 'Wurf'], golf: ['Mini', 'Golf'], tanks: ['Panzer', 'Duell'], reaction: ['Reaktions', 'Duell'], ships: ['Schiffe', 'versenken'], connect: ['Vier', 'gewinnt'], boxes: ['Käse', 'kästchen'],
  bomb: ['Wort', 'bombe'], draw: ['Zeichnen', '& Raten'], know: ['Kennst', 'du mich?'], quiz: ['Quiz', 'Duell'], word: ['Wort', 'duell'], hunt: ['Wort', 'jagd'], slf: ['Stadt', 'Land', 'Fluss'], emoji: ['Emoji', 'Rätsel'], hangman: ['Galgen', 'männchen'],
  cards: ['Letzte', 'Karte'], dice: ['Würfel', 'Duell'],
};
// Farben eines Spiels als CSS-Werte
const dark = new Set([red, blue, green, ink, wine, bottle, brown]);
export const tone = (id) => { const [a, b, x] = INK[id]; return { '--bg': a, '--fg': b, '--ac': x, '--oa': dark.has(x) ? paper : ink }; };
