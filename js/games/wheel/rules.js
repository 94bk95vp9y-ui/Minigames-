// Glücksrad: eigene Vorschläge draufschreiben und gemeinsam drehen.
import { isInt } from '../util.js';
export const SETS = { zahlt: ['Wer zahlt?', null], essen: ['Was essen wir?', ['Pizza', 'Sushi', 'Burger', 'Pasta', 'Selbst kochen', 'Döner', 'Reste', 'Frühstück']], abend: ['Was machen wir?', ['Film', 'Spielen', 'Spaziergang', 'Kochen', 'Musik hören', 'Gar nichts', 'Tanzen', 'Reden']], mut: ['Wahrheit oder Pflicht?', ['Wahrheit', 'Pflicht', 'Wahrheit', 'Pflicht', 'Kompliment', 'Joker']], tun: ['Kleine Aufgabe', ['Kompliment', 'Witz erzählen', 'Lied summen', '10 Kniebeugen', 'Grimasse schicken', 'Etwas gestehen', 'Tier nachmachen', 'Kuss']], leer: ['Eigenes Rad', ['Ja', 'Nein']] };
export const MAX = 12, SPIN = 4600;
export default {
  options: { set: { label: 'Rad', values: Object.entries(SETS).map(([k, v]) => [k, v[0]]), def: 'abend' } },
  create: (x) => ({ title: SETS[x.opt.set][0], list: SETS[x.opt.set][1] ? [...SETS[x.opt.set][1]] : ['@0', '@1', '@0', '@1', 'Beide', '@0', '@1', 'Losen'], phase: 'idle', n: 0, turns: 0, hit: null, by: null, log: [], over: false, deadline: 0 }),
  action(s, p, a, x) {
    if (s.phase === 'spin') return false;
    if (a.t === 'spin') { if (s.list.length < 2) return false; const k = x.int(s.list.length), f = 0.12 + x.rng() * 0.76; s.hit = k; s.turns = Math.ceil(s.turns) + 5 + 1 - (k + f) / s.list.length; s.by = p; s.n++; s.phase = 'spin'; s.deadline = x.now + SPIN; }
    else if (a.t === 'add') { const w = typeof a.w === 'string' && a.w.trim().slice(0, 18); if (!w || w.startsWith('@') || s.list.length >= MAX) return false; s.list.push(w); s.hit = null; s.turns = Math.ceil(s.turns); }
    else if (a.t === 'del') { if (!isInt(a.i, 0, s.list.length - 1) || a.w !== s.list[a.i] || s.list.length < 3) return false; s.list.splice(a.i, 1); s.hit = null; s.turns = Math.ceil(s.turns); }
    else if (a.t === 'end') s.over = true; else return false;
  },
  timeout(s) { s.phase = 'idle'; s.log.push(s.list[s.hit]); },
  result: (s) => (s.over ? { co: true, winner: -1, title: 'Das Rad hat gesprochen', head: ['Das Rad', 'hat gesprochen'], text: s.log.length ? 'Ausreden gelten nicht.' : 'Vielleicht beim nächsten Mal.', rows: s.log.slice(-5).map((w, i) => [String(i + 1), w]) } : null),
  view: (s) => ({ title: s.title, list: s.list, phase: s.phase, turns: s.turns, n: s.n, hit: s.phase === 'spin' ? null : s.hit, aim: s.hit, by: s.by, log: s.log.slice(-5) }),
};
