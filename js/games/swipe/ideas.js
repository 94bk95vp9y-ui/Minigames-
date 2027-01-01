// Ideen für zwei: [Zeichen, Idee]
const list = (t) => t.trim().split('\n').map((l) => { const s = l.trim(), i = s.indexOf(' '); return [s.slice(0, i), s.slice(i + 1)]; });
export const TOPICS = { heim: 'Zu Hause', raus: 'Unterwegs', essen: 'Essen', fern: 'Auf Distanz', film: 'Filmabend' };
export const IDEAS = {
  heim: list(`🍕 Pizza selbst belegen
    🎬 Filmabend mit Deckenhöhle
    🧩 Ein Riesenpuzzle anfangen
    🍳 Frühstück am Abend
    🎨 Gegenseitig porträtieren
    💆 Massage gegen Massage
    🕯️ Dinner bei Kerzenschein
    🎤 Karaoke im Wohnzimmer
    📦 Möbel umstellen
    🍪 Kekse backen und sofort essen
    📷 Alte Fotos durchschauen
    🛁 Badewanne mit Musik
    🎲 Brettspielabend
    🧁 Backduell ohne Rezept
    💃 Tanzen in der Küche
    📖 Sich gegenseitig vorlesen
    🌮 Essen aus einem neuen Land kochen
    🧦 Den ganzen Tag im Schlafanzug
    🔭 Sterne vom Fenster aus
    🧹 Zusammen ausmisten`),
  raus: list(`🌅 Sonnenaufgang anschauen
    🧺 Picknick im Park
    🚲 Radtour ohne Ziel
    🎳 Bowling mit Strafaufgaben
    🖼️ Ins Museum gehen
    🏊 Schwimmen gehen
    🥾 Wandern mit Gipfelsnack
    🎡 Auf den Jahrmarkt
    🚂 In den nächsten Zug steigen
    🛍️ Flohmarkt mit zehn Euro Budget
    🦒 In den Zoo
    🍦 Die beste Eisdiele suchen
    🧗 Klettern ausprobieren
    🛶 Tretboot oder Kanu
    🎭 Theater oder Kabarett
    🌃 Nachtspaziergang
    ⛸️ Schlittschuh laufen
    🎶 Auf ein kleines Konzert
    🏕️ Eine Nacht zelten
    🔐 In einen Escape Room`),
  essen: list(`🍣 Sushi
    🍕 Pizza
    🍔 Burger
    🍝 Pasta mit viel Käse
    🌮 Tacos
    🍜 Ramen
    🥗 Etwas Frisches, Salat
    🍛 Indisches Curry
    🥙 Döner oder Falafel
    🥞 Pfannkuchen
    🧀 Raclette
    🍟 Nur Pommes, dafür viele
    🥟 Dumplings
    🍲 Eintopf wie bei Oma
    🥘 Eine Pfanne für alles
    🍳 Shakshuka
    🥐 Frühstück, egal wie spät
    🍗 Knuspriges Hähnchen
    🧆 Mezze, ganz viel Kleines
    🍰 Kuchen zum Abendessen`),
  fern: list(`🎬 Denselben Film gleichzeitig starten
    🍳 Per Videoanruf dasselbe kochen
    😴 Beim Telefonieren einschlafen
    📮 Sich einen echten Brief schreiben
    🎧 Eine gemeinsame Playlist bauen
    📦 Ein Überraschungspaket packen
    🚶 Zusammen spazieren, jeder bei sich
    📷 Ein Foto pro Stunde schicken
    🗺️ Die nächste Reise planen
    📖 Dasselbe Buch lesen
    🎨 Zusammen malen, hier in der App
    🕯️ Videodinner mit Kerzen
    🏋️ Zusammen Sport machen
    🎤 Sich ein Lied vorsingen
    ☕ Frühstück per Videoanruf
    📝 Zehn Dinge aufschreiben, die du magst
    🧁 Backen, Sieger ist das schönere Foto
    🎮 Spieleabend mit Revanche
    🌙 Gleichzeitig den Mond anschauen
    🎁 Sich gegenseitig etwas basteln`),
  film: list(`😂 Eine dumme Komödie
    😱 Etwas richtig Gruseliges
    💘 Eine kitschige Liebesgeschichte
    🚀 Ab ins Weltall
    🕵️ Krimi zum Miträtseln
    🧙 Fantasy mit Drachen
    🐼 Animationsfilm
    🥋 Action mit viel Krach
    📼 Ein Film aus unserer Kindheit
    🎓 Eine gute Doku
    🎄 Weihnachtsfilm, egal wann
    🎶 Ein Musical
    🤠 Ein alter Western
    🏆 Etwas mit vielen Preisen
    🦈 Trash, je schlechter, desto besser
    🧟 Zombies
    ⏳ Zeitreisen
    📺 Lieber eine Serie anfangen
    🎞️ Schwarz-weiß Klassiker
    🏀 Ein Sportfilm`),
};
