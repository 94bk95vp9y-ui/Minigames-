// Alle Spiele mit Beschreibung und Aussehen. LIST bestimmt die Reihenfolge in der Lobby.
//   Farben und Plakatmotiv stehen in js/ui/art.js.   best: [Name des Rekords, Einheit, kleiner ist besser]
//   rules: kurze Anleitung für die Spielseite   calm: Punkte oben nicht feiern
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
import stack from './stack/view.js';
import flap from './flap/view.js';
import fruit from './fruit/view.js';
import mines from './mines/view.js';
import rps from './rps/view.js';
import bluff from './bluff/view.js';
import canvas from './canvas/view.js';
import puzzle from './puzzle/view.js';
import meld from './meld/view.js';
import wave from './wave/view.js';
import touch from './touch/view.js';
import monster from './monster/view.js';
import swipe from './swipe/view.js';
import talk from './talk/view.js';
import story from './story/view.js';
import wheel from './wheel/view.js';

export const META = {
  stack: { calm: true, name: 'Hochstapler', tagline: 'Ein Tipp, eine Etage', cat: 'action', neu: true, mount: stack, best: ['Höchster Turm', 'Etagen'],
    rules: ['Ihr baut gleichzeitig. Tippe genau dann, wenn die Etage über dem Turm schwebt.', 'Was übersteht, bricht ab, und der Turm wird schmaler.', 'Perfekt getroffen: nichts geht verloren. Ab drei Perfekten in Folge wird er wieder breiter.', 'Die Linie zeigt, wie hoch der andere ist. Der höhere Turm gewinnt.'] },
  flap: { calm: true, name: 'Flattermann', tagline: 'Tippen, flattern, fluchen', cat: 'action', neu: true, mount: flap, best: ['Rekord', 'Tore'],
    rules: ['Jeder Tipp ist ein Flügelschlag. Flieg durch die Lücken.', 'Ihr habt dieselbe Strecke und seht einander als blassen Vogel.', 'Mit der Zeit wird es schneller und enger.', 'Wer weiter kommt, gewinnt.'] },
  fruit: { calm: true, name: 'Obstsalat', tagline: 'Gleiches Obst wird größer', cat: 'action', neu: true, mount: fruit, best: ['Rekord', 'Punkte'],
    rules: ['Ziehe hin und her und lass los: Das Obst fällt.', 'Zwei gleiche Früchte verschmelzen zur nächstgrößeren. Ganz am Ende wartet die Melone.', 'Ab einem Apfel bekommt der andere einen Stein in die Kiste. Verschmelzen in der Nähe räumt Steine weg.', 'Die meisten Punkte gewinnen. Bleibt Obst über der Linie liegen, ist deine Kiste zu.'] },
  mines: { name: 'Minensucher', tagline: 'Diesmal willst du sie finden', cat: 'brett', neu: true, mount: mines, best: ['Längste Serie', 'Minen'],
    rules: ['Zahlen verraten, wie viele Minen direkt daneben liegen, auch schräg.', 'Du willst die Minen finden: Ein Treffer gehört dir und du bist nochmal dran.', 'Daneben? Dann ist der andere dran, und er sieht deine Zahl auch.', 'Wer hinten liegt, darf einmal das Radar nutzen: Es deckt 3 × 3 Felder auf.'] },
  rps: { name: 'Schnick Schnack Schnuck', tagline: 'Wer macht den Abwasch?', cat: 'gluck', neu: true, mount: rps, best: ['Längste Serie', 'Siege'],
    rules: ['Wählt gleichzeitig ein Zeichen. Aufgedeckt wird erst, wenn beide fertig sind.', 'Schere schlägt Papier, Papier schlägt Stein, Stein schlägt Schere.', 'Mit Brunnen: Schere und Stein fallen hinein, Papier deckt ihn zu.', 'Stellt einen Einsatz ein, dann geht es um etwas.'] },
  bluff: { name: 'Mäxchen', tagline: 'Würfeln und schamlos lügen', cat: 'gluck', neu: true, mount: bluff, best: ['Lügen ertappt', ''],
    rules: ['Würfle verdeckt und sag einen Wert an, der höher ist als der letzte. Lügen ist erlaubt.', 'Der größere Würfel zählt zuerst: 6 und 4 sind 64. Darüber liegen die Pasche, ganz oben Mäxchen: 2 und 1.', 'Glaubt dir der andere, muss er dich überbieten. Ruft er „Lüge!“, wird aufgedeckt.', 'Wer falsch liegt, verliert ein Herz. Ein echtes Mäxchen anzuzweifeln kostet zwei.'] },
  canvas: { name: 'Leinwand', tagline: 'Zusammen auf einem Blatt malen', cat: 'zusammen', co: true, neu: true, mount: canvas,
    rules: ['Ihr malt gleichzeitig auf demselben Blatt und seht jeden Strich sofort.', 'Oben steht eine Idee. Der Würfel bringt eine neue, oder ihr ignoriert sie.', 'Rückgängig nimmt immer nur deinen eigenen letzten Strich zurück.', 'Am Ende könnt ihr das Bild auf dem Handy sichern.'] },
  puzzle: { name: 'Puzzle', tagline: 'Vier Hände, ein Bild', cat: 'zusammen', co: true, neu: true, mount: puzzle,
    rules: ['Das Bild ist durcheinander. Tippe zwei Teile an oder zieh eins auf das andere: Sie tauschen die Plätze.', 'Was richtig liegt, rastet ein und blitzt auf.', 'Ihr puzzelt gleichzeitig. Ein farbiger Rahmen zeigt, welches Teil der andere gerade hat.'] },
  meld: { name: 'Ein Gedanke', tagline: 'Trefft euch beim selben Wort', cat: 'zusammen', co: true, neu: true, mount: meld, best: ['Schnellster Gedanke', 'Runden', true],
    rules: ['Schreibt beide irgendein Wort. Dann wird aufgedeckt.', 'Jetzt sucht jeder das Wort, das genau dazwischen liegt. Zum Beispiel Strand und Eis: Sommer?', 'Das macht ihr so lange, bis beide dasselbe schreiben.', 'Kein Wort zweimal. Nicht absprechen!'] },
  wave: { name: 'Wellenlänge', tagline: 'Wo genau auf der Skala?', cat: 'zusammen', co: true, neu: true, mount: wave, best: ['Bester Wert', '%'],
    rules: ['Einer sieht auf der Skala einen geheimen Zielbereich, etwa zwischen kalt und heiß.', 'Er gibt einen Hinweis, der genau dorthin passt: „Badewasser“.', 'Der andere dreht den Zeiger und legt sich fest. Je näher, desto mehr Punkte für euch beide.'] },
  touch: { name: 'Fingerspitzen', tagline: 'Findet euch auf dem Glas', cat: 'zusammen', co: true, neu: true, mount: touch, best: ['Schnellste Zeit', 'Sekunden', true],
    rules: ['Legt beide einen Finger auf. Ihr seht den Finger des anderen live.', 'Haltet beide gleichzeitig euren Kreis, dann füllt sich der Balken.', 'Mal bewegt ihr euch zusammen, mal gespiegelt, mal sieht nur einer das Ziel.', 'Sieben Aufgaben, am Ende malt ihr ein Herz.'] },
  monster: { name: 'Faltmonster', tagline: 'Kopf, Bauch, Beine, Überraschung', cat: 'zusammen', co: true, neu: true, mount: monster,
    rules: ['Jeder malt einen Kopf und knickt das Blatt um. Dann tauscht ihr.', 'Ihr malt am Blatt des anderen weiter und seht nur ein paar Striche vom Hals.', 'Nach Kopf, Bauch und Beinen wird aufgeklappt: zwei Monster, von euch beiden.'] },
  swipe: { name: 'Was machen wir?', tagline: 'Beide wischen, Treffer zählt', cat: 'zusammen', co: true, neu: true, mount: swipe,
    rules: ['Wisch nach rechts, wenn du Lust hast, sonst nach links.', 'Der andere sieht nur, was ihr beide mögt. Alles andere bleibt geheim.', 'Am Ende zieht das Los eine Idee aus euren Treffern.'] },
  talk: { name: 'Redestoff', tagline: 'Fragen für lange Abende', cat: 'zusammen', co: true, neu: true, mount: talk,
    rules: ['Ihr seht beide dieselbe Karte. Wer oben steht, fängt an zu erzählen.', 'Am schönsten am Telefon oder nebeneinander.', 'Gefällt dir eine Frage, gib ihr ein Herz. Passt sie nicht, nehmt eine andere.'] },
  story: { name: 'Faltgeschichte', tagline: 'Blind geschrieben, laut gelacht', cat: 'zusammen', co: true, neu: true, mount: story,
    rules: ['Beantwortet sieben kurze Fragen: Wer? Wo? Was ist passiert?', 'Ihr schreibt abwechselnd an zwei Geschichten und seht nicht, was schon dasteht.', 'Am Ende lest ihr euch beide vor. Je absurder, desto besser.'] },
  wheel: { name: 'Glücksrad', tagline: 'Lasst das Rad entscheiden', cat: 'zusammen', co: true, neu: true, mount: wheel,
    rules: ['Sucht ein Rad aus und schreibt eigene Vorschläge drauf.', 'Dann drehen. Ihr seht beide dasselbe Rad und dasselbe Ergebnis.', 'Was das Rad sagt, gilt. Theoretisch.'] },
  bomb: { name: 'Wortbombe', tagline: 'Schnell ein Wort, sonst knallt es!', cat: 'worte', mount: bomb, best: ['Längstes Wort', 'Buchstaben'],
    rules: ['Auf der Bombe stehen Buchstaben. Nenne ein Wort, das so anfängt, dann ist der andere dran.', 'Jedes Wort zählt nur einmal. Bloße andere Endungen wie KATZE und KATZEN gelten als gleich.', 'Fällt dir nichts ein, explodiert die Bombe und du verlierst ein Herz.', 'Erst ein Buchstabe, dann zwei, dann drei, und die Zündschnur wird immer kürzer.', 'Ab 10 Buchstaben klaut dein Wort dem anderen 2 Sekunden.'] },
  emoji: { name: 'Emoji-Rätsel', tagline: 'Was soll das heißen?', cat: 'worte', mount: emoji, best: ['Rekord', 'Punkte'],
    rules: ['Beide sehen dieselben Emojis. Tippe, was gemeint ist.', 'Je schneller, desto mehr Punkte. Nach und nach tauchen Buchstaben auf.', 'Hat einer die Lösung, bleiben dem anderen noch 12 Sekunden.'] },
  hangman: { name: 'Galgenmännchen', tagline: 'Acht Ballons, ein Krokodil', cat: 'worte', mount: hangman, best: ['Rekord', 'Punkte'],
    rules: ['Denkt euch Wörter füreinander aus und ratet dann gleichzeitig.', 'Jeder falsche Buchstabe lässt einen Ballon platzen. Beim achten geht es ins Wasser.', 'Gelöst bringt 100 Punkte, jeder Fehler kostet 8. Wer zuerst fertig ist, bekommt 20 extra.', 'Knackt der andere dein Wort nicht, bekommst du 40 Punkte.'] },
  cups: { name: 'Becherwurf', tagline: 'Wischen, werfen, plopp', cat: 'action', mount: cups, best: ['Längste Serie', 'Treffer'],
    rules: ['Wisch vom Ball nach oben. Die Richtung zielt, die Länge bestimmt die Weite.', 'Du hast zwei Bälle pro Zug. Beide drin? Dann bist du nochmal dran.', 'Getroffene Becher verschwinden, bei 6, 3 und 1 rückt der Rest zusammen.', 'Wer zuerst alle Becher des anderen trifft, gewinnt.'] },
  darts: { name: 'Dart', tagline: 'Ruhige Hand gesucht', cat: 'action', mount: darts, calm: true, best: ['Bester Zug', 'Punkte'],
    rules: ['Finger auf die Scheibe halten: Das Fadenkreuz erscheint darüber. Loslassen wirft.', 'Warte kurz, dann wird die Hand ruhiger. Zögerst du zu lange, zittert sie wieder.', 'Der schmale innere Ring zählt dreifach, der äußere doppelt.', 'Drei Pfeile pro Zug. Wer genau auf null kommt, gewinnt. Zu viel zählt nicht.'] },
  pool: { name: 'Billard', tagline: 'Zielen, stoßen, versenken', cat: 'action', mount: pool, best: ['Längste Serie', 'Kugeln'],
    rules: ['Ziehe über den Tisch, um zu zielen. Dann den Kraftregler rechts herunterziehen und loslassen.', '8-Ball: Versenke deine sieben Kugeln, danach die Acht.', '9-Ball: Triff immer zuerst die niedrigste Zahl. Wer die Neun versenkt, gewinnt.', 'Bei einem Foul darf der andere die Weiße frei hinlegen.', 'Nachläufer und Rückläufer steuern, wohin die Weiße danach rollt.'] },
  golf: { calm: true, name: 'Minigolf', tagline: 'Zwölf Bahnen voller Tücken', cat: 'action', mount: golf, best: ['Unter Par', 'Bahnen'],
    rules: ['Ihr spielt dieselbe Bahn gleichzeitig und seht den Ball des anderen.', 'Ziehe nach hinten wie bei einer Schleuder und lass los.', 'Sand bremst, Pfeile schieben, Tunnel versetzen dich. Wasser kostet einen Strafschlag.', 'Wer insgesamt weniger Schläge braucht, gewinnt. Nach acht Schlägen ist Schluss.'] },
  tanks: { calm: true, name: 'Panzer-Duell', tagline: 'Winkel, Wind und dicke Krater', cat: 'action', mount: tanks, best: ['Bester Schuss', 'Schaden'],
    rules: ['Ziehe vom Panzer weg, um Winkel und Kraft einzustellen.', 'Der Wind ändert sich nach jedem Schuss.', 'Triff eine Kiste oder fahr hinein: Es gibt eine Extrawaffe.', 'Das Gelände wird zerstört. Ein Erdwall kann dich retten.'] },
  ships: { name: 'Schiffe versenken', tagline: 'Finde die feindliche Flotte', cat: 'brett', mount: ships, best: ['Trefferquote', '%'],
    rules: ['Großes Feld, 10 × 10. Platziere fünf Schiffe, die sich nicht berühren.', 'Nach einem Treffer darfst du nochmal schießen.', 'Spezialwaffen: Das Radar zählt Schiffsteile in 3 × 3 Feldern und kostet keinen Zug.', 'Der Torpedo läuft von links durch die Reihe bis zum ersten Schiff. Der Luftangriff trifft drei Felder.', 'Jedes versenkte Schiff bringt eine neue Waffe.'] },
  draw: { name: 'Zeichnen & Raten', tagline: 'Kritzeln, rätseln, lachen', cat: 'worte', mount: draw, best: ['Rekord', 'Punkte'],
    rules: ['Ihr zeichnet abwechselnd. Wähle aus drei Wörtern: Knifflige bringen doppelte Punkte. Oder nimm ein eigenes.', 'Wer rät, tippt so viele Ideen ein, wie er will. Je schneller, desto mehr Punkte.', 'Nach und nach tauchen Buchstaben auf. Wer zeichnet, bekommt die Hälfte der Punkte dazu.', 'Buchstaben und Zahlen malen gilt nicht!'] },
  chess: { name: 'Schach', tagline: 'Das Spiel der Könige', cat: 'brett', mount: chess,
    rules: ['Tippe auf eine Figur, dann auf ein markiertes Feld.', 'Alle Regeln sind dabei: Rochade, en passant, Umwandlung und Remis.', 'Mit Uhr verliert, wessen Zeit zuerst abläuft.'] },
  cards: { name: 'Letzte Karte', tagline: 'Ablegen, ärgern, gewinnen', cat: 'gluck', mount: cards,
    rules: ['Lege Karten mit gleicher Farbe oder gleichem Zeichen ab.', '+2 und +4 lassen den anderen ziehen, danach bist du nochmal dran.', 'Bei der letzten Karte schnell den Knopf drücken, sonst wirst du erwischt!', 'Wer zuerst leer ist, bekommt die Punkte aus der Hand des anderen.', 'Wilde Hausregeln: Plus-Karten lassen sich kontern, eine 7 tauscht die Hände.'] },
  hunt: { name: 'Wortjagd', tagline: 'Wörter im Buchstabensalat', cat: 'worte', mount: hunt, best: ['Rekord', 'Punkte'],
    rules: ['Wische über benachbarte Buchstaben, auch schräg. Jedes Feld zählt pro Wort nur einmal.', 'Ihr habt gleichzeitig zwei Minuten, ab drei Buchstaben.', 'Lange Wörter bringen viel mehr Punkte.', 'Wörter, die nur du gefunden hast, zählen doppelt.'] },
  checkers: { name: 'Dame', tagline: 'Schlagen ist Pflicht', cat: 'brett', mount: checkers, best: ['Längste Kette', 'Steine'],
    rules: ['Steine ziehen schräg nach vorn auf ein freies dunkles Feld.', 'Steht ein Gegner davor und dahinter ist frei, musst du ihn überspringen. Geht es weiter, schlägst du gleich weiter.', 'Am anderen Rand wird dein Stein zur Dame. Sie zieht und schlägt beliebig weit in alle Richtungen.', 'Wer keine Steine oder keinen Zug mehr hat, verliert.'] },
  mill: { name: 'Mühle', tagline: 'Drei in einer Reihe', cat: 'brett', mount: mill, best: ['Meiste Steine geraubt', ''],
    rules: ['Erst setzt ihr abwechselnd eure neun Steine, danach zieht ihr sie entlang der Linien.', 'Drei eigene Steine auf einer Linie sind eine Mühle: Nimm dem anderen einen Stein weg.', 'Steine in einer Mühle sind geschützt, solange es andere gibt.', 'Mit nur noch drei Steinen darfst du springen. Mit zweien hast du verloren.'] },
  mancala: { name: 'Kalaha', tagline: 'Steine säen, Steine klauen', cat: 'brett', mount: mancala, best: ['Meiste Steine', ''],
    rules: ['Tippe auf eine deiner Mulden links. Die Steine wandern einzeln reihum weiter.', 'Landet der letzte Stein in deinem Lager unten, bist du nochmal dran.', 'Landet er in einer leeren eigenen Mulde, klaust du alles gegenüber.', 'Ist eine Seite leer, ist Schluss. Die meisten Steine im Lager gewinnen.'] },
  connect: { name: 'Vier gewinnt', tagline: 'Der Klassiker, auch mit Bomben', cat: 'brett', mount: connect,
    rules: ['Tippe auf eine Spalte, dein Stein fällt nach unten.', 'Vier in einer Reihe gewinnen: waagerecht, senkrecht oder schräg.', 'Bombe: sprengt alle Steine im Umkreis, der Rest rutscht nach.', 'Sperre: Der andere darf diese Spalte im nächsten Zug nicht benutzen.'] },
  quiz: { name: 'Quiz-Duell', tagline: 'Fünf Runden, immer schwerer', cat: 'worte', mount: quiz, best: ['Rekord', 'Punkte'],
    rules: ['Fünf Runden: Aufwärmen, Blitzrunde, Themenrunde, Schätzen und Finale. Es wird immer schwerer.', 'Richtig bringt 100 bis 200 Punkte, schnelle Antworten mehr. Ab drei richtigen in Folge gibt es 50 extra.', 'Zwei Joker: 50:50 streicht zwei Antworten, Risiko verdoppelt oder kostet Punkte.', 'Im Finale setzt ihr eure Punkte. So kann sich das Blatt bis zuletzt wenden.'] },
  reversi: { name: 'Reversi', tagline: 'Ein Zug dreht alles', cat: 'brett', mount: reversi, best: ['Meiste Steine', ''],
    rules: ['Schließe gegnerische Steine zwischen deinen ein, dann werden sie zu deinen.', 'Mögliche Felder sind markiert. Wer nicht ziehen kann, setzt aus.', 'Tipp: Ecken können nie mehr umgedreht werden.'] },
  dice: { name: 'Würfel-Duell', tagline: 'Pasch, Straße, Fünfling', cat: 'gluck', mount: dice, best: ['Rekord', 'Punkte'],
    rules: ['Bis zu drei Würfe pro Zug. Tippe Würfel an, um sie zu behalten.', 'Trage danach ein Feld ein. Jedes Feld geht nur einmal.', 'Ab 63 Punkten bei Einer bis Sechser gibt es 35 extra, jeder weitere Fünfling bringt 50.', 'Extra-Würfe: Jeder hat drei Chips für einen vierten Wurf.'] },
  know: { name: 'Kennst du mich?', tagline: 'Wie gut kennt ihr euch?', cat: 'worte', mount: know, best: ['Bester Wert', '%'],
    rules: ['Auswahl: Antworte heimlich für dich, dann schätze dein Gegenüber ein. Treffer: 2 Punkte.', 'Skala: Genau getroffen 2 Punkte, knapp daneben 1.', '„Wer von uns?“: Stimmt ihr gleich ab, bekommt jeder einen Punkt.'] },
  word: { name: 'Wortduell', tagline: 'Wer knackt das Wort?', cat: 'worte', mount: word, best: ['Rekord', 'Punkte'],
    rules: ['Ihr sucht gleichzeitig dasselbe Wort.', 'Grün: richtig. Gelb: im Wort, aber woanders. Grau: nicht dabei.', 'Je weniger Versuche, desto mehr Punkte. Wer schneller ist, bekommt 15 extra.', 'Es zählen nur echte Wörter aus dem Wörterbuch.'] },
  reaction: { name: 'Reaktions-Duell', tagline: '14 blitzschnelle Aufgaben', cat: 'action', mount: reaction, best: ['Schnellste Ampel', 'ms', true],
    rules: ['Kurze Aufgaben: reagieren, treffen, merken, rechnen, zählen.', 'Jedes Handy misst selbst, die Internetleitung ist also egal.', 'Die letzte Aufgabe zählt doppelt.'] },
  slf: { name: 'Stadt, Land, Fluss', tagline: 'Mit frechen Kategorien', cat: 'worte', mount: slf, best: ['Beste Runde', 'Punkte'],
    rules: ['Finde zu jeder Kategorie ein Wort mit dem Buchstaben.', 'Wer alles hat, ruft Stopp und bekommt 5 Punkte. Der andere hat dann noch 12 Sekunden.', 'Nur du hast etwas: 20 Punkte. Verschieden: 10. Gleich: 5.', 'Zweifelhafte Wörter könnt ihr euch gegenseitig streichen.'] },
  boxes: { name: 'Käsekästchen', tagline: 'Wie früher im Matheheft', cat: 'brett', mount: boxes, best: ['Längste Kette', 'Kästchen'],
    rules: ['Ziehe abwechselnd eine Linie zwischen zwei Punkten.', 'Wer ein Kästchen schließt, bekommt es und ist nochmal dran.', 'Halte den Finger gedrückt und schiebe, um genau zu zielen.', 'Gold & Fallen: Goldkästchen zählen 3, Fallen ziehen 2 ab.'] },
  memory: { name: 'Memory', tagline: 'Aufgepasst, was wo liegt', cat: 'gluck', mount: memory, best: ['Längste Serie', 'Paare'],
    rules: ['Decke zwei Karten auf. Gleich? Dann gehört dir das Paar und du bist nochmal dran.', 'Wer die meisten Paare hat, gewinnt.', 'Wirbelwind: Nach jedem dritten Fehlversuch tauschen zwei Karten den Platz.'] },
};
for (const [id, m] of Object.entries(META)) m.options = GAMES[id].options || {};
export const CATS = { action: 'Action', brett: 'Strategie', worte: 'Köpfchen', gluck: 'Glück', zusammen: 'Zusammen' };
export const LIST = Object.keys(CATS).flatMap((c) => Object.keys(META).filter((id) => META[id].cat === c));
