// Spieleabend: der Plan zwischen den Spielen. Jedes Spiel ist ein Streifen Plakat, das nächste hängt in groß.
import { h, pc } from './dom.js';
import { ART, C, INK, TITLE, tone } from './art.js';
import { poster } from './type.js';
import { META } from '../games/index.js';
import { worth } from '../room/cup.js';
import { betLine } from '../games/rps/rules.js';

const title = (tag, id, k) => poster(tag, META[id].name, TITLE[id] || [META[id].name], k, 1.2);
const share = (a, b) => String(Math.round(100 * Math.min(0.68, Math.max(0.32, 0.5 + (a - b) / (a + b + 3) * 0.5))));

export function plan(c, me, names, fresh, { ready, swap, leave }) {
  const o = 1 - me, n = c.o.n, tie = c.i >= n && !c.over, winner = c.over ? (c.w[0] > c.w[1] ? 0 : 1) : -1, who = (p) => (p === me ? 'Du' : names[p]);
  const top = h('div.versus', [me, o].map((p) => h('div', { class: pc(p), style: { '--sh': share(c.w[p], c.w[1 - p]) } }, h('div.who', names[p]), h('div.score', c.w[p]))));
  const mark = (i) => { const w = c.log[i]; return w === undefined ? i === n - 1 && h('em.double', 'zählt 2') : w < 0 ? h('em', 'Remis') : h('em', { class: `${pc(w)}${fresh && i === c.log.length - 1 ? ' new1' : ''}` }, who(w), worth(c, i) === 2 && i < n && h('small', '2')); };
  const strip = (id, i) => h('div.strip.tone', { class: `${c.log[i] === undefined ? (c.over ? 'off' : '') : 'past'}${INK[id][0] === C.ink ? ' night' : ''}`, style: tone(id) }, h('i', i < n ? i + 1 : '+'), h('b', META[id].name), mark(i));
  const big = (id, i) => h('div.nextup.tone', { style: tone(id) }, h('span.ico', { svg: ART[id] }), h('p.tag', tie ? 'Gleichstand! Jetzt wird es ernst' : i === n - 1 ? 'Letztes Spiel, zählt doppelt' : i ? 'Als Nächstes' : 'Los geht es mit'), title('h2', id, 0.17), h('p.tagline', META[id].tagline));
  const list = h('div.strips.scroll', c.ids.map((id, i) => (i === c.i && !c.over ? big(id, i) : strip(id, i))));
  const wait = h('button.btn.main', { disabled: true }, `Warte auf ${names[o]} …`);
  if (c.over) return [
    h('div.crown', { class: pc(winner) }, h('div.crownin', poster('h2', winner === me ? 'Du gewinnst den Abend!' : `${names[winner]} gewinnt den Abend!`, [who(winner), winner === me ? 'gewinnst' : 'gewinnt', 'den Abend!'], 0.2, 1.15), c.o.bet !== 'ehre' && h('p.new', betLine(c.o.bet, winner === o, names[o])))),
    top, list, h('div.dock.pairfoot', c.ok[me] ? wait : h('button.btn.main', { onclick: ready }, c.ok[o] ? `Ja, nochmal! ${names[o]} ist dabei` : 'Noch eine Runde'), h('button.btn', { onclick: leave }, 'Zur Lobby'))];
  return [top, list, h('div.dock.pairfoot', c.ok[me] ? wait : h('button.btn.main', { onclick: ready }, c.ok[o] ? `Los! ${names[o]} ist bereit` : 'Bereit'), !tie && h('button.btn', { disabled: !c.swap[me] || c.ok[me], onclick: swap }, c.swap[me] ? 'Tauschen (1×)' : 'Getauscht'))];
}
