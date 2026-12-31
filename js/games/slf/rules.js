// Stadt, Land, Fluss mit gegenseitiger Kontrolle. Wer zuerst Stopp ruft, bekommt 5 Punkte extra.
import { byPoints, isInt, norm } from '../util.js';
const LETTERS = 'ABDEFGHKLMNPRSTW';
export const CATS = ['Stadt', 'Land', 'Fluss oder See', 'Tier', 'Essen & Trinken', 'Beruf', 'Vorname', 'Film oder Serie', 'Etwas im Haushalt', 'Ausrede', 'Pflanze', 'Hobby', 'Etwas im Koffer', 'Kosename', 'Superkraft', 'Marke', 'Berühmte Person', 'Trennungsgrund', 'Etwas im Kühlschrank', 'Schimpfwort (jugendfrei)', 'Geschenkidee', 'Band oder Star', 'Etwas Rotes', 'Grund zu feiern', 'Bandname, den wir gründen', 'Körperteil', 'Sportart', 'Etwas, das man nicht googeln sollte'];
const starts = (w, l) => norm(w.replace(/^ä/i, 'a').replace(/^ö/i, 'o').replace(/^ü/i, 'u')).startsWith(l.toLowerCase());
const valid = (s, p, i) => !!s.a[p][i] && starts(s.a[p][i], s.letters[s.i]) && !s.veto[1 - p][i];
function gains(s) {
  return [0, 1].map((p) => s.cats.map((_, i) => {
    if (!valid(s, p, i)) return 0;
    if (!valid(s, 1 - p, i)) return 20;
    return norm(s.a[p][i]) === norm(s.a[1 - p][i]) ? 5 : 10;
  }));
}
const begin = (s, x) => { const e = (v) => s.cats.map(() => v); return Object.assign(s, { phase: 'write', a: [e(''), e('')], sent: [false, false], veto: [e(false), e(false)], ok: [false, false], by: null, deadline: x.now + 180000 }); };
export default {
  options: {
    rounds: { label: 'Länge', values: [[3, '3 Runden'], [5, '5 Runden'], [8, '8 Runden']], def: 5 },
    cats: { label: 'Kategorien', values: [[5, '5'], [7, '7']], def: 5 },
    style: { label: 'Auswahl', values: [['mix', 'Bunt gemischt'], ['classic', 'Nur klassisch']], def: 'mix' },
  },
  create(x) {
    const n = x.opt.cats, rest = x.opt.style === 'classic' ? [2, 3, 4, 5, 6, 10, 26] : CATS.map((_, i) => i).slice(3);
    return begin({ letters: x.shuffle([...LETTERS]).slice(0, x.opt.rounds), cats: [0, 1, ...x.shuffle(rest).slice(0, n - 2)], i: 0, pts: [0, 0], stops: [0, 0], solo: [0, 0], top: [0, 0], over: false }, x);
  },
  action(s, p, a, x) {
    if (a.n !== s.i) return false;
    if (a.t === 'words' || a.t === 'stop') {
      if (s.phase === 'judge' || s.sent[p] || !Array.isArray(a.w) || a.w.length !== s.cats.length) return false;
      const w = a.w.map((k) => String(k).trim().slice(0, 28));
      if (a.t === 'stop' && (s.phase !== 'write' || w.some((k) => !k))) return false;
      s.a[p] = w;
      if (a.t === 'stop') { s.sent[p] = true; s.by = p; s.phase = 'last'; s.deadline = x.now + 12000; } else if (a.end) s.sent[p] = true;
      if (s.sent[0] && s.sent[1]) { s.phase = 'judge'; s.deadline = 0; }
    } else if (a.t === 'veto') {
      if (s.phase !== 'judge' || !isInt(a.i, 0, s.cats.length - 1)) return false;
      s.veto[p][a.i] = !!a.on; s.ok = [false, false];
    } else if (a.t === 'next') {
      if (s.phase !== 'judge' || s.ok[p]) return false;
      s.ok[p] = true;
      if (!(s.ok[0] && s.ok[1])) return;
      gains(s).forEach((g, q) => { const v = g.reduce((m, n) => m + n, 0) + (s.by === q ? 5 : 0); s.pts[q] += v; s.top[q] = Math.max(s.top[q], v); s.solo[q] += g.filter((k) => k === 20).length; });
      if (s.by !== null) s.stops[s.by]++;
      if (s.i === s.letters.length - 1) s.over = true; else { s.i++; begin(s, x); }
    } else return false;
  },
  // Nach Ablauf bleibt kurz Zeit, damit beide Handys ihre letzten Eingaben abliefern.
  timeout(s, x) { if (s.phase === 'collect') s.phase = 'judge'; else { s.phase = 'collect'; s.deadline = x.now + 3000; } },
  result: (s) => (s.over ? { ...byPoints(s.pts, `${s.letters.length} Runden gespielt`), best: s.top, feats: [0, 1].map((p) => [s.stops[p] >= 3 && 'stopp', s.solo[p] >= 5 && 'einzig'].filter(Boolean)), rows: [['Punkte', ...s.pts], ['Beste Runde', ...s.top], ['Zuerst gestoppt', ...s.stops]] } : null),
  view(s, p) {
    const j = s.phase === 'judge';
    return { i: s.i, total: s.letters.length, letter: s.letters[s.i], cats: s.cats.map((c) => CATS[c]), phase: s.phase, by: s.by, sent: s.sent, ok: s.ok, points: s.pts, mine: s.a[p], theirs: j ? s.a[1 - p] : null, veto: s.veto[p], vetoed: s.veto[1 - p], gains: j ? [gains(s)[p], gains(s)[1 - p]] : null };
  },
};
