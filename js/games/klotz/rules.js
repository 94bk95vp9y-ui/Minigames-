// Klotzen: fallende Steine für zwei.
// Duell: Jedes Handy spielt sein eigenes Feld und meldet nach jedem Stein, was es geschafft und losgeschickt hat.
// Zusammen: Ein Schacht für beide. Jedes Handy meldet, wo sein Stein liegt, das Feld führt der Ersteller.
import { isInt } from '../util.js';
import { series, WINS } from '../series.js';
import { TOP, H, TEAM, SIZE, SHAPES, MINE, HEX, empty, pack, unpack, settle, full, cut, rise, door, sequence } from './engine.js';
const IDLE = 60000, LATE = 400, KEEP = 5; // ohne Lebenszeichen zählt der bisherige Stand
export const HEARTS = 3, GATE = [3, 9], STEP = 8; // GATE: wo die Steine von Spieler 1 und 2 erscheinen, STEP: Reihen je Stufe
function team(x) {
  const seed = x.int(1e9), s = { mode: 'team', seed, b: pack(empty(TEAM)), at: [0, 0], sw: [0, 0], idx: [1, 1], cur: [0, 0], hold: 0, used: [false, false], lines: 0, hearts: HEARTS, due: 0, ev: null, over: false, deadline: x.now + IDLE };
  s.cur = [0, 1].map((p) => list(s, p, 0)); return s;
}
const list = (s, p, i) => sequence(s.seed + p * 7919)(i).t;
// Ab Stufe 4 schiebt sich nach einigen Steinen eine graue Reihe von unten nach, und zwar immer öfter
const upcoming = (lines) => { const l = Math.floor(lines / STEP); return l < 3 ? 99 : Math.max(4, 22 - l * 2); };
function put(s, p, a, x) {
  if (a.i !== s.at[p] || !isInt(a.r, 0, 3) || !isInt(a.x, -2, TEAM) || !isInt(a.y, -3, H + TOP)) return false;
  const rows = unpack(s.b, TEAM), t = s.cur[p], cells = SHAPES[t][a.r], { x: x0, y } = settle(rows, cells, a.x, a.y);
  for (const [c, d] of cells) if (y + d >= 0) rows[y + d][x0 + c] = MINE + p;
  const ys = full(rows), n = ys.length; cut(rows, ys); s.lines += n; const up = !n && ++s.due >= upcoming(s.lines), lost = up && rows[0].some(Boolean); if (up) { s.due = 0; rise(rows, 1, x.int(TEAM)); }
  s.at[p]++; s.used[p] = false; s.cur[p] = list(s, p, s.idx[p]++);
  const high = y + Math.max(...cells.map((c) => c[1])) < TOP && !n, shut = high || lost || !door(rows, s.cur[p], GATE[p]) || !door(rows, s.cur[1 - p], GATE[1 - p]);
  if (shut) { s.hearts--; const k = Math.ceil(rows.length / 2); rows.splice(-k); rows.unshift(...empty(TEAM, k)); if (!s.hearts) s.over = true; } // Die untere Hälfte fliegt raus
  s.b = pack(rows); s.ev = { id: (s.ev?.id || 0) + 1, p, x: x0, y, r: a.r, t, ys, up, boom: shut };
}
export default series({
  options: {
    mode: { label: 'Spielart', values: [['duel', 'Duell'], ['team', 'Zusammen']], def: 'duel', info: { duel: 'Gegeneinander: Volle Reihen landen beim anderen.', team: 'Ein Schacht für euch beide. Wie weit kommt ihr?' } },
    tricks: { label: 'Gemeinheiten', values: [[true, 'An'], [false, 'Aus']], def: true, when: (o) => o.mode !== 'team' },
  },
  create: (x) => (x.opt.mode === 'team' ? team(x) : { mode: 'duel', seed: x.int(1e9), tricks: x.opt.tricks !== false, at: [0, 0], lines: [0, 0], sent: [0, 0], low: [false, false], hex: [[], []], lost: -1, deadline: x.now + IDLE }),
  action(s, p, a, x) {
    if (s.mode === 'team') {
      if (s.over) return false;
      if (a.t === 'put') { if (put(s, p, a, x) === false) return false; } else if (a.t === 'swap') {
        if (a.i !== s.at[p] || s.used[p]) return false;
        const t = s.cur[p], n = s.hold || list(s, p, s.idx[p]); if (!door(unpack(s.b, TEAM), n, GATE[p])) return false;
        s.cur[p] = n; if (!s.hold) s.idx[p]++; s.hold = t; s.used[p] = true; s.sw[p]++;
      } else return false;
      s.deadline = x.now + IDLE; return;
    }
    if (s.lost >= 0) return false;
    if (a.t === 'hex') { if (!s.tricks || !HEX.includes(a.k) || s.hex[1 - p].length > LATE) return false; s.hex[1 - p].push(a.k); } else if (a.t === 'n' || a.t === 'out') {
      if (!isInt(a.i, s.at[p] + 1, 9999) || !isInt(a.n, s.lines[p], 9999) || !isInt(a.k, s.sent[p], 9999)) return false;
      s.at[p] = a.i; s.lines[p] = a.n; s.sent[p] = a.k; s.low[p] = !!a.d; if (a.t === 'out') s.lost = p;
    } else return false;
    s.deadline = x.now + IDLE;
  },
  timeout(s) { if (s.mode === 'team') s.over = true; else s.lost = 2; },
  result(s) {
    if (s.mode === 'team') return !s.over ? null : { co: true, good: s.lines >= 10, winner: -1, title: `${s.lines} Reihen`, head: [`${s.lines}`, s.lines === 1 ? 'Reihe' : 'Reihen'], text: s.lines < 10 ? 'Aller Anfang ist schwer.' : s.lines < 30 ? 'Ihr seid ein eingespieltes Team.' : s.lines < 60 ? 'Starke Leistung!' : 'Das ist ja unglaublich.', best: [s.lines, s.lines], rows: [['Gelegte Steine', `${s.at[0] + s.at[1]}`], ['Stufe', `${1 + Math.floor(s.lines / STEP)}`]] };
    return s.lost < 0 ? null : { winner: s.lost > 1 ? -1 : 1 - s.lost, text: s.lost > 1 ? 'Da hat keiner mehr geklotzt.' : 'Zugeklotzt!', rows: [['Volle Reihen', ...s.lines], ['Rübergeschickt', ...s.sent], ...(s.tricks ? [['Gemeinheiten', s.hex[1].length, s.hex[0].length]] : [])] };
  },
  view: (s, p) => (s.mode === 'team'
    ? { mode: s.mode, b: s.b, i: s.at[p], sw: s.sw[p], cur: s.cur, next: Array.from({ length: KEEP }, (_, k) => list(s, p, s.idx[p] + k)), hold: s.hold, used: s.used[p], lines: s.lines, hearts: s.hearts, ev: s.ev, over: s.over }
    : { mode: s.mode, seed: s.seed, tricks: s.tricks, i: s.at[p], lines: s.lines, sent: s.sent, junk: s.sent[1 - p], low: s.low, hex: s.hex[p], lost: s.lost }),
}, { options: { wins: { ...WINS, def: 2, when: (o) => o.mode !== 'team' } }, target: (o) => (o.mode === 'team' ? 1 : o.wins) });
