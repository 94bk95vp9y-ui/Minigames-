// Wörter für Funkspruch, nach Themen. Robo nimmt das Thema als Hinweis.
const T = `
Wasser: Fisch Brunnen Welle Taucher Insel Eis Anker Ente Tropfen Dusche Schwamm
Tier: Fisch Ente Hahn Maus Bär Schlange Biene Igel Kater Löwe Pferd Krebs Schaf
Küche: Pfanne Messer Topf Ofen Salz Löffel Hahn Teller Gabel Becher
Essen: Pizza Nudel Käse Brot Kuchen Suppe Birne Eis Salz Krapfen Ei
Obst: Birne Kirsche Banane Traube Pflaume Mango
Nacht: Mond Stern Traum Kater Bett Geist Eule Kerze Fledermaus
Weltraum: Mond Stern Rakete Planet Sonne Astronaut Komet Satellit
Schlafen: Bett Decke Kissen Traum Wecker Schaf Zelt
Musik: Flügel Geige Note Trommel Band Pfeife Platte Triangel
Sport: Ball Tor Netz Läufer Matte Pokal Schläger Trainer Pfeife
Schule: Tafel Heft Note Kreide Pause Lehrer Tinte Zirkel
Geld: Bank Kasse Schatz Münze Tresor Gold Börse Schein
Körper: Auge Zunge Nagel Hals Rücken Bart Zahn Knie Daumen
Kleidung: Mantel Schal Knopf Stiefel Gürtel Ring Hut Socke
Winter: Schlitten Eis Schal Mantel Schneemann Kamin Flocke
Heiß: Ofen Kamin Drache Vulkan Sonne Kerze Suppe Sauna
Märchen: Hexe Drache Krone Schloss Spiegel Zwerg Schatz Prinz Wolf
Grusel: Hexe Geist Vampir Spinne Mumie Fledermaus Keller Skelett
Wald: Baum Pilz Wolf Igel Eule Bär Jäger Blatt Hütte
Garten: Blume Zwerg Schlauch Biene Zaun Spaten Blatt Schnecke
Urlaub: Strand Koffer Insel Palme Hotel Karte Zelt Flieger Pass
Straße: Ampel Bus Reifen Brücke Stau Kreuzung Taxi Schild
Fliegen: Flügel Flieger Drache Ballon Feder Rakete Biene Teppich
Himmel: Wolke Blitz Sonne Nebel Stern Regenbogen Flieger
Krimi: Messer Tresor Detektiv Schlüssel Spur Maske Alibi Zeuge
Werkstatt: Hammer Nagel Säge Zange Leiter Schraube Pinsel
Haus: Keller Dach Treppe Fenster Decke Schlüssel Klingel Teppich
Bad: Dusche Seife Spiegel Schwamm Handtuch Kamm Föhn
Liebe: Herz Ring Brief Rose Kuss Schatz Kerze Date
Feier: Ballon Kuchen Krone Band Konfetti Tanz Maske Sekt
Büro: Drucker Stuhl Maus Ordner Stempel Kaffee Tastatur Pause
Computer: Maus Virus Netz Fenster Tastatur Drucker Pixel
Brettspiel: Karte Würfel Turm Läufer Dame Springer Joker
Spielplatz: Schaukel Rutsche Sand Wippe Leiter Burg
Arzt: Spritze Pflaster Virus Zahn Tablette Narbe Gips
Post: Brief Stempel Karte Paket Marke Schein
Zirkus: Löwe Clown Zelt Pferd Seil Manege Zauberer
Meer: Welle Hafen Anker Insel Strand Taucher Muschel Pirat Krebs
Süß: Kuchen Keks Schokolade Honig Krapfen Eis Kirsche Zucker
Lang: Schlange Schal Seil Nudel Schlauch Hals Stau
Rund: Ball Münze Pizza Reifen Ring Planet Knopf Kreis
Rot: Rose Kirsche Herz Ampel Tomate Lippenstift Zunge
Spitz: Messer Nagel Igel Zahn Spritze Kaktus Gabel Zirkel Feder
Kaputt: Scherbe Platten Riss Ruine Scherbe Panne
Groß: Wal Turm Riese Elefant Planet Pyramide Bus
Klein: Maus Zwerg Ameise Punkt Knopf Tropfen Pixel
Laut: Trommel Hammer Wecker Föhn Klingel Donner Säge
`;
export const TAGS = Object.fromEntries(T.trim().split('\n').map((l) => { const [k, w] = l.split(': '); return [k, [...new Set(w.split(' '))]]; }));
export const WORDS = [...new Set(Object.values(TAGS).flat())];
