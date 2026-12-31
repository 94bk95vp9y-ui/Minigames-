// Kennst du mich? Drei Fragearten im Wechsel:
//   w Wahl: beide antworten für sich, dann schätzt jeder den anderen ein (2 Punkte)
//   s Skala 1-10: ebenso, genau getroffen 2 Punkte, einen daneben 1 Punkt
//   u Wer von uns: beide stimmen gleichzeitig ab, bei Einigkeit bekommt jeder 1 Punkt
import { byPoints, isInt } from '../util.js';
import { QUESTIONS, KINDS } from './questions.js';
const max = (s, i) => ({ w: 3, s: 10, u: 1 })[QUESTIONS[s.qs[i]].s];
export default {
  options: {
    rounds: { label: 'Fragen', values: [[8, '8 Fragen'], [14, '14 Fragen'], [22, '22 Fragen']], def: 14 },
    mix: { label: 'Mischung', values: [['all', 'Alles gemischt'], ['w', 'Nur Auswahl'], ['u', 'Nur „Wer von uns?“'], ['s', 'Nur Skala']], def: 'all' },
  },
  create(x) {
    const n = x.opt.rounds, get = (k, m) => x.fresh('know' + k, KINDS[k].length, Math.min(m, KINDS[k].length)).map((i) => KINDS[k][i]);
    let qs;
    if (x.opt.mix === 'all') { const u = Math.round(n / 4), sc = Math.round(n / 4); qs = x.shuffle([...get('w', n - u - sc), ...get('s', sc), ...get('u', u)]); } else qs = get(x.opt.mix, n);
    return { qs, i: 0, step: 'answer', a: [null, null], g: [null, null], ok: [false, false], pts: [0, 0], got: [0, 0], can: 0, run: 0, top: 0, log: [], over: false };
  },
  action(s, p, a) {
    const k = QUESTIONS[s.qs[s.i]].s;
    if (a.t === 'pick') {
      const box = s.step === 'answer' ? s.a : s.step === 'guess' ? s.g : null;
      if (!box || a.step !== s.step || box[p] !== null || !isInt(a.o, k === 's' ? 1 : 0, max(s, s.i))) return false;
      box[p] = a.o;
      if (box[0] === null || box[1] === null) return;
      if (s.step === 'answer' && k !== 'u') { s.step = 'guess'; return; }
      s.step = 'show';
      s.got = k === 'u' ? (s.a[0] === s.a[1] ? [1, 1] : [0, 0]) : [0, 1].map((q) => { const d = Math.abs(s.g[q] - s.a[1 - q]); return d === 0 ? 2 : k === 's' && d === 1 ? 1 : 0; });
      s.can += k === 'u' ? 1 : 2;
      s.pts = s.pts.map((v, q) => v + s.got[q]);
      s.run = s.got[0] && s.got[1] ? s.run + 1 : 0; s.top = Math.max(s.top, s.run);
    } else if (a.t === 'next') {
      if (s.step !== 'show' || s.ok[p]) return false;
      s.ok[p] = true;
      if (!(s.ok[0] && s.ok[1])) return;
      if (s.i === s.qs.length - 1) s.over = true;
      else Object.assign(s, { i: s.i + 1, step: 'answer', a: [null, null], g: [null, null], ok: [false, false] });
    } else return false;
  },
  result(s) {
    if (!s.over) return null;
    const pct = Math.round(((s.pts[0] + s.pts[1]) / (2 * s.can)) * 100);
    return { ...byPoints(s.pts, `Ihr kennt euch zu ${pct} %`), best: [pct, pct], feats: [0, 1].map((p) => [pct >= 60 && 'seelen', s.top >= 4 && 'gedanken', s.pts[p] === 2 * s.can && 'hellsehen'].filter(Boolean)), rows: [['Punkte', ...s.pts], ['Einschätzung', ...s.pts.map((v) => `${Math.round(v / s.can * 100)} %`)]] };
  },
  view(s, p) {
    const show = s.step === 'show';
    return { q: s.qs[s.i], i: s.i, total: s.qs.length, step: s.step, points: s.pts, got: s.got, ok: s.ok, run: s.run, mine: s.a[p], myGuess: s.g[p], theirs: show ? s.a[1 - p] : null, theirGuess: show ? s.g[1 - p] : null, done: [0, 1].map((q) => (s.step === 'answer' ? s.a[q] : s.g[q]) !== null) };
  },
};
