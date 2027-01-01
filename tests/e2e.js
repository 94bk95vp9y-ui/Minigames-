// Zwei simulierte Handys spielen im echten Browser gegeneinander, über lokale Vermittler.
// Braucht Playwright mit Chromium. Aufruf: npm run e2e
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { web, broker } from './server.js';
import { GAMES } from '../js/games/rules.js';
import { PUZZLES } from '../js/games/emoji/puzzles.js';
import { common } from '../js/games/bomb/words.js';
import { problem } from '../js/games/bomb/rules.js';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = +(process.env.PORT || 8300), EXTRA = process.env.BROKER; // z. B. BROKER=ws://localhost:9001 für einen anderen Broker
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await web(PORT);
const browser = await chromium.launch();
let nextPort = PORT + 1000;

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
  x.raw = async () => (await x.room()).game.s;
  x.s = async () => { const s = await x.raw(); return s.r || s; }; // Serien verpacken das eigentliche Spiel
  x.act = (p, a) => p.evaluate((y) => window.__session.act(y), a);
  x.game = async (p, a) => { await x.act(p, { t: 'game', seq: (await x.room()).seq, a }); await wait(100); };
  x.start = async (id, o) => {
    const d = await x.room();
    if (d.phase !== 'lobby') { await x.act(x.A, { t: 'lobby', seq: d.seq }); await x.B.waitForSelector('.lobby'); }
    await x.act(x.A, { t: 'propose', g: id, o });
    await x.B.getByText('Los geht’s').tap();
    await x.A.waitForSelector('.game'); await x.B.waitForSelector('.game'); await wait(200);
  };
  x.draw = async (p, sel, pts, steps = 5) => { const b = await p.locator(sel).boundingBox(); await p.mouse.move(b.x + b.width * pts[0][0], b.y + b.height * pts[0][1]); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(b.x + b.width * q[0], b.y + b.height * q[1], { steps }); await p.mouse.up(); };
  x.turn = async () => ((await x.s()).turn ? x.B : x.A);
  x.until = async (what, f, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await f()) return; await wait(100); } throw new Error('Zeitüberschreitung: ' + what); };
  return x;
}

const PARTS = {
  async 'Lobby, Vier gewinnt, Ergebnis, Revanche'() {
    const x = await pair(), { A, B } = x;
    await A.locator('.gcard:has([aria-label="Vier gewinnt"])').tap();
    await A.locator('.hub .seg button', { hasText: 'Bombe' }).tap(); await A.getByText('Lea herausfordern').tap();
    await B.locator('.sheet').getByText(/Bombe/).first().waitFor();
    await B.getByText('Lieber etwas anderes').tap();
    await A.getByText('Lea möchte lieber etwas anderes.').waitFor();
    await x.start('connect', { wins: 2 });
    const first = await x.turn(), four = async () => { const lead = await x.turn(); for (let i = 0; i < 7; i++) { const p = await x.turn(), n = (await x.s()).b.filter((k) => k >= 0).length; await p.getByLabel(`Spalte ${p === lead ? 1 : 2}`).tap(); if (i < 6) await x.until('Stein liegt', async () => (await x.s()).b.filter((k) => k >= 0).length > n); } };
    await four(); for (const p of [A, B]) await p.getByRole('button', { name: 'Nächster Satz' }).tap(); await x.until('zweiter Satz', async () => (await x.raw()).n === 1);
    assert.notEqual(await x.turn(), first, 'Im zweiten Satz beginnt der andere');
    await wait(300); await x.game(await x.turn(), { c: 6 }); await four();
    await first.getByRole('heading', { name: 'Du gewinnst!' }).waitFor();
    await (first === A ? B : A).getByRole('heading', { name: /gewinnt!/ }).waitFor();
    assert.equal((await x.room()).score[first === A ? 0 : 1], 1);
    await A.getByRole('button', { name: 'Revanche' }).tap();
    await B.getByText('Revanche annehmen').tap();
    await x.until('neue Partie', async () => (await x.room()).phase === 'game');
    assert.equal((await x.raw()).n, 0);
    assert.ok(await A.evaluate(() => JSON.parse(localStorage.getItem('wirzwei:stats')).games.connect), 'Siegesserie gespeichert');
    await A.getByLabel('Reaktion oder Nachricht senden').tap(); await A.getByText('🔥').tap(); await B.locator('.fly').waitFor();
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
    await x.join(C, 'Max'); await C.getByRole('heading', { name: 'Raum ist voll' }).waitFor();
    assert.equal((await x.room()).players[1].name, 'Lea');
    // Zweiter Tab desselben Geräts übernimmt
    const B2 = await B.context().newPage(); await B2.goto(`${x.url}#${x.code}`); await B2.waitForSelector('.lobby');
    await B.getByRole('heading', { name: 'Woanders geöffnet' }).waitFor();
    // Gast verlässt den Raum, ein anderes Gerät übernimmt den Platz
    await B2.getByLabel('Raum verlassen').tap(); await B2.locator('.sheet').getByRole('button', { name: 'Raum verlassen' }).tap();
    await A.getByText('Lea hat den Raum verlassen').waitFor();
    await C.getByText('Nochmal versuchen').tap(); await C.waitForSelector('.lobby');
    await A.getByText('Max ist da!').waitFor();
    // Falscher Code
    const D = await x.page('Pixel 5'); await D.goto(x.url); await D.getByText('Zu zweit spielen').tap(); await D.getByLabel('Dein Name').fill('<b>x</b>'); await D.getByLabel('Raum-Code').fill('zzzzzz'); await D.getByRole('button', { name: 'Beitreten' }).tap();
    await D.getByRole('heading', { name: 'Raum noch nicht gefunden' }).waitFor();
    return x;
  },
  async 'App-Wechsel pausiert die Uhr'() {
    const x = await pair(), { A, B } = x;
    await x.start('quiz', { size: 'short' }); await A.locator('.joker').first().waitFor(); await B.locator('.joker').first().waitFor();
    await A.getByText('50:50').tap(); await x.until('Joker', async () => (await A.locator('.opt.gone').count()) === 2);
    const hide = (v) => B.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await hide(true); await A.getByText('Lea ist kurz weg').waitFor();
    const left = await A.evaluate(() => window.__session.room.view(0).game.left); await wait(4000);
    assert.ok(Math.abs(await A.evaluate(() => window.__session.room.view(0).game.left) - left) < 500);
    await hide(false); await x.until('läuft weiter', async () => !(await x.room()).paused);
    for (const end = Date.now() + 90000; (await x.room()).phase === 'game' && Date.now() < end;) { // Beide spielen die ganze Show durch
      const q = await x.s(), k = q.plan[q.i].k;
      for (const p of [A, B]) {
        const go = (l) => l.tap({ timeout: 600 }).catch(() => {});
        if (q.phase === 'show') await go(p.getByRole('button', { name: 'Weiter' })); else if (q.phase === 'play') { if (k === 'blitz') { for (let i = 0; i < 15; i++) await go(p.locator('.bz .yes')); } else if (k === 'est') await go(p.getByRole('button', { name: 'Einloggen' })); else if (k !== 'cat' || p === (q.by ? B : A)) await go(p.locator('.opt:not(:disabled)').first()); }
      }
      await wait(150);
    }
    assert.equal((await x.room()).phase, 'result'); return x;
  },
  async 'Zeichnen kommt vollständig an, auch nach Neuladen'() {
    const x = await pair(), { A, B } = x;
    await x.start('draw');
    const s = await x.s(), D = s.drawer ? B : A, R = s.drawer ? A : B;
    await D.getByLabel('Eigenes Wort').fill('Roter Drache'); await D.getByRole('button', { name: 'Nehmen' }).tap(); await D.locator('.paper.mine').waitFor();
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
    await R.getByText(/Erraten! \+/).waitFor();
    return x;
  },
  async 'Schiffe, Memory und Käsekästchen per Fingertipp'() {
    const x = await pair(), { A, B } = x;
    await x.start('ships', { mode: 'arsenal' });
    await A.getByText('Neu mischen').tap(); await A.getByRole('button', { name: 'Bereit zum Gefecht' }).tap(); await B.getByRole('button', { name: 'Bereit zum Gefecht' }).tap();
    await A.waitForSelector('.enemy'); await B.waitForSelector('.enemy'); await wait(300);
    await (await x.turn()).getByLabel('Radar, 1').tap(); await (await x.turn()).locator('.wet').nth(55).tap(); await x.until('Radar', async () => (await x.s()).scans.flat().length === 1); await wait(900);
    for (let i = 0; i < 6; i++) { const p = await x.turn(), n = (await x.s()).n, k = i * 11; await p.locator('.wet').nth(k).tap(); await x.until('Schuss', async () => (await x.s()).n > n); await wait(1500); }
    await x.start('memory');
    { const p = await x.turn(), s = await x.s(), j = s.deck.indexOf(s.deck[0], 1); await p.getByLabel('Karte 1', { exact: true }).tap(); await x.until('offen', async () => (await x.s()).open.length === 1); await p.getByLabel(`Karte ${j + 1}`, { exact: true }).tap(); await x.until('Paar', async () => (await x.s()).own[0] >= 0); }
    await x.start('boxes');
    { const p = await x.turn(), b = await p.locator('svg.paperpad').boundingBox(); await p.mouse.move(b.x + b.width * 0.12, b.y + b.height * 0.076); await p.mouse.down(); await p.mouse.up(); await x.until('Linie', async () => (await x.s()).h[0] >= 0); }
    return x;
  },
  async 'Reaktions-Duell: alle Aufgaben lösbar'() {
    const x = await pair(), { A, B } = x;
    await x.start('reaction', { rounds: 14 });
    for (const p of [A, B]) await p.evaluate(() => { window.__lit = []; new MutationObserver((l) => { for (const m of l) if (m.target.classList.contains('pad') && m.target.classList.contains('lit') && !m.oldValue.includes('lit')) window.__lit.push([...m.target.parentNode.children].indexOf(m.target)); }).observe(document.body, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['class'] }); });
    const solve = async (p, k) => {
      if (k === 'ampel') { await p.getByText('JETZT!').waitFor(); await p.locator('.lamp').tap(); }
      if (k === 'ziele') for (let n = 0; n < 10; n++) { await p.getByText(`${n}/10`).waitFor(); await p.locator('.target').tap(); }
      if (k === 'folge') for (let n = 1; n <= 12; n++) await p.locator('.nums button', { hasText: new RegExp(`^${n}$`) }).tap();
      if (k === 'farbe') for (let n = 1; n <= 6; n++) { await p.getByText(`${n}/6`).waitFor(); await p.getByRole('button', { name: 'Passt', exact: true }).tap(); }
      if (k === 'zaehlen') { const n = await p.locator('.dots-field i').count(); await p.locator('.four .btn', { hasText: new RegExp(`^${n}$`) }).tap(); }
      if (k === 'stopp') { await wait(400); await p.locator('.lamp').tap(); }
      if (k === 'merken') for (let len = 3; len <= 7; len++) { // Lichter mitlesen und nachtippen
        await p.getByText(`${len} Lichter`).waitFor(); await p.getByText('Jetzt du!').waitFor();
        for (const q of (await p.evaluate(() => window.__lit)).slice(-len)) { await p.locator('.pad').nth(q).tap(); await wait(260); }
      }
      if (k === 'anders') for (let n = 1; n <= 5; n++) { await p.getByText(`${n}/5`).waitFor(); await p.locator('.odd').tap(); }
      if (k === 'tippen') for (let n = 0; n < 30; n++) await p.locator('.lamp').tap();
      if (k === 'pfeile' || k === 'groesser') for (let n = 1; n <= 8; n++) { await p.getByText(`${n}/8`).waitFor(); await p.locator('[data-ok="1"]').tap(); }
      if (k === 'halten') { const b = await p.locator('.lamp').boundingBox(); await p.mouse.move(b.x + 50, b.y + 50); await p.mouse.down(); await wait(900); await p.mouse.up(); }
      if (k === 'maulwurf') for (let n = 0; n < 12; n++) { await p.getByText(`${n}/12`).waitFor(); await p.locator('.hole.up:not(.bad)').tap({ force: true }); }
      if (k === 'rechnen') for (let n = 1; n <= 5; n++) { await p.getByText(`${n}/5`).waitFor(); const [a, op, b] = (await p.locator('.stroop').textContent()).split(' '); const r = op === '·' ? a * b : op === '+' ? +a + +b : a - b; await p.locator('.four .btn', { hasText: new RegExp(`^${r}$`) }).tap(); }
    };
    for (let i = 0; i < 14; i++) {
      const k = (await x.s()).list[i].k;
      for (const p of [A, B]) await p.getByRole('button', { name: 'Bereit' }).tap();
      await A.locator('.arena > :not(.big321)').first().waitFor(); await B.locator('.arena > :not(.big321)').first().waitFor();
      await Promise.all([solve(A, k), solve(B, k)]);
      await x.until(`${k} gelöst`, async () => (await x.s()).phase === 'show');
      const r = (await x.s()).res; assert.ok(r.every((q) => !q.fail), k);
      for (const p of [A, B]) await p.getByRole('button', { name: 'Weiter' }).tap();
      if (i < 13) await x.until('nächste Aufgabe', async () => (await x.s()).i === i + 1);
    }
    await A.getByText('14 Aufgaben gespielt').waitFor();
    return x;
  },
  async 'Würfeln, Wortduell, Karten und Kennst du mich per Fingertipp'() {
    const x = await pair(), { A, B } = x;
    await x.start('dice');
    { const p = await x.turn(), me = p === A ? 0 : 1; await p.getByRole('button', { name: 'Würfeln' }).tap(); await wait(600); await p.locator('.die').nth(2).tap(); await x.until('behalten', async () => (await x.s()).keep[2]); const d = (await x.s()).d[2]; await p.getByRole('button', { name: /Nochmal/ }).tap(); await x.until('zweiter Wurf', async () => (await x.s()).rolls === 1); assert.equal((await x.s()).d[2], d); await p.locator('.srow', { hasText: 'Chance' }).tap(); await p.getByRole('button', { name: /eintragen/ }).tap(); await x.until('eingetragen', async () => (await x.s()).cards[me][12] !== null); }
    await x.start('word');
    { const w = (await x.s()).words[0]; for (const c of w) await B.locator('.keys button', { hasText: new RegExp(`^${c}$`) }).tap(); await B.getByLabel('Wort prüfen').tap(); await x.until('gelöst', async () => (await x.s()).g[1].length === 1); for (const c of w === 'KATZE' ? 'LAMPE' : 'KATZE') await A.locator('.keys button', { hasText: new RegExp(`^${c}$`) }).tap(); await A.getByLabel('Wort prüfen').tap(); await x.until('noch offen', async () => (await x.s()).g[0].length === 1 && (await x.s()).phase === 'play'); }
    await x.start('cards');
    for (let i = 0; i < 12 && (await x.room()).phase === 'game'; i++) {
      const p = await x.turn(), n = (await x.s()).n, ok = p.locator('.hand .ok');
      await wait(200);
      if (await ok.count()) { const k = ok.first(); await k.tap({ position: { x: 10, y: 40 } }); await wait(100); if (await p.locator('.colors').count()) await p.locator('.colors button').first().tap(); } else await p.getByLabel('Karte ziehen').tap();
      await x.until('Karte', async () => (await x.room()).phase !== 'game' || (await x.s()).n > n);
    }
    await x.start('know', { mix: 'w', rounds: 8 });
    await A.locator('.opt').nth(1).tap(); await B.locator('.opt').nth(2).tap(); await A.getByText('Was hat Lea geantwortet?').waitFor(); await B.getByText('Was hat Tom geantwortet?').waitFor(); await A.locator('.opt').nth(2).tap(); await B.locator('.opt').nth(0).tap();
    await A.getByText('Du hast Lea richtig eingeschätzt! +2').waitFor(); await A.getByText(/^Lea dachte:/).waitFor();
    await x.start('know', { mix: 's', rounds: 8 });
    for (const [p, k] of [[A, 3], [B, 8]]) await p.getByLabel(`${k} von 10`).tap(); await A.getByText('Was hat Lea geantwortet?').waitFor(); await B.getByText('Was hat Tom geantwortet?').waitFor(); await A.getByLabel('9 von 10').tap(); await B.getByLabel('3 von 10').tap(); await A.getByText(/knapp! \+1/).waitFor(); await B.getByText('Du hast Tom richtig eingeschätzt! +2').waitFor();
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
    assert.deepEqual((await x.s()).pts, [5 + 20 + 0 + 20 + 20 + 5, 5]);
    return x;
  },
};

// Übungsmodus: jedes Spiel startet, und der Bot tut von allein etwas.
PARTS['Billard, Minigolf, Panzer, Schach, Reversi und Wortjagd per Finger'] = async () => {
  const x = await pair(), { A, B } = x;
  await x.start('pool');
  { const p = await x.turn(), n = (await x.s()).n; await x.draw(p, '.pool, .fitbox canvas', [[0.5, 0.6], [0.5, 0.3]]); await x.draw(p, '.power', [[0.5, 0.05], [0.5, 0.75]]); await x.until('Stoß', async () => (await x.s()).n > n); await wait(600); for (const q of [A, B]) await q.waitForSelector('canvas'); }
  await x.start('golf', { holes: 4 });
  for (const p of [A, B]) await x.draw(p, '.fitbox canvas', [[0.5, 0.5], [0.5, 0.7]]);
  await x.until('beide geschlagen', async () => (await x.s()).hits.every((h) => h === 1));
  await x.start('tanks');
  { const p = await x.turn(), n = (await x.s()).n; await p.getByLabel('Nach rechts fahren').tap(); await p.getByRole('button', { name: 'Feuer!' }).tap(); await x.until('Schuss', async () => (await x.s()).n > n && (await x.s()).shots.some(Boolean)); }
  await x.start('chess');
  { const w = await x.turn(), b = w === A ? B : A; const go = async (p, f, t) => { await p.locator(`.csq[aria-label^="${f}"]`).tap(); await p.locator(`.csq[aria-label^="${t}"]`).tap(); await wait(500); };
    await go(w, 'f2', 'f3'); await go(b, 'e7', 'e5'); await go(w, 'g2', 'g4'); await go(b, 'd8', 'h4'); // Narrenmatt
    await b.getByRole('heading', { name: 'Du gewinnst!' }).waitFor(); }
  await x.start('reversi');
  { const p = await x.turn(), n = (await x.s()).n; await p.locator('.rcell.can').first().tap(); await x.until('Stein', async () => (await x.s()).n > n); }
  await x.start('hunt');
  { const s = await x.s(), { g, size } = s, word = s.all.find((w) => w.length === 4);
    const near = (a, b) => a !== b && Math.abs(a % size - b % size) < 2 && Math.abs(Math.floor(a / size) - Math.floor(b / size)) < 2, way = (path) => { if (path.length === word.length) return path; for (let i = 0; i < size * size; i++) if (g[i] === word[path.length] && !path.includes(i) && (!path.length || near(path.at(-1), i))) { const q = way([...path, i]); if (q) return q; } return null; };
    const pts = []; for (const i of way([])) { const t = await A.locator('.htile').nth(i).boundingBox(), h = await A.locator('.hboard').boundingBox(); pts.push([(t.x + t.width / 2 - h.x) / h.width, (t.y + t.height / 2 - h.y) / h.height]); }
    await x.draw(A, '.hboard', pts, 8); await A.locator('.hlist').getByText(word, { exact: true }).waitFor(); }
  return x;
};
for (const half of [0, 1]) PARTS[`Allein gegen Robo: alle Spiele starten, der Bot zieht (${half + 1}/2)`] = async () => {
  const errors = [], p = await (await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(12000);
  p.on('pageerror', (e) => errors.push(e.stack)); let sockets = 0; p.on('websocket', () => sockets++);
  await p.goto(`http://localhost:${PORT}/`); await p.getByText('Allein gegen Robo').tap();
  const names = await p.locator('.gcard h3').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label'))); assert.equal(names.length, Object.keys(GAMES).length);
  await p.evaluate(() => { const r = window.__session.room, f = r.act.bind(r); r.act = (q, a, t) => { const ok = f(q, a, t); if (q === 1 && ok && a.t === 'game') window.__bot++; return ok; }; });
  await p.evaluate(() => { window.__session.level = 2; });
  for (const n of names.filter((_, i) => i % 2 === half)) {
    // Erster Zufallswert bestimmt, wer beginnt: hier immer der Bot.
    await p.evaluate(() => { let k = 0; window.__bot = 0; window.__session.room.rng = () => (k++ ? Math.random() : 0.9); });
    await p.locator('.gcard', { has: p.getByRole('heading', { name: n, exact: true }) }).tap(); await p.getByRole('button', { name: 'Spielen', exact: true }).tap();
    await p.waitForSelector('.game'); await p.waitForFunction(() => window.__bot > 0, null, { timeout: 40000 }).catch(() => assert.fail(`${n}: Robo zieht nicht`)); // Beim Emoji-Rätsel überlegt er bis zu 34 Sekunden
    if (n === 'Zeichnen & Raten') { await p.locator('.guess').waitFor(); await p.waitForFunction(() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, 900, 900).data; let k = 0; for (let i = 2; i < d.length; i += 4) if (d[i] < 200) k++; return k > 1500; }); }
    await p.getByLabel('Spiel beenden').tap(); await p.getByRole('button', { name: 'Zur Lobby' }).tap(); await p.waitForSelector('.lobby');
  }
  // Chat im Übungsmodus: eigene Nachricht und eine Antwort sind zu sehen
  await p.getByLabel('Reaktion oder Nachricht senden').tap(); await p.locator('.write input').fill('Hallo Robo'); await p.getByLabel('Senden', { exact: true }).tap();
  await p.locator('.say.own', { hasText: 'Hallo Robo' }).waitFor(); await p.locator('.say:not(.own)', { hasText: 'Robo' }).waitFor(); assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('Hallo Robo'), 'Nachricht wird nicht gespeichert');
  // Eine Partie bis zur Revanche
  await p.evaluate(() => { const s = window.__session; s.act({ t: 'propose', g: 'connect', o: { wins: 1 } }); }); await p.waitForSelector('.game');
  for (let i = 0; i < 25; i++) { const g = await p.evaluate(() => { const d = window.__session.room.d; return { ph: d.phase, t: d.game.s.r.turn, c: d.game.s.r.b.findIndex((x) => x < 0) }; }); if (g.ph !== 'game') break; if (g.t === 0) await p.getByLabel(`Spalte ${g.c + 1}`).tap(); await wait(400); if (g.t === 1) await p.waitForFunction(() => { const d = window.__session.room.d; return d.phase !== 'game' || d.game.s.r.turn === 0; }); }
  await p.getByRole('button', { name: 'Revanche' }).tap(); await p.waitForFunction(() => window.__session.room.d.phase === 'game');
  assert.equal(sockets, 0, 'Übungsmodus bleibt offline');
  assert.equal(await p.evaluate(() => localStorage.getItem('wirzwei:last')), null);
  return { errors };
};

// Echtes Wischen mit dem Finger: Lobby und jede Spielseite müssen bis ganz unten erreichbar sein.
PARTS['Wischen: Lobby und Spielseiten scrollen bis zum Ende'] = async () => {
  const errors = [], c = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), p = await c.newPage(), cdp = await c.newCDPSession(p); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(e.stack));
  const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: 180, y }] });
  const down = async (sel, n) => { for (let i = 0; i < n; i++) { await touch('touchStart', 540); for (let y = 500; y >= 200; y -= 60) { await touch('touchMove', y); await wait(16); } await touch('touchEnd'); await wait(350); } await wait(600); const [top, max] = await p.locator(sel).evaluate((e) => [e.scrollTop, e.scrollHeight - e.clientHeight]); assert.ok(max < 5 || top > max - 5, `${sel}: ${top} von ${max}`); };
  await p.goto(`http://localhost:${PORT}/`); await p.getByText('Allein gegen Robo').tap(); await p.waitForSelector('.lobby');
  await down('.lobby .wall', 14);
  const box = await p.locator('.gcard').last().boundingBox(); assert.ok(box.y + box.height <= 664, 'letzte Karte ganz sichtbar');
  for (let i = 0; i < Object.keys(GAMES).length; i += 4) { await p.locator('.gcard').nth(i).tap(); await p.waitForSelector('.hub'); await down('.hubscroll', 5); await p.locator('.hub .round').first().evaluate((e) => e.click()); await p.waitForSelector('.lobby'); }
  return { errors };
};

PARTS['Chat und Wortbombe'] = async () => {
  const x = await pair(), { A, B } = x, TALK = 'Reaktion oder Nachricht senden';
  const chat = async (p, t) => { await p.getByLabel(TALK).tap(); await p.getByLabel('Nachricht', { exact: true }).fill(t); await p.getByLabel('Senden', { exact: true }).tap(); };
  await chat(A, 'Los, Wortbombe? <b>jetzt</b>'); await B.locator('.say', { hasText: 'Los, Wortbombe? <b>jetzt</b>' }).waitFor(); assert.equal(await B.locator('.say span b').count(), 0);
  await B.locator('.say').waitFor({ state: 'detached' });
  for (const p of [A, B]) assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('jetzt'), 'Chat wird nicht gespeichert');
  await B.getByLabel('Einstellungen').tap(); await B.getByRole('switch', { name: /Chat/ }).tap(); await B.getByRole('button', { name: 'Fertig' }).tap();
  await chat(A, 'Hallo?'); await A.getByText('Lea hat den Chat ausgeschaltet.').waitFor(); assert.equal(await B.locator('.say').count(), 0);
  await B.getByLabel(TALK).tap(); assert.equal(await B.getByLabel('Nachricht', { exact: true }).count(), 0); await B.getByLabel(TALK).tap();
  await x.start('bomb'); await x.until('Start', async () => (await x.s()).phase === 'play');
  for (let i = 0; i < 4; i++) {
    const s = await x.s(), p = s.turn ? B : A, w = common(s.pre, s.used).filter((k) => !problem(s, k) && /^[a-zäöü]+$/.test(k))[i];
    for (const c of w.slice(s.pre.length).toUpperCase()) await p.locator('.bkeys button', { hasText: new RegExp(`^${c}$`) }).tap();
    await p.getByLabel('Wort abschicken').tap(); await x.until('Wort zählt', async () => (await x.s()).used.length === i + 1);
  }
  const s = await x.s(); await x.until('Explosion', async () => (await x.s()).hearts[s.turn] === 2, 20000);
  return x;
};

PARTS['Neue Spiele: Becher, Dart, Dame, Mühle, Kalaha, Rätsel per Finger'] = async () => {
  const x = await pair(), { A, B } = x, of = (s) => (s.turn ? B : A);
  await x.start('cups', { wins: 1 });
  for (let n = 1; n <= 3; n++) { // Wischen vom Ball: genau so weit, dass der vorderste Becher getroffen wird
    const p = of(await x.s()); await x.until('Werfer bereit', () => p.getByText('Wisch vom Ball').count()); const b = await p.locator('#app canvas').boundingBox(), c = (await x.s()).cups[1 - (await x.s()).turn].filter(Boolean).sort((q, r) => q[1] - r[1])[0], k = b.width / 100, X = b.x + 50 * k, Y = b.y + 117 * k;
    await p.mouse.move(X, Y); await p.mouse.down(); await p.mouse.move(X + c[0] / 1.15 * k / 2, Y - c[1] / 3.1 * k); await p.mouse.move(X + c[0] / 1.15 * k, Y - c[1] / 1.55 * k); await p.mouse.up();
    await x.until('Wurf', async () => (await x.s()).n === n); assert.ok((await x.s()).last.hit >= 0, 'Wurf trifft, wohin gewischt wurde'); await wait(1700);
  }
  await x.start('darts', { wins: 1, from: 170 });
  for (let n = 1; n <= 4; n++) { const p = of(await x.s()); await wait(n === 4 ? 1700 : 400); const b = await p.locator('#app canvas').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 46 / 430 * b.height); await p.mouse.down(); await wait(900); await p.mouse.up(); await x.until('Pfeil', async () => (await x.s()).n === n); const l = (await x.s()).last; assert.ok(Math.hypot(l.x, l.y) < 40, `Pfeil landet am Fadenkreuz: ${l.x}/${l.y}`); }
  await x.start('checkers', { wins: 1 });
  for (let i = 0; i < 10; i++) { const s = await x.s(), p = of(s), m = await p.evaluate(() => { const v = window.__session.room?.view(0).game.v; return v?.can[0]; }) || await A.evaluate(() => window.__session.room.view(0).game.v.can[0]), sq = (k) => p.getByLabel('ABCDEFGH'[k & 7] + (8 - (k >> 3)), { exact: true }); if (s.must !== m.a) await sq(m.a).tap(); await sq(m.b).tap(); await x.until('Zug', async () => (await x.s()).n === s.n + 1); await wait(350); }
  await x.start('mill', { wins: 1 });
  for (const [k, want] of [[0, 0], [9, 0], [1, 0], [10, 0], [2, 1]]) { const s = await x.s(); await of(s).getByLabel(`Punkt ${k + 1}`, { exact: true }).tap(); await x.until('Stein', async () => (await x.s()).n === s.n + 1); assert.equal((await x.s()).take, !!want); }
  { const s = await x.s(); await of(s).getByText('Nimm einen Stein weg').waitFor(); await of(s).getByLabel('Punkt 10', { exact: true }).tap(); await x.until('geraubt', async () => (await x.s()).got[s.turn] === 1); }
  await x.start('mancala', { wins: 1 });
  { const s = await x.s(), p = of(s), at = s.turn ? 9 : 2; await p.getByLabel(`Mulde ${at}`, { exact: true }).tap(); await x.until('Extrazug', async () => (await x.s()).last?.again); await wait(1900); await p.getByLabel(`Mulde ${at + 1}`, { exact: true }).tap(); await x.until('zweiter Zug', async () => (await x.s()).n === 2); await wait(2000); for (const q of [A, B]) assert.equal(await q.locator('.kstore b').allTextContents().then((l) => l.map(Number).reduce((a, b) => a + b)), 2); }
  await x.start('hangman', { mode: 'own', rounds: 2 });
  const type = async (p, w) => { for (const c of w) await p.getByLabel('Tastatur').getByRole('button', { name: c, exact: true }).tap(); };
  await type(A, 'KUH'); await A.getByRole('button', { name: 'Fertig' }).tap(); await type(B, 'EIS'); await B.getByRole('button', { name: 'Fertig' }).tap(); await x.until('raten', async () => (await x.s()).phase === 'play');
  const hit = (p, c) => p.locator('.hkeys button', { hasText: new RegExp(`^${c}$`) }).tap();
  for (const c of 'KUH') { await hit(B, c); await x.until(c, async () => (await x.s()).got[1].includes(c)); } for (const c of 'XQEIS') { await hit(A, c); await x.until(c, async () => (await x.s()).got[0].includes(c)); }
  await x.until('gelöst', async () => (await x.s()).phase === 'show'); assert.deepEqual((await x.s()).pts, [84, 120]);
  await x.start('emoji', { rounds: 6 });
  { const q = PUZZLES[(await x.s()).q]; await B.getByLabel('Deine Lösung').tap(); await type(B, 'QQ'); await B.getByRole('button', { name: 'Raten' }).tap(); await B.locator('.etries .no').waitFor(); await B.locator('.guess input').evaluate((e, v) => { e.value = v; }, q.a); await B.getByRole('button', { name: 'Raten' }).tap(); await A.getByText('Lea hat es', { exact: false }).first().waitFor(); await A.getByRole('button', { name: 'Passe' }).tap(); await x.until('Auflösung', async () => (await x.s()).phase === 'show'); assert.ok((await x.s()).pts[1] > 100); }
  return x;
};

// Die Tastatur des Handys verkleinert den sichtbaren Bereich. Auf der Seite darf sich dabei nichts bewegen.
PARTS['Tastatur: Beim Tippen verschiebt sich nichts'] = async () => {
  const x = await pair(), { A, B } = x;
  const still = async (p, sel, field) => {
    const pos = () => p.evaluate((q) => q.map((k) => { const b = document.querySelector(k).getBoundingClientRect(); return [k, Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)].join(); }).join(' '), sel), size = p.viewportSize();
    await p.waitForTimeout(500); const before = await pos(); await p.locator(field).first().tap(); await p.setViewportSize({ width: size.width, height: Math.round(size.height * 0.52) }); await p.waitForTimeout(250);
    assert.equal(await pos(), before, field); const b = await p.locator(field).first().boundingBox(), soft = await p.locator(field).first().getAttribute('inputmode') === 'none'; assert.ok(soft || b.y + b.height <= size.height * 0.52, `${field} bleibt sichtbar`);
    await p.evaluate(() => document.activeElement.blur()); await p.setViewportSize(size); await p.waitForTimeout(900); assert.equal(await pos(), before, `${field} danach`);
  };
  await A.getByLabel('Reaktion oder Nachricht senden').tap(); await still(A, ['.lobby', '.versus', '.emojis', '.gcard'], '.write input'); await A.getByLabel('Reaktion oder Nachricht senden').tap();
  await x.start('slf'); await still(A, ['.game', '.bar', '.letter', '.slf', '.soft'], '.slfrow input');
  assert.equal(await A.locator('.slfrow input').first().getAttribute('inputmode'), 'none');
  { const L = (await x.s()).letters[0], n = (await x.s()).cats.length; // komplett über die Tastatur auf der Seite
    const key = (k) => A.getByLabel('Tastatur').getByRole('button', { name: k, exact: true }).tap();
    for (let i = 0; i < n; i++) { await key(L); await key('E'); await key('Weiter'); }
    assert.deepEqual(await A.locator('.slfrow input').evaluateAll((l) => l.map((e) => e.value)), Array(n).fill(`${L}e`)); await A.getByRole('button', { name: 'Stopp!' }).tap(); await x.until('Stopp', async () => (await x.s()).phase !== 'write'); }
  await x.start('draw'); const D = (await x.s()).drawer ? B : A, R = D === A ? B : A; await still(D, ['.game', '.bar', '.under', '.soft'], '.guess input'); await D.locator('.stack .btn').first().tap(); await R.waitForSelector('.guess input'); await still(R, ['.game', '.bar', '.paper', '.soft'], '.guess input');
  const p = await x.page('Galaxy S9+'); await p.goto(x.url); await p.getByText('Zu zweit spielen').tap(); await still(p, ['.door', '.ask', '.ways'], '[aria-label="Dein Name"]'); await still(p, ['.door', '.ask', '.ways'], '.codefield');
  return x;
};

const only = process.argv[2];
const results = await Promise.all(Object.entries(PARTS).filter(([n]) => !only || n.includes(only)).map(async ([name, run]) => {
  const t = Date.now();
  try { const x = await Promise.race([run(), wait(150000).then(() => { throw new Error('Teil dauert zu lange'); })]); assert.deepEqual(x.errors, [], 'Fehler in der Browserkonsole'); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); return true; } catch (e) { console.log(`FAIL ${name}\n     ${e.message.split('\n').slice(0, 6).join('\n     ')}\n${e.stack.split('\n').find((l) => l.includes('e2e.js')) || ''}`); return false; }
}));
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
