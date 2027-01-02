// Zwei simulierte Handys spielen im echten Browser gegeneinander, über lokale Vermittler.
// Braucht Playwright mit Chromium. Aufruf: npm run e2e
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { web, broker } from './server.js';
import { GAMES } from '../js/games/rules.js';
import { PUZZLES } from '../js/games/emoji/puzzles.js';
import { common } from '../js/games/bomb/words.js';
import { problem } from '../js/games/bomb/rules.js';
import { load as loadWords } from '../js/games/bomb/words.js';
import { lanes } from '../js/games/piano/rules.js';
import { Well, empty, pack, unpack, SHAPES, fall } from '../js/games/klotz/engine.js';
import { auto } from './klotz.js';
import { can } from '../js/games/nine/rules.js';
import { botMove } from '../js/games/bots.js';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = +(process.env.PORT || 8300), EXTRA = process.env.BROKER; // z. B. BROKER=ws://localhost:9001 für einen anderen Broker
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await web(PORT); await loadWords();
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

// Beide Handys spielen ein laufendes Quiz zu Ende, nur mit Fingertipps auf das, was dasteht.
async function quizTaps(x) {
  const seen = new Set(), ms = { timeout: 700 }, go = (l) => l.tap(ms).catch(() => {}), b = (p, name) => p.getByRole('button', { name });
  const one = async (p, me, q) => {
    const k = q.plan[q.i].k; if (q.phase === 'play') seen.add(k);
    if (q.phase === 'show') return go(b(p, 'Weiter')); if (q.phase === 'intro') return go(b(p, 'Los')); if (q.a[me] !== null && q.mode !== 'team') return wait(60);
    if (k === 'load' || k === 'topics') { for (let i = 0; i < 4 && await p.locator('.foot .btn:disabled').count(); i++) await go(p.locator('.qtile:not(.on)').nth(me)); return go(b(p, 'Fertig')); }
    if (['cat', 'next', 'wall', 'bomb'].includes(k)) { if (q.by !== me) return wait(60); return go(p.locator({ cat: '.catopt', next: '.qround', wall: '.qwall button.open', bomb: '.qgrid .opt:not(:disabled)' }[k]).first()); }
    if (k === 'fib') { await go(b(p, 'Idee?')); return go(b(p, 'OK')); }
    if (k === 'blitz' || k === 'dis') { for (let i = 0; i < 20 && await p.locator('.two.bz .btn').count(); i++) await go(p.locator('.two.bz .btn').last()); return; }
    if (k === 'more') { for (let i = 0; i < 18 && await p.locator('.qpair .pa1').count(); i++) await go(p.locator('.qpair .pa1')); return; }
    if (k === 'sort') { for (let i = 0; i < 4; i++) await go(p.locator('.srt:not(.picked):not(:disabled)').first()); return go(b(p, 'Abgeben')); }
    if (k === 'all') { await go(p.locator('.qcell:not(.picked)').nth(me)); return go(b(p, /abgeben/)); }
    if (k === 'est') return go(b(p, 'Einloggen')); const l = p.locator('.opt:not(:disabled):not(.picked)'); await go(me ? l.last() : l.first()); if (q.plan[q.i].g === 'trust') await go(b(p, 'Ja'));
  };
  for (const end = Date.now() + 150000; (await x.room()).phase === 'game' && Date.now() < end;) { const q = await x.s(); if (q.mode === 'team' && q.phase === 'play' && q.plan[q.i].k === 'mc') { await one(x.A, 0, q); await go(x.B.locator('.opt:has(.who i)').first()); } else await Promise.all([one(x.A, 0, q), one(x.B, 1, q)]); await wait(80); }
  return seen;
}
const PARTS = {
  async 'Gast schlägt vor, Host startet'() {
    const x = await pair(), { A, B } = x, open = async (p, name) => { await p.locator('.gcard', { has: p.getByRole('heading', { name, exact: true }) }).tap(); await p.waitForSelector('.hub'); }, phase = async () => { const d = await x.room(); return `${d.phase} ${d.proposal?.g || d.game?.id || ''}`; };
    const names = (p) => p.locator('.gcard h3').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')).join()); assert.equal(await names(A), await names(B), 'beide sehen dieselben Spiele');
    await open(B, 'Billard'); assert.equal(await B.getByRole('button', { name: 'Starten' }).count(), 0, 'Gast startet nicht'); await B.locator('.hub .seg button', { hasText: '9-Ball' }).tap(); await B.getByRole('button', { name: 'Vorschlagen' }).tap();
    await A.locator('.offer').getByText('Lea schlägt vor').waitFor(); await A.locator('.offer').getByText(/9-Ball/).waitFor(); await B.locator('.offer').getByText('Dein Vorschlag').waitFor(); assert.equal(await phase(), 'lobby pool');
    await B.locator('.wall').evaluate((e) => { e.scrollTop = 900; }); await open(B, 'Schach'); await B.getByRole('button', { name: 'Vorschlagen' }).tap(); await A.locator('.offer').getByText('Schach').waitFor(); // neuer Vorschlag ersetzt den alten
    await B.getByLabel('Vorschlag zurückziehen').tap(); await A.getByText('Lea hat den Vorschlag zurückgezogen.').waitFor(); await A.locator('.ticket').waitFor({ state: 'detached' });
    await open(B, 'Billard'); await B.getByRole('button', { name: 'Vorschlagen' }).tap(); await A.getByLabel('Vorschlag ablehnen').tap(); await B.getByText('Tom möchte lieber etwas anderes.').waitFor();
    await open(B, 'Billard'); await B.getByRole('button', { name: 'Vorschlagen' }).tap(); await A.locator('.offer .what').tap(); await A.getByText('Lea schlägt das vor').waitFor(); assert.equal(await A.locator('.hub .seg .on', { hasText: '9-Ball' }).count(), 1, 'Einstellung des Gasts übernommen');
    await A.reload(); await A.getByLabel('Dein Name').waitFor({ timeout: 1500 }).catch(() => 0); if (await A.locator('.menu').count()) await A.getByText(/Weiter gegen/).tap(); await A.locator('.offer').getByRole('button', { name: 'Starten' }).tap(); // Vorschlag übersteht Neuladen
    await B.waitForSelector('.game'); assert.equal(await phase(), 'game pool'); assert.equal((await x.room()).game.o.mode, 'nine');
    await x.act(A, { t: 'lobby', seq: (await x.room()).seq }); await B.waitForSelector('.lobby'); await open(B, 'Schach'); await B.getByRole('button', { name: 'Vorschlagen' }).tap(); await A.locator('.offer').getByText('Schach').waitFor();
    await open(A, 'Billard'); await A.locator('.hub > .dock .main').tap(); await B.getByText('Tom startet Billard').waitFor(); await B.getByText('Erst lesen').tap(); await A.getByText('Lea liest noch die Regeln').waitFor(); await wait(5600); assert.equal(await phase(), 'lobby pool'); await A.getByText('Abbrechen').tap(); await B.getByText('Tom hat abgebrochen.').waitFor();
    await A.locator('.hub > .dock .main').tap(); await B.getByText('Tom startet Billard').waitFor(); await A.waitForSelector('.game', { timeout: 9000 }); await B.waitForSelector('.game'); // ohne Antwort startet es von selbst
    return x;
  },
  async 'Lobby, Vier gewinnt, Ergebnis, Revanche'() {
    const x = await pair(), { A, B } = x;
    await A.locator('.gcard:has([aria-label="Vier gewinnt"])').tap();
    await A.locator('.hub .seg button', { hasText: 'Bombe' }).tap(); await A.getByRole('button', { name: 'Starten' }).tap();
    await B.locator('.sheet').getByText(/Bombe/).first().waitFor();
    await B.getByText('Lieber nicht').tap();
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
    await A.getByLabel('Chat öffnen').tap(); await A.locator('.faces').getByText('🔥').tap(); await B.locator('.fly').waitFor(); assert.equal(await A.locator('.chatbox').isVisible(), false);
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
    await line(await x.turn()); await x.until('zweiter Strich', async () => (await x.s()).h.filter((k) => k >= 0).length === 2);
    if (!EXTRA) { // Ein Vermittler fällt aus: niemand merkt es
      await x.brokers[0].stop(); await wait(300);
      await line(await x.turn()); assert.equal((await x.s()).h.filter((k) => k >= 0).length, 3);
      await x.brokers[1].stop(); // Beide weg
      await B.getByText('Du bist gerade offline').waitFor({ timeout: 20000 });
      // Zug in der Funkstille geht nicht verloren
      const s = await x.s(); const guest = s.turn === 1;
      if (guest) await x.act(B, { t: 'game', seq: (await x.room()).seq, a: { d: 'h', i: s.h.indexOf(-1) } });
      await broker(x.ports[1]);
      await B.locator('.holdon').waitFor({ state: 'detached', timeout: 25000 }); await A.locator('.holdon').waitFor({ state: 'detached', timeout: 25000 });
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
    await A.getByText('Lea ist gerade nicht im Raum').waitFor();
    await C.getByText('Nochmal versuchen').tap(); await C.waitForSelector('.lobby');
    await A.getByText('Max ist da!').waitFor();
    // Falscher Code
    const D = await x.page('Pixel 5'); await D.goto(x.url); await D.getByText('Zu zweit spielen').tap(); await D.getByLabel('Dein Name').fill('<b>x</b>'); await D.getByLabel('Raum-Code').fill('zzzzzz'); await D.getByRole('button', { name: 'Beitreten' }).tap();
    await D.getByRole('heading', { name: 'Raum noch nicht gefunden' }).waitFor();
    return x;
  },
  async 'App-Wechsel pausiert die Uhr'() {
    const x = await pair(), { A, B } = x;
    await x.start('quiz', { size: 'short' });
    for (const p of [A, B]) { for (const n of ['50:50', 'Spicken', 'Risiko']) await p.locator('.qtile', { hasText: n }).tap(); await p.getByRole('button', { name: 'Fertig' }).tap(); }
    await A.locator('.joker').first().waitFor(); await B.locator('.joker').first().waitFor();
    await A.locator('.joker', { hasText: '50:50' }).tap(); await x.until('Joker', async () => (await A.locator('.opt.gone').count()) === 2);
    const hide = (v) => B.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await hide(true); await A.getByText('Lea ist kurz weg').waitFor();
    const left = await A.evaluate(() => window.__session.room.view(0).game.left); await wait(4000);
    assert.ok(Math.abs(await A.evaluate(() => window.__session.room.view(0).game.left) - left) < 500);
    await hide(false); await x.until('läuft weiter', async () => !(await x.room()).paused);
    await quizTaps(x);
    assert.equal((await x.room()).phase, 'result'); return x;
  },
  async 'Quiz: Themenwand und K. o. mit echten Fingertipps'() {
    const x = await pair();
    for (const mode of ['wall', 'ko']) { await x.start('quiz', { mode, size: 'short' }); await quizTaps(x); assert.equal((await x.room()).phase, 'result', mode); await x.A.getByRole('button', { name: 'Zur Lobby' }).tap(); await x.A.waitForSelector('.lobby'); await x.B.waitForSelector('.lobby'); }
    return x;
  },
  async 'Quiz: Zusammen und alle neuen Runden mit echten Fingertipps'() {
    const x = await pair(), { A, B } = x;
    await x.start('quiz', { mode: 'team', size: 'short' }); await quizTaps(x); assert.equal((await x.room()).phase, 'result'); await A.getByRole('button', { name: 'Zur Lobby' }).tap(); await A.waitForSelector('.lobby'); await B.waitForSelector('.lobby');
    await x.start('quiz', { size: 'long' }); await A.evaluate(() => { const s = window.__session.room.d.game.s; s.plan.splice(1, s.plan.length - 3, ...[['fib', { k: 'fib' }], ['fib', { k: 'mc', g: 'fib', l: 1 }], ['bomb', { k: 'bomb' }], ['all', { k: 'all' }], ['dis', { k: 'dis' }], ['trust', { k: 'mc', g: 'trust', l: 1 }], ['est', { k: 'est' }], ['sort', { k: 'sort' }], ['more', { k: 'more' }], ['riddle', { k: 'mc', g: 'riddle', l: 1 }]].map(([t, c], i) => ({ r: i, t, ...c }))); });
    const seen = await quizTaps(x); for (const k of ['fib', 'bomb', 'all', 'dis', 'est', 'sort', 'more', 'bet']) assert.ok(seen.has(k), `${k} kam nicht dran`); assert.equal((await x.room()).phase, 'result'); return x;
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
for (const part of [0, 1, 2, 3]) PARTS[`Allein gegen Robo: alle Spiele starten, der Bot zieht (${part + 1}/4)`] = async () => {
  const errors = [], p = await (await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(12000);
  p.on('pageerror', (e) => errors.push(e.stack)); let sockets = 0; p.on('websocket', () => sockets++);
  await p.goto(`http://localhost:${PORT}/`); await p.getByText('Allein gegen Robo').tap();
  const names = (await p.locator('.gcard h3').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')))).filter((n) => n !== 'Spieleabend'); assert.equal(names.length, Object.keys(GAMES).length);
  await p.evaluate(() => { const r = window.__session.room, f = r.act.bind(r); r.act = (q, a, t) => { const ok = f(q, a, t); if (q === 1 && ok && a.t === 'game') window.__bot++; return ok; }; });
  await p.evaluate(() => { window.__session.level = 2; });
  for (const n of names.filter((_, i) => i % 4 === part)) {
    // Erster Zufallswert bestimmt, wer beginnt: hier immer der Bot.
    await p.evaluate(() => { let k = 0; window.__bot = 0; window.__session.room.rng = () => (k++ ? Math.random() : 0.9); });
    await p.locator('.gcard', { has: p.getByRole('heading', { name: n, exact: true }) }).tap(); await p.getByRole('button', { name: /^(Spielen|Ausprobieren)$/ }).tap();
    await p.waitForSelector('.game');
    // Hier wartet Robo mit Absicht: auf mein Wort, oder er malt und tippt nur sichtbar mit.
    if (n === 'Ein Gedanke') { await p.locator('.stage .field').fill('Sommer'); await p.locator('.guess .btn.main').tap(); }
    if (n === 'Leinwand') await p.waitForFunction(() => { const c = document.querySelector('.paper'), d = c.getContext('2d').getImageData(0, 0, 900, 900).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) < 200 && d[i + 3]) k++; return k > 800; });
    else if (n === 'Fingerspitzen') await p.waitForFunction(() => { const c = document.querySelector('.stage canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 90 && d[i + 2] > 200) k++; return k > 300; });
    else if (!['Redestoff', 'Glücksrad'].includes(n)) await p.waitForFunction(() => window.__bot > 0, null, { timeout: 40000 }).catch(() => assert.fail(`${n}: Robo zieht nicht`)); // Beim Emoji-Rätsel überlegt er bis zu 34 Sekunden
    if (n === 'Zeichnen & Raten') { await p.locator('.guess').waitFor(); await p.waitForFunction(() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, 900, 900).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) < 200 && d[i + 3]) k++; return k > 1500; }); }
    await p.getByLabel('Spiel beenden').tap(); await p.getByRole('button', { name: 'Zur Lobby' }).tap(); await p.waitForSelector('.lobby');
  }
  // Chat im Übungsmodus: eigene Nachricht und eine Antwort sind zu sehen
  await p.getByLabel('Chat öffnen').tap(); await p.locator('.write input').fill('Hallo Robo'); await p.getByLabel('Senden', { exact: true }).tap();
  await p.locator('.msg.own', { hasText: 'Hallo Robo' }).waitFor(); await p.locator('.dotty').waitFor(); await p.getByLabel('Chat schließen').tap(); await p.locator('.bub', { hasText: 'Piep' }).waitFor(); await p.getByLabel('Chat öffnen, eine neue Nachricht').tap(); await p.locator('.msg:not(.own)', { hasText: 'Piep' }).waitFor(); await p.getByLabel('Chat schließen').tap(); assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('Hallo Robo'), 'Nachricht wird nicht gespeichert');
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

// Die neuen Sachen mit echten Fingern auf zwei Handys: Was der eine macht, muss der andere sehen.
const finger = async (p) => { const c = await p.context().newCDPSession(p); return (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); };
const line2 = async (p, sel, f, n = 26) => { const t = await finger(p), b = await p.locator(sel).first().boundingBox(), at = (i) => { const [x, y] = f(i / n); return [b.x + b.width * x, b.y + b.height * y]; }; await t('touchStart', ...at(0)); for (let i = 1; i <= n; i++) { await t('touchMove', ...at(i)); await wait(14); } await t('touchEnd'); };
PARTS['Zusammen: Leinwand und Faltmonster'] = async () => {
  const x = await pair(), { A, B } = x; await x.start('canvas');
  const pix = (p) => p.evaluate(() => { const c = document.querySelector('.paper'), d = c.getContext('2d').getImageData(0, 0, 900, 900).data; let h = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 700) { n++; h = (h * 31 + i + d[i]) | 0; } return n + '/' + h; });
  await B.getByLabel('Farbe 6').tap(); await B.getByLabel('Dick').tap();
  await Promise.all([line2(A, '.paper', (q) => [0.1 + q * 0.8, 0.5 + Math.sin(q * 9) * 0.3]), line2(B, '.paper', (q) => [0.5 + Math.cos(q * 6) * 0.3, 0.5 + Math.sin(q * 6) * 0.3])]); // beide gleichzeitig, übereinander
  await x.until('beide Striche auf beiden Handys gleich', async () => (await pix(A)) === (await pix(B)) && !(await pix(A)).startsWith('0')); const two = await pix(A);
  await A.getByLabel('Rückgängig').tap(); await x.until('nur der eigene Strich verschwindet', async () => (await pix(A)) === (await pix(B)) && (await pix(A)) !== two && !(await pix(A)).startsWith('0'));
  await A.getByLabel('Füllen').tap(); await line2(A, '.paper', () => [0.5, 0.5], 1); await x.until('Füllen', async () => (await pix(A)) === (await pix(B)) && +(await pix(A)).split('/')[0] > 150000); const full = await pix(A);
  await B.reload(); await B.waitForSelector('.paper'); await x.until('nach Neuladen wieder da', async () => (await pix(B)) === full);
  await A.getByRole('button', { name: 'Fertig' }).tap(); await B.getByRole('button', { name: 'Tom ist fertig. Du auch?' }).tap(); for (const p of [A, B]) { await p.getByRole('heading', { name: 'Euer Kunstwerk' }).waitFor(); await p.getByRole('button', { name: 'Bild sichern' }).waitFor(); }
  assert.deepEqual((await x.room()).score, [0, 0]);
  await x.start('monster', { time: 45 });
  for (let i = 0; i < 3; i++) {
    await Promise.all([A, B].map((p, k) => line2(p, '.paper', (q) => [0.3 + q * 0.4, 0.2 + k * 0.1 + q * 0.79]))); if (i === 1) { const d = await A.evaluate(() => { const c = document.querySelector('.mpeek'), d = c.getContext('2d').getImageData(0, 0, 900, 60).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] < 90; return n; }); assert.ok(d > 50, 'Hals schaut heraus'); }
    for (const p of [A, B]) await p.getByRole('button', { name: 'Fertig, umknicken' }).tap(); if (i < 2) await x.until('nächster Teil', async () => (await x.s()).i === i + 1);
  }
  for (const p of [A, B]) { await p.waitForSelector('.mfold'); assert.equal(await p.locator('.mfold canvas').count(), 6); await p.getByRole('button', { name: 'Weiter' }).tap(); } await A.getByRole('heading', { name: 'Darf ich vorstellen?' }).waitFor();
  return x;
};
PARTS['Zusammen: Fingerspitzen und Puzzle'] = async () => {
  const x = await pair(), { A, B } = x; await x.start('touch');
  const [ta, tb] = [await finger(A), await finger(B)], box = [await A.locator('.stage canvas').boundingBox(), await B.locator('.stage canvas').boundingBox()]; let down = false;
  await ta('touchStart', box[0].x + box[0].width / 2, box[0].y + box[0].height * 62 / 130); await wait(2600); assert.equal((await x.s()).i, 0, 'allein geht es nicht weiter'); await ta('touchEnd');
  const t0 = Date.now(); while (Date.now() - t0 < 90000) {
    const q = await A.evaluate(async () => { const s = window.__session.room.d; if (s.phase !== 'game') return null; const { goal } = await import('/js/games/touch/rules.js'), d = s.game.s, t = (d.at - (d.deadline - Date.now())) / 1000, z = +(document.querySelector('.tprog i').style.transform.match(/[\d.]+/)?.[0] || 0); return [0, 1].map((p) => goal(d.i, d.first === p ? 0 : 1, t, z, d.speed)); });
    if (!q) break; await Promise.all([ta, tb].map((t, p) => t(down ? 'touchMove' : 'touchStart', box[p].x + q[p][0] / 100 * box[p].width, box[p].y + q[p][1] / 130 * box[p].height))); down = true; await wait(25);
  }
  for (const p of [A, B]) await p.getByRole('heading', { name: 'Ein Herz und eine Seele' }).waitFor(); await ta('touchEnd'); await tb('touchEnd');
  await x.start('puzzle', { size: 24, pic: 'stadt' }); await wait(500); const at = (p, i) => [(i % 4 + 0.5) / 4, (Math.floor(i / 4) + 0.5) / 6];
  for (let n = 0; n < 30; n++) { // abwechselnd, mal ziehen, mal tippen
    const q = await A.evaluate(() => { const s = window.__session.room.d.game.s; const i = s.at.findIndex((t, k) => t !== k); return i < 0 ? null : [i, s.at.indexOf(i), s.k]; }); if (!q) break; const p = n % 2 ? B : A, [a, b] = [at(p, q[1]), at(p, q[0])];
    if (n % 3) await line2(p, '.stage canvas', (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], 8); else { await line2(p, '.stage canvas', () => a, 1); await line2(p, '.stage canvas', () => b, 1); } await x.until('Teile getauscht', async () => ((await x.s()).k ?? 99) > q[2], 5000);
  }
  for (const p of [A, B]) await p.getByRole('heading', { name: 'Fertig gepuzzelt!' }).waitFor();
  return x;
};
PARTS['Zusammen: Wörter, Wischen, Karten, Rad'] = async () => {
  const x = await pair(), { A, B } = x; const type = async (p, w) => { await p.locator('.stage .field').fill(w); await p.locator('.guess .btn.main').tap(); };
  await x.start('meld'); await type(A, 'Strand'); await B.getByText('Tom hat ein Wort.').waitFor(); assert.ok(!(await B.evaluate(() => JSON.stringify(window.__session.view))).includes('Strand'), 'Wort bleibt geheim'); await type(B, 'Eis'); await A.locator('.mword', { hasText: 'Eis' }).waitFor();
  await type(A, 'eis'); await A.getByText('Das hattet ihr schon').waitFor(); await type(A, 'Sommer'); await type(B, 'sommer'); await A.getByRole('heading', { name: 'Ein Gedanke nach 2 Runden' }).waitFor();
  await x.start('wave', { rounds: 4 }); { const s = await x.s(), g = (s.first + s.i) % 2, [G, D] = g ? [B, A] : [A, B]; assert.equal(await D.evaluate(() => (window.__session.view || window.__session.room.view(0)).game.v.goal), null); await type(G, 'Badewasser'); await D.getByText('Badewasser').waitFor(); await line2(D, '.wdial', (q) => [0.3 + q * 0.5, 0.3 + q * 0.3]); await wait(400); assert.equal(await G.locator('.wdial path[d^="M97.5"]').getAttribute('transform'), await D.locator('.wdial path[d^="M97.5"]').getAttribute('transform'), 'Zeiger läuft mit'); await D.getByRole('button', { name: 'Hier ist es' }).tap(); await G.getByRole('button', { name: 'Weiter' }).waitFor(); }
  await x.start('story'); for (let i = 0; i < 7; i++) { await type(A, `Tom Satz ${i}`); await type(B, `Lea Satz ${i}`); await x.until('weiter', async () => { const s = await x.s(); return s.i > i || s.phase === 'read'; }); } await A.getByText('Tom Satz 0').waitFor(); await A.getByText('Lea Satz 1').waitFor(); for (const p of [A, B]) await p.getByRole('button', { name: 'Fertig gelesen' }).tap(); await B.getByRole('heading', { name: 'Literaturpreis!' }).waitFor();
  await x.start('swipe', { cards: 10 }); for (let i = 0; i < 10; i++) { await line2(A, '.spile', (q) => [0.3 + q * 0.5, 0.5], 7); if (i % 2) await B.getByLabel('Find ich gut').tap(); else await B.getByLabel('Lieber nicht').tap(); await wait(300); } await A.getByRole('heading', { name: '5 Treffer!' }).waitFor();
  await x.start('talk', { cards: 6 }); await A.locator('.tlove').tap(); await B.getByText('Tom mag die Frage').waitFor(); await B.locator('.tlove').tap(); await A.locator('.tlove', { hasText: 'Mögt ihr beide' }).waitFor(); for (let i = 0; i < 6; i++) { await wait(800); await (i % 2 ? A : B).locator('.foot .main').tap(); } await A.getByRole('heading', { name: 'Schön war’s' }).waitFor();
  await x.start('wheel', { set: 'zahlt' }); await B.getByRole('button', { name: 'Bearbeiten' }).tap(); await B.getByLabel('Neuer Vorschlag').fill('Oma'); await B.getByRole('button', { name: 'Dazu' }).tap(); await x.until('Vorschlag da', async () => (await x.s()).list.includes('Oma')); await B.getByRole('button', { name: 'Zurück zum Rad' }).tap(); await A.getByRole('button', { name: 'Drehen' }).tap(); await B.getByRole('button', { name: 'Nochmal drehen' }).waitFor(); await A.getByRole('button', { name: 'Fertig' }).tap(); await B.getByRole('heading', { name: 'Das Rad hat gesprochen' }).waitFor(); await B.getByRole('button', { name: 'Zur Lobby' }).tap(); await A.waitForSelector('.lobby');
  return x;
};
PARTS['Klotzen mit dem Finger'] = async () => {
  const x = await pair(), { A, B } = x, key = (p, n) => p.locator('.kzkeys button').nth(n), well = async (p) => { const o = await p.evaluate(() => JSON.parse(localStorage.getItem('wirzwei:klotz'))); return o && { ...o.well, seed: o.seed, rows: unpack(o.well.rows, 10) }; };
  // Wo der Stein nach dem Ablegen liegen müsste: von der Startspalte aus verschoben und gedreht
  const expect = async (p, before, dx, r, go) => { const w = new Well((await x.s()).seed, before && { ...before, rows: pack(before.rows) }), want = w.rows.map((q) => [...q]), c = SHAPES[w.t][r], X = w.x + dx, y = fall(want, c, X, 0), n = w.count; await go(); await x.until('Stein liegt', async () => ((await well(p))?.count ?? 0) > n); const now = await well(p); for (const [a, b] of c) assert.ok(now.rows[y + b][X + a], `Stein ${w.t}, dx ${dx}, Drehung ${r}: Spalte ${X + a} leer\n${now.rows.slice(-7).map((q) => q.join("")).join("\n")}`); return now; };
  await x.start('klotz', { mode: 'duel', wins: 1, tricks: true }); await A.evaluate(() => localStorage.removeItem('wirzwei:klotz')); await wait(1300); const field = '.kzfield', col = 10 / 106; // der Balken links ist 6 breit
  let w = await expect(A, null, -2, 0, async () => { await key(A, 0).tap(); await key(A, 0).tap(); await key(A, 3).tap(); });
  w = await expect(A, w, 3, 0, async () => { await line2(A, field, (q) => [0.3 + q * col * 3.05, 0.5], 12); await line2(A, field, (q) => [0.5, 0.35 + q * 0.3], 4); }); // ziehen, dann schnippen
  const t3 = new Well((await x.s()).seed, { ...w, rows: pack(w.rows) }).t; w = await expect(A, w, 0, t3 === 2 ? 0 : 1, async () => { await A.locator(field).tap(); await line2(A, field, (q) => [0.5, 0.35 + q * 0.3], 4); }); // tippen dreht
  const t4 = new Well((await x.s()).seed, { ...w, rows: pack(w.rows) }).t; await line2(A, field, (q) => [0.5, 0.6 - q * 0.3], 4); await wait(100); await key(A, 3).tap(); await x.until('abgelegt', async () => (await well(A)).hold === t4); // nach oben wischen legt ab
  // B hat vier Reihen vorbereitet, den langen Stein geparkt und lädt die Seite neu: Alles ist noch da
  const seed = (await x.s()).seed, full = new Well(seed); full.rows = [...empty(10, 15), ...Array.from({ length: 4 }, () => [2, 2, 2, 3, 3, 3, 4, 4, 4, 0])]; Object.assign(full, { hold: 1, trick: 'fog', count: 500 }); await B.evaluate(([seed, well]) => { clearInterval(window.__none); localStorage.setItem('wirzwei:klotz', JSON.stringify({ seed, sec: 4, seen: 0, hexed: {}, well })); }, [seed, full.save()]);
  await B.reload(); await B.locator('.kz').waitFor(); await x.until('B wieder da', () => A.evaluate(() => window.__session.link().peer === 'online')); await wait(1500); await B.locator('.kzhold').tap(); await wait(80); await key(B, 2).tap(); for (let i = 0; i < 4; i++) await key(B, 1).tap(); await key(B, 3).tap();
  await x.until('Vierer kommt an', async () => (await x.s()).sent[1] === 9); assert.equal((await x.s()).lines[1], 4); await A.waitForFunction(() => /im Anflug/i.test(document.querySelector('.status').textContent)); await key(A, 3).tap(); await x.until('graue Reihen', async () => (await well(A)).rows.filter((r) => r.filter((c) => c === 8).length === 9).length === 6);
  await B.locator('.kztrick.on').tap({ force: true }); await x.until('Nebel fliegt', async () => (await x.s()).hex[0][0] === 'fog'); await B.locator('.kztrick:not(.on)').waitFor();
  await Promise.all([auto(A, { noise: 9, speed: 140 }), auto(B, { noise: 2, speed: 240 })]); await x.until('zugeklotzt', () => ended(x), 60000); await finish(x, 'klotz');
  // Genau beim Verlieren neu geladen: Die Niederlage kommt trotzdem an
  await x.start('klotz', { mode: 'duel', wins: 1, tricks: true }); await wait(1300); const s2 = (await x.s()).seed, top = new Well(s2); top.rows = [...empty(10, 1), ...Array.from({ length: 18 }, () => [0, 2, 2, 2, 2, 2, 2, 2, 2, 2])]; top.count = 7; await B.evaluate(([seed, well]) => localStorage.setItem('wirzwei:klotz', JSON.stringify({ seed, sec: 4, seen: 0, hexed: {}, well })), [s2, top.save()]); await B.reload(); await x.until('Niederlage gemeldet', async () => (await x.room()).phase === 'result'); assert.equal((await x.room()).result.winner, 0); await finish(x, 'klotz neu geladen'); return x;
};
PARTS['Klotzen zusammen: ein Schacht, eine Ablage'] = async () => {
  const x = await pair(), { A, B } = x, key = (p, n) => p.locator('.kzkeys button').nth(n);
  await x.start('klotz', { mode: 'team' }); await wait(1400); const board = (p) => p.evaluate(() => (window.__session.view || window.__session.room.view(0)).game.v.b); await key(A, 3).tap(); await key(B, 3).tap(); await x.until('beide gelegt', async () => (await x.s()).at.join() === '1,1'); await wait(300); assert.equal(await board(A), await board(B)); assert.equal((await board(A)).replace(/[^bc]/g, '').length, 8);
  const mine = (await x.s()).cur[0]; await A.locator('.kzhold').tap(); await x.until('in der Ablage', async () => (await x.s()).hold === mine); await B.locator('.kzhold svg').waitFor(); await B.locator('.kzhold').tap(); await x.until('B hat ihn genommen', async () => (await x.s()).cur[1] === mine); await key(B, 3).tap(); await x.until('und gelegt', async () => (await x.s()).at[1] === 2);
  await A.evaluate(() => { window.__session.room.d.game.s.r.hearts = 1; }); await Promise.all([auto(A, { noise: 12, speed: 140 }), auto(B, { noise: 12, speed: 140 })]); await x.until('zusammen zu Ende', () => ended(x), 60000); assert.ok((await x.room()).result.co); await finish(x, 'klotz zusammen'); return x;
};
PARTS['Neue Duelle mit dem Finger'] = async () => {
  const x = await pair(), { A, B } = x, tap = async (p) => { const t = await finger(p); await t('touchStart', 190, 400); await t('touchEnd'); };
  await x.start('stack', { wins: 1 }); for (let i = 0; i < 3; i++) { await wait(690 - i * 10); await tap(A); } await x.until('Etagen', async () => (await x.s()).n[0] > 0); await B.waitForFunction(() => window.__session.view.game.v.points[0] > 0);
  for (let i = 0; i < 40 && (await x.room()).phase === 'game'; i++) { await tap(i % 2 ? A : B); await wait(150); } for (const p of [A, B]) await p.getByRole('button', { name: 'Revanche' }).waitFor();
  await x.start('flap', { wins: 1 }); await tap(A); await tap(B); for (const p of [A, B]) await p.getByRole('button', { name: 'Revanche' }).waitFor();
  await x.start('fruit', { time: 2 }); for (let i = 0; i < 14; i++) { await line2(A, '.stage canvas', (q) => [0.3 + q * 0.1 * (i % 3), 0.2], 2); await wait(430); } await x.until('Punkte beim anderen', async () => (await B.evaluate(() => window.__session.view.game.v.points[0])) > 0);
  await x.start('mines'); { const p = await x.turn(), me = p === A ? 0 : 1, s = await x.s(); await p.getByLabel(`Feld ${s.mine[0] + 1}`, { exact: true }).tap(); await x.until('Mine gefunden', async () => (await x.s()).open[s.mine[0]] === 9 + me); assert.equal((await x.s()).turn, me, 'nochmal dran'); assert.ok(!(await B.evaluate(() => JSON.stringify(window.__session.view))).includes('"mine"'), 'Minen bleiben geheim'); }
  await x.start('rps', { to: 3, bet: 'abwasch' }); for (let i = 1; i < 4; i++) { await x.until('wählen', async () => { const s = await x.s(); return s.phase === 'pick' && s.round === i; }); await A.getByLabel('Stein', { exact: true }).tap(); await x.until('gewählt', async () => (await x.s()).pick[0] !== null); assert.equal(await B.evaluate(() => window.__session.view.game.v.theirs), null); await B.getByLabel('Schere', { exact: true }).tap(); } await A.getByRole('heading', { name: 'Du gewinnst!' }).waitFor(); await A.getByText('Lea macht den Abwasch').waitFor(); await B.getByText('Du machst den Abwasch').waitFor();
  await x.start('bluff', { hearts: 3 }); { const p = await x.turn(), o = p === A ? B : A; await p.getByRole('button', { name: 'Würfeln' }).tap(); await p.getByRole('button', { name: /^Ehrlich/ }).tap(); await o.getByRole('button', { name: 'Lüge!' }).tap(); await o.getByText('Stimmt!').waitFor(); await x.until('Herz weg', async () => { const s = await x.s(); return Math.min(...s.hearts) < 3; }); }
  return x;
};

// Vorrat auf dem Handy (sw.js), Updates und der Wächter gegen leere Bildschirme, mit einem Server, der Versionen wechseln kann.
PARTS['Offline starten, Update einspielen, kaputter Start'] = async () => {
  const { createServer } = await import('node:http'), { readFile } = await import('node:fs/promises'), port = PORT + 21, errors = [], T = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', woff2: 'font/woff2' };
  const site = { stamp: 'Fri, 01 Jan 2027 10:00:00 GMT', text: {}, hits: 0 }; let s; const up = () => new Promise((ok) => { s = createServer(async (q, r) => { site.hits++; const p = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html'; let b; try { b = await readFile(new URL('../' + p, import.meta.url)); } catch { r.writeHead(404); return r.end(); } const f = site.text[p]; if (f) b = f(String(b)); r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'text/plain', 'last-modified': site.stamp, 'cache-control': 'max-age=600' }); r.end(b); }).listen(port, ok); });
  await up(); const phone = async (d = 'iPhone 13') => { const p = await (await browser.newContext({ ...devices[d], deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(e.stack)); return p; };
  const stock = async (p) => { for (let i = 0; i < 80; i++) { if (await p.evaluate(async () => { const c = await caches.open('revanche-info'); return (await c.keys()).some((q) => q.url.endsWith('_jetzt')); })) return; await wait(250); } assert.fail('Vorrat wird nicht angelegt'); };
  const A = await phone(), url = `http://localhost:${port}/?sw=1`; await A.goto(url); await A.getByText('Allein gegen Robo').waitFor(); await stock(A);
  s.closeAllConnections(); await new Promise((ok) => s.close(ok)); const before = site.hits; // Netz weg
  await A.goto('about:blank'); await A.goto(url); await A.getByText('Allein gegen Robo').tap(); await A.locator('.gcard', { has: A.getByRole('heading', { name: 'Hochstapler' }) }).tap(); await A.getByRole('button', { name: 'Spielen' }).tap(); await A.waitForSelector('.game .stage canvas'); assert.equal(site.hits, before, 'alles aus dem Vorrat');
  await up(); site.stamp = 'Fri, 01 Jan 2027 12:00:00 GMT'; site.text['js/main.js'] = (t) => t + '\nwindow.__neu = 1;'; // Veröffentlichung
  await A.goto('about:blank'); await A.goto(url); await A.waitForFunction(() => window.__neu === 1, null, { timeout: 20000 }); await A.getByText('Allein gegen Robo').waitFor();
  // Zwei Handys mit verschiedenen Versionen finden von selbst zusammen
  const b0 = nextPort++; await broker(b0); const two = `${url}&broker=ws://localhost:${b0}`, B = await phone('Galaxy S9+');
  await A.goto(two); await A.getByText('Zu zweit spielen').tap(); await A.getByLabel('Dein Name').fill('Tom'); await A.getByText('Raum erstellen').tap(); const code = await A.locator('.code').textContent(); await A.evaluate(() => sessionStorage.removeItem('wirzwei:neu')); // die Bremse "höchstens einmal pro Minute" hier lösen
  site.stamp = 'Fri, 01 Jan 2027 14:00:00 GMT'; site.text['js/config.js'] = (t) => t.replace(/VERSION = \d+/, 'VERSION = 99'); site.text['js/main.js'] = (t) => t + '\nwindow.__neu = 2;';
  await B.goto(`${two}#${code}`); await B.getByLabel('Dein Name').fill('Lea'); await B.getByRole('button', { name: 'Beitreten' }).tap();
  await Promise.all([A, B].map((p) => p.waitForSelector('.lobby', { timeout: 40000 }))); assert.equal(await A.evaluate(() => window.__neu), 2, 'Tom hat sich selbst aktualisiert');
  // Alte und neue Datei gemischt: Der Start scheitert, der Wächter holt alles frisch
  const C = await phone(), n = errors.length; let k = 0; site.text['js/config.js'] = (t) => (k++ ? t : t.replace('export const cleanCode', 'const cleanCode'));
  await C.goto(`http://localhost:${port}/`); await C.getByText('Allein gegen Robo').waitFor({ timeout: 20000 }); assert.ok(k > 1 && errors.length > n, 'der Start war wirklich kaputt'); errors.length = n; s.closeAllConnections(); s.close();
  return { errors };
};

PARTS['Ersteller weg: Der Gast bleibt im Spiel und in der Lobby'] = async () => {
  const x = await pair(), { A, B } = x; await x.start('connect', { wins: 1 }); const url = A.url(), off = () => A.goto('about:blank');
  await off(); await B.getByText('Tom ist gerade offline').waitFor({ timeout: 20000 }); assert.ok(await B.locator('.stage').evaluate((e) => e.inert)); assert.ok(await B.locator('.game').isVisible());
  await B.reload(); await B.locator('.game .holdon').waitFor(); // auch nach dem Neuladen noch im Spiel
  await A.goto(url); await A.waitForSelector('.game'); await B.locator('.holdon').waitFor({ state: 'detached' }); assert.ok(!(await B.locator('.stage').evaluate((e) => e.inert)));
  await off(); await B.getByText('Tom ist gerade offline').waitFor({ timeout: 20000 }); await B.locator('.holdon').getByText('Beenden').tap(); await B.getByRole('button', { name: 'Zur Lobby' }).tap(); await B.locator('.lobby .linkline').getByText('Tom ist gerade offline').waitFor();
  await B.locator('.gcard', { has: B.getByRole('heading', { name: 'Billard', exact: true }) }).tap(); await B.getByRole('button', { name: 'Vorschlagen' }).tap(); await B.getByText('Wartet, bis Tom wieder da ist').waitFor();
  await A.goto(url); await A.locator('.offer').getByText('Lea schlägt vor').waitFor(); assert.equal((await x.room()).phase, 'lobby'); await A.locator('.offer').getByRole('button', { name: 'Starten' }).tap(); await B.waitForSelector('.game');
  return x;
};
// Die neuen Quizspiele: beide Handys spielen mit echten Fingertipps bis zum Ergebnis.
const finish = async (x, name) => { assert.equal((await x.room()).phase, 'result', name); await x.A.getByRole('button', { name: 'Nochmal' }).or(x.A.getByRole('button', { name: 'Revanche' })).first().waitFor(); await x.A.getByRole('button', { name: 'Zur Lobby' }).tap(); await x.A.waitForSelector('.lobby'); await x.B.waitForSelector('.lobby'); };
const ended = async (x) => (await x.room()).phase === 'result', onward = (x) => Promise.all([x.A, x.B].map((p) => p.locator('.foot .goon:not(:disabled)').tap({ timeout: 4000 }).catch(() => {})));
PARTS['Quizspiele: Fernweh, Mehr oder weniger und Zeitreise mit echten Fingertipps'] = async () => {
  const x = await pair(), { A, B } = x; await x.start('map', { maps: 'mix', rounds: 5 });
  for (let i = 0; i < 5; i++) {
    await x.until('nächster Ort', async () => { const s = await x.s(); return s.i === i && s.phase === 'aim'; });
    for (const p of [A, B]) { await p.getByText('Tippe auf die Karte').waitFor(); const b = await p.locator('.mapcv').boundingBox(); if (!i) { await p.getByLabel('Näher ran').tap(); await wait(400); } await p.touchscreen.tap(b.x + b.width * (p === A ? 0.45 : 0.55), b.y + b.height * 0.5); await p.getByText('Genau hier!').tap(); }
    await x.until('Auflösung', async () => (await x.s()).phase === 'show'); await onward(x); if (await ended(x)) break;
  }
  await x.until('Fernweh zu Ende', () => ended(x)); const d = await x.room(); assert.ok(d.game.s.pts.every((n) => n >= 0 && n <= 600)); await finish(x, 'map');
  await x.start('more', { lives: 1 }); // A weiß es, B liegt falsch
  await A.locator('.mwbtn').first().waitFor(); const right = await A.evaluate(async () => { const { TOPICS } = await import('./js/games/more/data.js'), s = window.__session.room.d.game.s, r = TOPICS[s.t].rows; return r[s.b][2] > r[s.a][2] ? 1 : 0; }), name = (await A.locator('.mwbtn').allTextContents());
  assert.equal(name.length, 2); await A.locator('.mwbtn').nth(right ? 0 : 1).tap(); await B.locator('.mwbtn').nth(right ? 1 : 0).tap(); await x.until('Mehr oder weniger zu Ende', () => ended(x)); assert.equal((await x.room()).result.winner, 0); await finish(x, 'more');
  await x.start('time', { goal: 5, deck: 'mix' });
  for (let n = 0; n < 8 && !(await ended(x)); n++) {
    await x.until('nächste Karte', async () => { const s = await x.s(); return (await ended(x)) || (s.n === n && s.phase === 'play'); }); if (await ended(x)) break;
    const at = await A.evaluate(async () => { const { DECKS } = await import('./js/games/time/events.js'), s = window.__session.room.d.game.s, y = (c) => DECKS[c[0]][2][c[1]][0], v = y(s.card); return { a: s.line[0].filter((c) => y(c) < v).length, b: y(s.line[1][0]) > v ? s.line[1].length : 0 }; }); // B legt absichtlich falsch
    for (const [p, k] of [[A, at.a], [B, at.b]]) { await p.locator('.ztgap').nth(k).tap(); await p.getByText('Hier ablegen').tap(); } await x.until('Auflösung', async () => (await x.s()).phase === 'show' || ended(x)); await onward(x);
  }
  await x.until('Zeitreise zu Ende', () => ended(x)); const t = await x.room(); assert.equal(t.result.winner, 0); assert.deepEqual(t.game.s.line.map((l) => l.length), [5, 1]); await finish(x, 'time'); return x;
};
PARTS['Quizspiele: Schätzpoker, Große Klappe, Viererbande und Tauziehen mit echten Fingertipps'] = async () => {
  const x = await pair(), { A, B } = x, P = [A, B]; await x.start('poker', { hands: 5 });
  const guess = async (p, n) => { for (const k of String(n)) await p.locator('.pkkeys button', { hasText: new RegExp(`^${k}$`) }).tap(); await p.getByText('Verdeckt ablegen').tap(); };
  const turn = async (k) => { await x.until('am Zug', async () => { const s = await x.s(); return s.phase === 'bet' && s.turn !== null && (k === undefined || s.street === k); }); const s = await x.s(); return [P[s.turn], P[1 - s.turn]]; };
  await guess(A, 300); await guess(B, 70); let [p, q] = await turn(1); await p.getByText('+3', { exact: true }).tap(); await q.getByText('Mitgehen: 3').tap(); [p, q] = await turn(2); await p.getByText('Alles', { exact: true }).tap(); await q.getByText('Mitgehen: 16').tap();
  await x.until('aufgedeckt', async () => (await x.s()).phase === 'show'); await wait(1500); await onward(x); await x.until('Poker zu Ende', () => ended(x), 20000); const s0 = (await x.room()).game.s; assert.equal(s0.chips[0] + s0.chips[1], 40); await finish(x, 'poker');
  await x.start('brag', { goal: 2 }); // A und B überbieten sich, wer den Beweis antreten muss, tippt echte Wörter
  for (let n = 0; n < 3 && !(await ended(x)); n++) {
    await x.until('Gebot', async () => { const s = await x.s(); return s.n === n && s.phase === 'bid'; }); const s = await x.s(); [p, q] = [P[s.turn], P[1 - s.turn]];
    await p.locator('.bgrow .btn').first().tap(); await q.getByText('Beweis es!').tap(); const words = await A.evaluate(async () => { const { TOPICS } = await import('./js/games/brag/topics.js'); return TOPICS[window.__session.room.d.game.s.t].list.slice(0, 3).map((e) => e[0]); });
    await p.locator('.bgform .field').waitFor(); for (const w of words) { await p.locator('.bgform .field').fill(w); await p.locator('.soft .ok').tap(); await wait(250); }
    await x.until('bewiesen', async () => (await ended(x)) || (await x.s()).phase === 'show'); assert.equal((await x.s()).got, true); await onward(x);
  }
  await x.until('Große Klappe zu Ende', () => ended(x)); await finish(x, 'brag');
  const sets = async () => { const s = await x.s(); return s.sets.map((l) => l.map((w) => s.board.indexOf(w))); }, tap = async (p, l) => { const s = await x.s(); for (const i of l) { await p.locator('.vbt').filter({ hasText: s.board[i] }).filter({ hasText: new RegExp('^' + s.board[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).tap(); await wait(80); } };
  await x.start('gang', { mode: 'duel', puzzles: 1 }); let g = await sets(); await tap(B, [...g[0].slice(0, 3), g[1][0]]); await B.locator('.foot .btn.main').tap(); await x.until('daneben', async () => (await x.s()).bad[1] === 1);
  for (const i of [0, 1, 2]) { await tap(A, g[i]); await A.locator('.foot .btn.main').tap(); await x.until('Gruppe gefunden', async () => (await x.s()).found.length === i + 1); } await x.until('letzte Frage', async () => (await x.s()).phase === 'last');
  const k = await A.evaluate(() => { const s = window.__session.room.d.game.s; return s.ask.opts.indexOf(s.gs[s.ask.i]); }); await B.locator('.vbask .opt').nth(k).tap(); await x.until('benannt', async () => (await x.s()).phase === 'show'); assert.deepEqual((await x.s()).pts, [3, 1]); await onward(x); await x.until('Viererbande zu Ende', () => ended(x)); await finish(x, 'gang');
  await x.start('gang', { mode: 'co', puzzles: 1 }); g = await sets(); for (const i of [0, 1, 2]) { await tap(A, g[i].slice(0, 2)); await tap(B, g[i].slice(2)); await B.locator('.foot .btn.main').tap(); await x.until('zusammen gefunden', async () => (await x.s()).found.length > i); } await x.until('geknackt', async () => (await x.s()).phase === 'show'); await onward(x); await x.until('zusammen zu Ende', () => ended(x)); assert.ok((await x.room()).result.co); await finish(x, 'gang co');
  await x.start('tug', { wins: 1 }); await x.until('los', async () => (await x.s()).phase === 'play'); // A antwortet richtig, B abwechselnd
  for (let i = 0; i < 30 && !(await ended(x)); i++) { const s = await x.s(); if (s.over || !s.list) break; await A.locator('.tgbtn:not(:disabled)').nth(s.list[s.at[0]][4]).tap({ timeout: 3000 }).catch(() => {}); if (i % 3 === 0) { const r = await x.s(); if (!r.over && r.list) await B.locator('.tgbtn:not(:disabled)').nth(i % 2 ? r.list[r.at[1]][4] : 1 - r.list[r.at[1]][4]).tap({ timeout: 1500 }).catch(() => {}); } await wait(160); }
  await x.until('Tauziehen zu Ende', () => ended(x)); assert.equal((await x.room()).result.winner, 0); await finish(x, 'tug'); return x;
};
PARTS['Chat und Wortbombe'] = async () => {
  const x = await pair(), { A, B } = x, box = (p) => p.getByLabel('Nachricht', { exact: true }), knob = (p) => p.locator('#chat .talk'), texts = (p) => p.locator('.msg').evaluateAll((l) => l.map((e) => e.lastChild.textContent));
  const write = async (p, t) => { await box(p).fill(t); await p.getByLabel('Senden', { exact: true }).tap(); }, chat = async (p, t) => { await knob(p).tap(); await write(p, t); await knob(p).tap(); };
  // Sprechblase, Zähler, Verlauf
  await chat(A, 'Los, Wortbombe? <b>jetzt</b>'); await B.locator('.bub', { hasText: 'Los, Wortbombe? <b>jetzt</b>' }).waitFor(); assert.equal(await B.locator('.bub b').count(), 0);
  await chat(A, 'Hi'); await B.getByLabel('Chat öffnen, 2 neue Nachrichten').waitFor(); assert.ok(await B.locator('.bub', { hasText: 'Hi' }).locator('span').evaluate((e) => parseFloat(getComputedStyle(e).fontSize)) >= 40, 'kurze Nachricht steht groß da');
  await B.locator('.bub').first().waitFor({ state: 'detached', timeout: 20000 }); await B.locator('.bub').first().waitFor({ state: 'detached', timeout: 20000 }); assert.equal(await B.locator('.talk b').textContent(), '2', 'Die Zahl bleibt, bis man liest');
  await knob(B).tap(); assert.deepEqual(await texts(B), ['Los, Wortbombe? <b>jetzt</b>', 'Hi']); assert.equal(await B.locator('.talk b').textContent(), '');
  // Beide im Chat: Tippt gerade, Antwort, angekommen. Das Feld bleibt zum Weiterschreiben offen.
  await knob(A).tap(); await box(B).fill('ja'); await A.locator('.dotty').waitFor(); await write(B, 'ja klar'); await A.locator('.msg:not(.own)', { hasText: 'ja klar' }).waitFor(); assert.equal(await A.locator('.dotty, .bub').count(), 0); await B.getByText('Angekommen').waitFor(); assert.ok(await box(B).evaluate((e) => e === document.activeElement));
  await B.getByText('Hi!', { exact: true }).tap(); await A.locator('.msg', { hasText: 'Hi!' }).waitFor(); await knob(B).tap(); await knob(A).tap();
  // Lea ist kurz weg: Die Nachricht wartet und kommt danach von selbst an
  await B.context().setOffline(true); await B.evaluate(() => window.__session.ch.links.forEach((l) => l.stop())); await knob(A).tap(); await write(A, 'Bist du noch da?'); await A.getByText('Kommt an, sobald Lea wieder da ist').waitFor(); await wait(1500); assert.ok(!(await B.evaluate(() => window.__session.chat.log.map((m) => m.c))).includes('Bist du noch da?'));
  await B.context().setOffline(false); await B.evaluate(() => window.__session.ch.links.forEach((l) => l.start())); await B.locator('.bub', { hasText: 'Bist du noch da?' }).waitFor({ timeout: 20000 }); await A.getByText('Angekommen').waitFor();
  // Neu laden: Der Verlauf kommt vom anderen Handy zurück, auf dem Handy selbst liegt nichts
  const all = await texts(A); await knob(A).tap(); for (const p of [A, B]) { assert.ok(!(await p.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).includes('jetzt'), 'Chat wird nicht gespeichert'); await p.reload(); await p.locator('.lobby').waitFor(); await p.waitForFunction((n) => window.__session.chat.log.length === n, all.length, { timeout: 20000 }); await knob(p).tap(); assert.deepEqual(await texts(p), all); assert.ok(await p.locator('.msgs').evaluate((e) => e.scrollHeight > e.clientHeight && e.scrollTop + e.clientHeight >= e.scrollHeight - 2), 'Der Chat öffnet beim Neuesten'); await knob(p).tap(); }
  // Im Spiel: Die Sprechblase fängt keine Tipps ab
  await x.start('connect', { wins: 1 }); await chat(B, 'Pass mal gut auf, gleich habe ich dich!'); const bub = A.locator('.bub', { hasText: 'Pass mal' }); await bub.waitFor(); await A.waitForTimeout(1700); const r = await bub.boundingBox(); assert.ok(await A.evaluate(([x, y]) => !document.elementFromPoint(x, y).closest('#chat'), [r.x + r.width / 2, r.y + r.height / 2])); await A.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await bub.waitFor({ state: 'detached', timeout: 1500 }); assert.equal(await A.locator('.talk b').textContent(), '1'); assert.equal(await A.locator('.chatbox').isVisible(), false);
  await A.getByLabel('Spiel beenden').tap(); await A.getByRole('button', { name: 'Zur Lobby' }).tap(); await B.locator('.lobby').waitFor();
  // Ausgeschaltet
  await B.getByLabel('Einstellungen').tap(); await B.getByRole('switch', { name: /Chat/ }).tap(); await B.getByRole('button', { name: 'Fertig' }).tap();
  await chat(A, 'Hallo?'); await A.getByText('Lea hat den Chat ausgeschaltet.').waitFor(); assert.equal(await B.locator('.bub').count(), 0); assert.equal(await B.locator('.talk b').textContent(), '');
  await knob(B).tap(); assert.equal(await box(B).isVisible(), false); await B.locator('.faces').getByText('🔥').tap(); await A.locator('.fly').waitFor();
  await x.start('bomb'); await x.until('Start', async () => (await x.s()).phase === 'play');
  for (let i = 0; i < 4; i++) {
    const s = await x.s(), p = s.turn ? B : A, w = common(s.pre, s.used).filter((k) => !problem(s, k) && /^[a-zäöü]+$/.test(k))[i];
    for (const c of w.slice(s.pre.length).toUpperCase()) await p.locator('.bkeys button', { hasText: new RegExp(`^${c}$`) }).tap();
    await p.getByLabel('Wort abschicken').tap(); await x.until('Wort zählt', async () => (await x.s()).used.length === i + 1);
  }
  { // Tippfehler in einem langen Wort: Es zählt trotzdem, und beide sehen, was gezählt wurde
    const s = await x.s(), p = s.turn ? B : A, w = common(s.pre, s.used).filter((k) => !problem(s, k) && /^[a-zäöü]{8}$/.test(k))[0], t = w.slice(0, -2) + w.at(-1) + w.at(-2);
    if (w && problem(s, t)) { for (const c of t.slice(s.pre.length).toUpperCase()) await p.locator('.bkeys button', { hasText: new RegExp(`^${c}$`) }).tap(); await p.getByLabel('Wort abschicken').tap(); await x.until('Tippfehler zählt', async () => (await x.s()).used.length === 5); await p.getByText(`${t.toUpperCase()} → `).waitFor(); }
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

PARTS['Tastenlauf, Neunmalklug, Steckbrief mit dem Finger'] = async () => {
  const x = await pair(), { A, B } = x, of = (t) => (t ? B : A);
  await x.start('piano', { wins: 1 });
  { const s = await x.s(), L = lanes(s.seed, s.song), at = [0, 0], run = async (p, gap, slip) => { const me = p === B ? 1 : 0; const b = await p.locator('.keysbed').boundingBox(), hit = (k) => p.touchscreen.tap(b.x + b.width * (k + 0.5) / 4, b.y + b.height * 0.85); for (let i = 0; i < 60; i++) { if (i === slip) { await hit((L[i] + 1) % 4); await wait(700); } if (i === 59) await x.until('Zielsprint', () => (me ? at[0] === 60 : at[1] >= 59)); await hit(L[i]); at[me] = i + 1; await wait(gap); } }; // Kurz vor dem Ziel wartet Tom auf Lea, dann gewinnt er knapp
    await wait(2500); await Promise.all([run(A, 30), run(B, 30, 10)]); await A.getByRole('heading', { name: 'Du gewinnst!' }).waitFor(); await B.getByRole('heading', { name: 'Tom gewinnt!' }).waitFor(); const r = await x.s(); assert.deepEqual(r.n, [60, 60]); assert.ok(r.t[0] < r.t[1], 'eigene Zeiten'); }
  await x.start('nine', { wins: 1 });
  for (let n = 0; n < 24; n++) { const d = await x.room(); if (d.phase !== 'game') break; const s = await x.s(), list = can(s); if (s.go >= 0) assert.ok(list.every((i) => Math.floor(i / 9) === s.go), 'Zug ins zugewiesene Feld'); const left = s.c.filter((c) => c >= 0).length; await of(s.turn).locator('.ncell').nth(list[(n * 5) % list.length]).tap(); await x.until('Zug', async () => (await x.room()).phase !== 'game' || (await x.s()).c.filter((c) => c >= 0).length === left + 1); }
  await x.start('who', { wins: 1 });
  { let s = await x.s(); const p = of(s.turn), q = of(1 - s.turn), me = s.turn, aim = s.who[1 - me];
    await p.getByRole('button', { name: 'Fragen', exact: true }).tap(); await p.getByRole('button', { name: 'Brille', exact: true }).tap(); await x.until('umgeklappt', async () => (await x.s()).down[me].some(Boolean)); await wait(1300); s = await x.s(); assert.equal(await p.locator('.sbcard.down').count(), s.down[me].filter(Boolean).length, 'Karten liegen'); assert.equal(s.down[me][aim], false, 'gesuchte Person steht noch'); assert.equal(await q.locator('.sbcard.down').count(), 0);
    await q.getByRole('button', { name: 'Fragen', exact: true }).tap(); await q.getByText('Eigene Frage').tap(); for (const c of 'SINGT SIE') await q.getByLabel(c === ' ' ? 'Leertaste' : c, { exact: true }).tap(); await q.locator('.keys .ok').tap();
    await p.getByRole('heading', { name: 'Singt Sie?' }).waitFor(); await p.getByRole('button', { name: 'Ja', exact: true }).tap(); await q.locator('.sbq em.yes').waitFor(); await q.getByText('Ich weiß es!').waitFor();
    await x.until('Zug zurück', async () => (await x.s()).turn === me); await p.getByText('Ich weiß es!').tap(); await p.locator('.sbcard').nth(aim).evaluate((e) => e.click()); await p.getByText('Ja, sicher').tap(); await x.until('letzte Chance oder Ende', async () => (await x.room()).phase === 'result' || (await x.s()).phase === 'last');
    if ((await x.room()).phase !== 'result') { const wrong = (await x.s()).who[me] === 0 ? 1 : 0; await q.getByText('Ich weiß es!').tap(); await q.locator('.sbcard').nth(wrong).evaluate((e) => e.click()); await q.getByText('Ja, sicher').tap(); } await p.getByRole('heading', { name: 'Du gewinnst!' }).waitFor(); }
  return x;
};

PARTS['Funkspruch und Sudoku zusammen'] = async () => {
  const x = await pair(), { A, B } = x, of = (t) => (t ? B : A);
  await x.start('code', { turns: 9 });
  for (let n = 0; n < 9; n++) {
    if ((await x.room()).phase !== 'game' || (await x.s()).phase === 'end') break; const s = await x.s(), g = of(s.giver), r = of(1 - s.giver), aim = s.key[s.giver].map((k, i) => (k === 1 && !s.found[i] ? i : -1)).filter((i) => i >= 0), m = Math.min(aim.length, 3);
    if (!n) { assert.equal(await g.locator('.fword.aim').count(), 7); assert.equal(await g.locator('.fword.trap').count(), 2); }
    for (const c of 'QUARK') await g.getByLabel(c, { exact: true }).tap(); await g.getByLabel(`${m} Wörter`).tap(); await g.locator('.keys .ok').tap(); await r.locator('.fclue').getByText('Quark').waitFor(); if (!n) assert.equal(await r.locator('.fword.aim, .fword.trap').count(), 0, 'Der Ratende sieht keine Farben');
    for (const i of aim.slice(0, m)) { await r.locator('.fword').nth(i).tap(); await x.until('gefunden', async () => (await x.s()).found[i]); } if ((await x.s()).phase === 'guess' && (await x.s()).i === s.i) await r.getByRole('button', { name: 'Genug' }).tap(); await wait(150);
  }
  for (const p of [A, B]) await p.getByRole('heading', { name: 'Mission erfüllt!' }).waitFor({ timeout: 9000 });
  await x.start('sudoku', { clues: 44 });
  { const { sol, g } = await x.s(), free = g.map((v, i) => i).filter((i) => !g[i]), put = async (p, i, v) => { await p.locator('.scell').nth(i).tap(); await p.getByRole('button', { name: `Zahl ${v}` }).evaluate((e) => e.click()); };
    await A.locator('.scell').nth(free[0]).tap(); await B.locator('.scell.his').waitFor(); assert.equal(await B.locator('.scell.his').getAttribute('aria-label'), await A.locator('.scell.sel').getAttribute('aria-label')); await A.locator('.scell').nth(free[0]).tap();
    await put(B, free[1], sol[free[1]] % 9 + 1); await x.until('Fehler gezählt', async () => (await x.s()).err[1] === 1); assert.equal((await x.s()).g[free[1]], 0); const half = free.length >> 1;
    await Promise.all([[A, free.slice(0, half)], [B, free.slice(half)]].map(async ([p, l]) => { for (const i of l) await put(p, i, sol[i]); })); for (const p of [A, B]) await p.getByRole('heading', { name: 'Gelöst!' }).waitFor({ timeout: 9000 }); const e = await x.s(); assert.deepEqual([0, 1].map((k) => e.by.filter((v) => v === k).length), [half, free.length - half]); }
  return x;
};

PARTS['Spieleabend: Plan, Tauschen, Neuladen, Sieger'] = async () => {
  const x = await pair(), { A, B } = x, cup = async () => (await x.room()).cup;
  await B.locator('.gcard', { has: B.getByRole('heading', { name: 'Spieleabend' }) }).tap(); await B.locator('.hub .seg button', { hasText: '3 Spiele' }).tap(); await B.locator('.hub .seg button', { hasText: 'Massage' }).tap(); await B.getByRole('button', { name: 'Vorschlagen' }).tap(); await A.locator('.offer').getByRole('button', { name: 'Starten' }).tap();
  for (const p of [A, B]) await p.locator('.strips .nextup').waitFor(); const old = (await cup()).ids[0]; await A.getByText('Tauschen (1×)').tap(); await x.until('getauscht', async () => (await cup()).ids[0] !== old);
  await A.evaluate(() => { window.__session.room.d.cup.ids = ['nine', 'mines', 'connect']; }); let games = 0;
  for (; games < 5 && !(await cup()).over; games++) {
    await A.getByRole('button', { name: 'Bereit' }).or(A.getByText('Los! Lea ist bereit')).tap(); await B.getByRole('button', { name: 'Bereit' }).or(B.getByText('Los! Tom ist bereit')).tap(); await x.until('Spiel läuft', async () => (await x.room()).phase === 'game');
    if (!games) { await x.join(B, 'Lea').catch(() => {}); await B.locator('.game').waitFor(); } const mem = [{ lv: 2 }, { lv: 0 }];
    await x.until('Partie', async () => { const d = await x.room(); if (d.phase !== 'game') return true; for (const p of [0, 1]) { const v = await A.evaluate((p) => window.__session.room.view(p).game?.v, p), m = v && botMove(d.game.id, v, mem[p], d.game.s, p); if (m?.a) { m.before?.(); await x.act(p ? B : A, { t: 'game', seq: d.seq, a: m.a }); } } return false; }, 60000);
    await Promise.all([A, B].map((p) => p.getByRole('button', { name: /^Weiter/ }).first().evaluate((e) => e.click()))); await x.until('zurück im Plan', async () => (await x.room()).phase === 'cup');
  }
  const c = await cup(), w = c.w[0] > c.w[1] ? 0 : 1; assert.ok(c.over && c.w[0] !== c.w[1]); assert.equal(c.log.length, games); await (w ? B : A).getByRole('heading', { name: 'Du gewinnst den Abend!' }).waitFor(); await (w ? A : B).getByRole('heading', { name: `${w ? 'Lea' : 'Tom'} gewinnt den Abend!` }).waitFor(); await (w ? A : B).getByText('Du schuldest eine Massage').waitFor();
  await A.getByText('Zur Lobby').tap(); await B.locator('.lobby').waitFor(); assert.equal((await x.room()).tally.cup.w[w], 1); for (const p of [A, B]) assert.ok((await p.evaluate(() => JSON.parse(localStorage.getItem('wirzwei:gespielt')))).cup, 'Neu-Schild weg'); return x;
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
  await A.getByLabel('Chat öffnen').tap(); await still(A, ['.lobby', '.versus', '.chatbox', '.gcard'], '.write input'); await A.getByLabel('Chat schließen').tap();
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
