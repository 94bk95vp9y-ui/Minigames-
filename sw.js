// Hält die Seite auf dem Handy bereit: Sie startet sofort, auch bei schlechtem Netz, und der Übungsmodus geht offline.
// Jede Veröffentlichung wird komplett geladen und erst dann benutzt. So mischen sich nie alte und neue Dateien.
// Die Dateiliste ergibt sich von selbst aus index.html und den Importen, hier muss nichts gepflegt werden.
const BASE = new URL('./', self.location).href, INFO = 'revanche-info', PRE = 'revanche-seite-', NEAR = 120000; // Dateien einer Veröffentlichung sind höchstens Sekunden auseinander
const LATE = /bigdict\.js$/; // groß und selten nötig, kommt beim ersten Gebrauch dazu
const note = async (k) => { const r = await (await caches.open(INFO)).match(BASE + k); return r ? r.text() : null; };
const keep = async (k, v) => (await caches.open(INFO)).put(BASE + k, new Response(v));
const pages = new Map(); let now = null, job = null;
const current = async () => (now ||= await note('_jetzt').catch(() => null));
const stampOf = (r) => r.headers.get('last-modified');

// Jedes offene Fenster bleibt bei der Version, mit der es gestartet ist.
async function versionFor(e, start) {
  if (start) { const v = await current(); if (v && e.resultingClientId) { pages.set(e.resultingClientId, v); e.waitUntil(keep('_fenster/' + e.resultingClientId, v)); } return v; }
  if (!e.clientId) return current();
  if (!pages.has(e.clientId)) pages.set(e.clientId, (await note('_fenster/' + e.clientId)) || '');
  return pages.get(e.clientId) || current();
}
async function serve(e, url, start) {
  const v = await versionFor(e, start).catch(() => null);
  const hit = v && await caches.match(start ? BASE : url, { cacheName: PRE + v }).catch(() => null);
  if (hit) return hit;
  const r = await fetch(e.request);
  if (v && r.ok && LATE.test(url)) { const c = r.clone(); e.waitUntil(caches.open(PRE + v).then((q) => q.put(url, c)).catch(() => {})); }
  return r;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), url = u.origin + u.pathname; if (e.request.method !== 'GET' || !url.startsWith(BASE)) return;
  e.respondWith(serve(e, url, e.request.mode === 'navigate' && (url === BASE || url === BASE + 'index.html')));
});

const refs = (url, text) => [...text.matchAll(/\.css$/.test(url) ? /url\(['"]?([^'")]+)/g : /\.js$/.test(url) ? /(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g : /(?:src|href)=["']([^"'#]+)["']/g)].map((m) => new URL(m[1], url).href.split('?')[0]).filter((x) => x.startsWith(BASE) && !LATE.test(x));
async function update() {
  const first = await fetch(BASE, { cache: 'no-store' }), v = first.ok && stampOf(first), old = await current(); if (!v || v === old) return false;
  const c = await caches.open(PRE + v), seen = new Set([BASE]), todo = []; const t = Date.parse(v);
  const take = async (url, r) => {
    if (r.status === 404) return; // gibt es nicht (mehr), dann eben ohne
    if (!r.ok || !(Math.abs(Date.parse(stampOf(r)) - t) < NEAR)) throw new Error('unvollständig: ' + url);
    if (/\.(js|css)$|\/$/.test(url)) for (const x of refs(url, await r.clone().text())) if (!seen.has(x)) { seen.add(x); todo.push(x); }
    const head = new Headers(r.headers); head.set('cache-control', 'no-cache'); // sonst nimmt der Browser nach einem Update Altes aus seinem Kurzzeitspeicher
    await c.put(url, new Response(await r.blob(), { headers: head }));
  };
  try {
    await take(BASE, first); let open = 0;
    await new Promise((ok, no) => { const go = () => { if (!todo.length && !open) ok(); while (todo.length && open < 8) { const url = todo.pop(); open++; fetch(url, { cache: 'no-cache' }).then((r) => take(url, r)).then(() => { open--; go(); }, no); } }; go(); });
  } catch { // Mitten in einer Veröffentlichung oder Netz weg. Klappt es lange nicht, lieber direkt aus dem Netz als ewig veraltet.
    await caches.delete(PRE + v); const since = await note('_fehler'); if (!since) await keep('_fehler', String(Date.now())); else if (old && Date.now() - since > 3600000) { await (await caches.open(INFO)).delete(BASE + '_jetzt'); now = null; }
    return false;
  }
  await keep('_jetzt', v); now = v; await (await caches.open(INFO)).delete(BASE + '_fehler');
  // Aufräumen: Versionen, die kein Fenster mehr benutzt
  const info = await caches.open(INFO), alive = new Set((await self.clients.matchAll({ includeUncontrolled: true })).map((w) => w.id)), used = new Set([v]);
  for (const q of await info.keys()) { const m = q.url.match(/_fenster\/(.+)$/); if (!m) continue; if (alive.has(m[1])) used.add(await note('_fenster/' + m[1])); else { await info.delete(q); pages.delete(m[1]); } }
  for (const k of await caches.keys()) if (k.startsWith(PRE) && !used.has(k.slice(PRE.length))) await caches.delete(k);
  return old ? 'neu' : 'erste';
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => {
  if (e.data !== 'prüfen') return; const port = e.ports[0];
  e.waitUntil((job ||= update().catch(() => false).finally(() => { job = null; })).then((r) => port?.postMessage(r)));
});
