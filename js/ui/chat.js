// Chat-Oberfläche. Liegt über allen Seiten, darum ist der Knopf immer an derselben Stelle, auch über Ergebnis und Regeln.
// Neue Nachricht: große Sprechblase, danach bleibt eine Zahl am Knopf, bis man den Chat öffnet. Nichts verschwindet ungelesen.
import { h, fill, pc } from './dom.js';
import { I } from './icons.js';
import { play, buzz } from './sound.js';
import { LONGEST } from '../room/chat.js';

const FACES = ['😂', '😍', '😱', '😜', '👏', '🔥', '😭', '💋'];
// Ein Tipp statt tippen. Passend zu dem, was gerade läuft.
const QUICK = {
  lobby: ['Hi!', 'Worauf hast du Lust?', 'Such du was aus', 'Moment kurz', 'Bin bereit!', 'Nur noch eine Runde'],
  game: ['Nicht schlecht!', 'Das war Glück!', 'Moment kurz', 'Niemals!', 'Hilfe!', 'Jetzt pass auf', 'Hi!'],
  end: ['Revanche!', 'Gut gespielt!', 'Was anderes?', 'Noch eins!', 'Das war knapp', 'Muss gleich los'],
};
export const isFace = (c) => /^(?:(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]*\s?)+$/u.test(c) && [...c].length < 12;

// api: me(), name(), log(), synced(), there(), on(), place(), playing(), send(text), typing(), fly(gesicht, wer), off()
export function createChat(root, api) {
  let open = false, unread = 0, bubbles = [], clock = 0, typing = 0, told = 0, waiting = 0, drawn = new Set(), place = '';
  const count = h('b'), knob = h('button.talk', { onclick: () => toggle() }, h('span', { svg: I.chat }), count);
  const pops = h('div.bubs', { role: 'status', 'aria-live': 'polite' }), list = h('div.msgs.scroll'), quick = h('div.quick');
  const input = h('input', { placeholder: 'Nachricht …', maxLength: LONGEST, autocomplete: 'off', enterkeyhint: 'send', 'aria-label': 'Nachricht', oninput: () => { if (input.value.trim() && Date.now() - told > 1800) { told = Date.now(); api.typing(); } } });
  const keep = (e) => e.preventDefault(); // die Tastatur bleibt beim Senden offen
  const box = h('section.chatbox', { 'aria-label': 'Chat' }, list,
    h('form.write', { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; send(input.value); input.value = ''; input.focus({ preventScroll: true }); } }, input, h('button', { type: 'submit', 'aria-label': 'Senden', svg: I.send, onpointerdown: keep })),
    h('div.faces', FACES.map((e) => h('button', { onclick: () => { api.fly(e, api.me()); send(e); toggle(false); } }, e))), quick); // Gesichter fliegen groß durchs Bild, darum schließt sich der Chat
  const veil = h('div.chatveil', { onclick: () => toggle(false) });
  root.append(veil, pops, box, knob);
  // Im Spiel gehen Tipps durch die Sprechblase hindurch ans Brett. Wer darauf tippt, will die Stelle sehen: Dann geht sie weg, die Zahl am Knopf bleibt.
  document.addEventListener('pointerdown', (e) => { if (root.classList.contains('play')) for (const b of bubbles) { const r = b.el.getBoundingClientRect(); if (performance.now() - b.since > 1500 && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) end(b); } }, true);

  function send(text) { told = 0; api.send(text); list.scrollTop = list.scrollHeight; }
  function badge() {
    count.textContent = unread || ''; root.classList.toggle('fresh', unread > 0); root.classList.toggle('open', open); root.classList.toggle('mute', !api.on()); root.classList.toggle('pen', typing > Date.now()); root.classList.toggle('play', api.playing()); if (!unread) root.classList.remove('ring');
    knob.setAttribute('aria-label', open ? 'Chat schließen' : unread ? `Chat öffnen, ${unread === 1 ? 'eine neue Nachricht' : `${unread} neue Nachrichten`}` : 'Chat öffnen');
    knob.firstChild.innerHTML = open ? I.close : I.chat;
  }
  function toggle(on = !open) {
    if (on === open) return;
    open = on; play('tap'); if (open) { unread = 0; drop(); } else input.blur();
    badge(); if (open) { paint(); list.scrollTop = list.scrollHeight; } // erst sichtbar machen, sonst lässt sich nicht rollen
  }

  // Verlauf: eigene rechts, andere links, Gesichter hintereinander in einer Zeile
  function paint() {
    if (!open || !api.on()) return;
    const me = api.me(), low = list.scrollHeight - list.scrollTop - list.clientHeight < 60, rows = [], name = api.name(), log = api.log(); let last = null;
    for (const m of log) { const face = isFace(m.c); if (face && last?.face && last.p === m.p) { last.c += m.c; last.id = m.id; } else rows.push(last = { ...m, face, follow: last?.p === m.p }); }
    const wait = last?.p === me && !api.synced(), late = wait && Date.now() - last.t > 3000; clearTimeout(waiting); if (wait && !late) waiting = setTimeout(paint, 3100);
    fill(list, rows.length ? rows.map((m) => h('div.msg', { class: `${pc(m.p)}${m.p === me ? ' own' : ''}${m.face ? ' face' : ''}${m.follow ? ' follow' : ''}${drawn.size && !drawn.has(m.id) ? ' in' : ''}` }, h('span.by', `${m.p === me ? 'Du' : name}: `), m.c)) : h('p.nix', 'Schreib etwas oder tippe unten auf einen Satz. Der Chat bleibt nur, solange ihr hier seid.'),
      last?.p === me && h('p.sent', wait ? (late || !api.there() ? `Kommt an, sobald ${name} wieder da ist` : 'Wird gesendet …') : 'Angekommen'), typing > Date.now() && h('div.msg.dotty', { class: pc(1 - me), 'aria-label': `${name} schreibt` }, h('i'), h('i'), h('i')));
    drawn = new Set(log.map((m) => m.id)); drawn.add('');
    if (low) list.scrollTop = list.scrollHeight;
    if (place !== api.place()) { place = api.place(); fill(quick, QUICK[place].map((t) => h('button', { onpointerdown: keep, onclick: () => { play('tap'); send(t); } }, t))); quick.scrollLeft = 0; }
  }

  // Sprechblase: je kürzer der Text, desto größer die Schrift. Die Zeit läuft nur, solange man die Seite auch sieht.
  function bubble(m) {
    const n = [...m.c].length, b = { m, left: Math.min(api.playing() ? 11000 : 15000, 6500 + n * 90), since: performance.now() }, el = b.el = h('button.bub', { class: pc(m.p), 'data-n': n < 7 ? 1 : n < 19 ? 2 : n < 50 ? 3 : 4, onclick: () => { if (performance.now() - b.since > 500) toggle(true); } }, h('small', api.name()), h('span', m.c));
    while (bubbles.length > (api.playing() ? 0 : 1)) end(bubbles[0], true);
    bubbles.push(b); pops.append(el);
    clock ||= setInterval(() => { if (document.hidden) return; for (const b of [...bubbles]) if ((b.left -= 250) <= 0) end(b); }, 250);
  }
  function end(b, now) { bubbles = bubbles.filter((x) => x !== b); if (!bubbles.length) { clearInterval(clock); clock = 0; } b.el.classList.add('gone'); setTimeout(() => b.el.remove(), now ? 0 : 260); }
  function drop() { for (const b of [...bubbles]) end(b, true); }

  return {
    // Etwas hat sich geändert, `fresh` sind neue Nachrichten vom anderen
    news(fresh) {
      if (fresh.length) typing = 0;
      const on = api.on(), text = fresh.filter((m) => !isFace(m.c)), faces = fresh.filter((m) => isFace(m.c));
      faces.slice(-3).forEach((m, i) => setTimeout(() => api.fly(m.c, m.p), i * 250));
      if (text.length && !on) api.off();
      if (on && fresh.length) {
        if (!open) { unread += text.length + (document.hidden ? faces.length : 0); text.slice(-2).forEach(bubble); }
        if (text.length) { play('msg'); buzz([30, 60, 30]); root.classList.remove('ring'); void root.offsetWidth; root.classList.toggle('ring', !open); }
      }
      paint(); badge();
    },
    typing() { typing = Date.now() + 4500; paint(); badge(); setTimeout(() => { if (typing <= Date.now()) { paint(); badge(); } }, 4600); },
    // Nach einer Partie: Was im Eifer übersehen wurde, kommt einmal wieder.
    remind() { if (open || !unread || bubbles.length || !api.on()) return; const m = api.log().filter((x) => x.p !== api.me() && !isFace(x.c)).at(-1); if (m && !m.again) { m.again = true; bubble(m); } },
    refresh(on) { root.hidden = !on; if (on) { paint(); badge(); } },
    close: () => toggle(false),
    reset() { open = false; unread = 0; typing = 0; drop(); drawn = new Set(); input.value = ''; root.hidden = true; badge(); },
  };
}
