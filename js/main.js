// Oberfläche außerhalb der Spiele: Start, Warteraum, Lobby, Ergebnis, Verbindungsanzeige.
import { h, fill, pc } from './ui/dom.js';
import { I, DUO } from './ui/icons.js';
import { play, buzz, sound, setSound } from './ui/sound.js';
import { store } from './room/store.js';
import { HostSession, GuestSession } from './room/session.js';
import { LIST, META } from './games/index.js';
import { newCode, cleanCode, CODE_LENGTH } from './config.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), layer = $('layer');

const me = { id: store.get('id') || crypto.randomUUID(), name: store.get('name') || '' };
store.set('id', me.id);

let session = null, view = null, link = null, screen = null, game = null, resultAt = 0, wake = null;

// ---------- Größe: Tastatur und Browserleisten ----------
const vv = window.visualViewport;
let tallest = 0, lastW = 0;
function resize() {
  const root = document.documentElement.style;
  root.setProperty('--vh', `${Math.round(vv ? vv.height : innerHeight)}px`);
  app.style.top = `${Math.round(vv ? vv.offsetTop : 0)}px`;
  // Tastatur offen? Manche Browser verkleinern die ganze Seite, andere nur den sichtbaren Teil.
  const now = vv ? vv.height : innerHeight;
  if (innerWidth !== lastW) { lastW = innerWidth; tallest = 0; }
  tallest = Math.max(tallest, now);
  document.body.classList.toggle('typing', document.activeElement?.tagName === 'INPUT' && now < tallest * 0.78);
}
vv?.addEventListener('resize', resize); vv?.addEventListener('scroll', resize); addEventListener('resize', resize); resize();
document.addEventListener('gesturestart', (e) => e.preventDefault()); // kein Zoom mit zwei Fingern (iOS)

// ---------- Kleine Helfer ----------
let toastTimer;
function toast(text, ms = 2600) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms); }
const duo = (cls) => h('div.duo', { class: cls, svg: DUO });
const other = () => view?.players[1 - view.me]?.name || 'dein Gegenüber';
const inviteUrl = () => { const u = new URL(location.href); u.hash = session.code; return u.href; };

function setScreen(name, build) {
  if (screen?.name === name) return screen;
  screen = { name, ...build() };
  fill(app, screen.el);
  return screen;
}

// Blätter: je Schlüssel genau eines offen, wird nur bei neuem Inhalt neu gebaut.
let sheetKey = null;
function sheet(key, build, { soft, dismiss } = {}) {
  if (key === sheetKey) return;
  sheetKey = key;
  if (!key) { layer.replaceChildren(); return; }
  document.activeElement?.blur?.();
  const veil = h('div.veil', { class: soft ? 'soft' : '', onclick: (e) => { if (e.target === veil && dismiss) dismiss(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true' }, build()));
  layer.replaceChildren(veil);
}

// ---------- Start ----------
function home(prefill = '') {
  sheet(null);
  const name = h('input.field', { value: me.name, placeholder: 'Dein Name', maxLength: 14, autocomplete: 'given-name', autocapitalize: 'words', enterkeyhint: 'done', 'aria-label': 'Dein Name', spellcheck: false });
  const code = h('input.field.codefield', { value: prefill, placeholder: 'CODE', autocomplete: 'off', autocapitalize: 'characters', enterkeyhint: 'go', 'aria-label': 'Raum-Code', spellcheck: false, inputMode: 'text' });
  code.addEventListener('input', () => { const c = cleanCode(code.value.includes('#') ? code.value.split('#').pop() : code.value); if (c !== code.value) code.value = c; });
  const named = () => {
    const n = name.value.trim();
    if (!n) { toast('Gib zuerst deinen Namen ein.'); name.focus(); return false; }
    me.name = n; store.set('name', n); name.blur(); code.blur();
    return true;
  };
  const join = () => {
    if (!named()) return;
    const c = cleanCode(code.value);
    if (c.length !== CODE_LENGTH) { toast(`Der Code hat ${CODE_LENGTH} Zeichen.`); code.focus(); return; }
    enter(c);
  };
  for (const f of [name, code]) f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { f.blur(); if (f === code || prefill) join(); } });
  const last = store.get('last');
  const soundBtn = h('button.round', { 'aria-label': 'Ton', svg: sound.on ? I.sound : I.mute, onclick: () => { setSound(!sound.on); soundBtn.innerHTML = sound.on ? I.sound : I.mute; } });

  const joinView = () => fill(actions,
    h('label', 'Raum-Code'), code, h('button.btn.main', { onclick: join }, 'Beitreten'),
    h('button.btn.quiet', { onclick: () => { prefill = ''; history.replaceState(null, '', location.pathname + location.search); startView(); } }, 'Zurück'));
  const startView = () => fill(actions,
    h('button.btn.main', { onclick: () => { if (named()) enter(newCode(), true); } }, 'Raum erstellen'),
    h('button.btn', { onclick: () => { joinView(); code.focus(); } }, 'Raum beitreten'),
    last && h('button.resume', { onclick: () => { if (named()) enter(last.code); } }, duo(), h('span', h('b', last.with ? `Weiter mit ${last.with}` : 'Letzten Raum öffnen'), h('small', `Raum ${last.code}, Punktestand bleibt`))));
  const actions = h('div.stack');
  screen = null;
  setScreen('home', () => ({
    el: h('section.screen.home', h('div.topline', h('span'), soundBtn),
      h('div.hero', duo(), h('h1', 'Wir Zwei'), h('p.hint', prefill ? 'Du wurdest eingeladen. Name eingeben und los.' : 'Minispiele für euch beide, jeder am eigenen Handy.')),
      h('div.stack', h('div.stack', h('label', 'Dein Name'), name), actions)),
  }));
  if (prefill) joinView(); else startView();
}

// ---------- Raum betreten ----------
function enter(code, create = false) {
  play('tap');
  history.replaceState(null, '', location.pathname + location.search + '#' + code);
  const mine = store.get('room:' + code);
  const isHost = create || (mine && mine.players[0].id === me.id);
  // Alte Räume aufräumen, der letzte eigene bleibt.
  if (create) { const old = store.get('hosted'); if (old && old !== code) store.del('room:' + old); store.set('hosted', code); }
  store.set('last', { code, with: store.get('last')?.code === code ? store.get('last').with : null });
  view = null; link = null; screen = null;
  const on = { view: onView, link: (l) => { link = l; render(); }, fx: onFx, problem: onProblem, joined: (n) => { toast(`${n} ist da!`); play('join'); buzz(30); } };
  session = isHost ? new HostSession(code, me, on) : new GuestSession(code, me, on);
  session.start();
  if (location.hostname === 'localhost') window.__session = session; // für automatische Tests
  keepAwake();
  render();
}
function leave() {
  session?.leave(); session = null; view = null; link = null; closeGame();
  wake?.release?.().catch(() => {}); wake = null;
  history.replaceState(null, '', location.pathname + location.search);
  home();
}
async function keepAwake() { try { if (session && !document.hidden) wake = await navigator.wakeLock?.request('screen'); } catch { /* nicht unterstützt */ } }
document.addEventListener('visibilitychange', keepAwake);

function onProblem(p) {
  if (p === 'version-peer') { toast('Ihr habt verschiedene Versionen. Bitte beide die Seite neu laden.', 6000); return; }
  const code = session?.code;
  session = null; view = null; closeGame();
  const T = {
    full: ['Raum ist voll', 'Hier spielen schon zwei. Prüfe den Code oder versuche es gleich nochmal.'],
    version: ['Neue Version verfügbar', 'Bitte ladet beide die Seite neu, damit ihr dieselbe Version habt.'],
    duplicate: ['Woanders geöffnet', 'Der Raum läuft gerade in einem anderen Tab auf diesem Handy.'],
  }[p];
  setScreen('problem', () => ({ el: h('section.screen', h('div.waiting', duo('apart'), h('h2', T[0]), h('p.hint', T[1])), h('div.stack',
    h('button.btn.main', { onclick: () => (p === 'full' ? enter(code) : location.reload()) }, p === 'full' ? 'Nochmal versuchen' : p === 'version' ? 'Neu laden' : 'Hier weiterspielen'),
    h('button.btn.quiet', { onclick: () => { history.replaceState(null, '', location.pathname + location.search); home(); } }, 'Zur Startseite'))) }));
  sheet(null);
}

async function share() {
  const url = inviteUrl(), text = `Spiel mit mir! Raum-Code: ${session.code}`;
  if (navigator.share) { try { await navigator.share({ title: 'Wir Zwei', text, url }); } catch (e) { if (e.name !== 'AbortError') copy(); } } else copy();
}
async function copy() {
  const url = inviteUrl();
  try { await navigator.clipboard.writeText(url); toast('Link kopiert'); } catch { toast(`Kopieren ging nicht. Code: ${session.code}`, 5000); }
}

// ---------- Neuer Stand ----------
function onView(v) {
  const old = view;
  view = v;
  if (v.players[1]) store.set('last', { code: v.code, with: v.players[1 - v.me].name });
  if (v.phase === 'result' && old?.phase !== 'result') {
    resultAt = Date.now() + (old ? 1900 : 0);
    setTimeout(render, resultAt - Date.now() + 20);
    if (old) setTimeout(() => { if (view?.phase !== 'result') return; const w = view.result.winner; play(w === v.me ? 'win' : w < 0 ? 'good' : 'lose'); if (w === v.me) { confetti(); buzz([30, 60, 30]); } }, 700);
  }
  if (v.proposal && v.proposal.by !== v.me && !old?.proposal) { play('turn'); buzz(25); }
  if (old?.proposal?.by === v.me && !v.proposal && v.phase === 'lobby' && !session.cancelled) toast(`${other()} möchte lieber etwas anderes.`);
  if (session) session.cancelled = false;
  render();
}

function render() {
  if (!session) return;
  if (!view) renderConnecting();
  else if (!view.players[1]) renderInvite();
  else if (view.phase === 'lobby') renderLobby();
  else renderGame();
  if (session) renderSheets();
}

function renderConnecting() {
  const s = setScreen('connecting', () => {
    const title = h('h2'), text = h('p.hint');
    return { title, text, el: h('section.screen', h('div.waiting', duo('wait'), title, h('div.code', session.code), text), h('div.stack', h('button.btn', { onclick: () => session.reconnect() }, 'Neu verbinden'), h('button.btn.quiet', { onclick: leave }, 'Abbrechen'))) };
  });
  const late = link?.ago > 9000;
  s.title.textContent = link?.self === 'offline' ? 'Keine Verbindung' : late ? 'Raum noch nicht gefunden' : 'Verbinde';
  s.title.classList.toggle('dots', !late);
  s.text.textContent = link?.self === 'offline' ? 'Prüfe WLAN oder mobile Daten. Wir versuchen es weiter.'
    : late ? 'Stimmt der Code? Die andere Person muss die Seite offen haben. Wir suchen weiter.' : 'Einen Moment, wir suchen den Raum.';
}

function renderInvite() {
  const s = setScreen('invite', () => {
    const text = h('p.hint');
    return { text, el: h('section.screen', h('div.waiting', duo('wait'), h('h2', 'Lade jemanden ein'), h('div.code', { 'aria-label': `Raum-Code ${[...session.code].join(' ')}` }, session.code), text),
      h('div.stack', h('button.btn.main', { onclick: share }, h('span', { svg: I.share }), 'Link teilen'), h('button.btn', { onclick: copy }, h('span', { svg: I.copy }), 'Link kopieren'), h('button.btn.quiet', { onclick: leave }, 'Abbrechen'))) };
  });
  s.text.textContent = link?.self === 'offline' ? 'Gerade keine Verbindung zum Internet. Wir versuchen es weiter.'
    : link?.self === 'connecting' ? 'Raum wird geöffnet …' : 'Teile den Link und komm dann hierher zurück. Sobald ihr beide da seid, geht es los.';
}

function linkText() {
  if (!link) return '';
  if (link.self !== 'online') return 'Du bist offline. Wir verbinden dich neu …';
  return { shaky: 'Verbindung wackelt …', away: `${other()} ist kurz weg`, offline: `${other()} ist gerade nicht da`, left: `${other()} hat den Raum verlassen`, none: `Warte auf ${other()} …`, online: '' }[link.peer];
}

// ---------- Lobby ----------
function renderLobby() {
  closeGame();
  const s = setScreen('lobby', () => {
    const soundBtn = h('button.round', { 'aria-label': 'Ton', svg: sound.on ? I.sound : I.mute, onclick: () => { setSound(!sound.on); soundBtn.innerHTML = sound.on ? I.sound : I.mute; } });
    const head = h('div.versus'), line = h('div.linkline'), tallies = {};
    const list = h('div.grid.scroll', LIST.map((id) => {
      const m = META[id];
      return h('button.gcard', { onclick: () => detail(id) }, h('span.ico', { svg: m.icon }), h('h3', m.name), h('p', m.tagline), tallies[id] = h('span.tally'));
    }), h('button.gcard.wide', { onclick: () => detail(LIST[Math.floor(Math.random() * LIST.length)]) }, h('span', { svg: I.dice }), 'Such eins für uns aus'));
    return { head, line, tallies, el: h('section.screen.lobby', h('div.topline', h('button.round', { 'aria-label': 'Raum verlassen', svg: I.close, onclick: askLeave }), h('button.btn.quiet', { onclick: share, style: { width: 'auto' } }, `Raum ${view.code}`), soundBtn), head, line, list) };
  });
  const m = view.me, o = 1 - m, ok = link?.peer === 'online' && link.self === 'online';
  const side = (p) => h('div', { class: pc(p) }, h('div.who', view.players[p].name), h('div.score', view.score[p]));
  const key = JSON.stringify([view.players, view.score, ok]);
  if (s.key !== key) { s.key = key; fill(s.head, side(m), duo(ok ? '' : 'apart'), side(o)); if (m === 1) s.head.querySelector('.duo').style.transform = 'scaleX(-1)'; }
  s.line.textContent = linkText() || 'Tippt auf ein Spiel';
  for (const id of LIST) { const t = view.tally[id]; s.tallies[id].textContent = t && t[0] + t[1] ? `${t[m]} : ${t[o]}` : ''; }
}

let picked = null, asking = false;
function detail(id) { play('tap'); picked = id; render(); }
function askLeave() { asking = true; render(); }

function renderSheets() {
  const close = () => { picked = null; asking = false; render(); };
  if (!view || !view.players[1]) { sheet(null); return; }
  const o = other(), gone = ['offline', 'left', 'none'].includes(link?.peer) || link?.self === 'offline';

  if (asking) {
    const g = view.phase !== 'lobby';
    sheet('leave' + g, () => [h('h2', g ? 'Spiel beenden?' : 'Raum verlassen?'),
      h('p.hint', g ? 'Ihr landet beide in der Lobby. Diese Runde zählt dann nicht.' : 'Euer Punktestand bleibt gespeichert. Ihr könnt später weiterspielen.'),
      h('button.btn.main', { onclick: close }, 'Weiterspielen'),
      g && h('button.btn', { onclick: () => { asking = false; session.act({ t: 'lobby', seq: view.seq }); render(); } }, 'Zur Lobby'),
      h('button.btn.quiet', { onclick: () => { asking = false; leave(); } }, 'Raum verlassen')], { dismiss: close });
    return;
  }
  if (gone && view.phase !== 'lobby') {
    const self = link?.self === 'offline';
    sheet('gone' + self + link?.peer, () => [duo('apart'), h('h2', self ? 'Du bist offline' : link?.peer === 'left' ? `${o} ist gegangen` : `Verbindung zu ${o} verloren`),
      h('p.hint', self ? 'Prüfe WLAN oder mobile Daten. Euer Spiel ist pausiert und gespeichert.' : 'Euer Spiel ist pausiert und gespeichert. Es geht weiter, sobald ihr beide wieder da seid.'),
      h('button.btn.main', { onclick: () => { session.reconnect(); toast('Verbinde neu …'); } }, 'Neu verbinden'),
      h('button.btn', { onclick: share }, 'Link nochmal teilen'), h('button.btn.quiet', { onclick: askLeave }, 'Beenden')]);
    return;
  }
  if (view.phase === 'result') {
    if (Date.now() < resultAt) { sheet(null); return; }
    const w = view.result.winner, m = view.me, pts = view.game.v.points;
    sheet('result' + view.seq + view.again, () => {
      const side = (p) => h('div', { class: pc(p) }, h('div.who', view.players[p].name), h('div.num', view.score[p]), pts && h('small', `Spiel: ${pts[p]}`));
      return [h('h2', w < 0 ? 'Unentschieden!' : w === m ? 'Du gewinnst!' : `${o} gewinnt!`), h('p.hint', view.result.text),
        h('div.final', side(m), h('span.hint', 'Gesamt'), side(1 - m)),
        h('button.btn.main', { disabled: view.again[m], onclick: () => session.act({ t: 'again', seq: view.seq }) }, view.again[m] ? `Warte auf ${o} …` : view.again[1 - m] ? 'Revanche annehmen' : 'Revanche'),
        view.again[1 - m] && !view.again[m] && h('p.hint', `${o} will eine Revanche!`),
        h('button.btn', { onclick: () => session.act({ t: 'lobby', seq: view.seq }) }, 'Zur Lobby')];
    }, { soft: true });
    return;
  }
  if (view.phase === 'lobby' && view.proposal) {
    const { g, by } = view.proposal, mt = META[g], mine = by === view.me;
    picked = null;
    sheet('prop' + g + by, () => [h('span.ico', { svg: mt.icon }), h('h2', mine ? `${mt.name}?` : `${o} möchte ${mt.name} spielen`),
      mine ? h('p.hint.dots', `Warte auf ${o}`) : h('ul', mt.rules.map((r) => h('li', h('span', r)))),
      !mine && h('button.btn.main', { onclick: () => { play('good'); session.act({ t: 'accept', g }); } }, 'Los geht’s'),
      h('button.btn.quiet', { onclick: () => { session.cancelled = mine; session.act({ t: 'decline' }); } }, mine ? 'Zurückziehen' : 'Lieber etwas anderes')]);
    return;
  }
  if (view.phase === 'lobby' && picked) {
    const id = picked, mt = META[id];
    sheet('pick' + id, () => [h('span.ico', { svg: mt.icon }), h('h2', mt.name), h('p.hint', mt.time), h('ul', mt.rules.map((r) => h('li', h('span', r)))),
      h('button.btn.main', { onclick: () => {
        if (link?.peer !== 'online' && link?.peer !== 'shaky') { toast(linkText() || 'Keine Verbindung'); return; }
        picked = null; session.act({ t: 'propose', g: id }); sheet('sent', () => [h('span.ico', { svg: mt.icon }), h('h2', `${mt.name}?`), h('p.hint.dots', `Warte auf ${o}`)]);
      } }, `${o} fragen`), h('button.btn.quiet', { onclick: close }, 'Zurück')], { dismiss: close });
    return;
  }
  if (sheetKey === 'sent' && view.phase === 'lobby' && session.pending?.length) return;
  sheet(null);
}

// ---------- Spielrahmen ----------
function closeGame() { if (game) { game.inst.destroy?.(); game = null; } }
function renderGame() {
  picked = null;
  if (!game || game.seq !== view.seq || screen?.name !== 'game') {
    closeGame(); screen = null;
    const m = view.me, chips = [m, 1 - m].map((p) => ({ p, num: h('b'), name: h('span') }));
    const net = h('div.netline'), status = h('p.status', { 'aria-live': 'polite' }), stage = h('div.stage');
    let emo = null;
    const emoBtn = h('button.round', { 'aria-label': 'Reaktion senden', svg: I.smile, onclick: () => {
      if (emo) { emo.remove(); emo = null; return; }
      emo = h('div.emojis', ['😂', '😍', '😱', '😜', '👏', '🔥', '😭', '💋'].map((e) => h('button', { onclick: () => { react(e, m); session.fx({ e }); emo.remove(); emo = null; } }, e)));
      screen.el.append(emo);
    } });
    chips.forEach((c) => { c.el = h('div.chip', { class: pc(c.p) }, c.name, c.num); });
    setScreen('game', () => ({ el: h('section.screen.game', h('div.bar', h('button.round', { 'aria-label': 'Spiel beenden', svg: I.close, onclick: askLeave }), chips[0].el, chips[1].el, emoBtn), net, status, stage) }));
    const api = {
      me: m, names: view.players.map((p) => p.name), code: view.code, seq: view.seq,
      act: (a) => session?.act({ t: 'game', seq: api.seq, a }),
      fx: (d) => session?.fx({ g: api.seq, d }),
      left: () => (!game?.until ? 0 : view.paused || view.phase !== 'game' ? game.frozen : Math.max(0, game.until - Date.now())),
      paused: () => !!view?.paused, over: () => view?.phase === 'result', toast, play, buzz,
    };
    game = { seq: view.seq, chips, net, status, api, src: null };
    game.inst = META[view.game.id].mount(stage, api);
  }
  const g = view.game, v = g.v;
  if (game.src !== view) {
    const prev = game.src?.game?.v;
    game.src = view; game.until = g.left ? Date.now() + g.left : 0; game.frozen = g.left;
    const text = game.inst.update(v, prev, g.left);
    const t = view.phase === 'result' ? null : v.turn;
    game.chips.forEach((c) => { c.name.textContent = c.p === view.me ? 'Du' : view.players[c.p].name; c.num.textContent = v.points ? v.points[c.p] : ''; c.el.classList.toggle('on', t === c.p); });
    const isTurn = t === 0 || t === 1;
    game.status.className = 'status' + (isTurn ? ' p' + t : '');
    game.status.textContent = view.phase === 'result' ? (view.result.winner < 0 ? 'Unentschieden' : view.result.winner === view.me ? 'Gewonnen!' : `${other()} gewinnt`)
      : text ?? (isTurn ? (t === view.me ? 'Du bist dran' : `${other()} ist dran`) : '');
    if (isTurn && t === view.me && prev && prev.turn !== t) { play('turn'); buzz(20); }
  }
  game.net.textContent = linkText();
}

function onFx(d) {
  if (!d || !view) return;
  if (typeof d.e === 'string') { react([...d.e].slice(0, 3).join(''), 1 - view.me); return; }
  if (game && d.g === game.seq) game.inst.fx?.(d.d);
}
function react(e, p) {
  const el = h('div.fly', { class: pc(p), style: { left: p === view.me ? `${12 + Math.random() * 18}%` : `${56 + Math.random() * 18}%` } }, e, p !== view.me && h('small', view.players[p].name));
  $('float').append(el); setTimeout(() => el.remove(), 2400);
  if (p !== view.me) { play('tap'); buzz(20); }
}
function confetti() {
  for (let i = 0; i < 60; i++) {
    const el = h('i.conf', { class: i % 3 ? '' : 'o', style: { left: `${Math.random() * 100}%`, background: ['#ff7b67', '#35cdbd', '#ffc65c', '#a98bff'][i % 4], 'animation-delay': `${Math.random() * 0.7}s`, '--dx': `${Math.random() * 120 - 60}px` } });
    $('float').append(el); setTimeout(() => el.remove(), 3500);
  }
}

// ---------- Los ----------
function boot() {
  if (!crypto.subtle) { fill(app, h('section.screen', h('div.waiting', h('h2', 'Sichere Verbindung nötig'), h('p.hint', 'Bitte öffne die Seite mit https://')))); return; }
  const code = cleanCode(location.hash.slice(1));
  if (code.length === CODE_LENGTH && me.name && store.get('last')?.code === code) enter(code); // Neuladen: direkt zurück
  else home(code.length === CODE_LENGTH ? code : '');
}
addEventListener('hashchange', () => { const c = cleanCode(location.hash.slice(1)); if (c.length === CODE_LENGTH && c !== session?.code) location.reload(); });
boot();
