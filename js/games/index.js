// Alle Spiele mit Beschreibung, Aussehen und Abzeichen. LIST bestimmt die Reihenfolge in der Lobby.
//   look: [Verlauf oben, Verlauf unten, Akzent]   best: [Name des Rekords, Einheit, kleiner ist besser]
//   feats: Abzeichen, deren Schlüssel die Regeln in result().feats melden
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

export const META = {
  pool: { name: 'Billard', tagline: 'Zielen, stoßen, versenken', cat: 'action', mount: pool, look: ['#1c6b52', '#0c2f2a', '#ffc65c'], best: ['Längste Serie', 'Kugeln'],
    rules: ['Ziehe über den Tisch, um zu zielen. Dann den Kraftregler rechts herunterziehen und loslassen.', '8-Ball: Versenke deine sieben Kugeln, danach die Acht.', '9-Ball: Triff immer zuerst die niedrigste Zahl. Wer die Neun versenkt, gewinnt.', 'Bei einem Foul darf der andere die Weiße frei hinlegen.', 'Nachläufer und Rückläufer steuern, wohin die Weiße danach rollt.'],
    feats: { serie: ['Lauf', 'Vier Kugeln am Stück'], abgeraeumt: ['Abgeräumt', 'Gewonnen, während der andere noch fünf Kugeln hat'], sauber: ['Saubere Queue', 'Ein Satz ohne Foul'] } },
  golf: { name: 'Minigolf', tagline: 'Zwölf Bahnen voller Tücken', cat: 'action', mount: golf, look: ['#3f9d5d', '#16402f', '#ffd76b'], best: ['Unter Par', 'Bahnen'],
    rules: ['Ihr spielt dieselbe Bahn gleichzeitig und seht den Ball des anderen.', 'Ziehe nach hinten wie bei einer Schleuder und lass los.', 'Sand bremst, Pfeile schieben, Tunnel versetzen dich. Wasser kostet einen Strafschlag.', 'Wer insgesamt weniger Schläge braucht, gewinnt. Nach acht Schlägen ist Schluss.'],
    feats: { ass: ['Ass!', 'Mit einem Schlag eingelocht'], birdie: ['Überflieger', 'Drei Bahnen unter Par'], par: ['Platzreife', 'Eine Runde in Par oder besser'] } },
  tanks: { name: 'Panzer-Duell', tagline: 'Winkel, Wind und dicke Krater', cat: 'action', mount: tanks, look: ['#d9775a', '#3b2145', '#ffd35c'], best: ['Bester Schuss', 'Schaden'],
    rules: ['Ziehe vom Panzer weg, um Winkel und Kraft einzustellen.', 'Der Wind ändert sich nach jedem Schuss.', 'Triff eine Kiste oder fahr hinein: Es gibt eine Extrawaffe.', 'Das Gelände wird zerstört. Ein Erdwall kann dich retten.'],
    feats: { volltreffer: ['Volltreffer', '50 Schaden mit einem Schuss'], scharf: ['Zielwasser', '70 % Trefferquote'], knapp: ['Mit letzter Kraft', 'Gewonnen mit höchstens 15 Leben'] } },
  ships: { name: 'Schiffe versenken', tagline: 'Finde die feindliche Flotte', cat: 'brett', mount: ships, look: ['#1d6f93', '#0b2438', '#ff8a5c'], best: ['Trefferquote', '%'],
    rules: ['Großes Feld, 10 × 10. Platziere fünf Schiffe, die sich nicht berühren.', 'Nach einem Treffer darfst du nochmal schießen.', 'Spezialwaffen: Das Radar zählt Schiffsteile in 3 × 3 Feldern und kostet keinen Zug.', 'Der Torpedo läuft von links durch die Reihe bis zum ersten Schiff. Der Luftangriff trifft drei Felder.', 'Jedes versenkte Schiff bringt eine neue Waffe.'],
    feats: { scharf: ['Scharfschütze', 'Gewonnen mit 50 % Treffern'], unversehrt: ['Unsinkbar', 'Höchstens ein Schiff verloren'] } },
  draw: { name: 'Zeichnen & Raten', tagline: 'Kritzeln, rätseln, lachen', cat: 'worte', mount: draw, look: ['#ff9a5a', '#5a2a5e', '#ffe27a'], best: ['Rekord', 'Punkte'],
    rules: ['Ihr zeichnet abwechselnd. Wähle eins von drei Wörtern oder denk dir selbst eins aus.', 'Wer rät, tippt so viele Ideen ein, wie er will. Je schneller, desto mehr Punkte.', 'Wird das Bild erraten, bekommt auch die zeichnende Person Punkte.', 'Buchstaben und Zahlen malen gilt nicht!'],
    feats: { blick: ['Adlerauge', 'In 15 Sekunden erraten'], kenner: ['Kunstkenner', 'Alle Bilder erraten'] } },
  chess: { name: 'Schach', tagline: 'Das Spiel der Könige', cat: 'brett', mount: chess, look: ['#6f5a8f', '#231a35', '#e9c98f'],
    rules: ['Tippe auf eine Figur, dann auf ein markiertes Feld.', 'Alle Regeln sind dabei: Rochade, en passant, Umwandlung und Remis.', 'Mit Uhr verliert, wessen Zeit zuerst abläuft.'],
    feats: { matt: ['Schachmatt', 'Eine Partie durch Matt gewonnen'], blitzmatt: ['Blitzmatt', 'Matt in höchstens 20 Zügen'], damenlos: ['Königsopfer', 'Gewonnen, obwohl deine Dame fiel'] } },
  cards: { name: 'Letzte Karte', tagline: 'Ablegen, ärgern, gewinnen', cat: 'gluck', mount: cards, look: ['#b8364f', '#3a1030', '#ffc65c'],
    rules: ['Lege Karten mit gleicher Farbe oder gleichem Zeichen ab.', '+2 und +4 lassen den anderen ziehen, danach bist du nochmal dran.', 'Bei der letzten Karte schnell den Knopf drücken, sonst wirst du erwischt!', 'Wer zuerst leer ist, bekommt die Punkte aus der Hand des anderen.', 'Wilde Hausregeln: Plus-Karten lassen sich kontern, eine 7 tauscht die Hände.'],
    feats: { comeback: ['Comeback', 'Gewonnen nach zwölf Karten auf der Hand'], jackpot: ['Jackpot', '100 Punkte in einem Durchgang'], erwischt: ['Erwischt!', 'Den anderen bei der letzten Karte ertappt'] } },
  hunt: { name: 'Wortjagd', tagline: 'Wörter im Buchstabensalat', cat: 'worte', mount: hunt, look: ['#4d7bd6', '#1a2350', '#ffcf5c'], best: ['Rekord', 'Punkte'],
    rules: ['Wische über benachbarte Buchstaben, auch schräg. Jedes Feld zählt pro Wort nur einmal.', 'Ihr habt gleichzeitig zwei Minuten, ab drei Buchstaben.', 'Lange Wörter bringen viel mehr Punkte.', 'Wörter, die nur du gefunden hast, zählen doppelt.'],
    feats: { lang: ['Wortriese', 'Ein Wort mit sieben Buchstaben'], sammler: ['Sammler', '20 Wörter in einer Runde'], hundert: ['Dreistellig', '100 Punkte in einem Spiel'] } },
  connect: { name: 'Vier gewinnt', tagline: 'Der Klassiker, auch mit Bomben', cat: 'brett', mount: connect, look: ['#4a62d8', '#1b1f52', '#ffd35c'],
    rules: ['Tippe auf eine Spalte, dein Stein fällt nach unten.', 'Vier in einer Reihe gewinnen: waagerecht, senkrecht oder schräg.', 'Bombe: sprengt alle Steine im Umkreis, der Rest rutscht nach.', 'Sperre: Der andere darf diese Spalte im nächsten Zug nicht benutzen.'],
    feats: { schraeg: ['Querdenker', 'Mit einer Schrägen gewonnen'], blitz: ['Kurzer Prozess', 'Gewonnen mit höchstens fünf Steinen'] } },
  quiz: { name: 'Quiz-Duell', tagline: '216 Fragen, neun Themen', cat: 'worte', mount: quiz, look: ['#8a4fe0', '#2a1259', '#5ce0d0'], best: ['Rekord', 'Punkte'],
    rules: ['Abwechselnd sucht einer das Thema aus, dann kommen drei Fragen für beide.', 'Richtig gibt 100 Punkte, Tempo bis zu 50 dazu. Ab drei richtigen in Folge gibt es 50 extra.', 'Zwei Joker: 50:50 streicht zwei Antworten, Risiko verdoppelt oder kostet 100.', 'Die letzte Frage zählt doppelt.'],
    feats: { lauf: ['Heißgelaufen', 'Sechs richtige in Folge'], genie: ['Superhirn', '80 % richtig'] } },
  reversi: { name: 'Reversi', tagline: 'Ein Zug dreht alles', cat: 'brett', mount: reversi, look: ['#2a9a70', '#0d3328', '#ffe08a'], best: ['Meiste Steine', ''],
    rules: ['Schließe gegnerische Steine zwischen deinen ein, dann werden sie zu deinen.', 'Mögliche Felder sind markiert. Wer nicht ziehen kann, setzt aus.', 'Tipp: Ecken können nie mehr umgedreht werden.'],
    feats: { ecken: ['Eckenkönig', 'Alle vier Ecken'], erdrutsch: ['Erdrutsch', 'Gewonnen mit 50 Steinen'], lawine: ['Lawine', 'Zehn Steine mit einem Zug'] } },
  dice: { name: 'Würfel-Duell', tagline: 'Pasch, Straße, Fünfling', cat: 'gluck', mount: dice, look: ['#a8323f', '#38121f', '#ffd35c'], best: ['Rekord', 'Punkte'],
    rules: ['Bis zu drei Würfe pro Zug. Tippe Würfel an, um sie zu behalten.', 'Trage danach ein Feld ein. Jedes Feld geht nur einmal.', 'Ab 63 Punkten bei Einer bis Sechser gibt es 35 extra, jeder weitere Fünfling bringt 50.', 'Extra-Würfe: Jeder hat drei Chips für einen vierten Wurf.'],
    feats: { fuenfling: ['Fünfling!', 'Fünf gleiche gewürfelt'], bonus: ['Bonusjäger', '63 Punkte im oberen Teil'], zweifuffzig: ['Hoch hinaus', '250 Punkte in einem Spiel'] } },
  know: { name: 'Kennst du mich?', tagline: 'Wie gut kennt ihr euch?', cat: 'worte', mount: know, look: ['#e2587f', '#4a1540', '#ffd1a8'], best: ['Bester Wert', '%'],
    rules: ['Auswahl: Antworte heimlich für dich, dann schätze dein Gegenüber ein. Treffer: 2 Punkte.', 'Skala: Genau getroffen 2 Punkte, knapp daneben 1.', '„Wer von uns?“: Stimmt ihr gleich ab, bekommt jeder einen Punkt.'],
    feats: { seelen: ['Seelenverwandt', 'Gemeinsam 60 % erreicht'], gedanken: ['Gleiche Welle', 'Viermal in Folge beide richtig'], hellsehen: ['Hellsehen', 'Alles richtig eingeschätzt'] } },
  word: { name: 'Wortduell', tagline: 'Wer knackt das Wort?', cat: 'worte', mount: word, look: ['#2f9e94', '#12343d', '#ffc65c'], best: ['Rekord', 'Punkte'],
    rules: ['Ihr sucht gleichzeitig dasselbe Wort.', 'Türkis: richtig. Gelb: im Wort, aber woanders. Grau: nicht dabei.', 'Je weniger Versuche, desto mehr Punkte. Wer schneller ist, bekommt 15 extra.', 'Es zählen nur echte Wörter aus dem Wörterbuch.'],
    feats: { zwei: ['Gedankenblitz', 'Im zweiten Versuch gelöst'], alle: ['Lückenlos', 'Alle Wörter gelöst'] } },
  reaction: { name: 'Reaktions-Duell', tagline: '14 blitzschnelle Aufgaben', cat: 'action', mount: reaction, look: ['#ffb02e', '#6a2350', '#fff07a'], best: ['Schnellste Ampel', 'ms', true],
    rules: ['Kurze Aufgaben: reagieren, treffen, merken, rechnen, zählen.', 'Jedes Handy misst selbst, die Internetleitung ist also egal.', 'Die letzte Aufgabe zählt doppelt.'],
    feats: { lauf: ['Nicht zu stoppen', 'Vier Aufgaben in Folge'], blitz: ['Blitzfinger', 'Ampel unter 250 ms'], uhr: ['Innere Uhr', 'Höchstens 0,06 s daneben'] } },
  slf: { name: 'Stadt, Land, Fluss', tagline: 'Mit frechen Kategorien', cat: 'worte', mount: slf, look: ['#5a86c9', '#1c2a4a', '#ffd35c'], best: ['Beste Runde', 'Punkte'],
    rules: ['Finde zu jeder Kategorie ein Wort mit dem Buchstaben.', 'Wer alles hat, ruft Stopp und bekommt 5 Punkte. Der andere hat dann noch 12 Sekunden.', 'Nur du hast etwas: 20 Punkte. Verschieden: 10. Gleich: 5.', 'Zweifelhafte Wörter könnt ihr euch gegenseitig streichen.'],
    feats: { stopp: ['Stoppuhr', 'Dreimal zuerst fertig'], einzig: ['Einzigartig', 'Fünfmal als Einziger ein Wort'] } },
  boxes: { name: 'Käsekästchen', tagline: 'Wie früher im Matheheft', cat: 'brett', mount: boxes, look: ['#6d8fd1', '#26305c', '#ffc65c'], best: ['Längste Kette', 'Kästchen'],
    rules: ['Ziehe abwechselnd eine Linie zwischen zwei Punkten.', 'Wer ein Kästchen schließt, bekommt es und ist nochmal dran.', 'Halte den Finger gedrückt und schiebe, um genau zu zielen.', 'Gold & Fallen: Goldkästchen zählen 3, Fallen ziehen 2 ab.'],
    feats: { kette: ['Kettenreaktion', 'Acht Kästchen am Stück'], doppelt: ['Haushoch', 'Doppelt so viele Punkte'] } },
  memory: { name: 'Memory', tagline: 'Aufgepasst, was wo liegt', cat: 'gluck', mount: memory, look: ['#8f6be8', '#2b1a55', '#ffd35c'], best: ['Längste Serie', 'Paare'],
    rules: ['Decke zwei Karten auf. Gleich? Dann gehört dir das Paar und du bist nochmal dran.', 'Wer die meisten Paare hat, gewinnt.', 'Wirbelwind: Nach jedem dritten Fehlversuch tauschen zwei Karten den Platz.'],
    feats: { serie: ['Auf Zack', 'Vier Paare am Stück'], elefant: ['Elefantengedächtnis', 'Jeder zweite Versuch ein Treffer'] } },
};
for (const [id, m] of Object.entries(META)) { m.icon = I[id]; m.options = GAMES[id].options || {}; }
export const CATS = { action: 'Action', brett: 'Strategie', worte: 'Köpfchen', gluck: 'Glück & Gedächtnis' };
export const LIST = Object.keys(CATS).flatMap((c) => Object.keys(META).filter((id) => META[id].cat === c));
