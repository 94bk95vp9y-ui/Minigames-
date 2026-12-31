# Revanche!

Private Minispiele-Seite für zwei Personen, jede am eigenen Handy. Statische Webseite ohne eigenen Server, ohne Konten und ohne Schlüssel im Code.

**Spiele:** Zeichnen & Raten, Kennst du mich?, Letzte Karte, Vier gewinnt, Reaktions-Duell, Schiffe versenken, Wortduell, Quiz-Duell, Stadt Land Fluss, Würfel-Duell, Käsekästchen, Memory

## Online stellen

GitHub: *Settings → Pages → Build and deployment → Deploy from a branch*, Branch wählen, Ordner `/ (root)`, speichern. Es gibt keinen Build-Schritt.

## Allein testen

Auf der Startseite „Allein gegen Robo“ wählen. Der Bot (`js/games/bots.js`) spielt alle Spiele mit, ohne Internetverbindung. Um die echte Verbindung allein zu prüfen: Raum erstellen und den Link in einem privaten Tab oder auf einem zweiten Gerät öffnen.

## So funktioniert es

- Die Handys tauschen Nachrichten über öffentliche MQTT-Vermittler aus (`js/config.js`). Alle werden gleichzeitig genutzt, einer reicht.
- Aus dem Raum-Code entstehen Schlüssel und Kanalname. Alles ist verschlüsselt (AES-GCM). Ein sechsstelliger Code reicht für Spielzüge, nicht für Geheimnisse.
- Wer den Raum erstellt, führt Regeln und Punktestand. Der Stand liegt nur im Browser dieses Handys. Der Gast schickt Aktionen und wiederholt sie, bis sie bestätigt sind.
- Fehlt jemand, pausiert das Spiel samt Uhr und geht danach weiter.

## Ordner

| Pfad | Inhalt |
|---|---|
| `js/net/` | Verbindung und Verschlüsselung |
| `js/room/` | Raum, Punktestand, Wiederverbinden, Übungsmodus |
| `js/main.js`, `js/ui/` | Start, Lobby, Ergebnis, Bausteine |
| `js/games/<spiel>/rules.js` | Regeln (ohne Oberfläche, laufen beim Ersteller) |
| `js/games/<spiel>/view.js` | Darstellung |

## Eigene Fragen und Wörter

Einfach Zeilen ergänzen in `js/games/know/questions.js`, `quiz/questions.js`, `draw/words.js` oder `word/words.js`. Das Repository ist öffentlich lesbar, also nichts Privates eintragen. Danach `VERSION` in `js/config.js` erhöhen und auf beiden Handys neu laden.

## Neues Spiel ergänzen

1. `js/games/<id>/rules.js` mit diesem Inhalt anlegen und in `js/games/rules.js` eintragen:

```js
export default {
  create: (x) => ({ turn: x.starter }),   // Startzustand, reines JSON. x: now, int(n), shuffle(a), fresh(...)
  action(s, p, a, x) {},                  // Zug von Spieler p (0/1) prüfen und ausführen; ungültig: return false
  timeout(s, x) {},                       // nur nötig, wenn s.deadline benutzt wird
  result: (s) => null,                    // oder { winner: 0 | 1 | -1, text: '...' }
  view: (s, p) => ({ ...s }),             // was Spieler p sehen darf; turn und points zeigt der Rahmen an
};
```

2. `js/games/<id>/view.js` anlegen: `mount(root, api)` baut die Oberfläche und gibt `{ update(v, prev), destroy?(), fx?(d) }` zurück. `api.act(a)` sendet einen Zug.
3. In `js/games/index.js` Name, Symbol, Regeln und `mount` eintragen, in `js/games/bots.js` einen Übungsgegner und in `tests/rules.test.js` einen Zufallsspieler ergänzen.

Lobby, Punkte, Revanche und Wiederverbinden funktionieren dann von selbst.

## Testen

```
npm install
npm test                 # Regeln: 60 Zufallspartien pro Spiel
npx playwright install chromium && npm run e2e   # zwei simulierte Handys
node tests/server.js     # lokal ausprobieren
```

Schriften: Fredoka und Nunito, SIL Open Font License (siehe `fonts/`).
