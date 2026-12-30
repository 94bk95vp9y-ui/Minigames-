// Lokaler Testaufbau: Webseite und MQTT-Vermittler auf diesem Rechner.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, createWebSocketStream } from 'ws';
import { Aedes } from 'aedes';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
export async function web(port) {
  const s = http.createServer(async (q, r) => {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
    try { const b = await readFile(join(ROOT, p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'text/plain', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  });
  await new Promise((ok) => s.listen(port, ok));
  return s;
}
export async function broker(port) {
  const a = await Aedes.createBroker(), s = http.createServer(), w = new WebSocketServer({ server: s });
  w.on('connection', (c, q) => a.handle(createWebSocketStream(c), q));
  await new Promise((ok) => s.listen(port, ok));
  return { stop: () => { w.clients.forEach((c) => c.terminate()); s.closeAllConnections(); return new Promise((ok) => s.close(ok)); } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await web(8000); await broker(9001);
  console.log('http://localhost:8000/?broker=ws://localhost:9001');
}
