// Große Klappe: erst überbieten, dann beweisen. Beim Tippen sieht die andere Person jedes Wort sofort.
import { h, fill, timer, pc, softKeys } from '../../ui/kit.js';
import { goOn, judge } from '../party.js';
import { find, bare } from './match.js';
import { FIRST, SHOW, JUDGE } from './rules.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], t = timer(api, FIRST), emo = h('b'), what = h('h2.bigq'), top = h('div.bgtop', emo, what), big = h('div.bgbid'), list = h('div.bgwords'), pips = h('div.bgpips'), msg = h('p.bgmsg'), foot = h('div.foot');
  const keys = softKeys({ label: 'OK', done: () => send() }), input = keys.field(h('input.field', { maxLength: 40, placeholder: 'Nächstes Wort …', autocomplete: 'off', spellcheck: false, 'aria-label': 'Dein Wort' })), form = h('form.bgform', { onsubmit: (e) => { e.preventDefault(); send(); } }, input, h('button.btn.quiet', { type: 'button', onclick: () => { if (v.num >= v.bid || !msg.dataset.sure) { msg.dataset.sure = '1'; note('Wirklich aufgeben? Tippe nochmal.'); return; } api.act({ t: 'stop', n: v.n }); } }, 'Aufgeben'));
  root.append(t.el, top, big, pips, list, msg, foot); let v = null, key = '', wipe = 0;
  const note = (text, bad) => { msg.textContent = text; msg.classList.toggle('bad', !!bad); clearTimeout(wipe); wipe = setTimeout(() => { msg.textContent = ''; delete msg.dataset.sure; }, 2200); };
  function send() {
    const w = input.value.trim(); if (!w || v.phase !== 'prove' || v.by !== me) return; const i = find(v.t, w), b = bare(w); input.value = '';
    const no = (text) => { note(text, true); api.play('bad'); api.shake(input, 1); api.buzz(30); };
    if (b.length < 2) { no('Zu kurz'); return; } if (v.words.some((q) => (i >= 0 ? q.i === i : bare(q.w) === b))) { no('Hattest du schon!'); return; } if (i < 0 && v.all) { no(`„${w}“ gehört nicht dazu`); return; }
    api.act({ t: 'word', n: v.n, w });
  }
  // Gebote: drei Schritte zur Wahl, darunter „Beweis es!“
  function bids() {
    if (v.turn !== me) { fill(foot, h('p.hint.dots', `${them} überlegt`)); return; }
    const say = (a, snd) => () => { for (const b of foot.querySelectorAll('button')) b.disabled = true; api.play(snd); api.buzz(15); api.act({ n: v.n, ...a }); }, next = (v.bid ? [1, 2, 3].map((d) => v.bid + d) : [3, 5, 7]).filter((x) => x <= v.top);
    fill(foot, h('small.bgsay', v.bid ? 'Ich schaffe sogar' : 'Ich schaffe'), h('div.bgrow', next.map((x) => h('button.btn', { onclick: say({ t: 'bid', v: x }, 'pot') }, x))), v.bid > 0 && h('button.btn.main', { onclick: say({ t: 'prove' }, 'boom') }, 'Beweis es!'));
  }
  function words(fresh) {
    const can = v.by === o && ['prove', 'judge'].includes(v.phase), sh = v.phase === 'show', had = list.children.length;
    fill(list, v.words.map((w, i) => h('span', { class: [w.ok === null ? 'open' : w.ok ? '' : 'out', !sh && !fresh && i === v.words.length - 1 && i >= had && 'neu'].filter(Boolean).join(' ') }, w.w, w.ok === null && (can ? [h('button.yes', { 'aria-label': `${w.w} gilt`, onclick: () => rule(i, true) }, '✓'), h('button.no', { 'aria-label': `${w.w} gilt nicht`, onclick: () => rule(i, false) }, '✗')] : h('em', '?')))), sh && !v.got && v.more.length > 0 && h('p.hint', `Ging auch: ${v.more.join(', ')}`));
    list.scrollTop = 1e4; pips.hidden = v.phase === 'bid'; if (!pips.hidden) fill(pips, Array.from({ length: v.bid }, (_, i) => h('i', { class: i < v.cnt ? 'on ' + pc(v.by) : '' })));
  }
  const rule = (i, ok) => { api.play(ok ? 'tock' : 'flip'); api.act({ t: 'judge', n: v.n, i, ok }); };
  return {
    destroy() { t.stop(); keys.stop(); clearTimeout(wipe); },
    update(n, prev) {
      const k = n.n + n.phase, fresh = key !== k, sh = n.phase === 'show', mine = n.by === me; v = n; key = k;
      if (fresh) { emo.textContent = n.e; what.textContent = n.q; judge(root, ''); msg.textContent = ''; if (prev && prev.n !== n.n) api.play('flip'); }
      big.hidden = n.phase !== 'bid'; list.hidden = n.phase === 'bid'; root.classList.toggle('bgtype', n.phase === 'prove' && mine);
      if (n.phase === 'bid') { fill(big, n.bid ? [h('small', { class: pc(n.by) }, mine ? 'Du sagst' : `${them} sagt`), h('b', { class: pc(n.by) }, n.bid)] : h('p.lead', 'Wie viele kannst du nennen?')); if (prev && n.bid > prev.bid && prev.n === n.n) { api.bump(big.lastChild, 1.4); if (!mine) { api.play('turn'); api.buzz(20); } } bids(); }
      words(fresh);
      if (prev && prev.n === n.n && !sh) { if (n.words.length > prev.words.length) { const w = n.words.at(-1), el = list.children[n.words.length - 1]; if (mine) { if (w.ok) api.hit(el, { lv: 1, k: n.cnt }); else { api.play('tap'); note(`Kenne ich nicht. ${them} entscheidet.`); } } else { api.play(w.ok === null ? 'radar' : 'tock'); api.buzz(w.ok === null ? 25 : 8); } } else if (mine && n.words.some((w, i) => w.ok === false && prev.words[i]?.ok === null)) { note(`${them} lässt das nicht gelten!`, true); api.play('bad'); api.shake(list, 1); } }
      if (fresh && n.phase === 'prove') { if (mine) { input.value = ''; fill(foot, form, keys.el); keys.use(input); } else fill(foot, h('p.hint', `Steht hinter einem Wort ✓ und ✗? Dann kennt das Spiel es nicht, und du entscheidest.`)); if (prev?.phase === 'bid') { api.play('boom'); api.buzz([40, 30, 80]); api.shake(top, 2); } }
      if (n.phase === 'judge') fill(foot, mine ? h('p.hint.dots', `${them} prüft deine Wörter`) : h('button.btn.main', { onclick: () => n.words.forEach((w, i) => w.ok === null && rule(i, true)) }, n.open > 1 ? 'Alle gelten lassen' : 'Gelten lassen'));
      if (sh) { const won = n.got === mine; fill(foot, goOn(api, n.ok, { t: 'next', n: n.n }, SHOW)); if (fresh) { judge(root, won ? 'good' : 'bad'); if (won) api.hit(pips, { lv: n.got && n.bid > 9 ? 4 : 3, text: '+1' }); else { api.play('bad'); api.buzz(70); } } }
      t.total(n.phase === 'bid' ? (n.bid ? 20000 : FIRST) : n.phase === 'judge' ? JUDGE : n.span || SHOW); t.el.style.opacity = sh ? 0 : 1;
      if (sh) return n.got ? (mine ? 'Wort gehalten!' : `${them} hat es drauf!`) : mine ? 'Große Klappe!' : `${them} hat zu viel versprochen!`;
      if (n.phase === 'judge') return mine ? 'Gilt das alles?' : 'Lässt du das gelten?';
      if (n.phase === 'prove') return mine ? (n.bid - n.cnt === 1 ? 'Noch eins!' : `Noch ${n.bid - n.cnt}!`) : `${them} muss ${n.bid} nennen`;
      return n.turn === me ? (n.bid ? 'Mehr? Oder Beweis!' : 'Du fängst an!') : n.bid ? `Traut sich ${them}?` : `${them} fängt an`;
    },
  };
}
