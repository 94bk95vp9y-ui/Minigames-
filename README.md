# Revanche!

Private Minispiele-Seite für zwei Personen, jede am eigenen Handy. Statische Webseite ohne eigenen Server, ohne Konten und ohne Schlüssel im Code.

**43 Spiele, bei denen es um den Sieg geht:**

- Quiz: Mehr oder weniger, Fernweh, Schätzpoker, Große Klappe, Viererbande (auch zusammen), Zeitreise, Tauziehen, Quiz-Duell
- Action: Klotzen (auch zusammen), Tastenlauf, Hochstapler, Flattermann, Obstsalat, Becherwurf, Dart, Billard, Minigolf, Panzer-Duell, Reaktions-Duell
- Strategie: Steckbrief, Neunmalklug, Minensucher, Schiffe versenken, Schach, Vier gewinnt, Reversi, Dame, Mühle, Kalaha, Käsekästchen
- Köpfchen: Wortbombe, Emoji-Rätsel, Galgenmännchen, Zeichnen & Raten, Kennst du mich?, Wortduell, Wortjagd, Stadt Land Fluss
- Glück: Mäxchen, Schnick Schnack Schnuck, Letzte Karte, Würfel-Duell, Memory

**12 Sachen zum gemeinsam Machen, ohne Sieger:** Funkspruch, Sudoku, Leinwand, Puzzle, Ein Gedanke, Wellenlänge, Fingerspitzen, Faltmonster, Was machen wir?, Redestoff, Faltgeschichte, Glücksrad. Fertige Bilder lassen sich auf dem Handy sichern.

**Wer startet?** Wer den Raum erstellt hat, startet die Spiele. Der Gast sieht kurz die Regeln, dann geht es von selbst los (beim ersten Mal nach 12 Sekunden, sonst nach 5). Er kann sofort loslegen, in Ruhe lesen oder ablehnen. Umgekehrt schlägt der Gast Spiele vor: Das erscheint beim Ersteller als Meldung zum Starten, Ansehen oder Ablehnen und sperrt nichts.

**Spieleabend:** drei, fünf oder sieben kurze Spiele am Stück mit einem Gesamtsieger. Jeder darf einmal tauschen, das letzte Spiel zählt doppelt, bei Gleichstand entscheidet Schnick Schnack Schnuck. Auf Wunsch mit Einsatz. Welche Spiele gezogen werden, steht in `js/room/cup.js`.

Jedes Spiel hat eine eigene Seite mit Einstellungen, Duell-Stand und Rekord. Rekorde liegen nur im Browser des jeweiligen Handys.

Der Sprechblasen-Knopf oben rechts öffnet auf jeder Seite den Chat: letzte 20 Nachrichten, Eingabefeld, Reaktionen und fertige Sätze zum Antippen. Neue Nachrichten erscheinen als große Sprechblase, danach bleibt eine Zahl am Knopf, bis man sie gelesen hat. Ist die andere Person kurz weg, kommt die Nachricht an, sobald sie wieder da ist. Der Verlauf liegt nur im Arbeitsspeicher der beiden Handys (`js/room/chat.js`): Lädt eins neu, holt es ihn vom anderen, sind beide weg, ist er gelöscht. Gegen Robo geht das auch, er schickt zur Ansicht eine kurze Antwort. In den Einstellungen lässt sich der Chat ausschalten.

## Online stellen

GitHub: *Settings → Pages → Build and deployment → Deploy from a branch*, Branch wählen, Ordner `/ (root)`, speichern. Es gibt keinen Build-Schritt.

## Allein testen

Auf der Startseite „Allein gegen Robo“ wählen. Der Bot (`js/games/bots.js`) spielt alle Spiele mit, in drei Stärken und ohne Verbindung zum anderen Handy. Um die echte Verbindung allein zu prüfen: Raum erstellen und den Link in einem privaten Tab oder auf einem zweiten Gerät öffnen.

## So funktioniert es

- Die Handys tauschen Nachrichten über öffentliche MQTT-Vermittler aus (`js/config.js`). Alle werden gleichzeitig genutzt, einer reicht.
- Aus dem Raum-Code entstehen Schlüssel und Kanalname. Alles ist verschlüsselt (AES-GCM). Ein sechsstelliger Code reicht für Spielzüge, nicht für Geheimnisse.
- Wer den Raum erstellt, führt Regeln und Punktestand. Der Stand liegt nur im Browser dieses Handys. Der Gast schickt Aktionen und wiederholt sie, bis sie bestätigt sind.
- Fehlt jemand, bleibt die andere Person im Spiel oder in der Lobby und sieht, dass gerade jemand offline ist. Spiel und Uhr warten und laufen danach von selbst weiter.
- `sw.js` legt jede veröffentlichte Version komplett auf dem Handy ab. Danach startet die Seite sofort, auch bei schlechtem Netz, und gegen Robo sogar offline. Neue Versionen werden im Hintergrund geladen und beim nächsten Start benutzt. Die Dateiliste findet `sw.js` selbst, sie muss nicht gepflegt werden.
- `js/guard.js` erkennt einen kaputten Start und lädt alles frisch.

## Ordner

| Pfad | Inhalt |
|---|---|
| `sw.js`, `js/update.js`, `js/guard.js` | Schneller Start, Updates, Hilfe bei kaputtem Start |
| `js/net/` | Verbindung und Verschlüsselung |
| `js/room/` | Raum, Punktestand, Wiederverbinden, Übungsmodus, Spieleabend (`cup.js`) |
| `js/main.js`, `js/ui/` | Start, Lobby, Ergebnis, Bausteine |
| `js/ui/art.js`, `DESIGN.md` | Plakate und Farben der Spiele, Regeln der Gestaltung |
| `js/games/<spiel>/rules.js` | Regeln (ohne Oberfläche, laufen beim Ersteller) |
| `js/games/<spiel>/view.js` | Darstellung |

## Eigene Fragen und Wörter

Einfach Zeilen ergänzen in `js/games/know/questions.js`, `quiz/questions.js`, `quiz/more.js`, `quiz/extra.js`, `quiz/fun.js`, `quiz/shows.js`, `draw/words.js`, `word/words.js`, `talk/cards.js`, `swipe/ideas.js`, `wave/scales.js`, `code/words.js`, `canvas/themes.js`, `map/places.js`, `more/data.js`, `poker/questions.js`, `brag/topics.js`, `gang/groups.js`, `time/events.js` oder `tug/tasks.js`. Bei der Viererbande prüft das Spiel selbst, dass jedes Rätsel genau eine Lösung hat. Das Repository ist öffentlich lesbar, also nichts Privates eintragen. Danach `VERSION` in `js/config.js` erhöhen. Das ältere Handy lädt dann von selbst neu, wenn ihr euch trefft.

## Neues Spiel ergänzen

1. `js/games/<id>/rules.js` mit diesem Inhalt anlegen und in `js/games/rules.js` eintragen:

```js
export default {
  create: (x) => ({ turn: x.starter }),   // Startzustand, reines JSON. x: now, int(n), shuffle(a), fresh(...)
  action(s, p, a, x) {},                  // Zug von Spieler p (0/1) prüfen und ausführen; ungültig: return false
  timeout(s, x) {},                       // nur nötig, wenn s.deadline benutzt wird
  options: {},                            // Modi: { key: { label, values: [[wert, text], ...], def } }, gewählt in x.opt
  result: (s) => null,                    // oder { winner: 0 | 1 | -1, text, rows?: [[name, a, b]], best?: [a, b] }
  view: (s, p) => ({ ...s }),             // was Spieler p sehen darf; turn und points zeigt der Rahmen an
};
```

Ohne Sieger: `result` gibt `{ co: true, good, winner: -1, title, head: [Zeilen], text, rows?: [[name, wert]] }` zurück, dazu `co: true` in `js/games/index.js`. Liefert die Ansicht `picture()`, erscheint das Bild auf dem Ergebnis.

`export default series(spiel, {...})` aus `js/games/series.js` macht daraus ein Spiel mit Gewinnsätzen.

2. `js/games/<id>/view.js` anlegen: `mount(root, api)` baut die Oberfläche und gibt `{ update(v, prev), destroy?(), fx?(d), wait?() }` zurück. `wait()` nennt die Millisekunden bis zum Ende der laufenden Animation. `api.act(a)` sendet einen Zug, `stage2d()` ist die Zeichenfläche (`loop(f)`: `f` sagt, ob sich gerade etwas bewegt, sonst wird nicht gemalt), `api.hit(ort, { lv, text })` feiert einen Erfolg (lv 1 klein bis 4 riesig). Texteingaben bekommen die Tastatur aus `softKeys()` in `js/ui/kit.js`, damit sich beim Tippen nichts verschiebt.
3. In `js/games/index.js` Name, Regeln, Rekord und die Ansicht (`VIEWS`) eintragen, in `js/ui/art.js` Plakat und Farben, in `js/games/bots.js` einen Übungsgegner und in `tests/rules.test.js` einen Zufallsspieler ergänzen.

Lobby, Punkte, Revanche und Wiederverbinden funktionieren dann von selbst.

## Testen

```
npm install
npm test                 # Regeln und Bots mit vielen Zufallspartien
npx playwright install chromium && npm run e2e   # zwei simulierte Handys
npm run duo                                       # zwei getrennte Browser spielen jedes Spiel online zu Ende
node tests/server.js     # lokal ausprobieren
```

Wörterbuch (`js/games/dict.js`): Auszug aus dem npm-Paket `all-the-german-words` (MIT), nach Häufigkeit gefiltert mit den Listen aus `hermitdave/FrequencyWords`.

Großes Wörterbuch der Wortbombe (`js/games/bigdict.js`, 1,9 Millionen Wörter): gebaut mit `tools/build-words.mjs` aus `all-the-german-words` (MIT), [`enz/german-wordlist`](https://github.com/enz/german-wordlist) (CC0), Namen aus `@faker-js/faker` (MIT), Städten aus `all-the-cities` (MIT) und der eigenen Liste `tools/extra-words.txt` (Marken, Leute, Alltag). Fehlt ein Wort: dort eintragen und neu bauen.

Karten in Fernweh (`js/games/map/shapes.js`): vereinfachte Umrisse aus [Natural Earth](https://www.naturalearthdata.com/) (gemeinfrei).

Schriften: Anybody und Familjen Grotesk, SIL Open Font License (siehe `fonts/`).
