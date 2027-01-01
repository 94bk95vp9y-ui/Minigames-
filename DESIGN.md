# Gestaltung: Plakatwand

Die Seite sieht aus wie eine Wand voller Spielplakate. Jede Entscheidung hängt an diesem Gedanken.

1. **Rot und Blau gehören den Spielern.** Rot ist, wer den Raum erstellt hat, Blau ist der Gast. Keine Spielfläche und kein Knopf nimmt diese Farben, nur Namen, Steine, Punkte und Hälften.
2. **Jedes Spiel ist ein Druck mit drei Farben:** Fläche, Schrift, Akzent (`INK` in `js/ui/art.js`). Keine Verläufe, kein Leuchten, keine weichen Schatten.
3. **Die Schrift macht das Bild.** Namen werden gedehnt oder gestaucht, bis sie ihre Zeile füllen (`js/ui/type.js`, Schrift „Anybody“). Fließtext steht in „Familjen Grotesk“.
4. **Was man antippen kann, steht frei.** Jedes Spiel in der Lobby ist ein eigenes Plakat: gleiche Größe, Papierrand, ringsum schwarze Wand. Der Name steht oben, das Bild darunter, nie übereinander. Knöpfe liegen mit Abstand in der schwarzen Fußleiste (`.dock`). Nur reine Flächen ohne Funktion dürfen aneinanderstoßen, zum Beispiel die Hälften des Punktestands. Ecken bleiben eckig, rund ist nur, was wirklich rund ist: Steine, Bälle, Kugeln.
   **Gelb heißt „los“:** Der wichtigste Knopf einer Seite ist gelb, alle anderen haben nur einen Rahmen. Überschriften sind Schrift auf der Wand und nie eine Fläche, sonst sehen sie aus wie ein Spiel.
   **Der Chat liegt über allem** und sitzt immer oben rechts (`js/ui/chat.js`). Nachrichten tragen die Farbe der Person. Je kürzer der Text, desto größer steht er da. Im Spiel fängt eine Sprechblase nie einen Tipp ab.
5. **Platz bedeutet etwas.** Wer führt oder dran ist, bekommt die breitere Hälfte.
6. **Bewegung wie Papier:** schieben, klappen, einrasten. Kurz (rund 200 ms) und nur, wenn etwas passiert ist.

| Name | Wert | Wofür |
| --- | --- | --- |
| `--k` | `#17130e` | Druckschwarz |
| `--pa` | `#fff3dc` | Papier |
| `--p0` / `--p1` | `#f23c22` / `#2b55f5` | Spieler 1 / Spieler 2 |
| `--sun` | `#ffc81e` | Hinweise, Rekorde |
| `--bg --fg --ac --oa` | je Spiel | Fläche, Schrift, Akzent, Schrift auf Akzent |
| `--soft` / `--soft2` | 10 % / 20 % der Schriftfarbe | ruhige Flächen auf der Spielfarbe |
