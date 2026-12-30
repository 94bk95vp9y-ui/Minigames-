import { h, fill, nextButton, pc } from '../../ui/kit.js';
import { QUESTIONS } from './questions.js';
import { ROUNDS } from './rules.js';
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o];
  const step = h('span.pill'), q = h('h2.bigq'), sub = h('p.hint'), opts = h('div.opts'), foot = h('div.foot');
  root.classList.add('know');
  root.append(h('div.qbox', step, q, sub), opts, foot);
  return {
    update(v, prev) {
      const [text, list] = QUESTIONS[v.q], show = v.step === 'show', guess = v.step === 'guess', pick = guess ? v.myGuess : v.mine;
      step.textContent = `Frage ${v.i + 1} von ${ROUNDS}`;
      q.textContent = text;
      sub.textContent = show ? '' : guess ? `Was hat ${them} geantwortet?` : 'Antworte ehrlich für dich selbst.';
      fill(opts, list.map((x, i) => h('button.opt', {
        disabled: show || pick !== null, class: [!show && pick === i && 'picked ' + pc(guess ? o : me), show && v.theirs !== i && v.mine !== i && 'wrong'].filter(Boolean).join(' '),
        onclick: (e) => { e.currentTarget.classList.add('picked', pc(guess ? o : me)); [...opts.children].forEach((b) => { b.disabled = true; }); api.play('tap'); api.act({ t: 'pick', step: v.step, o: i }); },
      }, h('span', x), show && h('span.who', v.mine === i && h('i', { class: pc(me) }, 'Du'), v.theirs === i && h('i', { class: pc(o) }, them)))));
      if (show) {
        const a = v.myGuess === v.theirs, b = v.theirGuess === v.mine;
        fill(foot, h('div.verdict', h('p', { class: a ? 'yes' : 'nope' }, a ? `Du hast ${them} richtig eingeschätzt!` : `Du dachtest: ${list[v.myGuess]}`), h('p', { class: b ? 'yes' : 'nope' }, b ? `${them} hat dich richtig eingeschätzt!` : `${them} dachte: ${list[v.theirGuess]}`)), nextButton(api, v.ok, { t: 'next' }));
        if (prev?.step === 'guess') api.play(a ? 'good' : 'bad');
      } else fill(foot, h('p.hint', pick !== null ? `Warte auf ${them} …` : v.done[o] ? `${them} ist schon fertig` : ''));
      return show ? 'Auflösung' : guess ? `Jetzt ${them} einschätzen` : 'Deine Antwort';
    },
  };
}
