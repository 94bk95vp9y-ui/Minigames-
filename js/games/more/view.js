// Mehr oder weniger: zwei Karten übereinander. Die neue Zahl zählt hoch, dann rutscht die untere Karte nach oben.
import { h, fill, timer, pc } from '../../ui/kit.js';
import { strip, judge, hearts, thinks } from '../party.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, 9000), duel = strip(api), topic = h('p.pill.must'), q = h('p.mwask'), box = h('div.mwbox'), foot = h('div.two.mwbtns'); root.append(t.el, topic, box, q, foot, duel.el);
  let v = null, key = '', mine = null, raf = 0;
  const card = ([e, name, val], cls) => h('div.mwcard', { class: cls }, h('b', e), h('div', h('h2', name), h('strong', val ?? '?')));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function pick(x) { if (mine !== null || v.phase !== 'play' || api.paused()) return; mine = x; api.play('tap'); api.buzz(12); api.act({ n: v.n, x }); buttons(); strips(); }
  function buttons() {
    const sh = v.phase === 'show'; fill(foot, [[1, v.up, '▲'], [0, v.dn, '▼']].map(([x, text, sign]) => h('button.btn.mwbtn', { disabled: mine !== null || sh, class: [mine === x && 'picked ' + pc(me), sh && (v.right === x ? 'yes' : 'no')].filter(Boolean).join(' '), onclick: () => pick(x) }, h('i', sign), h('span', text), sh && h('em', mine === x && h('small', { class: pc(me) }, 'Du'), v.theirs === x && h('small', { class: pc(o) }, them)))));
  }
  const strips = () => { const sh = v.phase === 'show'; for (const p of [0, 1]) { const done = p === me ? mine !== null : v.done[p]; duel.set(p, sh ? (v.ok[p] ? 'win' : 'miss') : done ? 'done' : 'wait', `${hearts(v.life[p], v.lives)}${!sh && done ? ' ✓' : ''}`); } };
  // Die Zahl läuft auf ihren Wert zu und hält mit einem Knall an.
  function roll(el, text, val) {
    cancelAnimationFrame(raf); const digits = /^(.*?)([\d.,]+)(.*)$/.exec(text); if (!digits || calm.matches || /^\d{4}$/.test(digits[2])) { el.textContent = text; land(); return; }
    const raw = digits[2], dec = (raw.split(',')[1] || '').length, end = Number(raw.replaceAll('.', '').replace(',', '.')), t0 = performance.now(); let beat = 0;
    const go = () => { const k = Math.min(1, (performance.now() - t0) / 620), x = end * (1 - (1 - k) ** 3); el.textContent = digits[1] + (k < 1 ? x.toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : raw) + digits[3]; if (k < 1) { if (performance.now() - beat > 90) { beat = performance.now(); api.play('tick'); } raf = requestAnimationFrame(go); } else land(); }; go();
  }
  function land() {
    const ok = v.ok[me], el = box.lastElementChild; if (!el) return; el.classList.add(ok ? 'yes' : 'no'); strips(); buttons(); judge(root, ok ? 'good' : 'bad');
    if (ok) api.hit(el, { k: Math.min(12, v.run[me] - 1), lv: v.run[me] > 9 ? 4 : v.run[me] > 4 ? 3 : 2, text: v.run[me] > 2 ? `${v.run[me]}er-Serie!` : '' }); else { api.play('bad'); api.buzz(70); api.shake(el, 2); }
  }
  let until = 0;
  return {
    destroy() { t.stop(); cancelAnimationFrame(raf); }, wait: () => Math.max(0, until - performance.now()),
    update(n, prev) {
      const sh = n.phase === 'show', fresh = key !== n.n + n.phase; v = n; key = n.n + n.phase;
      if (fresh && !sh) {
        mine = n.mine; until = 0; judge(root, ''); const a = card(n.a, 'top'), b = card(n.b, 'ask'); topic.textContent = n.topic; topic.classList.toggle('neu', n.neu); q.textContent = n.ask; fill(box, a, b);
        if (prev && !calm.matches) { const D = { duration: 300, easing: 'cubic-bezier(.3,1.3,.5,1)' }; if (!n.neu) a.animate([{ transform: 'translateY(104%)' }, { transform: 'none' }], D); else a.animate([{ transform: 'translateX(-110%)' }, { transform: 'none' }], D); b.animate([{ transform: 'translateX(110%)' }, { transform: 'none' }], { ...D, delay: 90, fill: 'backwards' }); api.play(n.neu ? 'flip' : 'tock'); }
      }
      if (!sh) { buttons(); strips(); } else if (fresh) { mine = n.mine; if (!box.firstChild) { fill(box, card(n.a, 'top'), card(n.b, 'ask')); topic.textContent = n.topic; q.textContent = n.ask; } for (const b of foot.children) b.disabled = true; const el = box.lastElementChild.querySelector('strong'); if (prev) { until = performance.now() + 660; roll(el, n.b[2], n.num); } else { el.textContent = n.b[2]; buttons(); strips(); } }
      t.total(n.span); t.el.style.opacity = sh ? 0 : 1;
      if (!sh) return n.neu && n.n ? 'Neues Thema!' : n.life[me] === 1 && n.lives > 1 ? 'Letztes Herz!' : n.done[o] && mine === null ? `${them} hat getippt` : `Karte ${n.n + 1}`;
      const [a, b] = [n.ok[me], n.ok[o]]; return n.safe ? 'Beide falsch, kein Herz weg!' : a && b ? 'Beide richtig!' : a ? 'Richtig!' : n.mine === null ? 'Zu spät!' : b ? 'Falsch, Herz weg!' : 'Beide falsch!';
    },
  };
}
