// Alle Spiele mit Beschreibung und Darstellung. Reihenfolge = Reihenfolge in der Lobby.
import { GAME_ICONS as I } from '../ui/icons.js';
import connect from './connect/view.js';
import know from './know/view.js';
import reaction from './reaction/view.js';
import draw from './draw/view.js';
import ships from './ships/view.js';
import memory from './memory/view.js';
import word from './word/view.js';
import boxes from './boxes/view.js';
import dice from './dice/view.js';
import cards from './cards/view.js';
import quiz from './quiz/view.js';
import slf from './slf/view.js';

export const META = {
  draw: { name: 'Zeichnen & Raten', tagline: 'Kritzeln, rätseln, lachen', time: 'etwa 8 Minuten', icon: I.draw, mount: draw, rules: ['Ihr zeichnet abwechselnd, jeder dreimal.', 'Wer rät, tippt so viele Ideen ein, wie er will. Je schneller, desto mehr Punkte.', 'Buchstaben und Zahlen malen gilt nicht!'] },
  know: { name: 'Kennst du mich?', tagline: 'Wie gut kennt ihr euch?', time: 'etwa 5 Minuten', icon: I.know, mount: know, rules: ['Ihr beantwortet beide heimlich dieselbe Frage über euch selbst.', 'Dann tippst du, was dein Gegenüber geantwortet hat.', 'Sieben Fragen, ein Punkt pro Treffer.'] },
  cards: { name: 'Letzte Karte', tagline: 'Ablegen, ärgern, gewinnen', time: 'etwa 5 Minuten', icon: I.cards, mount: cards, rules: ['Lege Karten mit gleicher Farbe oder gleichem Zeichen ab.', '+2 und +4 lassen den anderen ziehen, danach bist du nochmal dran.', 'Bei der letzten Karte schnell den Knopf drücken, sonst wirst du erwischt!'] },
  connect: { name: 'Vier gewinnt', tagline: 'Der Klassiker', time: 'etwa 3 Minuten', icon: I.connect, mount: connect, rules: ['Tippe auf eine Spalte, dein Stein fällt nach unten.', 'Wer zuerst vier in einer Reihe hat, gewinnt: waagerecht, senkrecht oder schräg.'] },
  reaction: { name: 'Reaktions-Duell', tagline: 'Sieben schnelle Aufgaben', time: 'etwa 4 Minuten', icon: I.reaction, mount: reaction, rules: ['Sieben kurze Aufgaben: reagieren, treffen, zählen, rechnen.', 'Jedes Handy misst selbst, die Internetleitung ist also egal.', 'Wer die Aufgabe besser löst, bekommt den Punkt.'] },
  ships: { name: 'Schiffe versenken', tagline: 'Finde die Flotte', time: 'etwa 6 Minuten', icon: I.ships, mount: ships, rules: ['Platziere fünf Schiffe. Sie dürfen sich nicht berühren.', 'Nach einem Treffer darfst du nochmal schießen.', 'Wer zuerst alle Schiffe versenkt, gewinnt.'] },
  word: { name: 'Wortduell', tagline: 'Wer knackt das Wort?', time: 'etwa 6 Minuten', icon: I.word, mount: word, rules: ['Ihr sucht gleichzeitig dasselbe Wort mit fünf Buchstaben.', 'Türkis: richtig. Gelb: im Wort, aber woanders. Grau: nicht dabei.', 'Weniger Versuche gewinnen, bei Gleichstand zählt das Tempo. Drei Runden.'] },
  quiz: { name: 'Quiz-Duell', tagline: 'Acht Fragen, Tempo zählt', time: 'etwa 3 Minuten', icon: I.quiz, mount: quiz, rules: ['Ihr bekommt gleichzeitig dieselbe Frage und habt 15 Sekunden.', 'Richtig gibt 100 Punkte, Tempo bis zu 50 dazu.'] },
  slf: { name: 'Stadt, Land, Fluss', tagline: 'Mit frechen Kategorien', time: 'etwa 6 Minuten', icon: I.slf, mount: slf, rules: ['Finde zu jeder Kategorie ein Wort mit dem Buchstaben.', 'Wer alles hat, ruft Stopp. Der andere hat dann noch 12 Sekunden.', 'Nur du hast etwas: 20 Punkte. Verschieden: 10. Gleich: 5.', 'Zweifelhafte Wörter könnt ihr euch gegenseitig streichen.'] },
  dice: { name: 'Würfel-Duell', tagline: 'Pasch, Straße, Fünfling', time: 'etwa 12 Minuten', icon: I.dice, mount: dice, rules: ['Bis zu drei Würfe pro Zug. Tippe Würfel an, um sie zu behalten.', 'Trage danach ein Feld ein. Jedes Feld geht nur einmal.', 'Ab 63 Punkten bei Einer bis Sechser gibt es 35 extra.'] },
  boxes: { name: 'Käsekästchen', tagline: 'Linie für Linie', time: 'etwa 5 Minuten', icon: I.boxes, mount: boxes, rules: ['Ziehe abwechselnd eine Linie zwischen zwei Punkten.', 'Wer ein Kästchen schließt, bekommt es und ist nochmal dran.', 'Halte den Finger gedrückt und schiebe, um genau zu zielen.'] },
  memory: { name: 'Memory', tagline: '15 Paare, ein Gedächtnis', time: 'etwa 5 Minuten', icon: I.memory, mount: memory, rules: ['Decke zwei Karten auf. Gleich? Dann gehört dir das Paar und du bist nochmal dran.', 'Wer die meisten Paare hat, gewinnt.'] },
};
export const LIST = Object.keys(META);
