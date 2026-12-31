// Eigene Symbole, damit sie auf iPhone und Samsung gleich aussehen.
const A = '#ff7b67', B = '#35cdbd', Y = '#ffc65c', V = '#a98bff', W = '#fff4ea', D = '#1b1222';
const svg = (x) => `<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${x}</svg>`;
const ui = (x) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${x}</svg>`;
const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
export const GAME_ICONS = {
  connect: svg([0, 1, 2].flatMap((r) => [0, 1, 2].map((k) => c(14 + k * 18, 14 + r * 18, 7.6, [['#ffffff22', '#ffffff22', A], [B, A, B], [A, B, B]][r][k]))).join('')),
  know: svg(`<path d="M32 54S9 41 9 25a12 12 0 0 1 23-5 12 12 0 0 1 23 5c0 16-23 29-23 29z" fill="${A}"/><path d="M27 26a5.500 5.500 0 1 1 7.500 5c-1.700.8-2.500 1.700-2.500 3.500" stroke="${W}" stroke-width="4"/>${c(32, 41, 2.4, W)}`),
  reaction: svg(`<path d="M36 5 14 36h15l-4 23 24-33H34z" fill="${Y}"/>`),
  draw: svg(`<path d="M8 50c8-10 12 4 20-4s4-12 12-12" stroke="${B}" stroke-width="5"/><path d="m34 38 18-26a5 5 0 0 1 8 6L41 43l-9 3z" fill="${Y}"/><path d="m34 38 7 5-9 3z" fill="${W}"/>`),
  ships: svg(`<path d="M10 36h44l-6 14H18z" fill="${W}"/><path d="M20 36V26h24v10M30 26V14h6v12" fill="${A}" stroke="${A}" stroke-width="2"/><path d="M5 55c5-4 8-4 13 0s9 4 14 0 9-4 14 0 8 4 13 0" stroke="${B}" stroke-width="4"/>`),
  memory: svg(`<rect x="7" y="13" width="25" height="37" rx="5" fill="${V}" transform="rotate(-8 19 31)"/><rect x="31" y="14" width="25" height="37" rx="5" fill="${W}" transform="rotate(8 43 32)"/><path d="m43.500 24 2.500 5.500 6 .7-4.400 4 1.200 6-5.300-3-5.300 3 1.200-6-4.400-4 6-.7z" fill="${A}"/>`),
  word: svg(`<rect x="5" y="20" width="16" height="24" rx="4" fill="${B}"/><rect x="24" y="20" width="16" height="24" rx="4" fill="${Y}"/><rect x="43" y="20" width="16" height="24" rx="4" fill="#ffffff2e"/><path d="m9.500 38 3.500-11 3.500 11M10.800 34.500h4.400M29.500 27v11M29.500 27h2.500a2.700 2.700 0 0 1 0 5.500h-2.500M32 32.500a2.700 2.700 0 0 1 0 5.500h-2.500" stroke="${D}" stroke-width="2.600"/><path d="M54 29a4 4 0 1 0 0 6" stroke="${W}" stroke-width="2.600"/>`),
  boxes: svg(`<rect x="13" y="13" width="19" height="19" fill="${A}" opacity=".75"/><rect x="32" y="32" width="19" height="19" fill="${B}" opacity=".75"/><path d="M13 13h38M13 32h38M32 51h19M13 13v19M32 13v38M51 32v19" stroke="${W}" stroke-width="3.600"/>${[13, 32, 51].flatMap((x) => [13, 32, 51].map((y) => c(x, y, 4, Y))).join('')}`),
  dice: svg(`<rect x="6" y="20" width="32" height="32" rx="8" fill="${W}" transform="rotate(-10 22 36)"/>${c(14, 30, 3, D)}${c(22, 36, 3, D)}${c(30, 42, 3, D)}<rect x="34" y="10" width="24" height="24" rx="6" fill="${A}" transform="rotate(12 46 22)"/>${c(41, 19, 2.4, W)}${c(51, 25, 2.4, W)}`),
  cards: svg(`<rect x="9" y="17" width="23" height="35" rx="5" fill="${B}" transform="rotate(-14 20 34)"/><rect x="21" y="13" width="23" height="35" rx="5" fill="${Y}"/><rect x="33" y="17" width="23" height="35" rx="5" fill="${A}" transform="rotate(14 44 34)"/><path d="M42 30l4-3v14" stroke="${W}" stroke-width="4"/>`),
  quiz: svg(`<path d="M8 14h48v30H34L22 55V44H8z" fill="${V}"/><path d="M27 24a5.500 5.500 0 1 1 7 5.500c-1.700.7-2 1.500-2 3" stroke="${W}" stroke-width="4"/>${c(32, 38.5, 2.4, W)}`),
  slf: svg(`<rect x="11" y="7" width="42" height="50" rx="6" fill="${W}"/><path d="M19 20h26M19 32h20M19 44h26" stroke="#c9b6c9" stroke-width="3.600"/><path d="M19 20h9" stroke="${A}" stroke-width="5"/><path d="M19 32h13" stroke="${B}" stroke-width="5"/><path d="M19 44h7" stroke="${V}" stroke-width="5"/>`),
  pool: svg(`<circle cx="32" cy="32" r="25" fill="${D}" stroke="${W}" stroke-width="3"/><circle cx="27" cy="26" r="12" fill="${W}"/><path d="M27 20.500a3 3 0 1 1-.01 0M27 26.500a3.300 3.300 0 1 1-.01 0" stroke="${D}" stroke-width="2.600"/><path d="M47 44a20 20 0 0 1-11 8" stroke="#ffffff55" stroke-width="4"/>`),
  golf: svg(`<ellipse cx="32" cy="49" rx="26" ry="9" fill="${B}"/><ellipse cx="38" cy="49" rx="6" ry="2.400" fill="${D}"/><path d="M38 49V9" stroke="${W}" stroke-width="3.600"/><path d="M38 10 14 18l24 9z" fill="${A}"/>${c(20, 47, 5, W)}`),
  tanks: svg(`<path d="M34 28 55 14" stroke="${W}" stroke-width="6"/><path d="M19 34a13 11 0 0 1 26 0z" fill="${Y}"/><rect x="8" y="33" width="46" height="11" rx="4" fill="${Y}"/><rect x="5" y="43" width="52" height="13" rx="6.500" fill="${D}" stroke="${W}" stroke-width="3"/>${[14, 25, 37, 48].map((x) => c(x, 49.5, 3, W)).join('')}`),
  chess: svg(`<path d="M20 55h27c0-17 2-37-17-43l-3-6-4 8C15 20 10 28 11 32l5 4c5 0 8-4 12-4 1 9-9 11-8 23z" fill="${W}"/>${c(24, 22, 2.6, D)}<path d="M15 57h35" stroke="${A}" stroke-width="6"/>`),
  hunt: svg(`<rect x="7" y="7" width="22" height="22" rx="6" fill="${W}"/><rect x="35" y="7" width="22" height="22" rx="6" fill="#ffffff35"/><rect x="7" y="35" width="22" height="22" rx="6" fill="#ffffff35"/><rect x="35" y="35" width="22" height="22" rx="6" fill="${W}"/><path d="M18 18 46 46" stroke="${A}" stroke-width="7"/>${c(18, 18, 6, A)}${c(46, 46, 6, A)}`),
  reversi: svg(`<rect x="6" y="6" width="52" height="52" rx="9" fill="#1f8a63"/><path d="M32 6v52M6 32h52" stroke="#0b4a35" stroke-width="3"/>${c(19, 19, 9.5, A)}${c(45, 45, 9.5, A)}${c(45, 19, 9.5, W)}${c(19, 45, 9.5, W)}`),
};
export const I = {
  trophy: ui('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.500c0 4 1.500 5 4 5.500M17 6h3.500c0 4-1.500 5-4 5.500M12 15v4M8 20h8"/>'), lock: ui('<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  left: ui('<path d="M15 5l-7 7 7 7"/>'), right: ui('<path d="M9 5l7 7-7 7"/>'),
  close: ui('<path d="M6 6l12 12M18 6 6 18"/>'), smile: ui('<circle cx="12" cy="12" r="9"/><path d="M8.500 14.500a4.500 4.500 0 0 0 7 0M9 9.500v.01M15 9.500v.01"/>'),
  share: ui('<path d="M12 15V3.500M8 7l4-4 4 4M6 11H5v9.500h14V11h-1"/>'), copy: ui('<rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M5 15H4V4h11v1"/>'),
  sound: ui('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), mute: ui('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'),
  dice: ui('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9v.01M15 15v.01M15 9v.01M9 15v.01"/>'), undo: ui('<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"/>'),
  trash: ui('<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>'), eraser: ui('<path d="M9 20h11M5 15.500 14.500 6 20 11.500 11.500 20H9z"/>'), back: ui('<path d="M15 5l-7 7 7 7"/>'),
  del: ui('<path d="M9 5h12v14H9l-6-7zM12.500 9.500l5 5M17.500 9.500l-5 5"/>'),
};
// Zwei Kreise = ihr zwei. Berühren sie sich, steht die Verbindung.
export const DUO = `<svg viewBox="0 0 100 60" aria-hidden="true"><circle class="d0" cx="38" cy="30" r="24"/><circle class="d1" cx="62" cy="30" r="24"/><path class="dx" d="M50 9.200a24 24 0 0 1 0 41.600a24 24 0 0 1 0-41.600z"/></svg>`;
