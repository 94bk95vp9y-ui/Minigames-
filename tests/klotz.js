// Spielt Klotzen im Browser wie eine Person mit Tastatur: dreht, schiebt, lässt fallen, tauscht und wirft Gemeinheiten.
export const auto = (p, { noise = 1, speed = 300 } = {}) => p.evaluate(async ([noise, speed]) => {
  const E = await import('./js/games/klotz/engine.js'), { store } = await import('./js/room/store.js'), key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true })); dispatchEvent(new KeyboardEvent('keyup', { code })); };
  const look = () => { const s = window.__session, v = s?.room ? s.room.view(0) : s?.view; return v?.phase === 'game' && v.game.id === 'klotz' ? v : null; }; let was = '', rest = 0; clearInterval(window.__auto);
  window.__auto = setInterval(() => {
    const d = look(); if (!d) return; const v = d.game.v, me = d.me; if (v.series?.show) { if (!v.series.ok[me]) window.__session.act({ t: 'game', seq: d.seq, a: { t: '_next' } }); return; }
    const now = `${v.seed}/${v.i}/${v.series?.n}/${d.seq}`; if (now === was || Date.now() < rest) return; was = now; rest = Date.now() + speed + 60;
    setTimeout(() => {
      const v = look()?.game.v; if (!v) return; const team = v.mode === 'team', mid = team ? [3, 9][me] : 5; let w;
      if (team) { w = { rows: E.unpack(v.b, 12), t: v.cur[me] }; w.x = E.door(w.rows, w.t, mid)?.x ?? 1; } else { const o = store.get('klotz'); w = new E.Well(v.seed, o?.seed === v.seed ? o.well : null); }
      const q = E.best(w.rows, w.t, { noise, want: 0.5, mid, near: team ? 2 : 0 }); let x = w.x; for (let i = 0; i < q.r; i++) { x = E.turned(w.rows, w.t, i, x, 2)?.x ?? x; key('ArrowUp'); } for (let i = 0; i < Math.abs(q.x - x); i++) key(q.x < x ? 'ArrowLeft' : 'ArrowRight');
      if (Math.random() < 0.4) key('KeyE'); if (Math.random() < 0.06) { key('KeyC'); setTimeout(() => key('Space'), 260); } else key('Space');
    }, speed);
  }, 30);
}, [noise, speed]);
