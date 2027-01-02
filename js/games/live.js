// Was Robo live zeigt: Finger, Flugbahn, Zeiger und Striche, die sonst vom anderen Handy kämen.
// step läuft etwa 14-mal pro Sekunde. d: Raumdaten, m: Gedächtnis von Robo, send: an die Oberfläche
import { SKETCHES } from './draw/sketches.js';
import { goal, STAGES, R } from './touch/rules.js';
import { gates, speed, X } from './flap/rules.js';
import { show } from './klotz/robo.js';
const rnd = (a, b) => a + Math.random() * (b - a);
export const LIVE = {
  klotz: { step: show },
  sudoku: { step(g, m, now, send) { if (m.cell !== undefined && m.shown !== m.cell && now > m.due - 5000) { m.shown = m.cell; send({ c: m.cell }); } }, fx() {} },
  touch: {
    step({ s }, m, now, send) {
      const q = s.first === 1 ? 0 : 1, [kind, need, , lead] = STAGES[s.i], t = (s.at - (s.deadline - now)) / 1000; if (m.st !== s.i) { m.st = s.i; m.prog = 0; }
      const real = goal(s.i, q, t, m.prog, s.speed), blind = kind === 'follow' && lead !== q, aim = blind ? (m.hum ? [m.hum.x, m.hum.y] : [50, 62]) : real; m.at ||= [50, 110];
      m.at = m.at.map((v, i) => v + (aim[i] - v) * 0.16 + Math.sin(now / 340 + i * 2) * 0.25); const on = Math.hypot(m.at[0] - real[0], m.at[1] - real[1]) < R; if (on && m.hum?.on) m.prog = Math.min(1, m.prog + 0.07 / need);
      send({ x: m.at[0], y: m.at[1], on });
    },
    fx(d, m) { m.hum = d.x >= 0 ? d : null; },
  },
  flap: {
    step({ s }, m, now, send) {
      const q = s.r; if (!q || q.out[1] || s.show || s.end) return; if (m.seed !== q.seed) { m.seed = q.seed; m.gate = gates(q.seed); m.d = 0; m.last = now; }
      const n = q.n[1], a = n ? m.gate(n - 1) : { x: 30, y: 62 }, b = m.gate(n), lim = b.x - X + 6; m.d = Math.min(lim, Math.max(n ? a.x - X + 7 : 0, m.d + speed(n) * (now - m.last) / 1000)); m.last = now;
      const u = Math.max(0, Math.min(1, (m.d + X - a.x) / (b.x - a.x))), e = u * u * (3 - 2 * u); send({ d: m.d, y: a.y + (b.y - a.y) * e + Math.sin(now / 130) * 2.4 });
    },
  },
  wave: { step({ s }, m, now, send) { if (s.phase !== 'dial' || (s.first + s.i) % 2 !== 0) { m.t0 = 0; return; } m.t0 ||= now; if (m.dial === undefined) return; const u = Math.min(1, (now - m.t0) / 2600); send({ i: s.i, q: Math.round(50 + (m.dial - 50) * u * u * (3 - 2 * u) + Math.sin(now / 200) * 2 * (1 - u)) }); } },
  puzzle: { step(_, m, now, send) { if (m.held !== m.hold) { m.held = m.hold; send({ h: m.hold ?? -1 }); } } },
  canvas: {
    step({ s }, m, now, send) {
      const k = 'bild' + s.pic; m.ops ||= []; m.clock ||= 0; m.todo ||= []; m.next ||= now + 2500; m.beat = (m.beat || 0) + 1;
      if (!m.todo.length && now > m.next && (m.made || 0) < 6 && !s.ok[1]) {
        m.made = (m.made || 0) + 1; m.next = now + 1e9; const all = Object.values(SKETCHES), z = rnd(0.24, 0.4), dx = rnd(20, 880 - 900 * z), dy = rnd(20, 880 - 900 * z);
        for (const [c, w, pts] of all[Math.floor(Math.random() * all.length)]) { m.todo.push(['b', c, Math.max(8, Math.round(w * 0.55))]); m.todo.push(['p', Math.round(pts[0] * z + dx), Math.round(pts[1] * z + dy)]); for (let i = 2; i < pts.length; i += 2) { const [x, y, u, v] = pts.slice(i - 2, i + 2), n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) * z / 22)); for (let j = 1; j <= n; j++) m.todo.push(['p', Math.round((x + (u - x) * j / n) * z + dx), Math.round((y + (v - y) * j / n) * z + dy)]); } }
      }
      if (m.todo.length) { const op = m.todo.shift(), f = m.ops.length; if (op[0] === 'b') op[3] = ++m.clock; m.ops.push(op); send({ k, f, o: [op] }); if (!m.todo.length) m.next = now + rnd(3500, 7000); } else if (m.beat % 18 === 0) send({ k, n: m.ops.length });
    },
    fx(d, m, send) { for (const op of d.o || []) m.clock = Math.max(m.clock || 0, op[0] === 'b' ? op[3] || 0 : op[0] === 'f' ? op[4] || 0 : 0); if (d.need >= 0) send({ k: d.k, f: d.need, o: (m.ops || []).slice(d.need) }); },
  },
};
