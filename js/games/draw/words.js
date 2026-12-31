// Begriffe zum Zeichnen. EASY sind Dinge, HARD Berufe, Szenen und Abstraktes.
const EASY = `
Ampel Ananas Angel Anker Apfel Astronaut Auto Badewanne Bagger Ballon Banane Baum Bett Biene Blitz Blume Boot Brezel Brief Brille Brokkoli Brot Brunnen Buch Burg Burger
Dachboden Delfin Dino Dose Drache Dusche Eichhörnchen Eimer Einhorn Eis Elefant Ente Erdbeere Eule Fahrrad Fallschirm Feder Fernseher Feuerwehr Fisch Flamingo Flasche Fledermaus Flugzeug Frosch Fußball
Gabel Geist Gespenst Gewitter Giraffe Gitarre Glühbirne Haifisch Hammer Hamster Handschuh Handy Hase Haus Herz Hexe Hochzeit Hubschrauber Hund Hut Igel Insel
Kaktus Kamel Kamera Kamin Känguru Karotte Käse Katze Kerze Kette Kino Kirche Kissen Klavier Koch Koffer Kompass Kopfhörer Krake Krokodil Krone Kuchen Kuh Kühlschrank Kuss
Lagerfeuer Lampe Leiter Leuchtturm Löwe Lupe Mais Maus Meerjungfrau Melone Mikrofon Mond Motorrad Mücke Mumie Mütze
Nase Nest Nudeln Ofen Ohr Olive Palme Papagei Pfannkuchen Pferd Picknick Pilz Pinguin Pinsel Pirat Pizza Pommes Popcorn Prinzessin Puzzle Pyramide
Qualle Rakete Rasenmäher Regenbogen Regenschirm Ring Ritter Roboter Rose Rucksack Rutsche Sandburg Sandwich Schaf Schaukel Schere Schildkröte Schlange Schlitten Schloss Schlüssel Schmetterling Schnecke Schneemann Schokolade Schuh Schwan Schwein Seife Socke Sofa Sonne Sonnenbrille Sonnenblume Spaghetti Spiegel Spinne Stern Stiefel Strand Surfer
Tannenbaum Tasse Taucher Teddybär Telefon Tiger Tintenfisch Toast Toilette Tomate Treppe Trommel Uhr Vampir Vogelscheuche Vulkan Waage Wal Wasserfall Wecker Windmühle Wolke Wurm Zahnbürste Zauberer Zebra Zelt Zirkus Zug Zwiebel
`.trim().split(/\s+/);
const HARD = `
Achterbahn Albtraum Angler Applaus Aquarium Arztpraxis Aufzug Ausrede Autobahn Autogramm Bauchtanz Bergsteiger Bibliothek Boxkampf Bürgermeister Camping Computervirus Detektiv Diät Diskothek Eifersucht Einbrecher Eishockey Erdbeben
Erfindung Fallschirmspringer Fasching Feierabend Feuerwehrmann Fieber Flaschenpost Flitterwochen Freiheitsstatue Friseur Frühling Führerschein Geburtstag Geheimnis Geldautomat Gemüsesuppe Geschwindigkeit Gewichtheber Gipsbein Glatze Glücksrad Golfplatz
Halloween Hängematte Heimweh Heiratsantrag Heißluftballon Hochhaus Höhlenmensch Hypnose Jahreszeiten Jongleur Karaoke Karussell Katzenklo Kettenreaktion Kindergarten Klassenfahrt Klempner Kofferraum Kompliment Kopfschmerzen Kreuzfahrt Kuckucksuhr
Labyrinth Langeweile Lawine Liebesbrief Limousine Lottogewinn Luftmatratze Magnet Marathon Maulwurfshügel Mitternacht Mondlandung Morgenmuffel Museum Muskelkater Nachbar Nachtwächter Nilpferd Notausgang Obdach Olympiade Orchester Ohrwurm
Parkplatz Pechvogel Perücke Pfütze Piratenschiff Polizist Postbote Quarantäne Rasur Regenwald Reiseführer Rennwagen Rolltreppe Rückenschmerzen Schatzkarte Schattenspiel Schiedsrichter Schlafwandler Schluckauf Schneeballschlacht Schwerkraft Seekrank Seiltänzer Selfie Skateboard Sonnenbrand Sonnenuntergang Spiegelei Sprungbrett Stau Steuerrad Strandkorb Stromausfall Superheld
Tätowierung Taschendieb Tauziehen Tischtennis Trampolin Traumfänger Türsteher Überraschung Umarmung Unterwasser Urlaub Vegetarier Verfolgungsjagd Verkehrsinsel Versteckspiel Vollmond Wahrsagerin Wanderung Warteschlange Waschmaschine Wasserrutsche Weihnachtsmarkt Weltraum Werwolf Wettervorhersage Wikinger Wolkenkratzer Wüste Yoga Zahnarzt Zeitreise Zirkuszelt Zombie Zwillinge
`.trim().split(/\s+/);
export const DRAW_WORDS = [...EASY, ...HARD];
export const EASY_COUNT = EASY.length;
