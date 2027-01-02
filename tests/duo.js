// Zwei Geräte in getrennten Browsern spielen jedes Spiel online bis zum Ergebnis, mit Verzögerung wie im Mobilfunk.
// Geprüft wird: beide sehen denselben Stand, dasselbe Ergebnis, keine Fehler. Aufruf: npm run duo [-- spiel,spiel]
import assert from 'node:assert/strict';
import net from 'node:net';
import { createRequire } from 'node:module';
import { web, broker } from './server.js';
import { GAMES } from '../js/games/rules.js';
import { botMove } from '../js/games/bots.js';
import { load } from '../js/games/bomb/words.js';
import { cleanOptions } from '../js/games/util.js';
import { auto } from './klotz.js';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = +(process.env.PORT || 8600), LANES = +(process.env.LANES || 4), wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Leitung mit 40 bis 160 ms Verzögerung je Richtung, Reihenfolge bleibt erhalten
function slow(from, to) {
  const lag = (a, b) => { let due = 0; a.on('data', (d) => { due = Math.max(due, Date.now() + 40 + Math.random() * 120); setTimeout(() => b.writable && b.write(d), due - Date.now()); }); a.on('close', () => setTimeout(() => b.destroy(), 200)); a.on('error', () => {}); };
  return new Promise((ok) => net.createServer((c) => { const s = net.connect(to, 'localhost'); lag(c, s); lag(s, c); }).listen(from, ok));
}
const OPT = { chess: { time: 3 }, draw: { rounds: 2, time: 50 }, darts: { from: 170 }, quiz: { size: 'short' }, emoji: { rounds: 6 }, hangman: { rounds: 2 }, slf: { rounds: 3 }, bomb: { hearts: 2 }, hunt: { rounds: 1 }, mancala: { seeds: 3 }, puzzle: { size: 24 }, wave: { rounds: 4 }, talk: { cards: 6 }, bluff: { hearts: 3 }, monster: { time: 45 }, fruit: { time: 2 }, more: { lives: 3 }, map: { rounds: 5 }, poker: { hands: 5 }, brag: { goal: 2 }, gang: { puzzles: 1 }, time: { goal: 5 } };
const same = (v) => JSON.stringify(v, (k, x) => (k === 'left' && typeof x === 'number' ? 0 : x)); // laufende Uhr ausgenommen
await web(PORT); await load();
const phones = [await chromium.launch(), await chromium.launch()];
const games = [...Object.keys(GAMES), 'quiz:wall', 'quiz:ko', 'quiz:team', 'gang:co', 'klotz:team'].filter((g) => !process.argv[2] || process.argv[2].split(',').includes(g.split(':')[0])), out = []; // Name:Spielart

async function lane(k) {
  const p0 = PORT + 100 + k * 10, errors = []; await broker(p0); await slow(p0 + 1, p0);
  const url = `http://localhost:${PORT}/?broker=ws://localhost:${p0 + 1}`, names = ['Tom', 'Lea'], kinds = k % 2 ? ['Galaxy S9+', 'iPhone 13'] : ['iPhone 13', 'Galaxy S9+'];
  const [A, B] = await Promise.all([0, 1].map(async (i) => { const p = await (await phones[(i + k) % 2].newContext({ ...devices[kinds[i]], deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${kinds[i]}: ${e.stack}`)); p.on('console', (m) => m.type() === 'error' && errors.push(`${kinds[i]}: ${m.text()}`)); return p; }));
  await A.goto(url); await A.getByText('Zu zweit spielen').tap(); await A.getByLabel('Dein Name').fill('Tom'); await A.getByText('Raum erstellen').tap();
  const code = await A.locator('.code').textContent(); await B.goto(`${url}#${code}`); await B.getByLabel('Dein Name').fill('Lea'); await B.getByRole('button', { name: 'Beitreten' }).tap(); await Promise.all([A, B].map((p) => p.waitForSelector('.lobby')));
  const host = () => A.evaluate(() => { const r = window.__session.room; return { d: r.d, a: r.view(0), b: r.view(1) }; }), guest = () => B.evaluate(() => ({ rev: window.__session.rev, view: window.__session.view }));
  for (let key; (key = games.shift());) {
    const [id, mode] = key.split(':'), t0 = Date.now(); let checks = 0, moves = 0, h; errors.length = 0;
    try {
      const o = cleanOptions(GAMES[id].options, { wins: 1, ...OPT[id], ...(mode && { mode }) }); await A.evaluate((a) => window.__session.act(a), { t: 'propose', g: id, o }); await B.getByText('Los geht’s').tap(); await Promise.all([A, B].map((p) => p.waitForSelector('.game')));
      if (id === 'klotz') for (const p of [A, B]) await auto(p, { noise: mode ? 9 : 4, speed: 140 }); // hier spielen die Handys selbst, nicht der Test
      const mem = [{ lv: 1 }, { lv: 1 }], due = [null, null]; let old = '';
      for (;;) {
        const g = await guest(); h = await host();
        if (g.rev === h.d.rev && g.view) { assert.equal(same(g.view), same(h.b), 'Gast sieht anderen Stand'); checks++; }
        if (h.d.phase !== 'game') break;
        assert.ok(Date.now() - t0 < 230000, 'Partie dauert zu lange');
        if (id === 'klotz') { moves = (h.d.game.s.r || h.d.game.s).at.reduce((a, b) => a + b); await wait(60); continue; }
        for (const p of [0, 1]) {
          const v = p ? g.view?.game?.v : h.a.game.v; if (!v || (p && g.view.seq !== h.d.seq)) continue; // Der Gast entscheidet nur nach dem, was bei ihm ankam
          const at = JSON.stringify([h.d.seq, v]); if (due[p]?.key === at) { if (Date.now() < due[p].at || due[p].sent) { if (due[p].sent && Date.now() - due[p].sent > 6000) due[p] = null; continue; } due[p].sent = Date.now(); moves++; await (p ? B : A).evaluate((a) => window.__session.act(a), { t: 'game', seq: h.d.seq, a: due[p].a }); continue; }
          const m = id === 'bomb' && v.n > 10 + 3 * p ? null : id === 'slf' && v.phase === 'write' ? (p === v.i % 2 ? { a: { t: 'stop', n: v.i, w: v.cats.map((c, k) => v.letter + 'abcdefg'[k]) }, ms: 5000 } : null) : botMove(id, v, mem[p], h.d.game.s, p); // Bei der Wortbombe fällt irgendwann keinem mehr etwas ein, bei Stadt, Land, Fluss ruft abwechselnd einer Stopp
          due[p] = { key: at, a: m?.a, at: m ? Date.now() + Math.min(m.ms * 0.2, 1500) : Infinity };
        }
        await wait(60);
      }
      const w = h.d.result.winner, text = (p) => (h.d.result.co ? h.d.result.title : w < 0 ? 'Unentschieden!' : w === p ? 'Du gewinnst!' : `${names[w]} gewinnt!`);
      await A.getByRole('heading', { name: text(0), exact: true }).waitFor(); await B.getByRole('heading', { name: text(1), exact: true }).waitFor(); await wait(700);
      const g = await guest(); assert.deepEqual(g.view.score, h.d.score); assert.equal(JSON.stringify(g.view.result), JSON.stringify(h.d.result)); assert.deepEqual(errors, []); assert.ok(checks > 3);
      await B.getByRole('button', { name: 'Zur Lobby' }).tap(); await Promise.all([A, B].map((p) => p.waitForSelector('.lobby')));
      out.push(true); console.log(`ok   ${key.padEnd(9)} ${String(moves).padStart(3)} Züge, ${String(checks).padStart(4)} Vergleiche, ${((Date.now() - t0) / 1000).toFixed(0)} s, ${h.d.result.co ? 'zusammen: ' + h.d.result.title : w < 0 ? 'unentschieden' : names[w] + ' gewinnt'} (${kinds[0]} erstellt)`);
    } catch (e) { out.push(false); console.log(`FAIL ${key}: ${e.message.split('\n').slice(0, 5).join(' | ')} ${errors[0] || ''} ${JSON.stringify(h?.d.game?.s || '').slice(0, 300)}`); await A.evaluate(() => { const s = window.__session; s.act({ t: 'lobby', seq: s.room.d.seq }); }).catch(() => {}); await B.waitForSelector('.lobby').catch(() => {}); }
  }
}
await Promise.all(Array.from({ length: Math.min(LANES, games.length) }, (_, k) => lane(k)));
console.log(`${out.filter(Boolean).length} von ${out.length} Spielen in Ordnung`); for (const b of phones) await b.close(); process.exit(out.every(Boolean) ? 0 : 1);
