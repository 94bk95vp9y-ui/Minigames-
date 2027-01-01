// Was machen wir? Beide wischen heimlich durch dieselben Ideen. Gezeigt wird nur, was beide mögen.
import { isInt } from '../util.js';
import { IDEAS, TOPICS } from './ideas.js';
export default {
  options: { topic: { label: 'Worum geht’s?', values: Object.entries(TOPICS), def: 'heim' }, cards: { label: 'Karten', values: [[10, '10'], [20, 'Alle 20']], def: 10 } },
  create: (x) => ({ topic: x.opt.topic, list: x.shuffle(IDEAS[x.opt.topic].map((_, i) => i)).slice(0, x.opt.cards), yes: [[], []], draw: x.int(1e6), over: false, deadline: 0 }),
  action(s, p, a, x) {
    if (a.t !== 'swipe' || s.over || !isInt(a.i, s.yes[p].length, s.yes[p].length) || a.i >= s.list.length) return false;
    s.yes[p].push(!!a.yes); if (s.yes[0].length === s.list.length && s.yes[1].length === s.list.length) { s.phase = 'end'; s.deadline = x.now + 1900; }
  },
  timeout(s) { s.over = true; },
  result(s) {
    if (!s.over) return null;
    const m = s.list.filter((_, i) => s.yes[0][i] && s.yes[1][i]).map((k) => IDEAS[s.topic][k]), one = m[s.draw % (m.length || 1)];
    return m.length ? { co: true, good: true, winner: -1, title: m.length === 1 ? 'Ein Treffer!' : `${m.length} Treffer!`, head: m.length === 1 ? ['Ein', 'Treffer!'] : [`${m.length}`, 'Treffer!'], text: m.length > 1 ? `Das Los sagt: ${one[1]}` : 'Damit ist es entschieden.', rows: m.slice(0, 7) } : { co: true, winner: -1, title: 'Kein Treffer', head: ['Kein', 'Treffer'], text: 'Gar keine Überschneidung. Auf dem Sofa liegen und nichts tun gewinnt.' };
  },
  view(s, p) {
    const both = Math.min(s.yes[0].length, s.yes[1].length), hit = []; for (let i = 0; i < both; i++) if (s.yes[0][i] && s.yes[1][i]) hit.push(i);
    return { topic: s.topic, list: s.list, n: s.yes[p].length, theirs: s.yes[1 - p].length, match: hit, phase: s.phase || 'swipe' };
  },
};
