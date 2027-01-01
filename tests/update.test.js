// Der Service Worker (sw.js) mit nachgebautem Browser: vollständige Versionen, Abbruch bei Mischung, Aufräumen.
import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join, relative } from 'node:path';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), BASE = 'https://x.test/spiele/', files = (d) => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(d, f.name)) : [join(d, f.name)]));
function world() {
  const store = new Map(), on = {}, w = { stamp: 'Fri, 01 Jan 2027 10:00:00 GMT', odd: {}, down: false, hits: 0, clients: [] };
  const key = (k) => (typeof k === 'string' ? k : k.url), cache = (n) => { if (!store.has(n)) store.set(n, new Map()); const m = store.get(n); return { match: async (k) => m.get(key(k))?.clone(), put: async (k, r) => { m.set(key(k), r); }, delete: async (k) => m.delete(key(k)), keys: async () => [...m.keys()].map((url) => ({ url })) }; };
  const caches = { open: async (n) => cache(n), delete: async (n) => store.delete(n), keys: async () => [...store.keys()], match: async (k, { cacheName }) => store.get(cacheName)?.get(key(k))?.clone() };
  const fetch = async (q) => { w.hits++; const url = key(q).split('?')[0]; if (w.down) throw new Error('offline'); const p = join(ROOT, url.slice(BASE.length) || 'index.html'); return existsSync(p) ? new Response(w.text?.(url) ?? readFileSync(p), { headers: { 'last-modified': w.odd[url] || w.stamp } }) : new Response('', { status: 404 }); };
  const self = { location: new URL(BASE + 'sw.js'), addEventListener: (t, f) => { on[t] = f; }, clients: { matchAll: async () => w.clients, claim() {} }, skipWaiting() {} };
  vm.runInNewContext(readFileSync(join(ROOT, 'sw.js'), 'utf8'), { self, caches, fetch, URL, Response, Headers, Map, Set, Date, Math, Promise, Error, String });
  w.check = () => new Promise((ok) => { let p; on.message({ data: 'prüfen', ports: [{ postMessage: ok }], waitUntil: (q) => { p = q; } }); p.catch(ok); });
  w.get = async (path, { nav, id = 'a' } = {}) => { const wait = []; let r; on.fetch({ request: { url: BASE + path, method: 'GET', mode: nav ? 'navigate' : 'cors' }, clientId: nav ? '' : id, resultingClientId: nav ? id : '', respondWith: (q) => { r = q; }, waitUntil: (q) => wait.push(q) }); const res = await r; await Promise.all(wait); return res; };
  w.store = store; return w;
}
test('lädt alles, was die Seite braucht, und läuft danach ohne Netz', async () => {
  const w = world(); assert.equal(await w.check(), 'erste'); const got = [...[...w.store].find(([n]) => n.startsWith('revanche-seite'))[1].keys()].map((u) => u.slice(BASE.length));
  for (const f of files('js').map((f) => relative('.', f)).filter((f) => !/bigdict/.test(f))) assert.ok(got.includes(f), `${f} fehlt im Vorrat (wird es nirgends importiert?)`);
  for (const f of ['', 'css/base.css', 'css/games.css', 'fonts/anybody.woff2', 'fonts/familjen.woff2', 'manifest.webmanifest']) assert.ok(got.includes(f), f);
  w.down = true; assert.match(await (await w.get('', { nav: true })).text(), /Revanche/); assert.ok((await w.get('js/main.js')).ok); assert.equal(await w.check(), false);
});
test('neue Version erst, wenn sie vollständig ist, offene Fenster bleiben bei ihrer', async () => {
  const w = world(); await w.check(); await w.get('', { nav: true, id: 'alt' }); w.clients = [{ id: 'alt' }]; assert.equal(await w.check(), false, 'nichts Neues');
  w.stamp = 'Fri, 01 Jan 2027 12:00:00 GMT'; w.text = (u) => (u.endsWith('config.js') ? 'export const VERSION = 99;' : null); w.odd[BASE + 'js/config.js'] = 'Fri, 01 Jan 2027 10:00:00 GMT';
  assert.equal(await w.check(), false, 'eine Datei ist noch alt'); assert.doesNotMatch(await (await w.get('js/config.js', { id: 'alt' })).text(), /99/);
  w.odd = {}; assert.equal(await w.check(), 'neu'); assert.doesNotMatch(await (await w.get('js/config.js', { id: 'alt' })).text(), /99/, 'offenes Fenster');
  await w.get('', { nav: true, id: 'neu' }); w.clients = [{ id: 'neu' }]; assert.match(await (await w.get('js/config.js', { id: 'neu' })).text(), /99/);
  w.stamp = 'Fri, 01 Jan 2027 13:00:00 GMT'; await w.check(); assert.equal([...w.store.keys()].filter((n) => n.startsWith('revanche-seite')).length, 2, 'alte Versionen sind weg');
});
test('großes Wörterbuch kommt beim ersten Gebrauch in den Vorrat', async () => {
  const w = world(); await w.check(); await w.get('', { nav: true }); await w.get('js/games/bigdict.js'); w.down = true; assert.ok((await w.get('js/games/bigdict.js')).ok);
});
