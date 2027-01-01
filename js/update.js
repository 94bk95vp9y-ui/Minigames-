// Neue Versionen: im Hintergrund prüfen und nur dann neu laden, wenn es niemanden stört.
const sw = navigator.serviceWorker, local = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('sw=1');
let touched = false, fresh = false, last = 0;
addEventListener('pointerdown', () => { touched = true; }, { once: true, capture: true });
const flag = (v) => { try { const o = +sessionStorage.getItem('wirzwei:neu'); if (v) sessionStorage.setItem('wirzwei:neu', v); return o; } catch { return v ? 0 : Date.now(); } };

async function check() {
  last = Date.now(); const w = (await sw.ready).active;
  return new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => ok(e.data); setTimeout(() => ok(false), 25000); w.postMessage('prüfen', [c.port2]); });
}
// idle(): Startseite offen und nichts in Arbeit?
export function watchUpdates(idle) {
  if (!sw || local) return;
  const run = () => check().then((r) => { if (r !== 'neu') return; fresh = true; if (!touched && idle()) reload(); }).catch(() => {});
  sw.register('sw.js').then(() => setTimeout(run, 1500)).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 600000) run(); });
}
export const applyUpdate = () => { if (fresh) reload(); return fresh; }; // beim Zurückgehen zur Startseite
function reload() { fresh = false; if (Date.now() - flag() < 20000) return; flag(Date.now()); location.reload(); }

// Die beiden Handys haben verschiedene Versionen und dieses ist das ältere: neue Dateien holen und neu laden.
// Höchstens einmal pro Minute, sonst soll ein Mensch entscheiden. Liefert false, wenn nichts passiert.
export async function forceUpdate() {
  if (Date.now() - flag() < 60000) return false; flag(Date.now());
  try { if (sw?.controller) await check(); } catch { /* dann eben ohne */ }
  await refetch(); location.reload(); return true;
}
// Zwischenspeicher des Browsers für alle Dateien dieser Seite erneuern.
export const refetch = () => Promise.race([new Promise((ok) => setTimeout(ok, 15000)), Promise.all(performance.getEntriesByType('resource').filter((e) => e.name.startsWith(location.origin) && /\.(js|css)$/.test(e.name)).map((e) => fetch(e.name, { cache: 'reload' }).catch(() => {})))]);
