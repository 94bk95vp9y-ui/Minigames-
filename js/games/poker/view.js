// Schätzpoker: oben Frage und Tipps, in der Mitte beide Karten und der Topf, unten die Knöpfe.
import { h, fill, timer, pc } from '../../ui/kit.js';
import { goOn, judge } from '../party.js';
import { T, TOP } from './rules.js';
const chips = (n) => `${n} ${n === 1 ? 'Chip' : 'Chips'}`;
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, T.guess), ask = h('h2.bigq'), tips = h('div.pktips'), foot = h('div.foot'), pot = h('b'), pile = h('div.pkpile');
  const side = (p) => { const n = h('b'), say = h('small'), card = h('div.pkcard', { class: pc(p) }, n), el = h('div.pkside', card, say); return { el, n, say, card }; }, S = []; S[me] = side(me); S[o] = side(o);
  root.append(t.el, h('div.pkbox', ask, tips), h('div.pktable', S[me].el, h('div.pkpot', pile, pot, h('small', 'im Topf')), S[o].el), foot);
  let v = null, key = '', typed = '', late = 0, until = 0;
  const fmt = (n) => (v.u === '' ? String(n) : n.toLocaleString('de-DE')), unit = (n) => (v.u ? `${fmt(n)} ${v.u}` : fmt(n));
  const act = (a) => api.act({ n: v.i, ...a });
  // ----- Schätzen: eigenes Zahlenfeld, das immer an derselben Stelle steht -----
  const shown = h('output.pkin');
  function press(k) {
    if (k === '⌫') typed = typed.slice(0, -1); else { const s = (typed + k).replace(/^0+(?=\d)/, ''); if (Number(s) > TOP || (v.u === '' && s.length > 4)) { api.shake(shown, 1); return; } typed = s; }
    api.play('tap'); show();
  }
  const show = () => { fill(shown, typed ? unit(Number(typed)) : h('span', v.u ? `… ${v.u}` : 'Jahr')); const ok = foot.querySelector('.pkok'); if (ok) ok.disabled = !typed; };
  const key1 = (k, cls, label) => h('button', { class: cls, 'aria-label': label || k, onpointerdown: (e) => { e.preventDefault(); press(k); }, onclick: (e) => { if (e.detail === 0) press(k); } }, k);
  const send = () => { if (!typed || v.mine !== null || v.phase !== 'guess') return; api.play('turn'); api.buzz(15); act({ t: 'guess', v: Number(typed) }); };
  const pad = () => h('div.pkpad', shown, h('div.pkkeys', [...'1234567890'].map((k) => key1(k)), key1('⌫', 'w2', 'Löschen'), key1('000', 'w3', 'Drei Nullen'), h('button.pkok.w5', { onclick: send }, 'Verdeckt ablegen')));
  const typing = (e) => { if (v?.phase !== 'guess' || v.mine !== null || document.querySelector('dialog[open]') || e.target.matches?.('input, textarea')) return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter') send(); };
  addEventListener('keydown', typing);
  // ----- Setzen -----
  function bets() {
    const mine = v.turn === me, need = v.need, r = v.room, steps = [1, 3, 5].filter((x) => x < r); if (r > 0) steps.push(r);
    const done = (a, snd) => () => { api.play(snd); api.buzz(15); for (const b of foot.querySelectorAll('button')) b.disabled = true; act({ k: v.step, ...a }); };
    if (v.turn === null) { fill(foot, h('p.hint', 'Alles liegt im Topf. Jetzt wird aufgedeckt …')); return; }
    if (!mine) { fill(foot, h('p.hint.dots', `${them} überlegt`)); return; }
    fill(foot, r > 0 && h('div.pkraise', h('small', need ? 'Mitgehen und erhöhen um' : 'Setzen'), steps.slice(-4).map((x) => h('button.btn', { class: x === r && x > 5 ? 'all' : '', onclick: done({ t: 'raise', v: x }, 'pot') }, x === r && x > 5 ? 'Alles' : `+${x}`))),
      need ? h('div.two', h('button.btn', { onclick: done({ t: 'fold' }, 'flip') }, 'Aussteigen'), h('button.btn.main', { onclick: done({ t: 'call' }, 'pot') }, `Mitgehen: ${need}`)) : h('button.btn.main', { onclick: done({ t: 'call' }, 'tock') }, 'Schieben'));
  }
  const word = (p, s) => { const m = p === me; return { fold: m ? 'ausgestiegen' : 'steigt aus', call: m ? 'mitgegangen' : 'geht mit', check: m ? 'geschoben' : 'schiebt', raise: `erhöht um ${v.more}`, all: 'alles!' }[s] || ''; };
  function table() {
    const sh = v.phase === 'show';
    for (const p of [me, o]) {
      const g = p === me ? v.mine : v.theirs, { n, say, card } = S[p], open = p === me || sh, txt = open ? (g === null ? (v.set[p] || sh ? '–' : '?') : fmt(g)) : v.set[p] ? '?' : '…';
      if (n.textContent !== txt) { n.textContent = txt; n.style.setProperty('--len', Math.max(3, txt.length)); } card.classList.toggle('open', open && g !== null); card.classList.toggle('in', v.set[p]); card.classList.toggle('won', sh && v.win === p); card.classList.toggle('lost', sh && v.win === 1 - p);
      const d = sh && v.off[p === me ? 0 : 1]; say.textContent = sh ? (v.out === p ? 'ausgestiegen' : d === null ? 'nichts geschätzt' : d === 0 ? 'genau richtig!' : `${unit(d)}${v.u ? '' : ' Jahre'} daneben`) : word(p, v.said[p]); say.classList.toggle('hot', !sh && ['raise', 'all'].includes(v.said[p]));
    }
    if (pot.textContent !== String(v.pot)) { const more = Number(pot.textContent) < v.pot; pot.textContent = v.pot; fill(pile, Array.from({ length: Math.min(12, v.pot) }, (_, i) => h('i', { style: { '--x': i % 3, '--y': Math.floor(i / 3) } }))); if (more) api.bump(pot, 1.35); }
  }
  return {
    destroy() { t.stop(); clearTimeout(late); removeEventListener('keydown', typing); }, wait: () => Math.max(0, until - performance.now()),
    update(n, prev) {
      const sh = n.phase === 'show', k = n.i + n.phase + n.step, fresh = key !== k; v = n; key = k;
      if (!prev || prev.i !== n.i) { typed = ''; if (prev) api.play('flip'); }
      if (fresh) { judge(root, ''); ask.textContent = n.q; fill(tips, sh ? null : n.hints.map((x, i) => h('p', { class: i === n.hints.length - 1 && prev ? 'neu' : '' }, h('b', `Tipp ${i + 1}`), x))); if (n.phase === 'bet' && prev) api.play('radar'); }
      t.total(n.phase === 'guess' ? T.guess : T.bet); t.el.style.opacity = sh || (n.phase === 'bet' && n.turn === null) ? 0 : 1; root.classList.toggle('pkguess', n.phase === 'guess'); table();
      if (n.phase === 'guess') { if (n.mine !== null) fill(foot, h('p.hint.dots', `${them} schätzt noch`)); else if (!foot.querySelector('.pkpad')) { fill(foot, pad()); show(); } } else if (!sh) bets();
      if (prev && n.phase === 'bet' && !fresh && n.turn === me && prev.turn === o) { api.play(n.said[o] === 'raise' || n.said[o] === 'all' ? 'pot' : 'tap'); api.buzz(n.said[o] === 'all' ? [50, 40, 80] : 15); if (n.said[o] === 'all') api.shake(S[o].el, 2); }
      if (sh) {
        const won = n.win === me, real = () => { fill(tips, h('div.pkreal', h('small', 'Richtig ist'), h('b', unit(n.real)))); };
        if (fresh) {
          const end = () => { real(); judge(root, won ? 'good' : n.win < 0 ? '' : 'bad'); if (won) api.hit(S[me].card, { lv: n.pot > 20 ? 4 : n.pot > 9 ? 3 : 2, text: `+${n.pot}` }); else if (n.win === o) { api.play('bad'); api.buzz(50); } fill(foot, goOn(api, v.ok, { t: 'next', n: v.i }, T.show)); };
          clearTimeout(late); if (prev) { until = performance.now() + 950; fill(tips, h('div.pkreal', h('small', 'Richtig ist'), h('b.dots', ''))); fill(foot); api.play('tick'); late = setTimeout(end, 950); } else end();
        } else if (performance.now() > until) { real(); fill(foot, goOn(api, n.ok, { t: 'next', n: n.i }, T.show)); }
        return n.win < 0 ? 'Geteilt, alles zurück!' : n.out === o ? (n.bluff ? 'Bluff geglückt!' : `${them} steigt aus!`) : n.out === me ? (n.bluff ? 'Das war ein Bluff!' : `${them} holt den Topf`) : won ? 'Der Topf gehört dir!' : `${them} war näher dran`;
      }
      if (n.phase === 'guess') return n.mine !== null ? 'Liegt auf dem Tisch!' : `Frage ${n.i + 1} von ${n.total}`;
      if (n.turn === null) return 'Alles im Topf!';
      return n.turn === me ? (n.need ? (n.said[o] === 'all' ? `${them} setzt alles!` : `${them} erhöht um ${n.more}!`) : n.step === 1 ? 'Traust du deiner Zahl?' : 'Letzte Chance zu setzen!') : n.said[me] === 'raise' || n.said[me] === 'all' ? `Glaubt ${them} dir?` : `${them} ist dran`;
    },
  };
}
