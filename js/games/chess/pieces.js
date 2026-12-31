// Eigene Schachfiguren als Vektorgrafik, 48 x 48.
const base = '<path d="M11 43h26v-3.500c0-1.500-1.500-2.500-3-2.500H14c-1.500 0-3 1-3 2.500z"/>';
const SHAPE = {
  p: `${base}<path d="M15 37c5-4 6-9 6-13h6c0 4 1 9 6 13z"/><path d="M18.500 24h11v-2.500h-11z"/><circle cx="24" cy="15.500" r="6.300"/>`,
  r: `${base}<path d="M15 37l2-17h14l2 17z"/><path d="M13 20V8.500h5V12h3.500V8.500h5V12H30V8.500h5V20z"/><path d="M17 24.500h14" class="l"/>`,
  n: `${base}<path d="M15 37c0-9 9-11 8.500-17.500-3 .5-5 3.500-8.500 4-2 .2-4.500-1.700-4-4C12.500 14 15 9.500 20 7.500L21.500 3.500 25 7c9 2.500 11 13 9.500 30z"/><circle cx="20.500" cy="13.500" r="1.500" class="e"/><path d="M28 12c3 4 4 10 3.500 20" class="l"/>`,
  b: `${base}<path d="M16.500 37c4-3 4.500-6 4.500-9h6c0 3 .5 6 4.500 9z"/><path d="M24 8c6 4.500 8.500 9 8.500 13 0 4-3.500 6.500-8.500 6.500s-8.500-2.500-8.500-6.500c0-4 2.500-8.500 8.500-13z"/><circle cx="24" cy="6.500" r="2.700"/><path d="M26 14.500l-4 7" class="l"/>`,
  q: `${base}<path d="M14.500 37 10 15l7.500 8L20 11l4 10.500L28 11l2.500 12 7.500-8-4.500 22z"/><circle cx="9.800" cy="13.500" r="2.500"/><circle cx="19.700" cy="8.500" r="2.500"/><circle cx="28.300" cy="8.500" r="2.500"/><circle cx="38.200" cy="13.500" r="2.500"/><path d="M15.500 32.500h17" class="l"/>`,
  k: `${base}<path d="M15 37c-6-7-6-16 1.500-17 3.500-.5 6 1.500 7.500 4.500 1.500-3 4-5 7.500-4.500C39 21 39 30 33 37z"/><path d="M20 20c0-4 1.500-6 4-6s4 2 4 6l-4 6z"/><path d="M22.500 14V9.500H19V6.300h3.500V3h3v3.300H29v3.200h-3.500V14z"/><path d="M16.500 32.500h15" class="l"/>`,
};
export const piece = (p) => `<svg viewBox="0 0 48 48" class="pc ${p < 'a' ? 'wh' : 'bl'}" aria-hidden="true">${SHAPE[p.toLowerCase()]}</svg>`;
export const NAME = { p: 'Bauer', r: 'Turm', n: 'Springer', b: 'Läufer', q: 'Dame', k: 'König' };
