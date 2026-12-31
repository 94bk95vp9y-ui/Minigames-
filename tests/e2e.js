// Zwei simulierte Handys spielen im echten Browser gegeneinander, über lokale Vermittler.
// Braucht Playwright mit Chromium. Aufruf: npm run e2e
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { web, broker } from './server.js';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = 8300, EXTRA = process.env.BROKER; // z. B. BROKER=ws://localhost:9001 für einen anderen Broker
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await web(PORT);
const browser = await chromium.launch();
let nextPort = 9300;

async function pair({ a = 'iPhone 13', b = 'Galaxy S9+' } = {}) {
  const ports = [nextPort++, nextPort++], brokers = EXTRA ? [] : [await broker(ports[0]), await broker(ports[1])];
  const url = `http://localhost:${PORT}/?broker=${EXTRA || ports.map((p) => `ws://localhost:${p}`).join(',')}`, errors = [];
  const page = async (d) => {
    const p = await (await browser.newContext({ ...devices[d], deviceScaleFactor: 1 })).newPage();
    p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => errors.push(e.stack));
    p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|ERR_/.test(m.text())) errors.push(m.text()); });
    return p;
  };
  const x = { url, brokers, ports, errors, page, A: await page(a), B: await page(b) };
  await x.A.goto(url);
  await x.A.getByText('Zu zweit spielen').tap();
  await x.A.getByLabel('Dein Name').fill('Tom');
  await x.A.getByText('Raum erstellen').tap();
  x.code = await x.A.locator('.code').textContent();
  x.join = async (p, name) => { await p.goto('about:blank'); await p.goto(`${url}#${x.code}`); await p.getByLabel('Dein Name').fill(name); await p.getByRole('button', { name: 'Beitreten' }).tap(); };
  await x.join(x.B, 'Lea');
  await x.A.waitForSelector('.lobby'); await x.B.waitForSelector('.lobby');
  x.room = () => x.A.evaluate(() => window.__session.room.d);
  x.s = async () => (await x.room()).game.s;
  x.act = (p, a) => p.evaluate((y) => window.__session.act(y), a);
  x.game = async (p, a) => { await x.act(p, { t: 'game', seq: (await x.room()).seq, a }); await wait(100); };
  x.start = async (id) => {
    const d = await x.room();
    if (d.phase !== 'lobby') { await x.act(x.A, { t: 'lobby', seq: d.seq }); await x.B.waitForSelector('.lobby'); }
    await x.act(x.A, { t: 'propose', g: id });
    await x.B.getByText('Los geht’s').tap();
    await x.A.waitForSelector('.game'); await x.B.waitForSelector('.game'); await wait(200);
  };
  x.turn = async () => ((await x.s()).turn ? x.B : x.A);
  x.until = async (what, f, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await f()) return; await wait(100); } throw new Error('Zeitüberschreitung: ' + what); };
  return x;
}

const PARTS = {
  async 'Lobby, Vier gewinnt, Ergebnis, Revanche'() {
    const x = await pair(), { A, B } = x;
    await A.locator('.gcard', { hasText: 'Vier gewinnt' }).tap();
    await A.getByText('Lea fragen').tap();
    await B.getByText('Lieber etwas anderes').tap();
    await A.getByText('Lea möchte lieber etwas anderes.').waitFor();
    await x.start('connect');
    const first = await x.turn();
    for (let i = 0; i < 7; i++) { const p = await x.turn(), n = (await x.s()).b.filter((k) => k >= 0).length; await p.getByLabel(`Spalte ${p === first ? 1 : 2}`).tap(); await x.until('Stein liegt', async () => (await x.s()).b.filter((k) => k >= 0).length > n); }
    await first.getByText('Du gewinnst!').waitFor();
    await (first === A ? B : A).getByText(/gewinnt!/).waitFor();
    assert.equal((await x.room()).score[first === A ? 0 : 1], 1);
    await A.getByRole('button', { name: 'Revanche' }).tap();
    await B.getByText('Revanche annehmen').tap();
    await x.until('neue Partie', async () => (await x.room()).phase === 'game');
    assert.notEqual(await x.turn(), first, 'Beginn wechselt');
    await A.getByLabel('Reaktion senden').tap(); await A.getByText('🔥').tap(); await B.locator('.fly').waitFor();
    return x;
  },
  async 'Neuladen, Broker-Ausfall, Offline, Rückkehr'() {
    const x = await pair(), { A, B } = x;
    await x.start('boxes');
    const line = async (p) => { const s = await x.s(), n = s.h.indexOf(-1); await x.game(p, { d: 'h', i: n }); };
    await line(await x.turn());
    const before = await x.s();
    await A.reload(); await A.waitForSelector('.game'); // Ersteller lädt neu
    await x.until('Gast wieder verbunden', () => A.evaluate(() => window.__session.link().peer === 'online'));
    assert.deepEqual((await x.s()).h, before.h);
    await B.reload(); await B.waitForSelector('.game'); // Gast lädt neu
    await line(await x.turn()); await wait(300);
    assert.equal((await x.s()).h.filter((k) => k >= 0).length, 2);
    if (!EXTRA) { // Ein Vermittler fällt aus: niemand merkt es
      await x.brokers[0].stop(); await wait(300);
      await line(await x.turn()); assert.equal((await x.s()).h.filter((k) => k >= 0).length, 3);
      await x.brokers[1].stop(); // Beide weg
      await B.getByText('Du bist offline', { exact: true }).waitFor({ timeout: 20000 });
      // Zug in der Funkstille geht nicht verloren
      const s = await x.s(); const guest = s.turn === 1;
      if (guest) await x.act(B, { t: 'game', seq: (await x.room()).seq, a: { d: 'h', i: s.h.indexOf(-1) } });
      await broker(x.ports[1]);
      await B.locator('.sheet').waitFor({ state: 'detached', timeout: 25000 }); await A.locator('.sheet').waitFor({ state: 'detached', timeout: 25000 });
      if (guest) await x.until('Zug nachgeliefert', async () => (await x.s()).h.filter((k) => k >= 0).length === 4);
    }
    return x;
  },
  async 'Dritte Person, Gerätewechsel, doppelter Tab, Verlassen'() {
    const x = await pair(), { A, B } = x;
    const C = await x.page('Pixel 5');
    await x.join(C, 'Max'); await C.getByText('Raum ist voll').waitFor();
    assert.equal((await x.room()).players[1].name, 'Lea');
    // Zweiter Tab desselben Geräts übernimmt
    const B2 = await B.context().newPage(); await B2.goto(`${x.url}#${x.code}`); await B2.waitForSelector('.lobby');
    await B.getByText('Woanders geöffnet').waitFor();
    // Gast verlässt den Raum, ein anderes Gerät übernimmt den Platz
    await B2.getByLabel('Raum verlassen').tap(); await B2.locator('.sheet').getByRole('button', { name: 'Raum verlassen' }).tap();
    await A.getByText('Lea hat den Raum verlassen').waitFor();
    await C.getByText('Nochmal versuchen').tap(); await C.waitForSelector('.lobby');
    await A.getByText('Max ist da!').waitFor();
    // Falscher Code
    const D = await x.page('Pixel 5'); await D.goto(x.url); await D.getByText('Zu zweit spielen').tap(); await D.getByLabel('Dein Name').fill('<b>x</b>'); await D.getByLabel('Raum-Code').fill('zzzzzz'); await D.getByRole('button', { name: 'Beitreten' }).tap();
    await D.getByText('Raum noch nicht gefunden').waitFor();
    return x;
  },
  async 'App-Wechsel pausiert die Uhr'() {
    const x = await pair(), { A, B } = x;
    await x.start('quiz');
    const hide = (v) => B.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await hide(true); await A.getByText('Lea ist kurz weg').waitFor();
    const left = await A.evaluate(() => window.__session.room.view(0).game.left); await wait(4000);
    assert.ok(Math.abs(await A.evaluate(() => window.__session.room.view(0).game.left) - left) < 500);
    await hide(false); await x.until('läuft weiter', async () => !(await x.room()).paused);
    for (let i = 0; i < 8; i++) {
      await A.locator('.opt:not(:disabled)').first().waitFor(); await A.locator('.opt').nth(i % 4).tap(); await B.locator('.opt').nth(1).tap();
      await A.getByRole('button', { name: 'Weiter' }).tap(); await B.getByRole('button', { name: 'Weiter' }).tap();
      if (i < 7) await x.until('nächste Frage', async () => (await x.s()).i === i + 1);
    }
    await A.getByText('Acht Fragen gespielt').waitFor();
    return x;
  },
  async 'Zeichnen kommt vollständig an, auch nach Neuladen'() {
    const x = await pair(), { A, B } = x;
    await x.start('draw');
    const s = await x.s(), D = s.drawer ? B : A, R = s.drawer ? A : B;
    await D.locator('.under .btn').first().tap(); await D.locator('.paper.mine').waitFor();
    const pix = (p) => p.evaluate(() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, 900, 900).data; let h = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2] < 200) { n++; h = (h * 31 + i) | 0; } return `${n}/${h}`; });
    const stroke = async (y) => { const b = await D.locator('canvas').boundingBox(); await D.mouse.move(b.x + 40, b.y + y); await D.mouse.down(); for (let i = 1; i < 30; i++) await D.mouse.move(b.x + 40 + i * 8, b.y + y + (i % 7) * 4); await D.mouse.up(); };
    await stroke(60); await stroke(120); await D.getByLabel('Rückgängig').tap(); await D.getByLabel('Farbe 6').tap(); await stroke(200);
    await wait(500); assert.equal(await pix(D), await pix(R)); assert.notEqual((await pix(D)).split('/')[0], '0');
    await R.reload(); await R.waitForSelector('canvas'); await x.until('Bild nachgeladen', async () => (await pix(D)) === (await pix(R)));
    await wait(1300); const full = await pix(D);
    await D.reload(); await D.waitForSelector('.paper.mine'); await wait(300); assert.equal(await pix(D), full);
    const word = (await x.s()).word;
    await R.getByLabel('Dein Tipp').fill('Quatsch'); await R.getByRole('button', { name: 'Raten' }).tap(); await D.locator('.tries').getByText('Quatsch').waitFor();
    await R.getByLabel('Dein Tipp').fill(word.toLowerCase()); await R.getByRole('button', { name: 'Raten' }).tap();
    await R.getByText(/Erraten!/).waitFor();
    return x;
  },
  async 'Schiffe, Memory und Käsekästchen per Fingertipp'() {
    const x = await pair(), { A, B } = x;
    await x.start('ships');
    await A.getByText('Neu mischen').tap(); await A.getByRole('button', { name: 'Fertig' }).tap(); await B.getByRole('button', { name: 'Fertig' }).tap();
    await A.waitForSelector('.enemy'); await B.waitForSelector('.enemy');
    for (let i = 0; i < 6; i++) { const p = await x.turn(), o = p === A ? 1 : 0, shots = (await x.s()).shots[o]; await p.locator('.wet').nth(shots.indexOf(0)).tap(); await x.until('Schuss', async () => (await x.s()).shots[o].join() !== shots.join()); }
    await x.start('memory');
    { const p = await x.turn(), s = await x.s(), j = s.deck.indexOf(s.deck[0], 1); await p.getByLabel('Karte 1', { exact: true }).tap(); await x.until('offen', async () => (await x.s()).open.length === 1); await p.getByLabel(`Karte ${j + 1}`, { exact: true }).tap(); await x.until('Paar', async () => (await x.s()).own[0] >= 0); }
    await x.start('boxes');
    { const p = await x.turn(), b = await p.locator('svg.kb').boundingBox(); await p.mouse.move(b.x + b.width * 0.15, b.y + b.height * 0.09); await p.mouse.down(); await p.mouse.up(); await x.until('Linie', async () => (await x.s()).h[0] >= 0); }
    return x;
  },
  async 'Reaktions-Duell: alle Aufgaben lösbar'() {
    const x = await pair(), { A, B } = x;
    await x.start('reaction');
    const solve = async (p, k) => {
      if (k === 'ampel') { await p.getByText('JETZT!').waitFor(); await p.locator('.lamp').tap(); }
      if (k === 'ziele') for (let n = 0; n < 10; n++) { await p.getByText(`${n}/10`).waitFor(); await p.locator('.target').tap(); }
      if (k === 'folge') for (let n = 1; n <= 12; n++) await p.locator('.nums button', { hasText: new RegExp(`^${n}$`) }).tap();
      if (k === 'farbe') for (let n = 1; n <= 6; n++) { await p.getByText(`${n}/6`).waitFor(); await p.getByRole('button', { name: 'Passt', exact: true }).tap(); }
      if (k === 'zaehlen') { const n = await p.locator('.dots-field i').count(); await p.locator('.four .btn', { hasText: new RegExp(`^${n}$`) }).tap(); }
      if (k === 'stopp') { await wait(400); await p.locator('.lamp').tap(); }
      if (k === 'rechnen') for (let n = 1; n <= 5; n++) { await p.getByText(`${n}/5`).waitFor(); const [a, op, b] = (await p.locator('.stroop').textContent()).split(' '); const r = op === '·' ? a * b : op === '+' ? +a + +b : a - b; await p.locator('.four .btn', { hasText: new RegExp(`^${r}$`) }).tap(); }
    };
    for (let i = 0; i < 7; i++) {
      const k = (await x.s()).list[i].k;
      for (const p of [A, B]) await p.getByRole('button', { name: 'Bereit' }).tap();
      await A.locator('.arena > :not(.big321)').first().waitFor(); await B.locator('.arena > :not(.big321)').first().waitFor();
      await Promise.all([solve(A, k), solve(B, k)]);
      await x.until(`${k} gelöst`, async () => (await x.s()).phase === 'show');
      const r = (await x.s()).res; assert.ok(r.every((q) => !q.fail), k);
      for (const p of [A, B]) await p.getByRole('button', { name: 'Weiter' }).tap();
      if (i < 6) await x.until('nächste Aufgabe', async () => (await x.s()).i === i + 1);
    }
    await A.getByText('Sieben Aufgaben gespielt').waitFor();
    return x;
  },
  async 'Würfeln, Wortduell, Karten und Kennst du mich per Fingertipp'() {
    const x = await pair(), { A, B } = x;
    await x.start('dice');
    { const p = await x.turn(), me = p === A ? 0 : 1; await p.getByRole('button', { name: 'Würfeln' }).tap(); await wait(600); await p.locator('.die').nth(2).tap(); await x.until('behalten', async () => (await x.s()).keep[2]); const d = (await x.s()).d[2]; await p.getByRole('button', { name: /Nochmal/ }).tap(); await x.until('zweiter Wurf', async () => (await x.s()).rolls === 1); assert.equal((await x.s()).d[2], d); await p.locator('.srow', { hasText: 'Chance' }).tap(); await p.getByRole('button', { name: /eintragen/ }).tap(); await x.until('eingetragen', async () => (await x.s()).cards[me][12] !== null); }
    await x.start('word');
    { const w = (await x.s()).words[0]; for (const c of w) await B.locator('.keys button', { hasText: new RegExp(`^${c}$`) }).tap(); await B.getByLabel('Wort prüfen').tap(); await x.until('gelöst', async () => (await x.s()).g[1].length === 1); for (const c of 'KATZE') await A.locator('.keys button', { hasText: new RegExp(`^${c}$`) }).tap(); await A.getByLabel('Wort prüfen').tap(); await B.getByText('Der Punkt geht an dich!').waitFor(); }
    await x.start('cards');
    for (let i = 0; i < 12 && (await x.room()).phase === 'game'; i++) {
      const p = await x.turn(), n = (await x.s()).n, ok = p.locator('.hand .ok');
      await wait(200);
      if (await ok.count()) { const k = ok.first(); await k.tap({ position: { x: 10, y: 40 } }); await wait(100); if (await p.locator('.colors').count()) await p.locator('.colors button').first().tap(); } else await p.getByLabel('Karte ziehen').tap();
      await x.until('Karte', async () => (await x.room()).phase !== 'game' || (await x.s()).n > n);
    }
    await x.start('know');
    await A.locator('.opt').nth(1).tap(); await B.locator('.opt').nth(2).tap(); await A.getByText('Was hat Lea geantwortet?').waitFor(); await B.getByText('Was hat Tom geantwortet?').waitFor(); await A.locator('.opt').nth(2).tap(); await B.locator('.opt').nth(0).tap();
    await A.getByText('Du hast Lea richtig eingeschätzt!').waitFor(); await A.getByText('Lea dachte:').waitFor();
    return x;
  },
  async 'Stadt, Land, Fluss komplett'() {
    const x = await pair(), { A, B } = x;
    await x.start('slf');
    const L = (await x.s()).letters[0];
    for (let i = 0; i < 5; i++) await A.locator('.slfrow input').nth(i).fill(`${L}wort${i}`);
    await B.locator('.slfrow input').first().fill(`${L}WORT0`); await B.locator('.slfrow input').nth(1).fill('9falsch');
    await A.getByRole('button', { name: 'Stopp!' }).tap();
    await A.getByRole('button', { name: 'Einverstanden' }).waitFor({ timeout: 20000 });
    await B.locator('.jrow').nth(2).locator('.ans').nth(1).tap(); await x.until('gestrichen', async () => (await x.s()).veto[1][2]);
    for (const p of [A, B]) await p.getByRole('button', { name: 'Einverstanden' }).tap();
    await x.until('Runde 2', async () => (await x.s()).i === 1);
    assert.deepEqual((await x.s()).pts, [5 + 20 + 0 + 20 + 20, 5]);
    return x;
  },
};

// Übungsmodus: jedes Spiel startet, und der Bot tut von allein etwas.
PARTS['Allein gegen Robo: alle Spiele starten, der Bot zieht'] = async () => {
  const errors = [], p = await (await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(12000);
  p.on('pageerror', (e) => errors.push(e.stack)); let sockets = 0; p.on('websocket', () => sockets++);
  await p.goto(`http://localhost:${PORT}/`); await p.getByText('Allein gegen Robo').tap();
  const names = await p.locator('.gcard h3').allTextContents(); assert.equal(names.length, 12);
  await p.evaluate(() => { const r = window.__session.room, f = r.act.bind(r); r.act = (q, a, t) => { const ok = f(q, a, t); if (q === 1 && ok && a.t === 'game') window.__bot++; return ok; }; });
  for (const n of names) {
    // Erster Zufallswert bestimmt, wer beginnt: hier immer der Bot.
    await p.evaluate(() => { let k = 0; window.__bot = 0; window.__session.room.rng = () => (k++ ? Math.random() : 0.9); });
    await p.locator('.gcard', { has: p.getByRole('heading', { name: n, exact: true }) }).tap(); await p.getByRole('button', { name: 'Spielen', exact: true }).tap();
    await p.waitForSelector('.game'); await p.waitForFunction(() => window.__bot > 0, null, { timeout: 20000 });
    if (n === 'Zeichnen & Raten') { await p.locator('.guess').waitFor(); await p.waitForFunction(() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, 900, 900).data; let k = 0; for (let i = 2; i < d.length; i += 4) if (d[i] < 200) k++; return k > 1500; }); }
    await p.getByLabel('Spiel beenden').tap(); await p.getByRole('button', { name: 'Zur Lobby' }).tap(); await p.waitForSelector('.lobby');
  }
  // Eine Partie bis zur Revanche
  await p.evaluate(() => { const s = window.__session; s.act({ t: 'propose', g: 'connect' }); }); await p.waitForSelector('.game');
  for (let i = 0; i < 25; i++) { const g = await p.evaluate(() => { const d = window.__session.room.d; return { ph: d.phase, t: d.game.s.turn, c: d.game.s.b.findIndex((x) => x < 0) }; }); if (g.ph !== 'game') break; if (g.t === 0) await p.getByLabel(`Spalte ${g.c + 1}`).tap(); await wait(400); if (g.t === 1) await p.waitForFunction(() => { const d = window.__session.room.d; return d.phase !== 'game' || d.game.s.turn === 0; }); }
  await p.getByRole('button', { name: 'Revanche' }).tap(); await p.waitForFunction(() => window.__session.room.d.phase === 'game');
  assert.equal(sockets, 0, 'Übungsmodus bleibt offline');
  assert.equal(await p.evaluate(() => localStorage.getItem('wirzwei:last')), null);
  return { errors };
};

const only = process.argv[2];
const results = await Promise.all(Object.entries(PARTS).filter(([n]) => !only || n.includes(only)).map(async ([name, run]) => {
  const t = Date.now();
  try { const x = await run(); assert.deepEqual(x.errors, [], 'Fehler in der Browserkonsole'); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); return true; } catch (e) { console.log(`FAIL ${name}\n     ${e.message.split('\n').slice(0, 6).join('\n     ')}\n${e.stack.split('\n').find((l) => l.includes('e2e.js')) || ''}`); return false; }
}));
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
