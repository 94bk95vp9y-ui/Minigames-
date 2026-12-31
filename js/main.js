// Oberfläche außerhalb der Spiele: Start, Warteraum, Lobby, Ergebnis, Verbindungsanzeige.
import { h, fill, pc } from './ui/dom.js';
import { I, DUO } from './ui/icons.js';
import { play, buzz, sound, setSound } from './ui/sound.js';
import { store } from './room/store.js';
import { HostSession, GuestSession } from './room/session.js';
import { SoloSession } from './room/solo.js';
import { LIST, META, CATS } from './games/index.js';
import { optionText, cleanOptions } from './games/util.js';
import { gameStats, record } from './room/profile.js';
import { burst, party, pop, shake, bump, step, snap, hit, roll } from './ui/juice.js';
import { newCode, cleanCode, CODE_LENGTH } from './config.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), layer = $('layer');

const me = { id: store.get('id') || crypto.randomUUID(), name: store.get('name') || '' };
store.set('id', me.id);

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
  const open = layer.firstChild, veil = h('div.veil', { class: `${soft ? 'soft' : ''}${open ? ' still' : ''}`, onclick: (e) => { if (e.target === veil && dismiss) dismiss(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true' }, build()));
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
    row('Chat', 'Kurze Nachrichten, werden nicht gespeichert', chatOn, (on) => { chatOn = on; store.set('chat', on); if (!on) document.querySelectorAll('.say').forEach((e) => e.remove()); }),
    h('button.btn.main', { onclick: close }, 'Fertig')], { dismiss: close });
}
// Plätze der Spielsteine: links %, oben %, Drehung. Obere Hälfte koralle, untere türkis.
const SPOTS = [[13, 17, -12], [37, 11, 8], [62, 16, -6], [88, 27, 12], [18, 37, 9], [52, 29, -10], [44, 73, 9], [89, 63, -9], [12, 73, 10], [36, 89, -8], [62, 88, 7], [86, 87, -12]];
const shift = Math.floor(Math.random() * LIST.length); // bei jedem Besuch andere Spielsteine
function title() {
  sheet(null);
  const last = store.get('last');
  const tiles = SPOTS.map(([x, y, r], i) => {
    const id = LIST[(i * 7 + shift) % LIST.length];
    const t = h('button.tile', { tabIndex: -1, 'aria-hidden': 'true', style: { left: `${x}%`, top: `${y}%`, '--r': `${r}deg`, '--i': i }, onclick: () => { play('drop'); buzz(10); t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); } }, h('span', { svg: META[id].icon }));
    return t;
  });
  screen = null;
  setScreen('title', () => ({
    el: h('section.title', h('div.splash', h('div.half.a'), h('div.half.b'), tiles, h('div.logo', h('h1', 'Revanche!'), h('p', `${LIST.length} Spiele. Ein Duell.`)), gear()),
      h('div.stack.menu',
        last && h('button.btn.main', { onclick: () => (me.name ? enter(last.code) : lobbyDoor()) }, last.with ? `Weiter gegen ${last.with}` : 'Letzten Raum öffnen'),
        h('button.btn', { class: last ? '' : 'main', onclick: () => { play('tap'); lobbyDoor(); } }, last ? 'Neuer Raum' : 'Zu zweit spielen'),
        h('button.btn', { class: 'line', onclick: solo }, 'Allein gegen Robo'))),
  }));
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
  const joinBox = h('div.joinrow', code, h('button.btn', { class: invite ? 'main' : '', onclick: join }, 'Beitreten'));
  screen = null;
  setScreen('door', () => ({
    el: h('section.screen.door', h('div.topline', h('button.round', { 'aria-label': 'Zurück', svg: I.back, onclick: () => { clearHash(); title(); } }), h('span.brand', 'Revanche!'), gear()),
      h('div.doorbody.scroll', h('div.panel', h('h2', invite ? 'Du wurdest herausgefordert!' : 'Wer spielt?'), name),
        invite ? h('div.panel', joinBox) : [
          h('div.panel', { class: 'p1' }, h('h2', 'Schon eingeladen?'), joinBox),
          h('div.panel', { class: 'p0' }, h('h2', 'Neuer Raum'), h('p', 'Du bekommst einen Link zum Verschicken.'), h('button.btn.main', { onclick: () => { if (named()) enter(newCode(), true); } }, 'Raum erstellen'))])),
  }));
}

// ---------- Üben gegen den Bot ----------
function solo() {
  play('tap'); clearHash(); picked = null; lobbyTop = 0;
  view = null; link = null; screen = null;
  session = new SoloSession(me, { view: onView, link: (l) => { link = l; }, fx: onFx });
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
  clearHash();
  title();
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
    h('button.btn.quiet', { onclick: () => { clearHash(); title(); } }, 'Zur Startseite'))) }));
  sheet(null);
}

async function share() {
  const url = inviteUrl(), text = `Ich fordere dich heraus! Raum-Code: ${session.code}`;
  if (navigator.share) { try { await navigator.share({ title: 'Revanche!', text, url }); } catch (e) { if (e.name !== 'AbortError') copy(); } } else copy();
}
async function copy() {
  const url = inviteUrl();
  try { await navigator.clipboard.writeText(url); toast('Link kopiert'); } catch { toast(`Kopieren ging nicht. Code: ${session.code}`, 5000); }
}

// ---------- Neuer Stand ----------
function onView(v) {
  const old = view;
  view = v;
  if (v.players[1] && !session?.solo) store.set('last', { code: v.code, with: v.players[1 - v.me].name });
  const ended = v.phase === 'result' && old?.phase !== 'result', set = v.game?.v.series?.show && !(old?.seq === v.seq && old.game?.v.series?.show);
  if (ended || set) resultAt = Infinity; // bis feststeht, wie lange die letzte Bewegung noch läuft
  if (v.proposal && v.proposal.by !== v.me && !old?.proposal) { play('turn'); buzz(25); }
  if (old?.proposal?.by === v.me && !v.proposal && v.phase === 'lobby' && !session.cancelled) toast(`${other()} möchte lieber etwas anderes.`);
  if (session) session.cancelled = false;
  render();
  if (!ended && !set) return;
  const ms = old ? Math.max(1900, (game?.inst.wait?.() || 0) + 900) : 0;
  resultAt = Date.now() + ms;
  setTimeout(render, ms + 20);
  if (!ended) return;
  const m = v.me, w = v.result.winner, id = v.game.id;
  prize = record(`${v.code}/${session.solo ? session.born : v.epoch}/${v.seq}`, id, m, v.result, { solo: !!session.solo, low: !!META[id].best?.[2] });
  if (old) setTimeout(() => { if (view?.phase !== 'result' || view.seq !== v.seq) return; play(w === m ? 'win' : w < 0 ? 'good' : 'lose'); if (w === m) { party(); buzz([30, 50, 30, 50, 120]); } }, ms - 900);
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
const look = (id) => { const [a, b, c] = META[id].look; return { '--g1': a, '--g2': b, '--ga': c }; };
let lobbyTop = 0;
function strength() { // Spielstärke von Robo
  const T = ['Robo: leicht', 'Robo: mittel', 'Robo: schwer'], b = h('button.pill', { onclick: () => { session.level = (session.level + 1) % 3; store.set('robo', session.level); b.textContent = T[session.level]; play('tap'); } }, T[session.level]);
  return b;
}

// ---------- Eigene Seite jedes Spiels ----------
const chosen = (id) => cleanOptions(META[id].options, store.get('opt:' + id) || {});
function hub(id) {
  const mt = META[id], best = gameStats(id).best, t = view.tally[id] || [0, 0], m = view.me, o = 1 - m, opt = chosen(id);
  const pick = (k, v) => { opt[k] = v; store.set('opt:' + id, opt); };
  const go = () => {
    if (link?.peer !== 'online' && link?.peer !== 'shaky') { toast(linkText() || 'Keine Verbindung'); return; }
    play('good'); session.act({ t: 'propose', g: id, o: opt });
    if (!session.solo) { sheet('sent', () => [h('span.ico', { svg: mt.icon }), h('h2', `${mt.name}?`), h('p.hint.dots', `Warte auf ${other()}`)]); }
  };
  setScreen('hub:' + id, () => ({ el: h('section.hub', { class: 'g-' + id, style: look(id) },
    h('div.hubscroll.scroll',
      h('header.hero', h('div.topline', h('button.round', { 'aria-label': 'Zurück zur Lobby', svg: I.back, onclick: () => { picked = null; play('tap'); render(); } }), h('span'), gear()),
        h('div.art', { 'aria-hidden': 'true' }, [0, 1, 2, 3, 4].map((i) => h('span', { style: { '--i': i }, svg: mt.icon }))), h('h1', mt.name), h('p', mt.tagline)),
      h('div.hubbody',
        h('div.record', h('div.p' + m, h('small', 'Du'), h('b', t[m])), h('span', t[0] + t[1] ? 'Siege' : 'Noch kein Duell'), h('div.p' + o, h('small', other()), h('b', t[o]))),
        mt.best && best !== null && h('p.bestline', `Dein Rekord (${mt.best[0]}): `, h('b', `${best}${mt.best[1] === '%' ? ' %' : mt.best[1] ? ' ' + mt.best[1] : ''}`)),
        Object.entries(mt.options).map(([k, d]) => { const row = h('div.seg', { role: 'group', 'aria-label': d.label }, d.values.map(([v, text]) => h('button', { class: opt[k] === v ? 'on' : '', 'aria-pressed': String(opt[k] === v), onclick: (e) => { pick(k, v); play('tap'); [...row.children].forEach((x) => { x.classList.toggle('on', x === e.currentTarget); x.setAttribute('aria-pressed', String(x === e.currentTarget)); }); } }, text))); return h('div.optrow', h('label', d.label), row); }),
        h('h2', 'So geht’s'), h('ol.how', mt.rules.map((x) => h('li', h('span', x)))))),
    h('div.hubfoot', h('button.btn.main', { onclick: go }, session.solo ? 'Spielen' : `${other()} herausfordern`))) }));
}
function renderLobby() {
  closeGame();
  if (picked) { hub(picked); return; }
  const s = setScreen('lobby', () => {
    const head = h('div.versus'), line = h('div.linkline'), tallies = {};
    const card = (id) => { const m = META[id]; return h('button.gcard', { style: look(id), onclick: () => detail(id) }, h('span.ico', { svg: m.icon }), h('h3', m.name), tallies[id] = h('span.tally')); };
    const list = h('div.grid.scroll', Object.entries(CATS).map(([c, name]) => [h('h2.cat', name), LIST.filter((id) => META[id].cat === c).map(card)]),
      h('button.gcard.wide', { onclick: () => detail(LIST[Math.floor(Math.random() * LIST.length)]) }, h('span', { svg: I.dice }), session.solo ? 'Such eins für mich aus' : 'Such eins für uns aus'));
    list.addEventListener('scroll', () => { lobbyTop = list.scrollTop; }, { passive: true });
    requestAnimationFrame(() => { list.scrollTop = lobbyTop; });
    return { head, line, tallies, el: h('section.screen.lobby', h('div.topline', h('button.round', { 'aria-label': 'Raum verlassen', svg: I.close, onclick: askLeave }), session.solo ? strength() : h('button.btn.quiet', { onclick: share, style: { width: 'auto' } }, `Raum ${view.code}`), h('div.pair', !session.solo && talkButton(), gear())), head, line, list) };
  });
  const m = view.me, o = 1 - m, ok = link?.peer === 'online' && link.self === 'online';
  const side = (p) => h('div', { class: pc(p) }, h('div.who', view.players[p].name), h('div.score', view.score[p]));
  const key = JSON.stringify([view.players, view.score, ok]);
  if (s.key !== key) { s.key = key; fill(s.head, side(m), duo(ok ? '' : 'apart'), side(o)); if (m === 1) s.head.querySelector('.duo').style.transform = 'scaleX(-1)'; }
  s.line.textContent = linkText() || (session.solo ? 'Tippe auf ein Spiel' : 'Tippt auf ein Spiel');
  for (const id of LIST) { const t = view.tally[id]; s.tallies[id].textContent = t && t[0] + t[1] ? `${t[m]} : ${t[o]}` : ''; }
}

let picked = null, asking = false;
function detail(id) { play('tap'); picked = id; render(); }
const tagText = (id, o) => optionText(META[id].options, o).join(' · ');
function askLeave() { asking = true; render(); }

function renderSheets() {
  if (tuning) { settings(); return; }
  const close = () => { asking = false; render(); };
  if (!view || !view.players[1]) { sheet(null); return; }
  const o = other(), gone = ['offline', 'left', 'none'].includes(link?.peer) || link?.self === 'offline';

  if (asking) {
    const g = view.phase !== 'lobby', alone = session.solo, out = alone ? 'Üben beenden' : 'Raum verlassen';
    sheet('leave' + g, () => [h('h2', g ? 'Spiel beenden?' : `${out}?`),
      h('p.hint', g ? (alone ? 'Diese Runde zählt dann nicht.' : 'Ihr landet beide in der Lobby. Diese Runde zählt dann nicht.') : alone ? 'Der Punktestand gegen Robo wird nicht gespeichert.' : 'Euer Punktestand bleibt gespeichert. Ihr könnt später weiterspielen.'),
      h('button.btn.main', { onclick: close }, 'Weiterspielen'),
      g && h('button.btn', { onclick: () => { asking = false; session.act({ t: 'lobby', seq: view.seq }); render(); } }, 'Zur Lobby'),
      g && h('button.btn', { onclick: () => { asking = false; tuning = true; render(); } }, 'Einstellungen'),
      h('button.btn.quiet', { onclick: () => { asking = false; leave(); } }, out)], { dismiss: close });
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
    const w = view.result.winner, m = view.me;
    sheet('result' + view.seq + view.again, () => {
      const side = (p) => { const num = h('div.num', view.score[p]); if (p === w && !counted) { num.textContent = view.score[p] - 1; setTimeout(() => { num.textContent = view.score[p]; bump(num, 1.7); if (num.isConnected) hit(num, { p, mine: p === m, lv: 2, text: '+1' }); }, 520); } return h('div', { class: pc(p) }, h('div.who', view.players[p].name), num); }, id = view.game.id, mt = META[id], pz = prize, counted = shownWin === view.seq; shownWin = view.seq;
      return [h('h2', w < 0 ? 'Unentschieden!' : w === m ? 'Du gewinnst!' : `${o} gewinnt!`), h('p.hint', view.result.text),
        h('div.final', side(m), h('span.hint', 'Gesamt'), side(1 - m)),
        view.result.rows && h('table.rows', view.result.rows.map((x) => h('tr', h('td', { class: pc(m) }, x[1 + m]), h('th', x[0]), h('td', { class: pc(1 - m) }, x[2 - m])))),
        pz?.record && h('p.new', `Neuer Rekord: ${pz.record} ${mt.best[1]}`), pz?.streak > 1 && h('p.new', `${pz.streak} Siege in Folge!`),
        h('button.btn.main.pulse', { disabled: view.again[m], onclick: () => session.act({ t: 'again', seq: view.seq }) }, view.again[m] ? `Warte auf ${o} …` : view.again[1 - m] ? 'Revanche annehmen' : 'Revanche'),
        view.again[1 - m] && !view.again[m] && h('p.hint', `${o} will eine Revanche!`),
        h('button.btn', { onclick: () => session.act({ t: 'lobby', seq: view.seq }) }, 'Zur Lobby')];
    }, { soft: true });
    return;
  }
  const se = view.phase === 'game' && view.game.v.series;
  if (se?.show) {
    if (Date.now() < resultAt) { sheet(null); return; }
    const m = view.me, w = se.show.winner, side = (p) => h('div', { class: pc(p) }, h('div.who', view.players[p].name), h('div.num', se.w[p]), h('small', `+${se.show.gain[p]}`));
    sheet(`set${view.seq}/${se.n}/${se.ok}`, () => [h('h2', w < 0 ? 'Dieser Satz geht an niemanden' : w === m ? 'Satz für dich!' : `Satz für ${o}!`), h('p.hint', se.show.text), h('div.final', side(m), h('span.hint', `bis ${se.need}`), side(1 - m)),
      h('button.btn.main', { disabled: se.ok[m], onclick: () => session.act({ t: 'game', seq: view.seq, a: { t: '_next' } }) }, se.ok[m] ? `Warte auf ${o} …` : 'Nächster Satz')], { soft: true });
    return;
  }
  if (view.phase === 'lobby' && view.proposal) {
    const { g, by } = view.proposal, mt = META[g], mine = by === view.me;
    if (!mine) picked = null;
    sheet('prop' + g + by, () => [h('span.ico', { svg: mt.icon }), h('h2', mine ? `${mt.name}?` : `${o} möchte ${mt.name} spielen`), tagText(g, view.proposal.o) && h('p.pill.mid', tagText(g, view.proposal.o)),
      mine ? h('p.hint.dots', `Warte auf ${o}`) : h('ul', mt.rules.map((r) => h('li', h('span', r)))),
      !mine && h('button.btn.main', { onclick: () => { play('good'); session.act({ t: 'accept', g }); } }, 'Los geht’s'),
      h('button.btn.quiet', { onclick: () => { session.cancelled = mine; session.act({ t: 'decline' }); } }, mine ? 'Zurückziehen' : 'Lieber etwas anderes')]);
    return;
  }
  if (sheetKey === 'sent' && view.phase === 'lobby' && session.pending?.length) return;
  sheet(null);
}

// ---------- Spielrahmen ----------
function closeGame() { if (game) { clearTimeout(game.timer); game.inst.destroy?.(); game = null; } }
function renderGame() {
  picked = null;
  const key = `${view.seq}/${view.game.v.series?.n ?? 0}`; // neuer Satz = frisches Brett
  if (!game || game.key !== key || screen?.name !== 'game') {
    closeGame(); screen = null;
    const m = view.me, chips = [m, 1 - m].map((p) => ({ p, num: h('b'), name: h('span'), sets: h('em') }));
    const net = h('div.netline'), status = h('p.status', { 'aria-live': 'polite' }), stage = h('div.stage');
    chips.forEach((c) => { c.el = h('div.chip', { class: pc(c.p) }, c.name, c.sets, c.num); });
    setScreen('game', () => ({ el: h('section.screen.game', { class: 'g-' + view.game.id, style: look(view.game.id) }, h('div.bar', h('button.round', { 'aria-label': 'Spiel beenden', svg: I.close, onclick: askLeave }), chips[0].el, chips[1].el, talkButton()), net, status, stage) }));
    const api = {
      me: m, names: view.players.map((p) => p.name), code: view.code, seq: view.seq,
      act: (a) => session?.act({ t: 'game', seq: api.seq, a }),
      fx: (d) => session?.fx({ g: api.seq, d }),
      left: () => (!game?.until ? 0 : view.paused || view.phase !== 'game' ? game.frozen : Math.max(0, game.until - Date.now())),
      paused: () => !!view?.paused, over: () => view?.phase === 'result', toast, buzz, burst, pop, shake, bump, step, lastLeft: 0,
      play: (n) => { if (n === 'bad') snap(); play(n); },
      hit: (t, x = {}) => hit(t, { p: m, ...x }),
    };
    game = { key, seq: view.seq, chips, net, status, api, src: null };
    game.inst = META[view.game.id].mount(stage, api);
    if (!view.game.v.series?.show && view.phase === 'game') { const se = view.game.v.series, el = h('div.intro', { 'aria-hidden': 'true' }, h('span', { svg: META[view.game.id].icon }), h('b', se?.n ? `Satz ${se.n + 1}` : META[view.game.id].name)); screen.el.append(el); setTimeout(() => el.remove(), 1100); }
  }
  const g = view.game, v = g.v;
  if (game.src !== view) {
    const prev = game.src?.game?.v;
    game.api.lastLeft = game.api.left(); // Restzeit im Moment des Zugs
    game.src = view; game.until = g.left ? Date.now() + g.left : 0; game.frozen = g.left;
    game.text = game.inst.update(v, prev, g.left);
    game.was = prev ? prev.turn : null; game.fresh = !!prev;
    head();
  }
  game.net.textContent = linkText();
}

// Namen, Punkte und Hinweiszeile. Läuft noch eine Bewegung, bleibt das Ergebnis so lange verborgen.
function head() {
  clearTimeout(game.timer);
  const ms = game.inst.wait?.() || 0, now = game;
  if (ms > 30) { game.status.className = 'status'; game.status.textContent = ''; game.chips.forEach((c) => c.el.classList.remove('on')); game.timer = setTimeout(() => { if (game === now) head(); }, ms); return; }
  const v = view.game.v, set = v.series, t = view.phase === 'result' || set?.show ? null : v.turn, isTurn = t === 0 || t === 1, me = view.me;
  game.chips.forEach((c) => {
    c.name.textContent = c.p === me ? 'Du' : view.players[c.p].name; score(c, v.points ? v.points[c.p] : null, set?.w[c.p]);
    const need = set?.need > 1 ? set.need : 0;
    fill(c.sets, !need ? '' : need <= 5 ? Array.from({ length: need }, (_, i) => h('i', { class: i < set.w[c.p] ? 'on' : '' })) : `${set.w[c.p]}`);
    c.el.classList.toggle('on', t === c.p);
  });
  game.status.className = 'status' + (isTurn ? ' p' + t : '');
  game.status.textContent = view.phase === 'result' ? (view.result.winner < 0 ? 'Unentschieden' : view.result.winner === me ? 'Gewonnen!' : `${other()} gewinnt`)
    : set?.show ? (set.show.winner === me ? 'Satz für dich!' : set.show.winner < 0 ? 'Kein Punkt' : `Satz für ${other()}`) : game.text ?? (isTurn ? (t === me ? 'Du bist dran' : `${other()} ist dran`) : '');
  if (isTurn && t === me && game.fresh && game.was !== t) { play('turn'); buzz(20); }
  game.was = t;
}

// Punktestand oben: Neue Punkte zählen hoch, das Kästchen hüpft und ein "+3" steigt auf.
function score(c, now, won) {
  const old = c.old, set = c.won; c.old = now; c.won = won;
  if (now === null) c.num.textContent = ''; else if (old === undefined || old === null) c.num.textContent = now;
  else if (now !== old) { roll(c.num, old, now); bump(c.num, 1.5); if (now > old && !META[view.game.id].calm) { pop(c.el, `+${now - old}`, { p: c.p }); if (c.p === view.me) burst(c.num, { colors: ['#ffc65c', '#fff4ea'], lv: 1 }); } }
  if (set !== undefined && won > set) { bump(c.el, 1.12); hit(c.el, { p: c.p, mine: c.p === view.me, lv: 3 }); }
}

// ---------- Reaktionen und Chat ----------
// Nachrichten gehen direkt ans andere Handy, poppen kurz auf und sind dann weg. Sie werden nirgends gespeichert.
const EMOJIS = ['😂', '😍', '😱', '😜', '👏', '🔥', '😭', '💋'];
let panel = null;
const hush = () => { panel?.remove(); panel = null; };
const talkButton = () => h('button.round.talk', { 'aria-label': session.solo ? 'Reaktion senden' : 'Reaktion oder Nachricht senden', svg: session.solo ? I.smile : I.chat, onclick: () => { if (panel?.isConnected) hush(); else talk(); } });
function talk() {
  const input = h('input.field', { placeholder: 'Kurze Nachricht …', maxLength: 80, autocomplete: 'off', enterkeyhint: 'send', 'aria-label': 'Nachricht' });
  const send = (e) => {
    e.preventDefault(); const c = input.value.trim(); if (!c) return;
    if (link?.peer !== 'online' && link?.peer !== 'shaky') { toast(`${other()} ist gerade nicht da.`); return; }
    session.fx({ c }); say(c, view.me); input.blur(); hush();
  };
  panel = h('div.emojis', EMOJIS.map((e) => h('button', { onclick: () => { react(e, view.me); session.fx({ e }); hush(); } }, e)), chatOn && !session.solo && h('form.write', { onsubmit: send }, input, h('button.btn.main', { type: 'submit', 'aria-label': 'Senden', svg: I.send })));
  app.append(panel);
}
document.addEventListener('pointerdown', (e) => { if (panel && !panel.contains(e.target) && !e.target.closest('.talk')) hush(); });
function say(text, p) {
  const box = document.querySelector('.says') || $('float').appendChild(h('div.says')), el = h('div.say', { class: `${pc(p)}${p === view.me ? ' own' : ''}` }, p !== view.me && h('b', view.players[p].name), h('span', text));
  while (box.children.length > 2) box.firstChild.remove();
  box.append(el); const ms = Math.min(9000, 3200 + text.length * 70); setTimeout(() => el.classList.add('out'), ms); setTimeout(() => el.remove(), ms + 300);
}

function onFx(d) {
  if (!d || !view) return;
  if (typeof d.c === 'string') { if (chatOn) { say([...d.c].slice(0, 80).join(''), 1 - view.me); play('join'); buzz([15, 40, 15]); } else session.fx({ off: 1 }); return; }
  if (d.off) { toast(`${other()} hat den Chat ausgeschaltet.`); return; }
  if (typeof d.e === 'string') { react([...d.e].slice(0, 3).join(''), 1 - view.me); return; }
  if (game && d.g === game.seq) game.inst.fx?.(d.d);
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
boot();
