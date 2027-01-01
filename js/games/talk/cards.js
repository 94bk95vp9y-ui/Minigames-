// Gesprächskarten nach Stimmung. Eine Karte je Zeile, beliebig erweiterbar.
const deck = (t) => t.trim().split('\n').map((l) => l.trim());
export const DECKS = {
  locker: deck(`Was war heute der beste Moment, auch wenn er winzig war?
    Welches Lied könntest du gerade in Dauerschleife hören?
    Was ist das Beste, was du diese Woche gegessen hast?
    Welche App würdest du sofort löschen, wenn du dich trauen würdest?
    Was hast du zuletzt gekauft und sofort geliebt?
    Welcher Geruch macht dir sofort gute Laune?
    Bei welchem Film schaust du jedes Mal wieder hin?
    Was kannst du erstaunlich gut, obwohl es niemand braucht?
    Welches Essen würdest du nie wieder anrühren?
    Was machst du als Erstes, wenn du nach Hause kommst?
    Welches Wort benutzt du viel zu oft?
    Was würdest du mit drei freien Tagen ab morgen machen?
    Welcher Ort in deiner Stadt ist völlig unterschätzt?
    Was war dein liebstes Spielzeug als Kind?
    Welche Serie würdest du gern noch einmal zum ersten Mal sehen?
    Worüber hast du zuletzt Tränen gelacht?
    Was ist die beste Jahreszeit, und warum haben alle anderen unrecht?
    Welchen Trend verstehst du einfach nicht?
    Was liegt gerade auf deinem Nachttisch?
    Was würdest du sofort lernen, wenn es nur einen Tag dauern würde?
    Welches Foto auf deinem Handy magst du am liebsten?
    Wofür stehst du freiwillig früh auf?
    Was ist dein liebster Snack nach Mitternacht?
    Welcher Name hätte besser zu dir gepasst?`),
  wir: deck(`Was hast du bei unserem ersten Treffen wirklich gedacht?
    Wann hast du gemerkt, dass du mich magst?
    Welche kleine Sache mache ich, die du vermissen würdest?
    Welcher gemeinsame Tag war bisher der schönste?
    Worüber können nur wir beide lachen?
    Was habe ich dir beigebracht, ohne es zu merken?
    Was sollten wir viel öfter machen?
    Welches Lied gehört zu uns?
    Was war unser lustigstes Missgeschick?
    Wann hast du dich bei mir besonders aufgehoben gefühlt?
    Was hast du über mich gedacht, das sich als völlig falsch herausgestellt hat?
    Welche Eigenschaft von mir hättest du gern selbst?
    Was würdest du unseren Freunden nie über uns erzählen?
    Worin sind wir zusammen besser als allein?
    Welchen Abend mit mir würdest du sofort wiederholen?
    Was ist unser bestes Essen, das wir je zusammen hatten?
    Welche unserer Gewohnheiten findest du am schönsten?
    Wann warst du zuletzt stolz auf mich?
    Was bringt dich an mir jedes Mal zum Lächeln?
    Welches Foto von uns ist dein liebstes, und warum?
    Was war die netteste Kleinigkeit, die ich je für dich getan habe?
    Wofür hast du dich bei mir nie richtig bedankt?
    Wenn es einen Film über uns gäbe: Wie heißt er, und wer spielt uns?
    Welcher Spitzname passt wirklich zu mir?`),
  tief: deck(`Was beschäftigt dich gerade mehr, als du zugibst?
    Wovor hattest du früher Angst und heute nicht mehr?
    Wann hast du zuletzt deine Meinung wirklich geändert?
    Was würdest du deinem Ich von vor fünf Jahren sagen?
    Welche Entscheidung hat dein Leben am meisten verändert?
    Was bedeutet Zuhause für dich?
    Wann fühlst du dich am meisten wie du selbst?
    Was fällt dir schwer, um Hilfe zu bitten?
    Welcher Satz von jemandem ist dir für immer geblieben?
    Was möchtest du nicht von deinen Eltern übernehmen, und was unbedingt?
    Wofür bist du gerade wirklich dankbar?
    Was vermisst du, das es nicht mehr gibt?
    Was verstehen andere oft falsch an dir?
    Wobei vergisst du komplett die Zeit?
    Was heißt für dich, erfolgreich zu sein?
    Welche Freundschaft hat dich geprägt?
    Wann warst du mutiger, als du dachtest?
    Was brauchst du von mir, wenn es dir schlecht geht?
    Worüber denkst du nach, wenn du nicht schlafen kannst?
    Was verzeihst du dir selbst am schwersten?
    Welche Regel in deinem Leben ist dir heilig?
    Was soll man später über dich sagen?
    Was würdest du tun, wenn du sicher nicht scheitern könntest?
    Welche Frage wolltest du mir schon lange stellen?`),
  traum: deck(`Wohin fahren wir, wenn Geld keine Rolle spielt?
    Wie sieht unser perfekter Sonntag in zehn Jahren aus?
    Was soll unbedingt noch auf unsere gemeinsame Liste?
    In welcher Stadt könntest du dir vorstellen zu leben?
    Was für ein Haus bauen wir, wenn alles erlaubt ist?
    Welches Tier zieht irgendwann bei uns ein?
    Was würdest du mit einer Million machen, aber nur bis Mitternacht?
    Welches Abenteuer traust du dir nur mit mir zu?
    Welchen Beruf hättest du in einem zweiten Leben?
    Welches Fest würden wir erfinden, und wie wird es gefeiert?
    Ein Jahr Auszeit ab morgen: Was machen wir?
    Was möchtest du in den nächsten zwölf Monaten zum ersten Mal tun?
    Wir eröffnen zusammen einen Laden. Was gibt es dort?
    Welche Tradition sollten wir ab sofort einführen?
    Wie sähe unser perfektes Wochenende ohne Handy aus?
    Was wirst du als alter Mensch garantiert tun?
    Welches Konzert, egal aus welcher Zeit, besuchen wir?
    Wenn wir morgen umziehen müssten: wohin und warum?
    Was sollen wir zusammen lernen?
    Was wäre dein perfekter Geburtstag?
    Welche Reise machen wir mit nur einem Rucksack?
    Was steht auf dem Schild über unserer Haustür?
    Welcher Traum ist kleiner, als er klingt, und wir könnten ihn einfach machen?
    Wie überraschst du mich, wenn du ein ganzes Jahr Zeit zum Planen hast?`),
  quatsch: deck(`Du darfst ein Tier in Handygröße haben. Welches?
    Welches Möbelstück wärst du?
    Zombies sind da: Was ist meine Aufgabe im Team?
    Was wäre das unpassendste Lied für unsere Hochzeit?
    Welche Superkraft wäre im Alltag total nervig?
    Wer von uns würde eher aus Versehen berühmt, und womit?
    Was wäre dein Name als Wrestler?
    Würdest du lieber immer singen müssen oder immer tanzen?
    Welches Gemüse wäre ein guter Bürgermeister?
    Du bekommst eine Statue. In welcher Pose?
    Was wäre die schlechteste Idee für ein Restaurant?
    Welches Geräusch würdest du bei jedem Schritt gern machen?
    Wenn mein Lachen ein Gerät wäre: welches?
    Womit würdest du einen Alien am meisten verwirren?
    Welche Sportart gewinnen wir nur, wenn alle anderen absagen?
    Wie heißt unser Boot, und warum sinkt es?
    Was sagst du, wenn plötzlich alle Katzen sprechen können?
    Welche Straftat würde man dir sofort zutrauen?
    Was steht auf deinem T-Shirt, das du für immer tragen musst?
    Welches Gesetz führst du als König für einen Tag ein?
    Was wäre die beste Ausrede, um heute nicht aufzustehen?
    Du musst ein Instrument aus der Küche spielen. Welches?
    Welche Farbe hat ein Montag?
    Wer von uns hält es länger in einem Hüpfkostüm aus?`),
};
export const MOODS = { locker: 'Locker', wir: 'Über uns', tief: 'Tiefgang', traum: 'Träumen', quatsch: 'Quatsch' };
