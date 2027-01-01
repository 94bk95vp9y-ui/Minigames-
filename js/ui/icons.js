// Bediensymbole. Die Plakatmotive der Spiele stehen in art.js.
const ui = (x) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" aria-hidden="true">${x}</svg>`;
export const I = {
  left: ui('<path d="M15 5l-7 7 7 7"/>'), right: ui('<path d="M9 5l7 7-7 7"/>'),
  close: ui('<path d="M6 6l12 12M18 6 6 18"/>'), gear: ui('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>'), chat: ui('<path d="M12 4c5 0 9 3.200 9 7.500S17 19 12 19c-1 0-2-.1-2.900-.4L4 20.500l1.300-3.700C3.900 15.400 3 13.500 3 11.500 3 7.200 7 4 12 4zM8.500 11.500v.01M12 11.500v.01M15.500 11.500v.01"/>'), send: ui('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  bucket: ui('<path d="m5 11 7-7 8 8-7.500 7.500a2 2 0 0 1-2.800 0L5 14.800a2.700 2.700 0 0 1 0-3.800zM4.500 12.500h15M21 16c1.200 1.800 1.200 3.500 0 3.500s-1.200-1.700 0-3.500zM9 7 6.500 4.500"/>'), smile: ui('<circle cx="12" cy="12" r="9"/><path d="M8.500 14.500a4.500 4.500 0 0 0 7 0M9 9.500v.01M15 9.500v.01"/>'),
  share: ui('<path d="M12 15V3.500M8 7l4-4 4 4M6 11H5v9.500h14V11h-1"/>'), copy: ui('<rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M5 15H4V4h11v1"/>'),
  sound: ui('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), mute: ui('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'),
  dice: ui('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9v.01M15 15v.01M15 9v.01M9 15v.01" stroke-linecap="round"/>'), undo: ui('<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"/>'),
  trash: ui('<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>'), pen: ui('<path d="M4 20l1-5L16 4l4 4L9 19z"/>'), eraser: ui('<path d="M9 20h11M5 15.500 14.500 6 20 11.500 11.500 20H9z"/>'), back: ui('<path d="M15 5l-7 7 7 7"/>'),
  check: ui('<path d="M4 12.500 9.500 18 20 6.500"/>'),
  scan: ui('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>'),
  go: ui('<path d="M3 12h17M13 5l7 7-7 7"/>'),
  del: ui('<path d="M9 5h12v14H9l-6-7zM12.500 9.500l5 5M17.500 9.500l-5 5"/>'),
};
