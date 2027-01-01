// Viererbande: Gruppen mit ihren Wörtern. Viele Wörter passen in mehrere Gruppen, genau das sind die Fallen.
// „Sonnen…“ heißt: Das Wort passt dahinter. „…ball“ heißt: Das Wort passt davor.
export const GROUPS = `
Obst|Apfel,Birne,Kiwi,Pflaume,Kirsche,Feige,Dattel,Banane,Traube,Pfirsich,Limette,Melone,Mango,Orange,Zitrone
Vögel|Star,Strauß,Kiwi,Adler,Kranich,Elster,Specht,Fink,Pfau,Storch,Ente,Gans,Reiher,Rabe,Pinguin,Taube,Möwe,Spatz
Macht Licht|Birne,Kerze,Lampe,Fackel,Laterne,Blitz,Sonne,Stern,Ampel,Leuchtturm
Automarken|Jaguar,Mini,Smart,Ford,Opel,Seat,Lotus,Tesla,Fiat,Skoda,Jeep,Dacia
Autos von VW|Golf,Polo,Käfer,Passat,Tiguan,Fox,Sharan,Lupo,Bora,Touran,Jetta
Sportarten|Golf,Polo,Rugby,Tennis,Hockey,Boxen,Judo,Squash,Ringen,Turnen,Rudern,Reiten,Fechten,Volley,Handball
Raubkatzen|Jaguar,Puma,Tiger,Löwe,Leopard,Gepard,Luchs,Ozelot
Sportmarken|Puma,Nike,Adidas,Asics,Fila,Kappa,Reebok,Vans,Umbro,Head,Converse
Planeten|Mars,Venus,Saturn,Merkur,Erde,Jupiter,Neptun,Uranus
Schokoriegel|Mars,Twix,Lion,Bounty,Snickers,Duplo,Nuts,Corny,KitKat
Römische Götter|Mars,Venus,Merkur,Jupiter,Neptun,Saturn,Amor,Pluto,Minerva,Diana,Bacchus,Juno,Vulkan
Bei Disney|Pluto,Goofy,Mickey,Donald,Minnie,Daisy,Dagobert,Dumbo,Bambi,Simba,Nemo,Stitch
Läden|Saturn,Penny,Netto,Action,Depot,Norma,Real,Globus,Spar,Müller,Aldi,Lidl,Obi,Roller,Toom,Douglas
Währungen|Krone,Mark,Pfund,Euro,Dollar,Franken,Real,Rand,Lira,Peso,Yen,Rubel,Gulden,Won
Kleingeld|Penny,Cent,Groschen,Pfennig,Rappen,Kopeke,Heller,Taler,Batzen
Beim Zahnarzt|Krone,Brücke,Füllung,Bohrer,Spritze,Wurzel,Karies,Spange,Plombe,Implantat
Auf dem Kopf|Krone,Hut,Mütze,Kappe,Helm,Zylinder,Melone,Turban,Haube,Kapuze,Sombrero,Panama
Am Baum|Krone,Stamm,Ast,Wurzel,Blatt,Rinde,Zweig,Borke,Laub,Harz
In Mathe|Wurzel,Bruch,Summe,Winkel,Gleichung,Produkt,Klammer,Potenz,Nenner,Teiler
Geometrische Körper|Würfel,Kugel,Kegel,Zylinder,Pyramide,Quader,Prisma
Im Auto|Kupplung,Bremse,Gang,Lenkrad,Blinker,Hupe,Motor,Zylinder,Spiegel,Gurt,Tacho,Airbag
Fiese Plagegeister|Bremse,Mücke,Wespe,Fliege,Motte,Floh,Laus,Zecke
Trägt man am Hals|Fliege,Kette,Krawatte,Schal,Tuch,Kragen,Medaille,Anhänger
Zeitungen und Magazine|Spiegel,Stern,Bild,Zeit,Focus,Bravo,Welt,Bunte,Gala,Kicker,Brigitte
Im Badezimmer|Spiegel,Wanne,Dusche,Föhn,Seife,Bürste,Handtuch,Waage,Kamm,Hahn
Sternzeichen|Waage,Löwe,Stier,Widder,Fische,Krebs,Jungfrau,Zwillinge,Skorpion,Schütze,Steinbock
Auf dem Bauernhof|Hahn,Stier,Kuh,Henne,Ziege,Traktor,Scheune,Stall,Esel,Bock,Gans
Biersorten|Bock,Pils,Weizen,Kölsch,Alt,Export,Helles,Radler,Märzen
Getreide|Weizen,Roggen,Hafer,Gerste,Dinkel,Mais,Hirse,Reis
Hochprozentiges|Korn,Rum,Wodka,Gin,Whisky,Grappa,Tequila,Likör,Ouzo
Bäume|Linde,Buche,Eiche,Birke,Ahorn,Erle,Esche,Weide,Kiefer,Fichte,Tanne,Kastanie,Ulme,Pappel
Im Gesicht|Kiefer,Stirn,Wange,Kinn,Nase,Schläfe,Lippe,Lid,Wimper,Braue,Bart
Landschaft|Weide,Wiese,Feld,Acker,Moor,Heide,Wald,Hügel,Tal,Düne
Möbel|Bank,Tisch,Stuhl,Sofa,Schrank,Bett,Regal,Hocker,Sessel,Kommode,Liege
Rund ums Geld|Bank,Konto,Zins,Kredit,Aktie,Börse,Depot,Scheck,Kasse,Steuer
Bei Gericht|Richter,Anwalt,Zeuge,Urteil,Robe,Prozess,Berufung,Klage,Hammer
Am Computer|Maus,Tastatur,Drucker,Bildschirm,Fenster,Ordner,Virus,Kabel,Ladebalken
Nagetiere|Maus,Ratte,Hamster,Biber,Murmeltier,Chinchilla,Lemming
Krankheiten|Krebs,Grippe,Masern,Mumps,Husten,Schnupfen,Röteln,Migräne,Gicht,Asthma
Im Meer|Krebs,Qualle,Hai,Koralle,Seestern,Wal,Delfin,Krake,Hummer,Muschel,Robbe,Alge
Tänze|Walzer,Tango,Salsa,Rumba,Samba,Foxtrott,Polka,Ballett,Swing,Twist,Limbo,Jive
Soßen und Dips|Salsa,Pesto,Ketchup,Senf,Mayo,Aioli,Hummus,Guacamole,Tzatziki
Im Kartenspiel|Ass,Bube,Dame,König,Joker,Trumpf,Herz,Pik,Karo,Kreuz
Schachfiguren|Turm,Läufer,Springer,Dame,König,Bauer
Brettspiele|Dame,Mühle,Halma,Risiko,Monopoly,Catan,Cluedo,Memory,Jenga,Tabu,Activity,Kniffel
Aus Batman|Joker,Pinguin,Robin,Alfred,Catwoman,Bane,Riddler,Gotham
Organe|Herz,Leber,Niere,Lunge,Milz,Magen,Darm,Blase,Galle,Haut
Werkzeuge|Hammer,Zange,Säge,Feile,Bohrer,Hobel,Meißel,Spachtel,Axt,Winkel,Schere,Pinsel
Schnick Schnack Schnuck|Schere,Stein,Papier,Brunnen,Echse,Spock
Edelsteine|Rubin,Smaragd,Diamant,Saphir,Opal,Topas,Achat,Jade,Amethyst,Granat,Türkis
Farben|Türkis,Orange,Rosa,Flieder,Braun,Gold,Silber,Violett,Beige,Lachs,Magenta,Petrol
Blumen|Rose,Flieder,Tulpe,Nelke,Lilie,Aster,Iris,Veilchen,Mohn,Krokus,Narzisse,Dahlie,Distel,Jasmin,Lotus
Gewürze|Nelke,Zimt,Pfeffer,Curry,Anis,Kümmel,Muskat,Safran,Paprika,Ingwer,Chili,Mohn,Vanille,Salz
Frauennamen|Iris,Jasmin,Erika,Diana,Daisy,Rosa,Heide,Viola,Carmen,Petra,Angela,Penny,Norma,Brigitte
Opern|Carmen,Aida,Tosca,Nabucco,Fidelio,Turandot,Rigoletto,Lohengrin,Norma
Instrumente|Bratsche,Viola,Horn,Becken,Pauke,Harfe,Flügel,Triangel,Flöte,Geige,Bass,Tuba,Orgel,Laute,Gong
Am Flugzeug|Flügel,Cockpit,Triebwerk,Fahrwerk,Ruder,Leitwerk,Rumpf,Gang,Heck
Gehört zum Vogel|Flügel,Schnabel,Feder,Kralle,Nest,Ei,Schwanz,Käfig
Zum Schreiben|Feder,Füller,Bleistift,Kreide,Kuli,Marker,Griffel,Tinte,Edding,Filzstift
In der Schule|Tafel,Kreide,Pause,Zeugnis,Note,Klasse,Heft,Pult,Ranzen,Aula,Turnen
Auf dem Notenblatt|Note,Takt,Pause,Schlüssel,Akkord,Kreuz,Triole,Oktave,Tempo
Marken, die jeder als Wort benutzt|Tempo,Tesa,Edding,Labello,Uhu,Zewa,Jeep,Tupper,Aspirin,Nutella,Pampers
Greifvögel und Eulen|Uhu,Adler,Kauz,Bussard,Falke,Habicht,Milan,Geier,Sperber
Städte in Italien|Rom,Pisa,Siena,Neapel,Turin,Genua,Bari,Verona,Venedig,Parma,Bologna
Kaffee|Espresso,Latte,Mokka,Cappuccino,Americano,Macchiato,Lungo,Ristretto,Melange
Stoffe|Leder,Seide,Samt,Jeans,Wolle,Leinen,Cord,Flanell,Satin,Filz,Kaschmir
Fische|Lachs,Forelle,Aal,Karpfen,Hering,Barsch,Scholle,Hecht,Zander,Dorsch,Makrele,Hai
Eissorten|Vanille,Schoko,Erdbeere,Pistazie,Zitrone,Walnuss,Joghurt,Amarena,Mango,Cookies
Nüsse und Kerne|Walnuss,Pistazie,Erdnuss,Mandel,Cashew,Haselnuss,Macadamia
Im Mund und Rachen|Mandel,Zunge,Zahn,Gaumen,Zäpfchen,Speichel,Kehlkopf,Lippe
Vom Bäcker|Semmel,Brezel,Toast,Baguette,Wecken,Ciabatta,Croissant,Zopf,Fladen,Schrippe
Frisuren|Zopf,Dutt,Bob,Pony,Glatze,Locken,Scheitel,Irokese,Vokuhila
Wintersport|Bob,Ski,Rodeln,Slalom,Curling,Biathlon,Skeleton,Langlauf,Eishockey
Pferde|Pony,Schimmel,Rappe,Hengst,Stute,Fohlen,Haflinger,Wallach,Fuchs
Im Wald|Fuchs,Reh,Hirsch,Dachs,Igel,Wolf,Marder,Specht,Wildschwein,Luchs,Pilz
Ostern|Hase,Ei,Nest,Lamm,Küken,Körbchen,Karfreitag,Zopf
Fleisch|Lamm,Rind,Ente,Pute,Schwein,Kalb,Huhn,Hirsch,Gans
Würste|Salami,Mortadella,Wiener,Krakauer,Nürnberger,Chorizo,Lyoner,Frankfurter,Thüringer
Kommt aus einer Stadt|Wiener,Berliner,Hamburger,Frankfurter,Krakauer,Nürnberger,Kölner,Pariser,Römer
Süßes Gebäck|Berliner,Amerikaner,Schnecke,Croissant,Windbeutel,Krapfen,Donut,Muffin,Eclair,Makrone
Fast Food|Hamburger,Döner,Pommes,Pizza,Nuggets,Wrap,Hotdog,Taco,Burrito,Falafel
Daraus trinkt man|Römer,Flöte,Tulpe,Krug,Becher,Tasse,Maß,Kelch,Humpen,Flasche
Langsame Tiere|Schnecke,Faultier,Schildkröte,Koala,Raupe,Wurm
Auf der Baustelle|Raupe,Bagger,Kran,Walze,Kipper,Stapler,Helm,Kelle,Gerüst
Damit kommt man durch die Stadt|Bus,Tram,Taxi,U-Bahn,Fahrrad,Roller,S-Bahn,Mofa
Bei der Bahn|Abteil,Gleis,Schaffner,Weiche,Lok,Waggon,Ticket,Schiene,Fahrplan,Verspätung
Harry Potter|Dobby,Hedwig,Ron,Hermine,Snape,Hagrid,Draco,Luna,Ginny
Die Simpsons|Homer,Bart,Lisa,Marge,Maggie,Moe,Krusty,Milhouse,Barney,Nelson
How I Met Your Mother|Ted,Barney,Robin,Lily,Marshall
Friends|Ross,Rachel,Monica,Joey,Chandler,Phoebe,Gunther
Alte Griechen|Homer,Platon,Sokrates,Pythagoras,Archimedes,Euklid,Sophokles,Äsop
US-Präsidenten|Ford,Lincoln,Obama,Trump,Biden,Bush,Clinton,Kennedy,Nixon,Carter,Reagan,Washington
US-Bundesstaaten|Washington,Texas,Florida,Utah,Ohio,Iowa,Nevada,Kansas,Alaska,Hawaii,Arizona
…ball|Fuß,Hand,Feder,Schnee,Basket,Völker,Wasser,Volley,Tennis,Gummi,Feuer
…schuh|Hand,Turn,Stöckel,Lack,Wander,Haus,Ski,Tanz,Brems,Schlitt,Roll
…brille|Sonnen,Lese,Ski,Taucher,Schwimm,Klo,Schutz
…baum|Purzel,Mai,Stamm,Schlag,Kletter,Kratz,Apfel,Laub,Christ,Tannen
…pilz|Glücks,Fuß,Fliegen,Stein,Gift,Atom,Nagel,Schimmel
…käfer|Mai,Mist,Marien,Hirsch,Borken,Kartoffel,Nashorn
…kuchen|Apfel,Marmor,Käse,Pfann,Leb,Mutter,Hunde,Nuss,Baum,Streusel
…ei|Spiegel,Rühr,Oster,Hühner,Dino,Strauß,Frühstücks
…stift|Blei,Bunt,Filz,Lippen,Kajal,Klebe,Kugelschreib
…tasche|Hand,Hosen,Akten,Maul,Umhänge,Teig,Kultur,Jacken
…schlüssel|Haus,Noten,Schrauben,Auto,Violin,Zimmer,Inbus,General
…schloss|Fahrrad,Vorhänge,Zahlen,Luft,Tür,Märchen,Wasser,Jagd
…topf|Blumen,Koch,Ein,Nacht,Farb,Suppen,Honig
…kohl|Blumen,Rosen,Rot,Weiß,Grün,China,Spitz
Kanzler|Kohl,Brandt,Schmidt,Merkel,Schröder,Scholz,Merz,Adenauer,Erhard
…zeug|Flug,Fahr,Werk,Spiel,Feuer,Schlag,Bett,Strick,Näh,Bade
…maschine|Wasch,Näh,Kaffee,Bohr,Spül,Schreib,Zeit,Nebel
…hund|Wach,See,Schoß,Wind,Polizei,Hof,Blinden,Schweine,Jagd,Schäfer
…mann|Schnee,Super,Sand,Haus,Ehe,Kauf,Stunt,Hampel,Weihnachts
…stunde|Fahr,Geister,Sprech,Stern,Über,Schul,Viertel
…fisch|Gold,Tinten,Thun,Schwert,Kugel,Säge,Clown,Wal,Silber,Back
Sonnen…|Brand,Creme,Schirm,Blume,Brille,Uhr,Stich,Schein,System,Untergang
Haus…|Aufgabe,Schuh,Meister,Tier,Boot,Arrest,Tür,Halt,Arzt
Feuer…|Wehr,Werk,Zeug,Stein,Melder,Löscher,Ball,Wache
Wasser…|Fall,Hahn,Melone,Ball,Farbe,Rutsche,Waage,Kocher,Mann,Stoff,Ski
Schnee…|Mann,Ball,Flocke,Sturm,Pflug,Besen,Kugel,Ketten,Engel
Hand…|Schuh,Tasche,Ball,Tuch,Werk,Schrift,Stand,Bremse,Kuss
Kinder…|Garten,Wagen,Zimmer,Riegel,Lied,Arzt,Geld,Teller,Buch
Luft…|Ballon,Schloss,Matratze,Pumpe,Post,Brücke,Gitarre,Druck,Schlange
Regen…|Bogen,Schirm,Wurm,Wald,Jacke,Mantel,Tonne,Tropfen
Mond…|Landung,Schein,Kalender,Finsternis,Gesicht,Rakete
Zahn…|Arzt,Bürste,Fee,Pasta,Spange,Rad,Lücke,Seide
Wörter für Geld|Kohle,Mäuse,Kröten,Knete,Moos,Schotter,Asche,Zaster,Kies,Flocken,Moneten,Pulver
Damit heizt man|Kohle,Holz,Gas,Öl,Strom,Torf,Pellets
Am Strand|Sand,Muschel,Düne,Liege,Handtuch,Welle,Eimer,Schaufel,Möwe,Bikini,Ebbe
Baumaterial|Sand,Kies,Zement,Beton,Ziegel,Holz,Lehm,Gips,Stahl,Schotter,Marmor,Glas
Metalle|Gold,Silber,Kupfer,Eisen,Zink,Blei,Zinn,Platin,Nickel
Hochzeitstage|Gold,Silber,Holz,Papier,Diamant,Eisen,Rubin,Petersilie,Leder
Im Bett|Kissen,Decke,Matratze,Laken,Traum,Pyjama,Wecker,Wärmflasche
Im Zimmer|Decke,Wand,Boden,Fenster,Tür,Ecke,Heizung,Teppich,Tapete
Beim Fußball|Ecke,Tor,Abseits,Elfmeter,Foul,Trikot,Pfosten,Flanke,Einwurf,Grätsche
Beim Boxen|Ring,Gong,Runde,Haken,Handtuch,Deckung,Ecke,Gegner
Schmuck|Ring,Kette,Brosche,Armband,Uhr,Krone,Diadem,Piercing,Anhänger
Beim Angeln|Haken,Köder,Rute,Schnur,Wurm,Netz,Eimer,Geduld,Boot
Im Internet|Netz,Link,Router,Cookies,Browser,WLAN,Mail,Server,Cloud
Wetter|Regen,Sturm,Hagel,Nebel,Schnee,Blitz,Donner,Wolke,Gewitter,Frost,Föhn
Beim Fotografieren|Blitz,Stativ,Linse,Selfie,Kamera,Film,Objektiv,Zoom,Filter
Hülsenfrüchte|Linse,Bohne,Erbse,Erdnuss,Soja,Lupine
Beim Kaffeekochen|Bohne,Filter,Mühle,Pulver,Kanne,Tasse,Schaum,Kapsel
Beim Tennis|Satz,Aufschlag,Netz,Ass,Vorteil,Schläger,Rückhand,Volley,Einstand
Grammatik|Satz,Verb,Adjektiv,Artikel,Silbe,Wort,Genitiv,Plural,Nomen
Satzzeichen|Komma,Punkt,Klammer,Semikolon,Apostroph,Doppelpunkt
Im Büro|Klammer,Locher,Ordner,Tacker,Stempel,Drucker,Akte,Lineal,Chef
Bei der Post|Brief,Paket,Marke,Stempel,Umschlag,Porto,Karte,Adresse
Am Fahrrad|Kette,Sattel,Klingel,Speiche,Pedal,Lenker,Reifen,Gang,Bremse,Schloss,Korb
Beim Reiten|Sattel,Zügel,Trab,Galopp,Hufeisen,Stall,Gerte,Halfter
Auf Reisen|Pass,Koffer,Ticket,Visum,Hotel,Flug,Zoll,Karte,Rucksack,Strand
Maße und Gewichte|Zoll,Fuß,Meile,Elle,Meter,Liter,Gramm,Pfund,Unze,Tonne
Physiker und ihre Einheiten|Watt,Volt,Newton,Ohm,Ampere,Hertz,Kelvin,Pascal,Joule,Tesla
An der Nordsee|Watt,Deich,Ebbe,Flut,Düne,Robbe,Leuchtturm,Krabbe,Möwe,Boje
Auf dem Schiff|Anker,Segel,Deck,Mast,Bug,Heck,Kajüte,Ruder,Knoten,Rumpf,Koje,Boje
IT-Wörter|Bug,Update,Code,App,Login,Cloud,Server,Link,Patch,Hacker,Virus
Käse|Gouda,Brie,Feta,Edamer,Tilsiter,Mozzarella,Cheddar,Harzer,Parmesan
Gebirge|Harz,Alpen,Rhön,Eifel,Taunus,Anden,Ural,Vogesen,Karpaten,Spessart
Flüsse|Main,Rhein,Elbe,Oder,Weser,Mosel,Isar,Inn,Spree,Donau,Ems,Regen,Ruhr,Elster
Bindewörter|Oder,Und,Aber,Denn,Weil,Als,Sondern,Wenn
Bands|Queen,Kiss,Toto,Oasis,Abba,Genesis,Nirvana,Blur,Muse,Eagles,Europe,Juli,Echt
Monate|Juli,Mai,März,April,Juni,Januar,August,Oktober
Männernamen|August,Ernst,Frank,Mark,Bob,Milan,Peter,Leon,Paul,Tom,Emil,Otto,Axel,Alfred,Ted,Nelson
Länder in Amerika|Chile,Kuba,Peru,Mexiko,Panama,Kanada,Haiti,Jamaika,Ecuador,Bolivien
Im Märchen|Hexe,Wolf,Prinz,Zwerg,Fee,Frosch,Riese,Drache,König,Spindel
Kosenamen|Schatz,Maus,Hase,Engel,Bär,Spatz,Schnecke,Liebling,Perle
Bei den Piraten|Schatz,Papagei,Säbel,Insel,Flagge,Holzbein,Rum,Haken,Kanone,Totenkopf
Auf der Tastatur|Alt,Tab,Enter,Shift,Escape,Entf,Strg,Pfeil
Adlige|Graf,Fürst,Baron,Herzog,König,Kaiser,Prinz,Ritter,Lord
Deutsche Sportstars|Graf,Becker,Schumacher,Nowitzki,Kerber,Vettel,Klose,Neuer,Kroos,Müller
Berufe|Bäcker,Maler,Koch,Schneider,Pilot,Lehrer,Kellner,Förster,Richter,Bauer,Makler,Müller
Hat Stacheln oder Nadeln|Igel,Kaktus,Rose,Distel,Tanne,Kiefer,Seeigel,Kastanie,Fichte
Weihnachten|Stern,Krippe,Engel,Stollen,Kerze,Plätzchen,Lametta,Rentier,Glühwein,Esel,Schlitten,Tanne
Im Weltall|Stern,Mond,Komet,Rakete,Galaxie,Satellit,Sonde,Astronaut,Sonne
Pokémon|Pikachu,Glumanda,Schiggy,Bisasam,Mauzi,Relaxo,Evoli,Mew,Enton
Beim Zauberer|Hase,Zylinder,Stab,Umhang,Trick,Taube,Karte,Säge
Beim Camping|Zelt,Schlafsack,Hering,Kocher,Isomatte,Grill,Mücke,Plane,Lagerfeuer
In der Kirche|Turm,Orgel,Altar,Glocke,Kreuz,Kanzel,Kerze,Predigt,Taufe,Chor,Bank,Schiff
Filmarten|Krimi,Komödie,Western,Drama,Horror,Thriller,Fantasy,Romanze,Action,Doku
Alben von Michael Jackson|Thriller,Bad,Dangerous,Invincible,History
In der Wohnung|Bad,Küche,Flur,Keller,Balkon,Diele,Garage,Dachboden
Kleidung|Rock,Hose,Kleid,Bluse,Jacke,Hemd,Mantel,Weste,Pulli,Body,Top
Musikstile|Rock,Pop,Jazz,Metal,Blues,Techno,Schlager,Soul,Rap,Punk,Reggae,Swing,Klassik
Tier im Logo|Puma,Lacoste,Ferrari,Jaguar,Milka,Red Bull,Peugeot,Firefox,Camel
Apps|Instagram,TikTok,Signal,Tinder,Maps,Spotify,WhatsApp,Uber,Shazam,Duolingo
Im Straßenverkehr|Ampel,Stau,Schild,Kreisel,Kreuzung,Blitzer,Spur,Umleitung,Zebrastreifen
Comic-Helden|Asterix,Obelix,Tim,Struppi,Garfield,Snoopy,Popeye,Lucky Luke
Salat|Eisberg,Rucola,Feldsalat,Radicchio,Endivie,Kopfsalat,Chicorée
Gemüse|Gurke,Tomate,Paprika,Mais,Karotte,Spinat,Brokkoli,Lauch,Zwiebel,Kürbis,Erbse,Bohne
Halloween|Kürbis,Hexe,Geist,Vampir,Skelett,Spinne,Fledermaus,Zombie,Kostüm
Krabbelt|Spinne,Ameise,Käfer,Assel,Laus,Raupe,Skorpion,Tausendfüßer
Fliegt, ist aber kein Vogel|Fledermaus,Flugzeug,Drache,Ballon,Biene,Motte,Drohne,Rakete,Hexe,Superman
Macht man am Handy|Scrollen,Swipen,Tippen,Liken,Posten,Chatten,Zoomen
Beim Date|Kino,Dinner,Kuss,Blumen,Kerze,Kompliment,Picknick,Rotwein
Redet man gern drüber|Wetter,Urlaub,Arbeit,Essen,Politik,Nachbarn,Fußball
Deutsche Städte|Essen,Kiel,Köln,Halle,Bonn,Hagen,Ulm,Trier,Gera,Mainz,Hamm,Fulda,Jena
`.trim().split('\n').map((l) => { const [name, words] = l.split('|'); return { name, words: words.split(',') }; });
