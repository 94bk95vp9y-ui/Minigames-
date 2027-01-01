// Tauziehen: lauter Fragen mit zwei Antworten, immer fünf von einer Sorte. Jede ist [Text, links, rechts, richtig (0|1), Zusatz].
import { LANDS, FACTS, flag } from '../quiz/shows.js';
const SPELL = `Rhythmus:Rythmus|Standard:Standart|Interesse:Interresse|Terrasse:Terasse|Reparatur:Reperatur|Portemonnaie:Portmonaie|Karussell:Karusell|Galerie:Gallerie|Maschine:Maschiene|Weihnachten:Weinachten|Lizenz:Lizens|nämlich:nähmlich|Dilettant:Dilletant|Satellit:Sattelit|Widerstand:Wiederstand|Fahrrad:Farrad|Zucchini:Zuchini|Brokkoli:Brocolli|Entgelt:Entgeld|Gelatine:Gellatine|Verwandtschaft:Verwandschaft|Apparat:Aparat|Appetit:Apettit|Grammatik:Gramatik|Lappalie:Lapalie|Detektiv:Detektief|Libyen:Lybien|Kaktus:Kacktus|Spaghetti:Spagetti|Adresse:Addresse|ekelig:eckelig|Ingenieur:Ingeneur|Koryphäe:Koriphäe|Hygiene:Hygene|Labyrinth:Labyrint|Konkurrenz:Konkurenz|Toilette:Toillette|ziemlich:ziehmlich|Delegation:Deligation|Allergie:Alergie|Kommission:Komission|Millionär:Milionär|Stegreif:Stehgreif|seelisch:selisch|vielleicht:villeicht|Rückgrat:Rückrat|brillant:brilliant|Akquise:Aquise|Akkordeon:Akordeon|Barbecue:Barbeque|Parallele:Paralelle|separat:seperat|Zylinder:Zilinder|Quarantäne:Quarantene|Pinnwand:Pinwand|unentgeltlich:unentgeldlich|Attrappe:Atrappe|Chauffeur:Schoffeur`.split('|').map((x) => x.split(':'));
const BACK = 'Hase:Hose|Regen:Segen|Lampe:Rampe|Katze:Tatze|Blume:Pflaume|Sonne:Tonne|Tisch:Fisch|Kaffee:Kasse|Nadel:Nagel|Hund:Mund|Brot:Boot|Maus:Haus|Ente:Ernte|Apfel:Gipfel|Birne:Stirn|Gabel:Kabel|Löffel:Koffer|Zebra:Zange|Kamel:Kanal|Tiger:Tipper|Pizza:Pinsel|Salat:Spinat|Urlaub:Ahorn|Strand:Sand|Koffer:Kiefer|Gitarre:Zigarre|Banane:Balkan|Kirsche:Kirche|Rakete:Tapete|Pirat:Pilot|Wecker:Becher|Schule:Schaufel|Lehrer:Lehre|Kuchen:Küken|Butter:Mutter|Honig:König|Flasche:Tasche'.split('|').map((x) => x.split(':'));
const ALPHA = 'Affe:Apfel|Hund:Huhn|Sonne:Sommer|Katze:Kater|Tisch:Tasse|Blume:Bluse|Maus:Mauer|Wolke:Wolle|Kiste:Kissen|Brot:Brett|Lampe:Lamm|Stein:Stern|Rose:Rost|Fisch:Finger|Nase:Nagel|Hose:Honig|Garten:Gabel|Berg:Besen|Pferd:Pfeil|Schiff:Schild|Zahn:Zange|Dach:Dachs|Wand:Wald|Kopf:Korb|Milch:Mitte|Regen:Regal|Insel:Igel|Ofen:Ohr|Turm:Turnen|Vogel:Vulkan'.split('|').map((x) => x.split(':'));
const INKS = ['rot', 'blau', 'grün', 'gelb'], COUNT = ['🍎🍐', '🐶🐺', '⚽🏀', '🌞🌝', '🐸🐲', '🍓🍒', '🚗🚙', '🐻🐨', '🌸🌺', '🎈🏮'].map((x) => [...x]);
const pick = (x, l) => l[x.int(l.length)], two = (x, q, good, bad, extra) => { const r = x.int(2); return [q, ...(r ? [String(bad), String(good)] : [String(good), String(bad)]), r, ...(extra ? [extra] : [])]; };
const clock = (m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
// name: kurze Anweisung, die während der fünf Fragen stehen bleibt
export const KINDS = {
  rechnen: { name: 'Kopfrechnen', make(x) {
    const a = 2 + x.int(8), b = 3 + x.int(7), t = x.int(3); if (t === 0) return two(x, `${a} × ${b}`, a * b, a * b + pick(x, [a, -a, b, -b, 2, -2].filter((d) => a * b + d > 0)));
    const c = 11 + x.int(60), d = 6 + x.int(33); if (t === 1) return two(x, `${c} + ${d}`, c + d, c + d + pick(x, [10, -10, 1, -1, 2])); const e = c + d; return two(x, `${e} − ${d}`, c, c + pick(x, [10, -10, 1, -1, 2].filter((z) => c + z > 0)));
  } },
  mehr: { name: 'Was ist mehr?', make(x) { let a, b, c, d; do { a = 2 + x.int(8); b = 2 + x.int(8); c = 2 + x.int(8); d = 2 + x.int(8); } while (a * b === c * d || Math.abs(a * b - c * d) > 12); return two(x, '', ...(a * b > c * d ? [`${a} × ${b}`, `${c} × ${d}`] : [`${c} × ${d}`, `${a} × ${b}`])); } },
  flagge: { name: 'Welches Land?', make(x) { const a = pick(x, LANDS); let b; do { b = pick(x, LANDS); } while (b === a || b[3] !== a[3]); return two(x, flag(a[1]), a[0], b[0], 'gross'); } },
  haupt: { name: 'Welche Hauptstadt?', make(x) { const a = pick(x, LANDS); let b; do { b = pick(x, LANDS); } while (b === a || b[3] !== a[3]); return two(x, a[0], a[2], b[2]); } },
  farbe: { name: 'Farbe der Schrift?', make(x) { const [ink, word, other] = x.shuffle(INKS); return two(x, word.toUpperCase(), ink, x.int(3) ? word : other, 'ink-' + INKS.indexOf(ink)); } },
  abc: { name: 'Was kommt im Alphabet zuerst?', make(x) { const [a, b] = pick(x, ALPHA), l = a.localeCompare(b, 'de') < 0; return two(x, '', l ? a : b, l ? b : a); } },
  zahl: { name: 'Zählen', make(x) { const [a, b] = x.shuffle(pick(x, COUNT)), n = 4 + x.int(6), m = 2 + x.int(4); return two(x, x.shuffle([...Array(n).fill(a), ...Array(m).fill(b)]).join(''), `${n} ${a}`, `${n + pick(x, [1, -1])} ${a}`, 'viel'); } },
  recht: { name: 'Was ist richtig geschrieben?', make: (x) => two(x, '', ...pick(x, SPELL)) },
  uhr: { name: 'Wie spät ist es dann?', make(x) { const t = (7 + x.int(14)) * 60 + 5 * x.int(12), d = pick(x, [20, 25, 35, 40, 45, 50, 55]); return two(x, `${clock(t)} + ${d} Minuten`, clock(t + d), clock(t + d + pick(x, [10, -10, 60, 5]))); } },
  rueck: { name: 'Lies es rückwärts', make(x) { const [a, b] = pick(x, BACK), l = x.int(2); return two(x, [...(l ? a : b).toUpperCase()].reverse().join(''), l ? a : b, l ? b : a); } },
  wahr: { name: 'Stimmt das?', make(x) { const [q, r] = pick(x, FACTS.filter((f) => f[0].length < 42)); return [q, 'Stimmt', 'Quatsch', r ? 0 : 1, 'satz']; } },
};
// Eine lange Liste mit immer fünf Aufgaben derselben Sorte; keine Sorte kommt zweimal hintereinander, keine Aufgabe doppelt.
export const RUN = 5;
export function tasks(x, runs) {
  const list = [], seen = new Set(); let order = [];
  for (let i = 0; i < runs; i++) {
    if (!order.length) { const last = list.at(-1)?.[0]; order = x.shuffle(Object.keys(KINDS)); if (order[0] === last) order.push(order.shift()); }
    const k = order.shift(); for (let j = 0; j < RUN; j++) { let t, n = 0; do t = KINDS[k].make(x); while (seen.has(k + [t[0], ...[t[1], t[2]].sort()].join()) && n++ < 20); seen.add(k + [t[0], ...[t[1], t[2]].sort()].join()); list.push([k, ...t]); }
  }
  return list;
}
