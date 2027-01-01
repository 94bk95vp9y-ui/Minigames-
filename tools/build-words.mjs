// Baut js/games/bigdict.js für die Wortbombe. Nur nötig, wenn sich die Wortlisten ändern.
//   node tools/build-words.mjs ORDNER
// Im ORDNER liegen: all.json (npm all-the-german-words: woerter.json), enz.txt (github.com/enz/german-wordlist: words),
// freq.txt (github.com/hermitdave/FrequencyWords: de_full.txt), faker/ (npm @faker-js/faker: package) und cities/ (npm all-the-cities: package).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const dir = path.resolve(process.argv[2]), here = path.dirname(new URL(import.meta.url).pathname), read = (f) => fs.readFileSync(path.join(dir, f), 'utf8'), req = createRequire(dir + '/');
const plain = (w) => w.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/([aou])\u0308/g, (_, c) => 'äöü'['aou'.indexOf(c)]).replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'ö').replace(/æ/g, 'ä').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ı/g, 'i').normalize('NFC');
const MAX = 28, fits = (w) => /^[a-zäöü]+$/.test(w) && w.length >= 3 && w.length <= MAX;
const bad = /nigger|neger(?!l)|kanak(e|$)|judens[ack]|schwuchtel/; // Schimpfwörter gegen Menschengruppen bleiben draußen
const freq = new Map(); for (const l of read('freq.txt').split('\n')) { const [w, n] = l.split(' '), k = plain(w || ''); freq.set(k, (freq.get(k) || 0) + +n); }
const words = new Set(), usual = new Set(), add = (w) => { const k = plain(w); if (fits(k) && !bad.test(k)) words.add(k); };
for (const w of read('enz.txt').split('\n')) add(w);
for (const w of JSON.parse(read('all.json'))) if (!/^.+[A-ZÄÖÜ]/.test(w)) add(w);
const base = words.size;
// Umgangssprache aus Untertiteln: zusammengesetzte Wörter, deren Teile es beide gibt
const nouns = new Set(read('enz.txt').split('\n').filter((w) => /^[A-ZÄÖÜ]/.test(w)).map(plain)), PRE = /^(raus|rein|runter|rauf|rüber|rum|ran|hier|weg|hin|her|zurück|zusammen|durch|fertig|kaputt|klar)(.{3,})$/;
for (const l of read('freq.txt').split('\n')) { const [w, n] = l.split(' '), k = plain(w || ''); if (+n < 5 || !fits(k) || words.has(k)) continue; const m = k.match(PRE); if (m && words.has(m[2])) { add(k); continue; } for (let i = 4; i <= k.length - 4; i++) { const a = k.slice(0, i), b = k.slice(i); if (nouns.has(b) && (nouns.has(a) || (a.endsWith('s') && nouns.has(a.slice(0, -1))))) { add(k); break; } } }
const slang = words.size;
// Namen
for (const loc of ['de', 'de_AT', 'de_CH', 'en', 'fr', 'es', 'it', 'tr', 'pl', 'nl', 'sv', 'hr', 'pt_PT', 'da', 'nb_NO', 'fi', 'ro', 'cs_CZ', 'hu']) { const f = (await import(path.join(dir, `faker/dist/locale/${loc}.js`)).catch(() => ({}))).faker; if (!f) { console.log('fehlt', loc); continue; } const d = f.rawDefinitions.person || {}; for (const k of ['first_name', 'last_name']) for (const l of Object.values(d[k] || {})) if (Array.isArray(l)) l.flat().forEach((n) => typeof n === 'string' && add(n)); }
const names = words.size;
// Orte: Deutschland, Österreich, Schweiz ab 2000 Einwohnern, sonst ab 150.000. Länder auf Deutsch.
for (const c of req('./cities')) if (c.population >= (/^(DE|AT|CH)$/.test(c.country) ? 2000 : 150000)) { add(c.name); add(c.name.replace(/[ -]/g, '')); add(c.name.split(/[ -/(]/)[0]); }
const land = new Intl.DisplayNames('de', { type: 'region', fallback: 'none' }); for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const n = land.of(String.fromCharCode(a, b)); if (n) { add(n); add(n.replace(/[ -]/g, '')); } }
// Eigene Liste: einzelne Wörter und zusammengeschriebene Paare
for (const l of fs.readFileSync(path.join(here, 'extra-words.txt'), 'utf8').split('\n')) if (l && l[0] !== '#') { const t = l.split(/\s+/); t.forEach((w) => { add(w); usual.add(plain(w)); }); }
for (const w of 'cocacola redbull burgerking mcdonalds ritterspiele tzaziki caprisonne mediamarkt pizzahut deutschebahn deutschepost aldisüd aldinord lidlplus rtl zdf ard mdr ndr wdr swr sat bmw vw dhl ups dpd gls kfc hm ikea nba nfl ufc fcbayern bayernmünchen realmadrid manchesterunited manchestercity parissaintgermain borussiadortmund harrypotter starwars startrek gameofthrones breakingbad strangerthings harleydavidson rollsroyce astonmartin alfaromeo landrover dolcegabbana louisvuitton tommyhilfiger calvinklein ralphlauren hugoboss jackjones dreifragezeichen taylorswift edsheeran billieeilish dualipa ladygaga michaeljackson helenefischer legoland phantasialand europapark heidepark disneyland moviepark rittersport merci haribos goldbären gummibärchen tiktok tiktoks netflix spotify'.split(' ')) add(w);
console.log({ base, slang: slang - base, names: names - slang, orteUndEigene: words.size - names, gesamt: words.size });

for (const w of words) if ((freq.get(w) || 0) >= 20) usual.add(w);

// ----- Kleinster Wortbaum (gleiche Enden werden nur einmal gespeichert) -----
const AB = 'abcdefghijklmnopqrstuvwxyzäöü', list = [...words].sort((a, b) => { const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) { const d = AB.indexOf(a[i]) - AB.indexOf(b[i]); if (d) return d; } return a.length - b.length; });
let id = 1; const node = () => ({ id: id++, end: 0, k: [], v: [] }), root = node(), reg = new Map(), path0 = [root]; let prev = '';
const sig = (n) => n.end + ':' + n.k.map((c, i) => c + '>' + n.v[i].id).join();
const close = (down) => { while (path0.length - 1 > down) { const c = path0.pop(), p = path0.at(-1), s = sig(c), old = reg.get(s); if (old) p.v[p.v.length - 1] = old; else reg.set(s, c); } };
for (const w of list) { let n = 0; while (n < w.length && w[n] === prev[n]) n++; close(n); for (let i = n; i < w.length; i++) { const c = node(), p = path0.at(-1); p.k.push(AB.indexOf(w[i])); p.v.push(c); path0.push(c); } path0.at(-1).end = usual.has(w) ? 2 : 1; prev = w; }
close(0);
// Jede Kante: Buchstabe (5 Bit), Wortende (1), letzte Kante des Knotens (1), Wort ist häufig (1), Ziel (Nummer der ersten Kante, 0 = keins)
const first = new Map(), order = []; let at = 1; const visit = [root]; for (let i = 0; i < visit.length; i++) { const n = visit[i]; if (first.has(n) || !n.k.length) continue; first.set(n, at); at += n.k.length; order.push(n); for (const c of n.v) if (!first.has(c)) visit.push(c); }
const out = new Uint32Array(at); for (const n of order) n.k.forEach((c, i) => { const t = n.v[i]; out[first.get(n) + i] = (c | (t.end ? 32 : 0) | (i === n.k.length - 1 ? 64 : 0) | (t.end === 2 ? 128 : 0) | ((first.get(t) || 0) << 8)) >>> 0; });
if (at >= 1 << 24) throw new Error('zu groß');
// Klein ablegen: Die Knoten stehen in der Reihenfolge, in der sie zum ersten Mal vorkommen. Je Kante zwei Bits:
// 0 = endet hier, 1 = führt zum nächsten neuen Knoten, 2 = führt zu einem bekannten, dessen Nummer in refs steht (drei Bytes, spaltenweise).
const N = at - 1, num = new Map(order.map((n, i) => [first.get(n), i])), kind = new Uint8Array(Math.ceil(N / 4)), refs = []; let next = 1;
for (let i = 1; i <= N; i++) { const t = out[i] >>> 8; if (!t) continue; const q = num.get(t); let k = 2; if (q === next) { next++; k = 1; } else refs.push(q); kind[(i - 1) >> 2] |= k << (2 * ((i - 1) & 3)); }
const b64 = (a) => Buffer.from(a).toString('base64'), col = (sh) => refs.map((x) => (x >>> sh) & 255);
fs.writeFileSync(path.join(here, '../js/games/bigdict.js'), `// Großes Wörterbuch für die Wortbombe (${words.size} Wörter, 3 bis ${MAX} Buchstaben, ß als ss). Gebaut mit tools/build-words.mjs, Quellen siehe README.\n// Ein Wortbaum mit ${N} Kanten. Wie er zu lesen ist, steht in tools/build-words.mjs, gelesen wird er in bomb/words.js.\nexport const COUNT = ${words.size};\nexport const EDGES = '${b64(Uint8Array.from(out.subarray(1), (e) => e & 255))}';\nexport const KINDS = '${b64(kind)}';\nexport const REFS = '${b64([...col(0), ...col(8), ...col(16)])}';\n`);
console.log('Kanten', N);

// Gegenprobe: Der gespeicherte Baum enthält genau die Wörter der Liste
let found = 0; const tell = (n, w) => { for (let i = n; i; i++) { const e = out[i], x = w + AB[e & 31]; if (e & 32) { found++; if (!words.has(x)) throw new Error('falsches Wort: ' + x); } if (e >>> 8) tell(e >>> 8, x); if (e & 64) break; } }; tell(1, '');
if (found !== words.size) throw new Error(`nur ${found} Wörter gefunden`); console.log('Gegenprobe stimmt');
