import { h, fill, nextButton, pc } from '../../ui/kit.js';
import { QUESTIONS } from './questions.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o];
  const step = h('span.pill'), q = h('h2.bigq'), sub = h('p.hint'), opts = h('div.opts'), foot = h('div.foot');
  root.classList.add('know'); root.append(h('div.qbox', step, q, sub), opts, foot);
  return {
    update(v, prev) {
      const Q = QUESTIONS[v.q], k = Q.s, show = v.step === 'show', guess = v.step === 'guess', pick = guess ? v.myGuess : v.mine, col = guess ? o : me;
      const list = k === 'w' ? Q.o : k === 'u' ? api.names.map((n, i) => (i === me ? 'Ich' : n)) : null;
      step.textContent = `Frage ${v.i + 1} von ${v.total}${v.run > 1 ? ` · ${v.run}er-Serie` : ''}`; q.textContent = Q.q;
      sub.textContent = show ? '' : guess ? `Was hat ${them} geantwortet?` : k === 'u' ? 'Stimmt gleichzeitig ab. Seid ihr euch einig?' : 'Antworte ehrlich für dich selbst.';
      const act = (i) => (e) => { e.currentTarget.classList.add('picked', pc(col)); opts.querySelectorAll('button').forEach((b) => { b.disabled = true; }); api.play('tap'); api.act({ t: 'pick', step: v.step, o: i }); };
      if (k === 's') {
        const pin = (n, p, text) => h('i.pin', { class: pc(p), style: { left: `${(n - 0.5) * 10}%` } }, text);
        opts.className = 'opts scale'; fill(opts, show && h('div.pins', pin(v.mine, me, 'Du'), pin(v.theirs, o, them)), h('div.tens', Array.from({ length: 10 }, (_, i) => h('button', { disabled: show || pick !== null, class: [!show && pick === i + 1 && 'picked ' + pc(col), show && (v.mine === i + 1 || v.theirs === i + 1) && 'hit'].filter(Boolean).join(' '), 'aria-label': `${i + 1} von 10`, onclick: act(i + 1) }, i + 1))), h('div.ends', h('small', Q.a), h('small', Q.b)));
      } else {
        opts.className = 'opts' + (k === 'u' ? ' us' : ''); fill(opts, list.map((x, i) => h('button.opt', { disabled: show || pick !== null, class: [k === 'u' && 'who' + i + ' ' + pc(i), !show && pick === i && 'picked ' + pc(col), show && v.theirs !== i && v.mine !== i && 'wrong'].filter(Boolean).join(' '), onclick: act(i) }, h('span', x), show && h('span.who', v.mine === i && h('i', { class: pc(me) }, 'Du'), v.theirs === i && h('i', { class: pc(o) }, them)))));
      }
      if (show) {
        const pts = (n) => (n ? ` +${n}` : '');
        let lines;
        if (k === 'u') { const same = v.mine === v.theirs; lines = [h('p', { class: same ? 'yes' : 'nope' }, same ? 'Ihr seid euch einig! +1 für beide' : 'Da gibt es Redebedarf …')]; } else {
          const name = (x) => (k === 's' ? x : list[x]), one = (g, real, good, bad, n) => h('p', { class: n ? 'yes' : 'nope' }, g === real ? good + pts(n) : n ? `${bad} ${name(g)}: knapp!${pts(n)}` : `${bad} ${name(g)}`);
          lines = [one(v.myGuess, v.theirs, `Du hast ${them} richtig eingeschätzt!`, 'Du dachtest:', v.got[me]), one(v.theirGuess, v.mine, `${them} hat dich richtig eingeschätzt!`, `${them} dachte:`, v.got[o])];
        }
        fill(foot, h('div.verdict', lines), nextButton(api, v.ok, { t: 'next' }));
        if (prev && prev.step !== 'show') { if (v.got[me]) api.hit(foot, { k: v.run, lv: v.got[me] > 1 && v.got[o] > 1 ? 3 : v.got[me] > 1 || k === 'u' ? 2 : 1, text: v.run > 1 ? `${v.run} in Folge!` : k === 'u' ? 'Einig!' : v.got[me] > 1 ? 'Richtig!' : 'Knapp!' }); else api.play('bad'); }
      } else fill(foot, h('p.hint', pick !== null ? `Warte auf ${them} …` : v.done[o] ? `${them} ist schon fertig` : ''));
      return show ? 'Auflösung' : guess ? `Jetzt ${them} einschätzen` : k === 'u' ? 'Wer von euch?' : 'Deine Antwort';
    },
  };
}
