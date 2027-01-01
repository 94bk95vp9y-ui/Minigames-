// Faltgeschichte: Beide schreiben gleichzeitig an zwei Geschichten und sehen nicht, was vorher steht.
export const STEPS = [
  ['Wer?', 'z. B. Omas Papagei', 'Es war einmal: {}.'], ['Traf wen?', 'z. B. einen müden Vampir', 'Eines Tages die Begegnung mit: {}.'], ['Wo?', 'z. B. im Parkhaus', 'Das alles passierte {}.'],
  ['Was haben sie gemacht?', 'z. B. heimlich Pudding gekocht', 'Und dann? Gemeinsam haben sie {}.'], ['Was hat er, sie oder es gesagt?', 'z. B. „Mein Knie ist ein Radio.“', 'Plötzlich der Satz: {}'], ['Was war die Antwort?', 'z. B. „Nur am Dienstag.“', 'Die Antwort: {}'],
  ['Wie ging es aus?', 'z. B. Seitdem spricht das ganze Dorf Französisch', 'Und so endete es: {}.'],
];
export const sentence = (i, w) => STEPS[i][2].replace('{}', i === 4 || i === 5 ? (/^[„"»]/.test(w) ? w : `„${w}“`) : w.replace(/[.\s]+$/, ''));
export default {
  create: () => ({ phase: 'write', i: 0, text: [[], []], done: [false, false], ok: [false, false], over: false, deadline: 0 }),
  action(s, p, a) {
    if (a.t === 'write') {
      if (s.phase !== 'write' || a.n !== s.i || s.done[p] || typeof a.w !== 'string' || a.w.trim().length < 2) return false;
      s.text[(p + s.i) % 2][s.i] = { p, w: a.w.trim().replace(/\s+/g, ' ').slice(0, 70) }; s.done[p] = true;
      if (s.done[0] && s.done[1]) { s.done = [false, false]; if (s.i === STEPS.length - 1) s.phase = 'read'; else s.i++; }
    } else if (a.t === 'next') { if (s.phase !== 'read' || s.ok[p]) return false; s.ok[p] = true; s.over = s.ok[0] && s.ok[1]; } else return false;
  },
  timeout() {},
  result: (s) => (s.over ? { co: true, good: true, winner: -1, title: 'Literaturpreis!', head: ['Literatur', 'preis!'], text: 'Zwei Geschichten, die es ohne euch nicht gäbe.' } : null),
  view: (s, p) => ({ phase: s.phase, i: s.i, mine: s.text[(p + s.i) % 2][s.i]?.w ?? null, done: s.done, ok: s.ok, text: s.phase === 'read' ? s.text : null }),
};
