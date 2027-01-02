// Robo beim Klotzen. brain() plant und legt Steine, show() zeigt live, was er gerade tut.
import { Well, best, draw, pace, teamPace, flood, height, unpack, pack, door, fall, SHAPES, TEAM } from './engine.js';
import { GATE, STEP } from './rules.js';
const rnd = (a, b) => a + Math.random() * (b - a);
const THINK = [[2300, 3300], [1500, 2200], [900, 1350]], NOISE = [2.6, 1.1, 0.2], WANT = [0, 0.3, 0.75];
export function brain(v, m, s, p) { return v.mode === 'team' ? together(v, m, s, p) : alone(v, m, s, p); }
function alone(v, m, s, p) {
  if (v.lost >= 0) return null;
  const w = m.well ||= new Well(v.seed); m.sec ??= 0; m.seen ??= 0; m.dizzy ??= 0;
  if (m.trick && m.rest <= 0 && (m.trick !== 'broom' || height(w.rows) > 8)) { const k = m.trick; return { a: { t: 'hex', k }, ms: 350, before() { if (m.trick !== k) return; m.trick = ''; m.rest = 2; if (k === 'broom') w.sweep(); } }; }
  if (!m.plan) {
    while (m.seen < s.hex[p].length) { const k = s.hex[p][m.seen++]; if (k === 'fat') w.fat++; else if (k === 'quake') w.quake(); else if (k !== 'broom') m.dizzy = 4; } // Nebel und Co. machen ihn ein paar Steine lang unsicher
    m.ms = Math.min(rnd(...THINK[m.lv]), 17 * pace(m.sec) + 450); m.t0 = Date.now(); m.plan = best(w.rows, w.t, { noise: NOISE[m.lv] * (m.dizzy > 0 ? 2.4 : 1) * (1 + Math.max(0, m.sec - 90) / 90), want: WANT[m.lv] });
    const d = door(w.rows, w.t, 5); m.from = d || { x: 3, y: 0 };
  }
  const a = { t: 'n', i: v.i + 1, n: v.lines[p], k: v.sent[p], d: false };
  return { a, ms: m.ms, before() {
    m.sec += m.ms / 1000; m.dizzy--; m.rest = (m.rest || 0) - 1; w.flood = flood(m.sec); const q = m.plan; m.plan = null;
    w.r = q.r; w.x = q.x; w.y = fall(w.rows, SHAPES[w.t][q.r], q.x, 0); const ev = w.lock(s.sent[1 - p]);
    if (ev.star && v.tricks && !m.trick) { m.trick = draw(height(w.rows), s.low[1 - p] ? 12 : 6); m.rest = 2; }
    Object.assign(a, { n: w.lines, k: w.sent, d: w.high }); if (w.out) a.t = 'out';
  } };
}
// Im gemeinsamen Schacht legt Robo bevorzugt auf seine Seite und tauscht, wenn in der Ablage etwas Besseres liegt
function together(v, m, s, p) {
  if (v.over) return null;
  const see = () => { const rows = unpack(s.b, TEAM), o = { noise: NOISE[m.lv] * (0.7 + v.lines / 60), want: WANT[m.lv], mid: GATE[p], near: 1 }; return { ...best(rows, s.cur[p], o), swap: !s.used[p] && s.hold && m.lv ? best(rows, s.hold, { ...o, noise: 0 }).v : -1e9 }; };
  const key = `${v.i}/${v.sw}`; if (m.key !== key) { m.key = key; m.ms = Math.min(rnd(...THINK[m.lv]) * 1.1, 17 * teamPace(Math.floor(v.lines / STEP)) + 450); m.t0 = Date.now(); m.from = door(unpack(s.b, TEAM), s.cur[p], GATE[p]) || { x: GATE[p] - 2, y: 0 }; m.plan = null; }
  const look = () => { if (m.plan && m.ev === s.ev?.id) return; m.ev = s.ev?.id; const q = see(); if (!m.plan || q.v > m.plan.v + 1.2 || fall(unpack(s.b, TEAM), SHAPES[s.cur[p]][m.plan.r], m.plan.x, 0) !== m.plan.y) m.plan = q; }; look(); // hat der andere gelegt, neu schauen
  if (m.plan.swap > m.plan.v + 1.5) return { a: { t: 'swap', i: v.i }, ms: 500 };
  const a = { t: 'put', i: v.i, r: 0, x: 0, y: 0 };
  return { a, ms: m.ms, before() { look(); const q = m.plan; Object.assign(a, { r: q.r, x: q.x, y: fall(unpack(s.b, TEAM), SHAPES[s.cur[p]][q.r], q.x, 0) }); } };
}
// Läuft etwa 14-mal pro Sekunde
export function show({ s: all }, m, now, send) {
  const s = all.r || all, q = m.plan, team = s.mode === 'team'; if (!q || (team ? s.over : s.lost >= 0 || !m.well)) return;
  const u = Math.min(1, (now - m.t0) / m.ms), t = team ? s.cur[1] : m.well.t, go = Math.min(1, u / 0.5), x = Math.round(m.from.x + (q.x - m.from.x) * go), y = Math.round(m.from.y + (q.y - m.from.y) * (u < 0.86 ? u * 0.62 : 0.53 + (u - 0.86) / 0.14 * 0.47)), d = { p: [t, go > 0.4 ? q.r : 0, x, y] };
  if (!team) { const b = pack(m.well.rows); m.beat = (m.beat || 0) + 1; if (b !== m.shown || m.beat % 20 === 0) { m.shown = b; d.b = b; } }
  send(d);
}
