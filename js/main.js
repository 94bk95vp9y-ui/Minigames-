// Oberfläche außerhalb der Spiele: Start, Warteraum, Lobby, Ergebnis, Verbindungsanzeige.
import { h, fill, pc } from './ui/dom.js';
import { I } from './ui/icons.js';
import { savePicture } from './ui/pad.js';
import { ART, TITLE, tone } from './ui/art.js';
import { line, poster, width, LO, HI } from './ui/type.js';
import { play, buzz, sound, setSound } from './ui/sound.js';
import { store } from './room/store.js';
import { HostSession, GuestSession } from './room/session.js';
import { SoloSession } from './room/solo.js';
import { LIST, META, CATS, viewOf, loadView } from './games/index.js';
import { wakeStages } from './ui/kit.js';
import { optionText, cleanOptions } from './games/util.js';
import { gameStats, record } from './room/profile.js';
import { burst, party, pop, shake, bump, step, snap, hit, roll } from './ui/juice.js';
import { createChat } from './ui/chat.js';
import { plan } from './ui/evening.js';
import { worth } from './room/cup.js';
import { betLine } from './games/rps/rules.js';
import { watchUpdates, applyUpdate, forceUpdate } from './update.js';
import { newCode, cleanCode, CODE_LENGTH } from './config.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), layer = $('layer');

const me = { id: store.get('id') || crypto.randomUUID(), name: store.get('name') || '' };
store.set('id', me.id);

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let session = null, view = null, link = null, screen = null, game = null, resultAt = 0, wake = null, prize = null, shownWin = -1;

// ---------- Größe ----------
// Die Seite behält ihre Größe, wenn die Tastatur des Handys aufgeht. Sie legt sich nur darüber, nichts verschiebt sich.
const vv = window.visualViewport, isField = (e) => e?.tagName === 'INPUT';
let tall = 0, wide = 0, typedAt = -1e4;
function resize() {
  const now = Math.round(vv ? vv.height * vv.scale : innerHeight), typing = isField(document.activeElement) || performance.now() - typedAt < 700;
  if (innerWidth === wide && (now === tall || (typing && now < tall))) return;
  wide = innerWidth; tall = now;
  document.documentElement.style.setProperty('--vh', `${now}px`);
}
vv?.addEventListener('resize', resize); addEventListener('resize', resize); resize();
document.addEventListener('focusout', (e) => { if (isField(e.target)) { typedAt = performance.now(); setTimeout(() => { resize(); if (!isField(document.activeElement)) scrollTo(0, 0); }, 750); } });
// Browser rollen beim Antippen eines Felds gern die ganze Seite. Darum setzen wir den Fokus selbst.
let tapAt = null;
document.addEventListener('touchstart', (e) => { const t = e.touches[0]; tapAt = [t.clientX, t.clientY]; }, { passive: true });
document.addEventListener('touchend', (e) => { const f = e.target, t = e.changedTouches[0]; if (isField(f) && !f.disabled && document.activeElement !== f && tapAt && Math.hypot(t.clientX - tapAt[0], t.clientY - tapAt[1]) < 12) { e.preventDefault(); f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length); } }, { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault()); // kein Zoom mit zwei Fingern (iOS)

// ---------- Kleine Helfer ----------
let toastTimer;
function toast(text, ms = 2600) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms); }
const nameOf = (tag, id, k, big) => poster(tag, META[id].name, TITLE[id] || [META[id].name], k, big);
const share2 = (a, b) => String(Math.round(100 * Math.min(0.66, Math.max(0.34, 0.5 + (a - b) / (a + b + 5) * 0.5)))); // Breite der eigenen Hälfte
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
function sheet(key, build, { soft, dismiss, cls = '', style } = {}) {
  if (key === sheetKey) return;
  sheetKey = key;
  if (!key) { layer.replaceChildren(); return; }
  document.activeElement?.blur?.();
  const open = layer.firstChild, veil = h('div.veil', { class: `${soft ? 'soft' : ''}${open ? ' still' : ''}`, onclick: (e) => { if (e.target === veil && dismiss) dismiss(); } }, h('div.sheet.tone', { class: cls || 'paper-tone', style, role: 'dialog', 'aria-modal': 'true' }, build()));
  layer.replaceChildren(veil);
}

// ---------- Titelbild ----------
const clearHash = () => history.replaceState(null, '', location.pathname + location.search);
let tuning = false, chatOn = store.get('chat') !== false;
const gear = () => h('button.round', { 'aria-label': 'Einstellungen', svg: I.gear, onclick: () => { play('tap'); tuning = true; settings(); } });
function settings() {
  const close = () => { tuning = false; if (session) render(); else sheet(null); };
  const row = (name, text, on, set) => { const b = h('button.switch', { role: 'switch', 'aria-checked': String(on), onclick: () => { on = !on; b.setAttribute('aria-checked', String(on)); set(on); play('tap'); } }, h('div', h('b', name), h('small', text)), h('i')); return b; };
  sheet('settings', () => [h('h2', 'Einstellungen'), row('Ton', 'Töne und Melodien', sound.on, setSound),
    row('Chat', 'Bleibt nur, solange ihr spielt', chatOn, (on) => { chatOn = on; store.set('chat', on); if (session && view) chat.refresh(!!view.players[1]); }),
    h('button.btn.main', { onclick: close }, 'Fertig')], { dismiss: close });
}
// Die Buchstaben teilen sich je eine Zeile und drücken sich gegenseitig zur Seite. Antippen schiebt.
const ROWS = [['R', 'E', 50], ['V', 'AN', 34], ['CH', 'E!', 59]];
function pushing() {
  const rows = ROWS.map(([a, b, home], i) => {
    const side = (t, p, d) => { const g = h('b', t), el = h('button', { class: p, tabIndex: -1, 'aria-hidden': 'true', onclick: () => { row.v += d * 190; play('drop'); buzz(10); wake(); } }, g); return { el, g, t, w0: width(t, LO), w1: width(t, HI) }; };
    const row = { x: i % 2 ? 96 : 4, v: 0, home, cells: [side(a, i % 2 ? 'p1' : 'p0', 1), side(b, i === 2 ? 's' : i % 2 ? 'p0' : 'p1', -1)] };
    row.el = h('div', { style: { '--x': row.x } }, row.cells.map((c) => c.el));
    return row;
  });
  let id = 0, last = 0, size = null, idle = 0;
  const draw = (row) => {
    row.el.style.setProperty('--x', row.x.toFixed(2));
    row.cells.forEach((c, k) => {
      const full = size.w * (k ? 100 - row.x : row.x) / 100 - 14, fs = row.h / 0.76, em = Math.max(0.05, full / fs), q = (em - c.w0) / (c.w1 - c.w0), st = Math.max(0, Math.min(1, q)), real = c.w0 + (c.w1 - c.w0) * st;
      c.g.style.fontSize = `${fs.toFixed(1)}px`; c.g.style.fontStretch = `${(50 + st * 100).toFixed(1)}%`; c.g.style.transform = `scaleX(${Math.min(1.5, em / real).toFixed(3)})`;
    });
  };
  const measure = () => { if (!rows[0].el.isConnected) return false; size = { w: rows[0].el.clientWidth }; rows.forEach((r) => { const s = getComputedStyle(r.el); r.h = r.el.clientHeight - parseFloat(s.paddingTop); }); return size.w > 0; };
  const go = (now) => {
    if (!rows[0].el.isConnected) { id = 0; return; }
    const dt = Math.min(0.032, (now - last) / 1000); last = now; let busy = false;
    for (const r of rows) { r.v += (r.home - r.x) * 120 * dt; r.v *= Math.exp(-7 * dt); r.x = Math.max(14, Math.min(86, r.x + r.v * dt)); if (Math.abs(r.v) > 0.4 || Math.abs(r.home - r.x) > 0.1) busy = true; draw(r); }
    id = busy ? requestAnimationFrame(go) : 0;
  };
  function wake() { if (!id && (size || measure())) { last = performance.now(); id = requestAnimationFrame(go); } }
  const ro = new ResizeObserver(() => { if (measure()) { rows.forEach(draw); wake(); } });
  const el = h('div.push', { role: 'img', 'aria-label': 'Revanche!' }, rows.map((r) => r.el)); ro.observe(el);
  clearInterval(pushing.id); pushing.id = setInterval(() => { if (!el.isConnected) { clearInterval(pushing.id); ro.disconnect(); return; } if (document.hidden || calm.matches) return; const r = rows[idle++ % 3]; r.v += (Math.random() < 0.5 ? -1 : 1) * 90; wake(); }, 2600);
  return el;
}
const go2 = (text) => [h('span', text), h('i', { svg: I.go })];
function title() {
  sheet(null);
  const last = store.get('last');
  screen = null;
  setScreen('title', () => ({ el: h('section.screen.title', pushing(), h('div.gearbox', gear()),
    h('div.dock.menu',
      last && h('button.btn.main.go', { onclick: () => (me.name ? enter(last.code) : lobbyDoor()) }, go2(last.with ? `Weiter gegen ${last.with}` : 'Letzten Raum öffnen')),
      h('button.btn.go', { class: last ? '' : 'main', onclick: () => { play('tap'); lobbyDoor(); } }, go2(last ? 'Neuer Raum' : 'Zu zweit spielen')),
      h('button.btn.go', { onclick: solo }, go2('Allein gegen Robo')))) }));
}

// ---------- Name, Raum erstellen oder beitreten ----------
function lobbyDoor(invite = '') {
  sheet(null);
  const name = h('input.field', { value: me.name, placeholder: 'Dein Name', maxLength: 14, autocomplete: 'given-name', autocapitalize: 'words', enterkeyhint: 'done', 'aria-label': 'Dein Name', spellcheck: false });
  const code = h('input.field.codefield', { value: invite, placeholder: 'CODE', autocomplete: 'off', autocapitalize: 'characters', enterkeyhint: 'go', 'aria-label': 'Raum-Code', spellcheck: false });
  code.addEventListener('input', () => { const c = cleanCode(code.value.includes('#') ? code.value.split('#').pop() : code.value); if (c !== code.value) code.value = c; });
  const named = () => {
    const n = name.value.trim();
    if (!n) { toast('Gib zuerst deinen Namen ein.'); name.focus({ preventScroll: true }); return false; }
    me.name = n; store.set('name', n); name.blur(); code.blur();
    return true;
  };
  const join = () => {
    if (!named()) return;
    const c = cleanCode(code.value);
    if (c.length !== CODE_LENGTH) { toast(`Der Code hat ${CODE_LENGTH} Zeichen.`); code.focus({ preventScroll: true }); return; }
    enter(c);
  };
  for (const f of [name, code]) f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { f.blur(); if (f === code || invite) join(); } });
  const joinBox = h('div.joinrow', code, h('button.btn.main', { onclick: join }, 'Beitreten'));
  screen = null;
  setScreen('door', () => ({
    el: h('section.screen.door', h('div.topline', h('button.round', { 'aria-label': 'Zurück', svg: I.back, onclick: () => { clearHash(); title(); } }), gear()),
      h('div.ask', poster('h1', 'Wer bist du?', ['Wer bist du?'], 0.13), name),
      h('div.ways', invite ? h('div.way.p1', poster('h2', 'Du wurdest herausgefordert!', ['Du wurdest', 'herausgefordert!'], 0.13), joinBox) : [
        h('div.way.p1', poster('h2', 'Schon eingeladen?', ['Schon eingeladen?'], 0.14), joinBox), // oben, damit die Handy-Tastatur das Feld nicht verdeckt
        h('div.way.p0', poster('h2', 'Neuer Raum', ['Neuer Raum'], 0.14), h('p', 'Du bekommst einen Link zum Verschicken.'), h('button.btn.main', { onclick: () => { if (named()) enter(newCode(), true); } }, 'Raum erstellen'))])),
  }));
}

// ---------- Üben gegen den Bot ----------
function solo() {
  play('tap'); clearHash(); picked = null; lobbyTop = 0;
  view = null; link = null; screen = null;
  session = new SoloSession(me, { chat: chat.news, view: onView, link: (l) => { link = l; }, fx: onFx });
  if (location.hostname === 'localhost') window.__session = session;
  session.start(); keepAwake(); render();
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
  view = null; link = null; screen = null; missed = 0;
  const on = { chat: chat.news, view: onView, link: onLink, fx: onFx, problem: onProblem, joined: (n) => { toast(`${n} ist da!`); play('join'); buzz(30); } };
  session = isHost ? new HostSession(code, me, on) : new GuestSession(code, me, on);
  session.start();
  if (location.hostname === 'localhost') window.__session = session; // für automatische Tests
  keepAwake();
  render();
}
function leave() {
  session?.leave(); chat.reset(); session = null; view = null; link = null; closeGame();
  wake?.release?.().catch(() => {}); wake = null;
  clearHash();
  if (!applyUpdate()) title();
}
async function keepAwake() { try { if (session && !document.hidden) wake = await navigator.wakeLock?.request('screen'); } catch { /* nicht unterstützt */ } }
document.addEventListener('visibilitychange', keepAwake);

function onProblem(p, older) {
  if (p === 'version-peer') {
    if (older) forceUpdate().then((ok) => ok || toast('Ihr habt verschiedene Versionen. Bitte beide die Seite neu laden.', 6000)); else toast(`Das andere Handy hat noch eine ältere Version und lädt gerade neu.`, 6000);
    return;
  }
  if (p === 'version' && older) forceUpdate();
  const code = session?.code;
  chat.reset(); session = null; view = null; closeGame();
  const T = {
    full: ['Raum ist voll', 'Hier spielen schon zwei. Prüfe den Code oder versuche es gleich nochmal.'],
    version: older ? ['Neue Version', 'Wird gerade geladen. Dauert es länger, tippe auf Neu laden.'] : ['Gleich geht’s los', 'Das andere Handy holt sich gerade die neue Version. Klappt es nicht, ladet dort die Seite neu.'],
    duplicate: ['Woanders geöffnet', 'Der Raum läuft gerade in einem anderen Tab auf diesem Handy.'],
  }[p];
  setScreen('problem', () => ({ el: h('section.screen.wait2', h('div.half.miss.p0', poster('h2', T[0], T[0].split(' ').reduce((a, w) => (a.length && (a.at(-1) + w).length < 11 ? [...a.slice(0, -1), a.at(-1) + ' ' + w] : [...a, w]), []), 0.17), h('p.hint', T[1])), h('div.dock.acts2',
    h('button.btn.main.wide', { onclick: () => (p === 'full' ? enter(code) : location.reload()) }, p === 'full' ? 'Nochmal versuchen' : p === 'version' ? 'Neu laden' : 'Hier weiterspielen'),
    h('button.btn.wide', { onclick: () => { clearHash(); title(); } }, 'Zur Startseite'))) }));
  sheet(null);
  if (p === 'version' && !older) { const now = screen; setTimeout(() => { if (screen === now && !session) enter(code); }, 7000); } // dort wird gerade neu geladen, also gleich nochmal anklopfen
}

async function share() {
  const url = inviteUrl(), text = `Ich fordere dich heraus! Raum-Code: ${session.code}`;
  if (navigator.share) { try { await navigator.share({ title: 'Revanche!', text, url }); } catch (e) { if (e.name !== 'AbortError') copy(); } } else copy();
}
async function copy() {
  const url = inviteUrl();
  try { await navigator.clipboard.writeText(url); toast('Link kopiert'); } catch { toast(`Kopieren ging nicht. Code: ${session.code}`, 5000); }
}

// ---------- Ist die andere Person da? ----------
const gone = () => !session?.solo && !!link?.gone;
let missed = 0; // seit wann die andere Person weg ist
function onLink(l) {
  const old = link; link = l;
  if (['offline', 'left'].includes(l.peer)) missed ||= Date.now();
  else if (l.peer === 'online' && l.self === 'online') { if (missed && old && view?.players[1]) { toast(`${other()} ist wieder da!`); play('join'); } missed = 0; }
  render();
}

// ---------- Neuer Stand ----------
function onView(v) {
  const old = view;
  view = v;
  if (v.players[1] && !session?.solo) store.set('last', { code: v.code, with: v.players[1 - v.me].name });
  const ended = v.phase === 'result' && old?.phase !== 'result', set = v.game?.v.series?.show && !(old?.seq === v.seq && old.game?.v.series?.show);
  if (ended || set) resultAt = Infinity; // bis feststeht, wie lange die letzte Bewegung noch läuft
  if (v.proposal && v.proposal.by !== v.me && (old?.proposal?.g !== v.proposal.g || old.proposal.by !== v.proposal.by)) { play('turn'); buzz(25); }
  if (old?.proposal && !v.proposal && v.phase === 'lobby' && !dropped) toast(old.proposal.by === v.me ? `${other()} möchte lieber etwas anderes.` : old.proposal.by ? `${other()} hat den Vorschlag zurückgezogen.` : `${other()} hat abgebrochen.`);
  if (!v.proposal) dropped = false;
  render();
  if (!ended && !set) return;
  const ms = old ? Math.max(1900, (game?.inst.wait?.() || 0) + 900) : 0;
  resultAt = Date.now() + ms;
  setTimeout(render, ms + 20); setTimeout(() => session && chat.remind(), ms + 900);
  if (!ended) return;
  const m = v.me, w = v.result.winner, id = v.game.id;
  prize = record(`${v.code}/${session.solo ? session.born : v.epoch}/${v.seq}`, id, m, v.result, { solo: !!session.solo, low: !!META[id].best?.[2] });
  if (old && v.result.co) setTimeout(() => { if (view?.phase !== 'result' || view.seq !== v.seq) return; play(v.result.good ? 'win' : 'good'); if (v.result.good) { party(); buzz([30, 50, 120]); } }, ms - 900);
  else if (old) setTimeout(() => { if (view?.phase !== 'result' || view.seq !== v.seq) return; play(w === m ? 'win' : w < 0 ? 'good' : 'lose'); if (w === m) { party(); buzz([30, 50, 30, 50, 120]); } }, ms - 900);
}

function render() {
  if (!session) return;
  if (!view) renderConnecting();
  else if (!view.players[1]) renderInvite();
  else if (view.phase === 'lobby') renderLobby();
  else if (view.phase === 'cup') renderCup();
  else renderGame();
  if (session) { renderOffer(); renderSheets(); chat.refresh(!!view?.players[1]); }
}

// Oben steht, wer schon da ist, unten fehlt noch jemand.
const lines = (t) => t.split('|');
const halves = (meP, top, body, acts) => h('section.screen.wait2', h('div.topline', h('button.round', { 'aria-label': 'Abbrechen', svg: I.close, onclick: leave }), gear()), h('div.half.here', { class: pc(meP) }, top), h('div.half.miss', { class: pc(1 - meP) }, body), h('div.dock.acts2', acts));
const codeLine = () => h('div.code', { 'aria-label': `Raum-Code ${[...session.code].join(' ')}` }, line(session.code, 0.27, 1.05));
function renderConnecting() {
  const s = setScreen('connecting', () => { const title = h('h2'), text = h('p.hint'); return { title, text, el: halves(1, line(me.name, 0.2), [title, codeLine(), text], [h('button.btn.main', { onclick: () => session.reconnect() }, 'Neu verbinden'), h('button.btn', { onclick: leave }, 'Abbrechen')]) }; });
  const late = link?.ago > 9000;
  s.title.textContent = link?.self === 'offline' ? 'Keine Verbindung' : late ? 'Raum noch nicht gefunden' : 'Wir suchen den Raum';
  s.title.classList.toggle('dots', !late);
  s.text.textContent = link?.self === 'offline' ? 'Prüfe WLAN oder mobile Daten. Wir versuchen es weiter.'
    : late ? 'Stimmt der Code? Die andere Person muss die Seite offen haben. Wir suchen weiter.' : 'Einen Moment noch.';
}
function renderInvite() {
  const s = setScreen('invite', () => { const text = h('p.hint'); return { text, el: halves(0, line(me.name, 0.2), [h('h2', 'Wer traut sich?'), codeLine(), text], [h('button.btn.main.wide', { onclick: share }, h('span', { svg: I.share }), 'Link teilen'), h('button.btn', { onclick: copy }, 'Link kopieren'), h('button.btn', { onclick: leave }, 'Abbrechen')]) }; });
  s.text.textContent = link?.self === 'offline' ? 'Gerade keine Verbindung zum Internet. Wir versuchen es weiter.'
    : link?.self === 'connecting' ? 'Raum wird geöffnet …' : 'Teile den Link und komm dann hierher zurück. Sobald ihr beide da seid, geht es los.';
}

const ago = () => (!link.min ? '' : link.min < 60 ? `, seit ${link.min} Min.` : link.min < 1440 ? `, seit ${Math.floor(link.min / 60)} Std.` : ', schon länger');
function linkText() {
  if (!link) return '';
  if (link.self !== 'online') return 'Du bist offline. Wir verbinden dich neu …';
  return { shaky: 'Verbindung wackelt …', away: `${other()} ist kurz weg`, offline: `${other()} ist gerade offline${ago()}`, left: `${other()} ist gerade nicht im Raum${ago()}`, none: `Warte auf ${other()} …`, online: '' }[link.peer];
}

// ---------- Spieleabend: der Plan zwischen den Spielen ----------
function renderCup() {
  closeGame(); picked = null; if (screen?.name !== 'cup') played('cup'); const c = view.cup, was = screen?.name, s = setScreen('cup', () => ({ n: c.log.length, el: h('section.screen.evening.tone', { style: tone('cup') }) }));
  const key = JSON.stringify([view.seq, c, view.players]), act = (x) => session.act({ t: 'cup', seq: view.seq, i: c.i, ...x }); loadView(c.ids[c.i] || 'cup').catch(() => {});
  if (s.key !== key) {
    const first = !s.key, top = s.el.querySelector('.strips')?.scrollTop; s.key = key;
    fill(s.el, h('div.topline', h('button.round', { 'aria-label': 'Spieleabend beenden', svg: I.close, onclick: askLeave })), s.net = h('div.netline'),
      plan(c, view.me, view.players.map((p) => p.name), first && was === 'game', { ready: () => { play('good'); act({}); }, swap: () => { if (!there()) return; play('flip'); act({ swap: true }); }, leave: () => session.act({ t: 'lobby', seq: view.seq }) }));
    const list = s.el.querySelector('.strips'), now = list.querySelector('.nextup'); if (now) list.scrollTop = Math.max(0, now.offsetTop - list.offsetTop - 44); else if (top) list.scrollTop = top;
    if (first && was === 'game') { if (c.over) { const w = c.w[view.me] > c.w[1 - view.me]; play(w ? 'win' : 'lose'); if (w) { party(); buzz([30, 50, 30, 50, 120]); } } else play('flip'); }
    else if (first) { const el = h('div.intro', { 'aria-hidden': 'true' }, nameOf('div', 'cup', 0.2, 1.25)); s.el.append(el); setTimeout(() => el.remove(), 850); }
  }
  s.net.textContent = linkText();
}

// ---------- Lobby: die Plakatwand ----------
const recent = () => (store.get('recent') || []).filter((id) => LIST.includes(id));
let lobbyTop = 0;
function strength() { // Spielstärke von Robo
  const T = ['leicht', 'mittel', 'schwer'], b = h('button.pill', { 'aria-label': 'Spielstärke von Robo', onclick: () => { session.level = (session.level + 1) % 3; store.set('robo', session.level); b.textContent = T[session.level]; play('tap'); } }, T[session.level]);
  return b;
}
const played = (id) => store.set('gespielt', { ...store.get('gespielt'), [id]: 1 }); // „Neu“ steht nur, bis man es einmal gespielt hat
// Ein Spiel ist ein Plakat: gleiche Größe, eigener Rand, Name oben, Bild unten. wide = ganze Breite.
function card(id, wide, sub) {
  const tally = h('span.tally'), isNew = META[id].neu && !view.tally[id] && !store.get('gespielt')?.[id],
    el = h('button.gcard.tone', { class: wide ? 'w' : '', style: tone(id), onclick: () => detail(id, el) }, nameOf('h3', id, wide ? 0.2 : TITLE[id]?.length > 2 ? 0.13 : 0.17, 1.25), sub && h('p', sub), h('span.ico', { svg: ART[id] }), tally, isNew && h('span.neu', 'Neu'));
  return { el, tally };
}
const WIDE = ['who', 'bomb', 'cards']; // dürfen bei ungerader Anzahl über die ganze Breite gehen
const again = (id) => { const el = h('button', { onclick: () => detail(id, el) }, h('span.pic.tone', { style: tone(id) }, h('span.ico', { svg: ART[id] })), h('b', META[id].name)); return el; };
const heading = (name, n) => h('h2.cat', h('span', name), n && h('small', n));
// Alle Spielansichten nach und nach im Hintergrund holen, damit jedes Spiel sofort aufgeht.
let loading = false;
const calmly = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 120));
function preload() { if (loading) return; loading = true; const todo = [...LIST], next = () => { const id = todo.shift(); if (id) loadView(id).catch(() => { loading = false; }).then(() => calmly(next)); }; setTimeout(() => calmly(next), 600); }
function renderLobby() {
  closeGame();
  if (picked) { hub(picked); return; }
  const s = setScreen('lobby', () => {
    const head = h('div.versus'), state = h('div.linkline'), tallies = {}, tabs = {}, parts = {};
    const evening = card('cup', true, '3, 5 oder 7 Spiele, ein Sieger'), last = recent().slice(0, 3); tallies.cup = evening.tally;
    const any = () => { const l = LIST.filter((id) => !recent().includes(id)); detail(l[Math.floor(Math.random() * l.length)]); };
    const bar = h('div.tabs', Object.entries(CATS).map(([c, name]) => tabs[c] = h('button', { onclick: () => { play('tap'); wall.scrollTo({ top: spot(c), behavior: calm.matches ? 'auto' : 'smooth' }); } }, name)));
    const wall = h('div.wall.scroll', head, h('div.stuck', bar, state), h('section', evening.el, h('button.lucky', { onclick: any }, session.solo ? 'Such eins für mich aus' : 'Such eins für uns aus', h('span', { svg: I.dice }))),
      last.length > 1 && h('section.recent', heading('Zuletzt gespielt'), last.map(again)),
      Object.entries(CATS).map(([c, name]) => {
        const ids = LIST.filter((id) => META[id].cat === c), odd = ids.length % 2; if (odd) ids.sort((a, b) => WIDE.includes(b) - WIDE.includes(a));
        return parts[c] = h('section', heading(name, `${ids.length} ${c === 'zusammen' ? 'Ideen' : 'Spiele'}`), ids.map((id, i) => { const k = card(id, odd && !i); tallies[id] = k.tally; return k.el; }));
      }));
    const edge = () => head.offsetHeight + parseFloat(getComputedStyle(head).top) + bar.parentNode.offsetHeight + 14, spot = (c) => parts[c].offsetTop - edge(); // steht dann direkt unter der Leiste
    const mark = () => { const y = wall.scrollTop + edge() + 60; let now = null; for (const c of Object.keys(CATS)) if (!now || parts[c].offsetTop <= y) now = c; for (const c of Object.keys(CATS)) tabs[c].classList.toggle('on', c === now); };
    let busy = false;
    wall.addEventListener('scroll', () => { if (busy) return; busy = true; requestAnimationFrame(() => { busy = false; lobbyTop = wall.scrollTop; mark(); }); }, { passive: true });
    requestAnimationFrame(() => { wall.scrollTop = lobbyTop; mark(); });
    return { head, state, tallies, el: h('section.screen.lobby', h('div.topline', h('button.round', { 'aria-label': 'Raum verlassen', svg: I.close, onclick: askLeave }), h('div.pair', gear())), wall, h('div.offer')) };
  });
  const m = view.me, o = 1 - m, ok = session.solo || (link?.peer === 'online' && link.self === 'online');
  preload();
  const key = JSON.stringify([view.players, view.score, ok]);
  if (s.key !== key) {
    s.key = key; const big = (p) => h('div', { class: `${pc(p)}${p === o && !ok ? ' off' : ''}`, style: { '--sh': share2(view.score[p], view.score[1 - p]) } }, h('div.who', view.players[p].name), ((n) => h('div.score', { style: { '--dn': [1, 1, 0.86, 0.72, 0.6][n] || 0.5, '--st': n > 1 ? `${n > 2 ? 62 : 76}%` : `${70 + Number(share2(view.score[p], view.score[1 - p])) * 0.9}%` } }, view.score[p]))(String(view.score[p]).length));
    fill(s.head, big(m), big(o), session.solo && strength());
  }
  const text = linkText(); if (s.text !== text) { s.text = text; fill(s.state, text, text && link?.self === 'online' && ['offline', 'left', 'none'].includes(link?.peer) && h('button.btn', { onclick: share }, 'Link schicken')); }
  for (const id of ['cup', ...LIST]) { const t = view.tally[id], k = t && t[0] + t[1] ? `${t[m]}:${t[o]}` : ''; if (s.tallies[id].dataset.k !== k) { s.tallies[id].dataset.k = k; fill(s.tallies[id], k && [h('i', { class: pc(m) }, t[m]), h('i', { class: pc(o) }, t[o])]); } }
}

// ---------- Eigene Seite jedes Spiels ----------
const chosen = (id) => cleanOptions(META[id].options, (view.proposal?.g === id && view.proposal.by !== view.me && view.proposal.o) || store.get('opt:' + id) || {}); // bei einem Vorschlag gilt erst mal, was der andere eingestellt hat
const there = () => !gone() || void toast(linkText() || 'Keine Verbindung');
let dropped = false; // selbst abgelehnt oder zurückgezogen, dann keine Meldung
function drop() { const { g, by } = view.proposal; dropped = true; play('tap'); session.act({ t: 'decline', g, by }); }
// Ansicht schon holen, bevor es losgeht, bei der Wortbombe auch das große Wörterbuch
const ahead = (id) => { loadView(id).catch(() => {}); if (id === 'bomb') import('./games/bomb/words.js').then((m) => m.load()).catch(() => {}); };
function hub(id) {
  ahead(id);
  const mt = META[id], best = gameStats(id).best, t = view.tally[id] || [0, 0], m = view.me, o = 1 - m, opt = chosen(id);
  const hintOf = {}, rowOf = {}, only = () => { for (const [k, d] of Object.entries(mt.options)) if (d.when && rowOf[k]) rowOf[k].hidden = !d.when(opt); }, pick = (k, v) => { opt[k] = v; store.set('opt:' + id, opt); only(); };
  const go = () => {
    if (m === 0 && !there()) return; // ein Vorschlag des Gasts darf warten
    play('good'); if (m === 1) picked = null; // zurück zur Wand, dort klebt der Vorschlag
    session.act({ t: 'propose', g: id, o: opt }); render();
  };
  const won = (p, name) => h('div', { class: pc(p), style: { '--sh': share2(t[p], t[1 - p]) } }, h('small', name), h('b', t[p]));
  setScreen('hub:' + id, () => ({ el: h('section.hub.tone', { class: 'g-' + id, style: tone(id) },
    h('div.topline', h('button.round', { 'aria-label': 'Zurück zur Lobby', svg: I.back, onclick: () => { picked = null; play('tap'); render(); } }), gear()),
    h('div.hubscroll.scroll',
      h('header.poster', nameOf('h1', id, 0.2, 1.25), h('div.art', { 'aria-hidden': 'true', svg: ART[id] })),
      h('div.hubbody.tone.paper-tone',
        h('p.tagline', mt.tagline),
        t[0] + t[1] > 0 && h('div.record', won(m, 'Du'), won(o, other())),
        mt.best && best !== null && h('p.bestline', `${mt.best[0]}: `, h('b', `${best}${mt.best[1] === '%' ? ' %' : mt.best[1] ? ' ' + mt.best[1] : ''}`)),
        Object.entries(mt.options).sort((a, b) => !!b[1].info - !!a[1].info).map(([k, d]) => { const row = h('div.seg', { role: 'group', 'aria-label': d.label }, d.values.map(([v, text]) => h('button', { class: opt[k] === v ? 'on' : '', 'aria-pressed': String(opt[k] === v), onclick: (e) => { pick(k, v); play('tap'); if (d.info) hintOf[k].textContent = d.info[v]; [...row.children].forEach((x) => { x.classList.toggle('on', x === e.currentTarget); x.setAttribute('aria-pressed', String(x === e.currentTarget)); }); } }, text))); return rowOf[k] = h('div.optrow', h('label', d.label), row, d.info && (hintOf[k] = h('p.optinfo', d.info[opt[k]]))); }),
        h('h2', 'So geht’s'), h('ol.how', mt.rules.map((x) => h('li', h('span', x)))))),
    h('div.offer'), h('div.dock', h('button.btn.main.go', { onclick: go }, go2(session.solo ? (mt.co ? 'Ausprobieren' : 'Spielen') : m === 0 ? 'Starten' : 'Vorschlagen')))) }));
  only();
}
const mini = (id) => h('div.mposter.tone', { style: tone(id) }, nameOf('h3', id, 0.19, 1.2), h('span.ico', { svg: ART[id] }));

// Was der Gast vorschlägt, steht unten als Meldung: beim Ersteller zum Starten, beim Gast zum Zurückziehen. Beide können weiter stöbern.
function renderOffer() {
  const box = document.querySelector('.offer'); if (!box) return;
  const pr = !session.solo && view?.phase === 'lobby' && view.proposal?.by === 1 && view.proposal, mine = view.me === 1, here = picked === pr?.g, key = pr ? JSON.stringify([pr.g, pr.o, other(), here, gone()]) : '';
  if (box.dataset.k === key) return;
  box.dataset.k = key; if (!key) { box.replaceChildren(); return; }
  const { g, o } = pr, mt = META[g], who = h('small', mine ? 'Dein Vorschlag' : `${other()} schlägt ${here ? 'das ' : ''}vor`), no = h('button.round', { 'aria-label': mine ? 'Vorschlag zurückziehen' : 'Vorschlag ablehnen', svg: I.close, onclick: drop }); loadView(g).catch(() => {});
  const see = h('button.what', { 'aria-label': `${mt.name} ansehen`, disabled: here, onclick: () => detail(g, see) }, !here && h('span.pic.tone', { style: tone(g) }, h('span.ico', { svg: ART[g] })), h('span', who, !here && [h('b', mt.name), h('em', mine ? (gone() ? `Wartet, bis ${other()} wieder da ist` : `${other()} entscheidet`) : tagText(g, o))]));
  fill(box, h('div.ticket.tone.paper-tone', { class: `${pc(1)}${here ? ' slim' : ''}`, role: 'status' }, see, !mine && !here && (picked ? h('button.btn', { onclick: () => detail(g, see) }, 'Ansehen') : h('button.btn.main', { onclick: () => { if (!there()) return; play('good'); session.act({ t: 'propose', g, o }); } }, 'Starten')), no));
}

let picked = null, asking = false;
// Das angetippte Plakat wächst zur ganzen Seite, wo der Browser das kann.
function detail(id, from) {
  play('tap'); picked = id;
  const art = from?.querySelector('.ico');
  if (!art || calm.matches || !document.startViewTransition) { render(); return; }
  art.style.viewTransitionName = 'plakat';
  document.startViewTransition(() => { render(); const a = document.querySelector('.poster .art'); if (a) { a.style.viewTransitionName = 'plakat'; setTimeout(() => { a.style.viewTransitionName = ''; }, 400); } });
}
const tagText = (id, o) => optionText(META[id].options, o).join(' · ');
function askLeave() { asking = true; render(); }

function renderSheets() {
  if (tuning) { settings(); return; }
  const close = () => { asking = false; render(); };
  if (!view || !view.players[1]) { sheet(null); return; }
  const o = other(), lost = gone(), missing = lost && h('p.hint.lost', linkText());

  if (asking) {
    const g = view.phase !== 'lobby', alone = session.solo, out = alone ? 'Üben beenden' : 'Raum verlassen';
    const co = g && view.game && META[view.game.id].co, cup = view.cup && !view.cup.over;
    sheet('leave' + g, () => [h('h2', co ? 'Aufhören?' : cup ? 'Spieleabend beenden?' : g && view.game ? 'Spiel beenden?' : `${out}?`),
      h('p.hint', cup ? `Dann gibt es heute keinen Sieger, und ${alone ? 'du landest' : 'ihr landet'} wieder in der Lobby.` : co ? (alone ? 'Du landest wieder in der Lobby.' : 'Ihr landet beide in der Lobby.') : g ? (alone ? 'Diese Runde zählt dann nicht.' : 'Ihr landet beide in der Lobby. Diese Runde zählt dann nicht.') : alone ? 'Der Punktestand gegen Robo wird nicht gespeichert.' : 'Euer Punktestand bleibt gespeichert. Ihr könnt später weiterspielen.'),
      h('button.btn.main', { onclick: close }, co ? 'Weitermachen' : 'Weiterspielen'),
      g && h('button.btn', { onclick: () => { asking = false; session.act({ t: 'lobby', seq: view.seq }); render(); } }, 'Zur Lobby'),
      g && h('button.btn', { onclick: () => { asking = false; tuning = true; render(); } }, 'Einstellungen'),
      h('button.btn.quiet', { onclick: () => { asking = false; leave(); } }, out)], { dismiss: close });
    return;
  }
  if (view.phase === 'result') {
    if (Date.now() < resultAt) { sheet(null); return; }
    const w = view.result.winner, m = view.me, cup = view.cup, sum = cup ? cup.w : view.score, add = cup ? worth(cup, cup.i) : 1, again = (t) => { const text = cup ? 'Weiter' : t; return [h('button.btn.main.pulse', { disabled: view.again[m], onclick: () => session.act({ t: 'again', seq: view.seq }) }, view.again[m] ? `Warte auf ${o} …` : view.again[1 - m] && !cup ? `${text} annehmen` : text),
      view.again[1 - m] && !view.again[m] && h('p.hint', cup ? `${o} ist schon weiter.` : `${o} ist dabei!`), missing, cup ? h('button.btn.quiet', { onclick: askLeave }, 'Spieleabend beenden') : h('button.btn', { onclick: () => session.act({ t: 'lobby', seq: view.seq }) }, 'Zur Lobby')]; };
    if (view.result.co) { // gemeinsam geschafft: kein Sieger, kein Punktestand
      const r = view.result, pic = game?.inst.picture;
      sheet('result' + view.seq + view.again + lost, () => [poster('h2', r.title, r.head || [r.title], 0.19, 1.2), r.text && h('p.lead', r.text), pic && h('div.keepsake', pic(), h('button.btn.main', { onclick: () => savePicture(pic(), META[view.game.id].name) }, 'Bild sichern')),
        r.rows && h('table.rows', r.rows.map((x) => h('tr', h('th', x[0]), h('td', /^@[01]$/.test(x[1]) ? view.players[x[1][1]].name : x[1])))), prize?.record && h('p.new', `Neuer Rekord: ${prize.record} ${META[view.game.id].best[1]}`),
        again('Nochmal')], { soft: true, cls: 'co', style: tone(view.game.id) });
      return;
    }
    sheet('result' + view.seq + view.again + lost, () => {
      const id = view.game.id, mt = META[id], pz = prize, counted = shownWin === view.seq, was = (p) => sum[p] - (p === w && !counted ? add : 0); shownWin = view.seq;
      const box = h('div.final'), side = (p) => { const num = h('div.num', was(p)), el = h('div', { class: pc(p), style: { '--sh': share2(was(p), was(1 - p)) } }, h('div.who', view.players[p].name), num); if (!counted && w >= 0) setTimeout(() => { el.style.setProperty('--sh', share2(sum[p], sum[1 - p])); if (p !== w) return; num.textContent = sum[p]; bump(num, 1.5); if (num.isConnected) hit(num, { p, mine: p === m, lv: 2, text: `+${add}` }); }, 560); return el; };
      fill(box, side(m), side(1 - m));
      const head = w < 0 ? poster('h2', 'Unentschieden!', ['Unent-', 'schieden!'], 0.16) : w === m ? poster('h2', 'Du gewinnst!', ['Du', 'gewinnst!'], 0.19, 1.2) : poster('h2', `${o} gewinnt!`, [o, 'gewinnt!'], 0.19, 1.2);
      return [head, h('p.hint', view.result.text), box, view.result.bet && w >= 0 && h('p.new', betLine(view.result.bet, w !== m, o)),
        view.result.rows && h('table.rows', view.result.rows.map((x) => h('tr', h('td', x[1 + m]), h('th', x[0]), h('td', x[2 - m])))),
        pz?.record && h('p.new', `Neuer Rekord: ${pz.record} ${mt.best[1]}`), pz?.streak > 1 && h('p.new', `${pz.streak} Siege in Folge!`),
        again('Revanche')];
    }, { soft: true, cls: w < 0 ? 'even paper-tone' : `won ${pc(w)}` });
    return;
  }
  const se = view.phase === 'game' && view.game.v.series;
  if (se?.show) {
    if (Date.now() < resultAt) { sheet(null); return; }
    const m = view.me, w = se.show.winner, side = (p) => h('div', { class: pc(p), style: { '--sh': share2(se.w[p], se.w[1 - p]) } }, h('div.who', view.players[p].name), h('div.num', se.w[p]));
    sheet(`set${view.seq}/${se.n}/${se.ok}/${lost}`, () => [((t) => poster('h2', t, [t], 0.16, 1.1))(w < 0 ? 'Satz für niemanden' : w === m ? 'Satz für dich!' : `Satz für ${o}!`), h('p.hint', se.show.text), h('div.final', side(m), side(1 - m)),
      h('button.btn.main', { disabled: se.ok[m], onclick: () => session.act({ t: 'game', seq: view.seq, a: { t: '_next' } }) }, se.ok[m] ? `Warte auf ${o} …` : 'Nächster Satz'), missing], { soft: true, cls: w < 0 ? 'even paper-tone' : `won ${pc(w)}` });
    return;
  }
  const pr = view.phase === 'lobby' && !session.solo && view.proposal;
  if (pr && pr.by === 0 && !lost) { // der Ersteller startet, kurzer Vorlauf
    const { g, left } = pr, mt = META[g], mine = view.me === 0, tag = tagText(g, pr.o); ahead(g);
    if (!mine) picked = null;
    const say = (t) => session.act({ t, g });
    sheet(`start${g}${!!left}${view.paused}`, () => [mini(g), h('h2', mine ? `${mt.name} startet` : `${o} startet ${mt.name}`), tag && h('p.pill.mid', tag),
      left ? h('div.runup', { 'aria-hidden': 'true' }, h('i', { style: { '--t': `${left}ms` } })) : h('p.hint.dots', mine ? `${o} liest noch die Regeln` : `${o} wartet auf dich`),
      mine ? !!left && h('p.hint', `${o} sieht gerade die Regeln. Gleich geht es von selbst los.`) : h('ul', mt.rules.map((r) => h('li', h('span', r)))),
      mine ? h('button.btn.quiet', { onclick: drop }, 'Abbrechen') : h('div.stay', h('button.btn.main', { onclick: () => { play('good'); say('accept'); } }, 'Los geht’s'),
        h('div.twob', !!left && h('button.btn', { onclick: () => { play('tap'); say('hold'); } }, 'Erst lesen'), h('button.btn', { onclick: drop }, 'Lieber nicht')))], { cls: mine ? '' : 'paper-tone read' });
    return;
  }
  sheet(null);
}

// ---------- Spielrahmen ----------
function closeGame() { if (game) { clearTimeout(game.timer); game.inst.destroy?.(); game = null; } }
function renderGame() {
  picked = null;
  const key = `${view.seq}/${view.game.v.series?.n ?? 0}`; // neuer Satz = frisches Brett
  if (!game || game.key !== key || screen?.name !== 'game') {
    closeGame(); screen = null; if (view.phase === 'game') { played(view.game.id); store.set('recent', [view.game.id, ...recent().filter((id) => id !== view.game.id)].slice(0, 6)); }
    const m = view.me, chips = [m, 1 - m].map((p) => ({ p, num: h('b'), name: h('span'), sets: h('em') }));
    const net = h('div.netline'), status = h('p.status', { 'aria-live': 'polite' }), stage = h('div.stage');
    chips.forEach((c) => { c.el = h('div.chip', { class: pc(c.p) }, c.name, c.sets, c.num); });
    setScreen('game', () => ({ el: h('section.screen.game.tone', { class: 'g-' + view.game.id, style: tone(view.game.id) }, h('div.bar', h('button.round', { 'aria-label': 'Spiel beenden', svg: I.close, onclick: askLeave }), chips[0].el, chips[1].el), net, status, stage) }));
    const api = {
      me: m, names: view.players.map((p) => p.name), code: view.code, seq: view.seq,
      act: (a) => session?.act({ t: 'game', seq: api.seq, a }),
      fx: (d) => session?.fx({ g: api.seq, d }),
      left: () => (!game?.until ? 0 : view.paused || game.held || view.phase !== 'game' ? game.frozen : Math.max(0, game.until - Date.now())),
      paused: () => !!view?.paused || !!game?.held, over: () => view?.phase === 'result', toast, buzz, burst, pop, shake, bump, step, lastLeft: 0,
      play: (n) => { if (n === 'bad') snap(); play(n); },
      hit: (t, x = {}) => hit(t, { p: m, ...x }),
    };
    const id = view.game.id, mount = viewOf(id), now = game = { key, seq: view.seq, chips, net, status, api, src: null };
    if (!mount) { // Ansicht noch unterwegs: Rahmen zeigen, sobald sie da ist neu aufbauen
      const get = (n) => loadView(id).then(() => { if (game === now) { game.key = null; render(); } }, () => { if (game === now) setTimeout(get, Math.min(5000, 700 * n), n + 1); });
      game.inst = { update: () => 'Einen Moment …' }; get(1);
    } else game.inst = mount(stage, api);
    if (mount && !view.game.v.series?.show && view.phase === 'game') { const se = view.game.v.series, el = h('div.intro', { 'aria-hidden': 'true' }, se?.n ? poster('div', '', [`Satz ${se.n + 1}`], 0.2) : nameOf('div', view.game.id, 0.2, 1.25)); screen.el.append(el); setTimeout(() => el.remove(), 850); }
  }
  const g = view.game, v = g.v;
  if (game.src !== view) {
    const prev = game.src?.game?.v;
    game.api.lastLeft = game.api.left(); // Restzeit im Moment des Zugs
    game.src = view; game.until = g.left ? Date.now() + g.left : 0; game.frozen = g.left;
    game.text = game.inst.update(v, prev, g.left); wakeStages();
    game.was = prev ? prev.turn : null; game.fresh = !!prev;
    head();
  }
  hold();
}

// Ist die andere Person weg, bleibt das Spiel sichtbar stehen und wartet. Unten steht, was los ist.
function hold() {
  const on = gone() && view.phase === 'game', self = link?.self !== 'online', stage = screen.el.querySelector('.stage'), key = on ? linkText() : '';
  if (on !== !!game.held) { if (on) game.frozen = game.api.left(); else if (game.until && !view.paused) game.until = Date.now() + game.frozen; game.held = on; }
  game.net.textContent = on ? '' : linkText(); stage.inert = on; screen.el.classList.toggle('held', on);
  if (game.why === key) return; game.why = key; game.card?.remove(); game.card = null; if (!on) return;
  game.card = h('div.holdon', { role: 'status' }, h('b', self ? 'Du bist gerade offline' : key), h('p', self ? 'Wir verbinden dich neu. Das Spiel wartet so lange.' : 'Das Spiel wartet hier und geht von selbst weiter.'),
    h('div', self ? h('button.btn', { onclick: () => { session.reconnect(); toast('Verbinde neu …'); } }, 'Jetzt neu verbinden') : h('button.btn', { onclick: share }, 'Link schicken'), h('button.btn', { onclick: askLeave }, 'Beenden')));
  screen.el.append(game.card);
}

// Hinweiszeile: füllt immer die ganze Breite.
function say1(text) { if (game.said === text) return; game.said = text; fill(game.status, text && line(text, 0.105, 1)); }
// Namen, Punkte und Hinweiszeile. Läuft noch eine Bewegung, bleibt das Ergebnis so lange verborgen.
function head() {
  clearTimeout(game.timer);
  const ms = game.inst.wait?.() || 0, now = game;
  if (ms > 30) { say1(''); game.chips.forEach((c) => c.el.classList.remove('on')); game.timer = setTimeout(() => { if (game === now) head(); }, ms); return; }
  const v = view.game.v, set = v.series, t = view.phase === 'result' || set?.show ? null : v.turn, isTurn = t === 0 || t === 1, me = view.me;
  game.chips.forEach((c) => {
    c.name.textContent = c.p === me ? 'Du' : view.players[c.p].name; score(c, v.points ? v.points[c.p] : null, set?.w[c.p]);
    const need = set?.need > 1 ? set.need : 0;
    fill(c.sets, !need ? '' : need <= 5 ? Array.from({ length: need }, (_, i) => h('i', { class: i < set.w[c.p] ? 'on' : '' })) : `${set.w[c.p]}`);
    c.el.classList.toggle('on', t === c.p); c.el.classList.toggle('long', v.points?.[c.p] > 99);
  });
  const box = document.querySelector('.game'); if (view.phase === 'result' && box?.dataset.verdict) box.dataset.verdict = (view.result.co ? view.result.good : view.result.winner !== 1 - me) ? 'good' : 'bad'; // Farbe der großen Zeile: jetzt zählt das Ergebnis, nicht die letzte Frage
  say1(view.phase === 'result' ? (view.result.co ? view.result.title : view.result.winner < 0 ? 'Unentschieden' : view.result.winner === me ? 'Gewonnen!' : `${other()} gewinnt`)
    : set?.show ? (set.show.winner === me ? 'Satz für dich!' : set.show.winner < 0 ? 'Kein Punkt' : `Satz für ${other()}`) : game.text ?? (isTurn ? (t === me ? 'Du bist dran' : `${other()} ist dran`) : ''));
  if (isTurn && t === me && game.fresh && game.was !== t) { play('turn'); buzz(20); }
  game.was = t;
}

// Punktestand oben: Neue Punkte zählen hoch, das Kästchen hüpft und ein "+3" steigt auf.
function score(c, now, won) {
  const old = c.old, set = c.won; c.old = now; c.won = won;
  if (now === null) c.num.textContent = ''; else if (old === undefined || old === null) c.num.textContent = now;
  else if (now !== old) { roll(c.num, old, now); bump(c.num, 1.5); if (now > old && !META[view.game.id].calm) { pop(c.el, `+${now - old}`, { p: c.p }); if (c.p === view.me) burst(c.num, { colors: ['#ffc81e', '#fff3dc'], lv: 1 }); } }
  if (set !== undefined && won > set) { bump(c.el, 1.12); hit(c.el, { p: c.p, mine: c.p === view.me, lv: 3 }); }
}

// ---------- Reaktionen und Chat ----------
const chat = createChat($('chat'), {
  me: () => view.me, name: other, on: () => chatOn, log: () => session?.chat.log || [], synced: () => session?.chat.synced, there: () => session?.solo || ['online', 'shaky'].includes(link?.peer),
  place: () => (view?.phase === 'game' || view?.phase === 'cup' ? 'game' : view?.phase === 'result' ? 'end' : 'lobby'),
  playing: () => view?.phase === 'game',
  send: (t) => session.say(t), typing: () => session.fx({ ty: 1 }), fly: react, off: () => session.fx({ off: 1 }),
});

function onFx(d) {
  if (!d || !view) return;
  if (d.ty) { if (chatOn) chat.typing(); return; }
  if (d.off) { toast(`${other()} hat den Chat ausgeschaltet.`); return; }
  if (game && d.g === game.seq) { game.inst.fx?.(d.d); wakeStages(300); }
}
function react(e, p) {
  const el = h('div.fly', { class: pc(p), style: { left: p === view.me ? `${12 + Math.random() * 18}%` : `${56 + Math.random() * 18}%` } }, e, p !== view.me && h('small', view.players[p].name));
  $('float').append(el); setTimeout(() => el.remove(), 2400);
  if (p !== view.me) { play('tap'); buzz(20); }
}
// ---------- Los ----------
function boot() {
  if (!crypto.subtle) { fill(app, h('section.screen', h('div.waiting', h('h2', 'Sichere Verbindung nötig'), h('p.hint', 'Bitte öffne die Seite mit https://')))); return; }
  const code = cleanCode(location.hash.slice(1));
  if (code.length === CODE_LENGTH && me.name && store.get('last')?.code === code) enter(code); // Neuladen: direkt zurück
  else if (code.length === CODE_LENGTH) lobbyDoor(code);
  else title();
}
addEventListener('hashchange', () => { const c = cleanCode(location.hash.slice(1)); if (c.length === CODE_LENGTH && c !== session?.code) location.reload(); });
boot(); window.__up = true;
watchUpdates(() => screen?.name === 'title');
