// Macht aus einer einzelnen Partie eine Serie, z. B. "wer zuerst zwei Sätze hat".
// Zwischen den Sätzen zeigt der Rahmen den Stand; beide tippen auf Weiter ({ t: '_next' }).
//   target(opt): Punkte bis zum Gesamtsieg      gain(r, opt): Punkte für den Satz [a, b]
const WINS = { label: 'Länge', values: [[1, '1 Satz'], [2, '2 Gewinnsätze'], [3, '3 Gewinnsätze']], def: 1 };
export function series(base, { def = 1, options, target = (o) => o.wins, gain = (r) => [+(r.winner === 0), +(r.winner === 1)] } = {}) {
  const into = (s) => { s.r.deadline = s.deadline; }, out = (s) => { s.deadline = s.r.deadline || 0; };
  const inner = (s, x) => ({ ...x, starter: (s.first + s.n) % 2 });
  function settle(s, x) {
    out(s);
    const r = base.result(s.r);
    if (!r) return;
    s.deadline = 0;
    const g = gain(r, x.opt), need = target(x.opt);
    s.w = [s.w[0] + g[0], s.w[1] + g[1]];
    s.feats = s.feats.map((f, p) => [...new Set([...f, ...(r.feats?.[p] || [])])]);
    s.best = [0, 1].map((p) => (r.best ? Math.max(r.best[p] || 0, s.best?.[p] || 0) : null));
    if (Math.max(...s.w) >= need || (need === 1 && r.winner < 0)) {
      const w = s.w[0] === s.w[1] ? -1 : s.w[0] > s.w[1] ? 0 : 1;
      s.end = { ...r, winner: w, feats: s.feats, best: r.best && s.best, rows: need > 1 ? [[x.opt.wins ? 'Sätze' : 'Stand', ...s.w], ...(r.rows || [])] : r.rows };
    } else { s.show = { winner: r.winner, text: r.text, gain: g }; s.ok = [false, false]; }
  }
  return {
    ...base,
    options: { ...(options || { wins: { ...WINS, def } }), ...base.options },
    create(x) { const s = { w: [0, 0], n: 0, first: x.starter, show: null, ok: [false, false], end: null, feats: [[], []], best: null }; s.r = base.create(inner(s, x)); out(s); into(s); return s; },
    action(s, p, a, x) {
      if (s.show) {
        if (a.t !== '_next' || s.ok[p]) return false;
        s.ok[p] = true;
        if (s.ok[0] && s.ok[1]) { s.n++; s.show = null; s.r = base.create(inner(s, x)); out(s); }
        return;
      }
      if (s.end || a.t === '_next') return false;
      into(s);
      if (base.action(s.r, p, a, inner(s, x)) === false) return false;
      settle(s, x);
    },
    timeout(s, x) { into(s); base.timeout(s.r, inner(s, x)); settle(s, x); },
    tick: base.tick && ((s, x) => { if (s.show || s.end) return false; into(s); const c = base.tick(s.r, inner(s, x)); if (c) settle(s, x); return c; }),
    result: (s) => s.end,
    view: (s, p, opt) => ({ ...base.view(s.r, p, opt), series: { w: s.w, n: s.n, need: target(opt), show: s.show, ok: s.ok } }),
  };
}
