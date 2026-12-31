// Alle Spiele mit Beschreibung und Aussehen. LIST bestimmt die Reihenfolge in der Lobby.
//   look: [Verlauf oben, Verlauf unten, Akzent]   best: [Name des Rekords, Einheit, kleiner ist besser]
//   rules: kurze Anleitung für die Spielseite   calm: Punkte oben nicht feiern
import { GAME_ICONS as I } from '../ui/icons.js';
import { GAMES } from './rules.js';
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
import pool from './pool/view.js';
import golf from './golf/view.js';
import tanks from './tanks/view.js';
import chess from './chess/view.js';
import hunt from './hunt/view.js';
import reversi from './reversi/view.js';
import bomb from './bomb/view.js';
import cups from './cups/view.js';
import darts from './darts/view.js';
import checkers from './checkers/view.js';
import mill from './mill/view.js';
import mancala from './mancala/view.js';
import hangman from './hangman/view.js';
import emoji from './emoji/view.js';

export const META = {
  bomb: { name: 'Wortbombe', tagline: 'Schnell ein Wort, sonst knallt es!', cat: 'worte', mount: bomb, look: ['#c2413b', '#2a1230', '#ffc65c'], best: ['Längstes Wort', 'Buchstaben'],
    rules: ['Auf der Bombe stehen Buchstaben. Nenne ein Wort, das so anfängt, dann ist der andere dran.', 'Jedes Wort zählt nur einmal. Bloße andere Endungen wie KATZE und KATZEN gelten als gleich.', 'Fällt dir nichts ein, explodiert die Bombe und du verlierst ein Herz.', 'Erst ein Buchstabe, dann zwei, dann drei, und die Zündschnur wird immer kürzer.', 'Ab 10 Buchstaben klaut dein Wort dem anderen 2 Sekunden.'] },
  emoji: { name: 'Emoji-Rätsel', tagline: 'Was soll das heißen?', cat: 'worte', mount: emoji, look: ['#e08a2e', '#4a1a3f', '#fff07a'], best: ['Rekord', 'Punkte'],
    rules: ['Beide sehen dieselben Emojis. Tippe, was gemeint ist.', 'Je schneller, desto mehr Punkte. Nach und nach tauchen Buchstaben auf.', 'Hat einer die Lösung, bleiben dem anderen noch 12 Sekunden.'] },
  hangman: { name: 'Galgenmännchen', tagline: 'Acht Ballons, ein Krokodil', cat: 'worte', mount: hangman, look: ['#3f8fc4', '#173050', '#ffc65c'], best: ['Rekord', 'Punkte'],
    rules: ['Denkt euch Wörter füreinander aus und ratet dann gleichzeitig.', 'Jeder falsche Buchstabe lässt einen Ballon platzen. Beim achten geht es ins Wasser.', 'Gelöst bringt 100 Punkte, jeder Fehler kostet 8. Wer zuerst fertig ist, bekommt 20 extra.', 'Knackt der andere dein Wort nicht, bekommst du 40 Punkte.'] },
  cups: { name: 'Becherwurf', tagline: 'Wischen, werfen, plopp', cat: 'action', mount: cups, look: ['#b8433f', '#2b1238', '#ffc65c'], best: ['Längste Serie', 'Treffer'],
    rules: ['Wisch vom Ball nach oben. Die Richtung zielt, die Länge bestimmt die Weite.', 'Du hast zwei Bälle pro Zug. Beide drin? Dann bist du nochmal dran.', 'Getroffene Becher verschwinden, bei 6, 3 und 1 rückt der Rest zusammen.', 'Wer zuerst alle Becher des anderen trifft, gewinnt.'] },
  darts: { name: 'Dart', tagline: 'Ruhige Hand gesucht', cat: 'action', mount: darts, calm: true, look: ['#2f7f63', '#14202b', '#ffe27a'], best: ['Bester Zug', 'Punkte'],
    rules: ['Finger auf die Scheibe halten: Das Fadenkreuz erscheint darüber. Loslassen wirft.', 'Warte kurz, dann wird die Hand ruhiger. Zögerst du zu lange, zittert sie wieder.', 'Der schmale innere Ring zählt dreifach, der äußere doppelt.', 'Drei Pfeile pro Zug. Wer genau auf null kommt, gewinnt. Zu viel zählt nicht.'] },
  pool: { name: 'Billard', tagline: 'Zielen, stoßen, versenken', cat: 'action', mount: pool, look: ['#1c6b52', '#0c2f2a', '#ffc65c'], best: ['Längste Serie', 'Kugeln'],
    rules: ['Ziehe über den Tisch, um zu zielen. Dann den Kraftregler rechts herunterziehen und loslassen.', '8-Ball: Versenke deine sieben Kugeln, danach die Acht.', '9-Ball: Triff immer zuerst die niedrigste Zahl. Wer die Neun versenkt, gewinnt.', 'Bei einem Foul darf der andere die Weiße frei hinlegen.', 'Nachläufer und Rückläufer steuern, wohin die Weiße danach rollt.'] },
  golf: { calm: true, name: 'Minigolf', tagline: 'Zwölf Bahnen voller Tücken', cat: 'action', mount: golf, look: ['#3f9d5d', '#16402f', '#ffd76b'], best: ['Unter Par', 'Bahnen'],
    rules: ['Ihr spielt dieselbe Bahn gleichzeitig und seht den Ball des anderen.', 'Ziehe nach hinten wie bei einer Schleuder und lass los.', 'Sand bremst, Pfeile schieben, Tunnel versetzen dich. Wasser kostet einen Strafschlag.', 'Wer insgesamt weniger Schläge braucht, gewinnt. Nach acht Schlägen ist Schluss.'] },
  tanks: { calm: true, name: 'Panzer-Duell', tagline: 'Winkel, Wind und dicke Krater', cat: 'action', mount: tanks, look: ['#d9775a', '#3b2145', '#ffd35c'], best: ['Bester Schuss', 'Schaden'],
    rules: ['Ziehe vom Panzer weg, um Winkel und Kraft einzustellen.', 'Der Wind ändert sich nach jedem Schuss.', 'Triff eine Kiste oder fahr hinein: Es gibt eine Extrawaffe.', 'Das Gelände wird zerstört. Ein Erdwall kann dich retten.'] },
  ships: { name: 'Schiffe versenken', tagline: 'Finde die feindliche Flotte', cat: 'brett', mount: ships, look: ['#1d6f93', '#0b2438', '#ff8a5c'], best: ['Trefferquote', '%'],
    rules: ['Großes Feld, 10 × 10. Platziere fünf Schiffe, die sich nicht berühren.', 'Nach einem Treffer darfst du nochmal schießen.', 'Spezialwaffen: Das Radar zählt Schiffsteile in 3 × 3 Feldern und kostet keinen Zug.', 'Der Torpedo läuft von links durch die Reihe bis zum ersten Schiff. Der Luftangriff trifft drei Felder.', 'Jedes versenkte Schiff bringt eine neue Waffe.'] },
  draw: { name: 'Zeichnen & Raten', tagline: 'Kritzeln, rätseln, lachen', cat: 'worte', mount: draw, look: ['#ff9a5a', '#5a2a5e', '#ffe27a'], best: ['Rekord', 'Punkte'],
    rules: ['Ihr zeichnet abwechselnd. Wähle aus drei Wörtern: Knifflige bringen doppelte Punkte. Oder nimm ein eigenes.', 'Wer rät, tippt so viele Ideen ein, wie er will. Je schneller, desto mehr Punkte.', 'Nach und nach tauchen Buchstaben auf. Wer zeichnet, bekommt die Hälfte der Punkte dazu.', 'Buchstaben und Zahlen malen gilt nicht!'] },
  chess: { name: 'Schach', tagline: 'Das Spiel der Könige', cat: 'brett', mount: chess, look: ['#6f5a8f', '#231a35', '#e9c98f'],
    rules: ['Tippe auf eine Figur, dann auf ein markiertes Feld.', 'Alle Regeln sind dabei: Rochade, en passant, Umwandlung und Remis.', 'Mit Uhr verliert, wessen Zeit zuerst abläuft.'] },
  cards: { name: 'Letzte Karte', tagline: 'Ablegen, ärgern, gewinnen', cat: 'gluck', mount: cards, look: ['#b8364f', '#3a1030', '#ffc65c'],
    rules: ['Lege Karten mit gleicher Farbe oder gleichem Zeichen ab.', '+2 und +4 lassen den anderen ziehen, danach bist du nochmal dran.', 'Bei der letzten Karte schnell den Knopf drücken, sonst wirst du erwischt!', 'Wer zuerst leer ist, bekommt die Punkte aus der Hand des anderen.', 'Wilde Hausregeln: Plus-Karten lassen sich kontern, eine 7 tauscht die Hände.'] },
  hunt: { name: 'Wortjagd', tagline: 'Wörter im Buchstabensalat', cat: 'worte', mount: hunt, look: ['#4d7bd6', '#1a2350', '#ffcf5c'], best: ['Rekord', 'Punkte'],
    rules: ['Wische über benachbarte Buchstaben, auch schräg. Jedes Feld zählt pro Wort nur einmal.', 'Ihr habt gleichzeitig zwei Minuten, ab drei Buchstaben.', 'Lange Wörter bringen viel mehr Punkte.', 'Wörter, die nur du gefunden hast, zählen doppelt.'] },
  checkers: { name: 'Dame', tagline: 'Schlagen ist Pflicht', cat: 'brett', mount: checkers, look: ['#a4552f', '#2b1420', '#ffc65c'], best: ['Längste Kette', 'Steine'],
    rules: ['Steine ziehen schräg nach vorn auf ein freies dunkles Feld.', 'Steht ein Gegner davor und dahinter ist frei, musst du ihn überspringen. Geht es weiter, schlägst du gleich weiter.', 'Am anderen Rand wird dein Stein zur Dame. Sie zieht und schlägt beliebig weit in alle Richtungen.', 'Wer keine Steine oder keinen Zug mehr hat, verliert.'] },
  mill: { name: 'Mühle', tagline: 'Drei in einer Reihe', cat: 'brett', mount: mill, look: ['#8a7a3a', '#2a2413', '#ffd35c'], best: ['Meiste Steine geraubt', ''],
    rules: ['Erst setzt ihr abwechselnd eure neun Steine, danach zieht ihr sie entlang der Linien.', 'Drei eigene Steine auf einer Linie sind eine Mühle: Nimm dem anderen einen Stein weg.', 'Steine in einer Mühle sind geschützt, solange es andere gibt.', 'Mit nur noch drei Steinen darfst du springen. Mit zweien hast du verloren.'] },
  mancala: { name: 'Kalaha', tagline: 'Steine säen, Steine klauen', cat: 'brett', mount: mancala, look: ['#b07a3c', '#33200f', '#8be0c0'], best: ['Meiste Steine', ''],
    rules: ['Tippe auf eine deiner Mulden links. Die Steine wandern einzeln reihum weiter.', 'Landet der letzte Stein in deinem Lager unten, bist du nochmal dran.', 'Landet er in einer leeren eigenen Mulde, klaust du alles gegenüber.', 'Ist eine Seite leer, ist Schluss. Die meisten Steine im Lager gewinnen.'] },
  connect: { name: 'Vier gewinnt', tagline: 'Der Klassiker, auch mit Bomben', cat: 'brett', mount: connect, look: ['#4a62d8', '#1b1f52', '#ffd35c'],
    rules: ['Tippe auf eine Spalte, dein Stein fällt nach unten.', 'Vier in einer Reihe gewinnen: waagerecht, senkrecht oder schräg.', 'Bombe: sprengt alle Steine im Umkreis, der Rest rutscht nach.', 'Sperre: Der andere darf diese Spalte im nächsten Zug nicht benutzen.'] },
  quiz: { name: 'Quiz-Duell', tagline: 'Fünf Runden, immer schwerer', cat: 'worte', mount: quiz, look: ['#8a4fe0', '#2a1259', '#5ce0d0'], best: ['Rekord', 'Punkte'],
    rules: ['Fünf Runden: Aufwärmen, Blitzrunde, Themenrunde, Schätzen und Finale. Es wird immer schwerer.', 'Richtig bringt 100 bis 200 Punkte, schnelle Antworten mehr. Ab drei richtigen in Folge gibt es 50 extra.', 'Zwei Joker: 50:50 streicht zwei Antworten, Risiko verdoppelt oder kostet Punkte.', 'Im Finale setzt ihr eure Punkte. So kann sich das Blatt bis zuletzt wenden.'] },
  reversi: { name: 'Reversi', tagline: 'Ein Zug dreht alles', cat: 'brett', mount: reversi, look: ['#2a9a70', '#0d3328', '#ffe08a'], best: ['Meiste Steine', ''],
    rules: ['Schließe gegnerische Steine zwischen deinen ein, dann werden sie zu deinen.', 'Mögliche Felder sind markiert. Wer nicht ziehen kann, setzt aus.', 'Tipp: Ecken können nie mehr umgedreht werden.'] },
  dice: { name: 'Würfel-Duell', tagline: 'Pasch, Straße, Fünfling', cat: 'gluck', mount: dice, look: ['#a8323f', '#38121f', '#ffd35c'], best: ['Rekord', 'Punkte'],
    rules: ['Bis zu drei Würfe pro Zug. Tippe Würfel an, um sie zu behalten.', 'Trage danach ein Feld ein. Jedes Feld geht nur einmal.', 'Ab 63 Punkten bei Einer bis Sechser gibt es 35 extra, jeder weitere Fünfling bringt 50.', 'Extra-Würfe: Jeder hat drei Chips für einen vierten Wurf.'] },
  know: { name: 'Kennst du mich?', tagline: 'Wie gut kennt ihr euch?', cat: 'worte', mount: know, look: ['#e2587f', '#4a1540', '#ffd1a8'], best: ['Bester Wert', '%'],
    rules: ['Auswahl: Antworte heimlich für dich, dann schätze dein Gegenüber ein. Treffer: 2 Punkte.', 'Skala: Genau getroffen 2 Punkte, knapp daneben 1.', '„Wer von uns?“: Stimmt ihr gleich ab, bekommt jeder einen Punkt.'] },
  word: { name: 'Wortduell', tagline: 'Wer knackt das Wort?', cat: 'worte', mount: word, look: ['#2f9e94', '#12343d', '#ffc65c'], best: ['Rekord', 'Punkte'],
    rules: ['Ihr sucht gleichzeitig dasselbe Wort.', 'Türkis: richtig. Gelb: im Wort, aber woanders. Grau: nicht dabei.', 'Je weniger Versuche, desto mehr Punkte. Wer schneller ist, bekommt 15 extra.', 'Es zählen nur echte Wörter aus dem Wörterbuch.'] },
  reaction: { name: 'Reaktions-Duell', tagline: '14 blitzschnelle Aufgaben', cat: 'action', mount: reaction, look: ['#ffb02e', '#6a2350', '#fff07a'], best: ['Schnellste Ampel', 'ms', true],
    rules: ['Kurze Aufgaben: reagieren, treffen, merken, rechnen, zählen.', 'Jedes Handy misst selbst, die Internetleitung ist also egal.', 'Die letzte Aufgabe zählt doppelt.'] },
  slf: { name: 'Stadt, Land, Fluss', tagline: 'Mit frechen Kategorien', cat: 'worte', mount: slf, look: ['#5a86c9', '#1c2a4a', '#ffd35c'], best: ['Beste Runde', 'Punkte'],
    rules: ['Finde zu jeder Kategorie ein Wort mit dem Buchstaben.', 'Wer alles hat, ruft Stopp und bekommt 5 Punkte. Der andere hat dann noch 12 Sekunden.', 'Nur du hast etwas: 20 Punkte. Verschieden: 10. Gleich: 5.', 'Zweifelhafte Wörter könnt ihr euch gegenseitig streichen.'] },
  boxes: { name: 'Käsekästchen', tagline: 'Wie früher im Matheheft', cat: 'brett', mount: boxes, look: ['#6d8fd1', '#26305c', '#ffc65c'], best: ['Längste Kette', 'Kästchen'],
    rules: ['Ziehe abwechselnd eine Linie zwischen zwei Punkten.', 'Wer ein Kästchen schließt, bekommt es und ist nochmal dran.', 'Halte den Finger gedrückt und schiebe, um genau zu zielen.', 'Gold & Fallen: Goldkästchen zählen 3, Fallen ziehen 2 ab.'] },
  memory: { name: 'Memory', tagline: 'Aufgepasst, was wo liegt', cat: 'gluck', mount: memory, look: ['#8f6be8', '#2b1a55', '#ffd35c'], best: ['Längste Serie', 'Paare'],
    rules: ['Decke zwei Karten auf. Gleich? Dann gehört dir das Paar und du bist nochmal dran.', 'Wer die meisten Paare hat, gewinnt.', 'Wirbelwind: Nach jedem dritten Fehlversuch tauschen zwei Karten den Platz.'] },
};
for (const [id, m] of Object.entries(META)) { m.icon = I[id]; m.options = GAMES[id].options || {}; }
export const CATS = { action: 'Action', brett: 'Strategie', worte: 'Köpfchen', gluck: 'Glück & Gedächtnis' };
export const LIST = Object.keys(CATS).flatMap((c) => Object.keys(META).filter((id) => META[id].cat === c));
