import { h, fill, pc, stage2d, COL, DARK } from '../../ui/kit.js';
import { I } from '../../ui/icons.js';
import { store } from '../../room/store.js';
import { gameStats } from '../../room/profile.js';
import { Well, Shaft, TOP, H, DUEL, TEAM, SHAPES, MINE, FLOOD, unpack, pack, pace, teamPace, flood, fall, height, door, draw as pickTrick } from './engine.js';
import { HEARTS, GATE, STEP } from './rules.js';
import { K, P, SUN, INKS, TRICKS, STAR_ICON, block, piece } from './look.js';
const SPIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" aria-hidden="true"><path d="M19.500 13a7.500 7.500 0 1 1-2.200-6.300L20 9.400M20 4v5.400h-5.400"/></svg>', SLAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.700" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M6 10l6 6 6-6M4 20.500h16"/></svg>';
const LASTS = 7, NAMES = ['', '', 'Doppel!', 'Dreier!', 'KLOTZ!'], GO = 1150;
export default function mount(root, api) {
  const me = api.me, o = 1 - me, them = api.names[o], wrap = h('div.kz'); let v = null, game = null, team = false, W = DUEL, bar = 6, stage = null, mini = null, ui = {};
  let sec = 0, last = 0, acc = 0, rest = 0, slides = 0, px = 0, py = 0, wait = 0, over = 0, won = false; // rest: wie lange der Stein schon aufliegt
  let move = { dir: 0, at: 0 }, bits = [], slide = null, jolt = 0, flash = [], note = null, hexed = {}, seen = 0, trail = null, beat = 0, mate = null, foe = null, sentAt = 0, sentB = '', bAt = 0, sentP = '', lastEv = 0, swapAt = 0, wet = 0, dive = 0, born = 0;
  const now = () => performance.now(), live = () => game && !game.out && !over && !api.paused() && !api.over() && !v.series?.show, steady = () => swapAt && now() - swapAt < 2500;
  const X = (x) => bar + x * 10, Y = (y) => (y - TOP) * 10;

  // ---------- Was passiert ----------
  function say(text, color, ms = 1100) { note = { text, color, t: now(), ms }; }
  function appear() { born++; px = game.x; py = game.y; acc = 0; rest = 0; slides = 0; drawSide(); }
  function nudge(d) { if (!live() || steady()) return false; if (hexed.flip > sec) d = -d; if (!game.move(d)) return false; api.play('tock'); if (rest && slides++ < 14) rest = 0; return true; }
  function spin(d = 1) { if (!live() || steady()) return; const y = game.y; if (game.turn(d)) { api.play('tap'); if (rest && slides++ < 14) rest = 0; if (game.y < y) py = game.y; } }
  function soft() { if (live() && !steady() && game.down()) { acc = 0; rest = 0; return true; } }
  function slam() { if (!live() || steady() || now() - dive < 110) return; const y = game.ghost(); trail = { cells: game.cells.map(([a, b]) => [game.x + a, game.y + b, y + b]), t: now(), c: tint(game.t) }; game.y = y; jolt = Math.max(jolt, 3.2); api.play('land'); api.buzz(14); land(true); }
  function park() {
    if (!live() || steady() || game.used) return;
    if (team) { const t = v.hold || game.queue[0]; if (!t || !door(game.rows, t, game.mid)) return; swapAt = now(); api.act({ t: 'swap', i: game.i }); api.play('flip'); return; }
    if (game.park()) { api.play('flip'); appear(); }
  }
  function toss() {
    const k = game?.trick; if (!k || !live()) return; game.trick = ''; const [, name] = TRICKS[k]; api.act({ t: 'hex', k }); save();
    if (k === 'broom') { const gone = game.rows.slice(-3).map((r) => [...r]), y0 = game.rows.length - 3; gone.forEach((r, i) => crumble(r, y0 + i)); game.sweep(); slide = { t: now(), from: game.rows.map((_, y) => (y >= 3 ? -3 : 0)), hold: 90 }; say('Saubergefegt', SUN); api.play('great'); api.shake(stage.el, 2); } else { api.hit(mini.el, { lv: 2, text: `${name}!` }); api.shake(mini.el, 2); api.play('shoot'); }
    drawSide();
  }
  function suffer(k) { // der andere hat etwas geworfen
    const [, name] = TRICKS[k];
    if (k === 'broom') { api.pop(mini.el, 'Besen!', { p: o }); api.play('turn'); return; }
    if (k === 'fat') { game.fat++; drawSide(); } else if (k === 'quake') { game.quake(); jolt = 4; api.shake(stage.el, 4); api.play('boom'); } else hexed[k] = Math.max(sec, hexed[k] || 0) + LASTS;
    say(k === 'fat' ? 'Dicker Klotz' : k === 'quake' ? 'Erdbeben' : name, COL[o], 1300); if (k !== 'quake') api.play('bad'); api.buzz([30, 40, 30]);
  }
  const tint = (c) => (team ? MINE + me : c);
  function crumble(row, y, only) { row.forEach((c, x) => { if (c && bits.length < 130 && (!only || only(x))) bits.push({ x: X(x) + 5, y: Y(y) + 5, vx: (x - W / 2) * 9 + (Math.random() - 0.5) * 70, vy: -40 - Math.random() * 90, a: 0, w: (Math.random() - 0.5) * 12, s: 4 + Math.random() * 4, c: INKS[c][0], t: 0 }); }); }
  // Volle Reihen: kurz aufblitzen, zerbröseln, dann rutscht alles nach
  function collapse(ys, gone, rows) {
    ys.forEach((y, i) => crumble(gone[i] || Array(W).fill(MINE + o), y)); const keep = rows.map((_, y) => y).filter((y) => !ys.includes(y));
    slide = { t: now(), from: rows.map((_, y) => (y < ys.length ? 0 : keep[y - ys.length] - y)), hold: 110 }; flash.push(...ys.map((y) => ({ y, t: now() })));
  }
  function push(n) { slide = { t: now(), from: game.rows.map(() => n), hold: 0 }; api.play(n > 2 ? 'boom' : 'land'); api.shake(stage.el, Math.min(4, n)); api.buzz(20 + n * 12); }
  function land(hard) {
    const ev = game.lock(...(team ? [] : [v.junk])); dive = now(); if (!hard) api.play('tock'); flash.push({ cells: ev.cells, t: now() });
    if (ev.n) {
      collapse(ev.ys, ev.gone, game.rows); const mid = stage.px(X(W / 2), Y(ev.ys[0]) + 5), high = stage.px(X(W / 2), Math.max(45, Y(ev.ys[0]) - 34)), run = ev.combo > 1 ? `${ev.combo} in Folge` : '', text = ev.clean ? 'Leergefegt!' : ev.b2b ? 'Noch ein KLOTZ!' : ev.n > 1 ? NAMES[Math.min(4, ev.n)] : run;
      const lv = ev.clean ? 4 : Math.min(4, ev.n); if (text) api.pop(high, text, { p: me, lv }); // über den Reihen, damit man weiterspielen kann
      api.hit(mid, { lv, k: Math.min(14, (ev.combo || 1) - 1 + ev.n) }); if (ev.n > 1) api.shake(stage.el, ev.n);
      if (run && ev.n > 1) setTimeout(() => wrap.isConnected && api.pop([high[0], high[1] - 40], run, { p: me }), 260);
      if (ev.atk && mini) setTimeout(() => { if (!wrap.isConnected) return; api.pop(mini.el, `+${ev.atk}`, { p: me, lv: 2 }); api.shake(mini.el, Math.min(3, ev.atk)); }, 200);
      if (ev.star && v.tricks && !game.trick) { game.trick = pickTrick(height(game.rows), foe ? height(foe.rows) : 6); api.play('good'); setTimeout(() => wrap.isConnected && api.bump(ui.trick, 1.25), 60); }
    }
    if (ev.rise) push(ev.rise);
    if (team) ev.put.at = now(); if (team) api.act({ t: 'put', i: ev.put.i, r: ev.put.r, x: ev.put.x, y: ev.put.y }); else { api.act({ t: game.out ? 'out' : 'n', i: game.count, n: game.lines, k: game.sent, d: game.high }); save(); if (game.out) end(false); }
    appear();
  }
  function end(win) { if (over) return; over = now(); won = win; if (!win) { api.play('boom'); api.shake(stage.el, 4); api.buzz([60, 40, 90]); } drawSide(); }
  const save = () => { if (!team) store.set('klotz', { seed: v.seed, sec, seen, hexed, well: game.save() }); };

  // ---------- Uhr ----------
  function step(dt) {
    const t = now(); if (wait) { if (t < wait) return; wait = 0; }
    if (!live() || steady()) return; swapAt = 0; sec += dt;
    if (!team) { const f = flood(sec); if (f > game.flood) { if (!game.flood) { say('Der Boden steigt', SUN, 1500); api.play('turn'); } game.flood = f; } }
    if (team && game.pend[0]?.at < t - 9000) { game.pend = []; if (game.sync(v)) appear(); } // ein Stein ging unterwegs verloren: neu nach dem Ersteller richten
    while (move.dir && t >= move.at) { nudge(move.dir); move.at += 40; if (!live()) return; }
    const gap = Math.min(hexed.fast > sec ? 75 : 1e9, team ? teamPace(Math.floor(v.lines / STEP)) : pace(sec)); acc += dt * 1000;
    while (acc >= gap) { acc -= gap; if (!game.down()) { acc = 0; break; } rest = 0; }
    if (fall(game.rows, game.cells, game.x, game.y) === game.y) { rest += dt * 1000; if (rest > 480) land(false); } else rest = 0;
    if (game.high && !game.out && t - beat > 850) { beat = t; api.play('heart'); }
  }
  function tell(t) { // dem anderen zeigen, was hier gerade passiert
    if (t - sentAt < 100 || !game || api.over()) return; const d = {}, p = [game.t, game.r, game.x, game.y].join();
    if (!game.out && p !== sentP) { sentP = p; d.p = [game.t, game.r, game.x, game.y]; } if (!team) { const b = pack(game.rows); if (b !== sentB || t - bAt > 1600) { sentB = b; bAt = t; d.b = b; } }
    if (d.p || d.b) { sentAt = t; api.fx(d); }
  }

  // ---------- Malen ----------
  function cellsOf(g, q, x, y, paint) { for (const [a, b] of SHAPES[q.t][q.r]) paint(X(x + a), Y(y + b), a, b); }
  function paint(g) {
    const t = now(), dt = Math.min(0.05, (t - last) / 1000); last = t; if (!game) return; step(dt); tell(t);
    jolt *= Math.exp(-dt * 16); px += (game.x - px) * (1 - Math.exp(-dt * 42)); py += (game.y - py) * (1 - Math.exp(-dt * 36));
    stage.layer('grid', '', (q) => { q.fillStyle = K; q.fillRect(0, 0, bar + W * 10, H * 10); q.fillStyle = '#2a231a'; for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) q.fillRect(X(x) + 0.4, y * 10 + 0.4, 9.2, 9.2); if (team) for (const p of [0, 1]) { q.fillStyle = COL[p]; q.fillRect(X(p * W / 2), 0, W * 5, 1.6); } else { q.fillStyle = '#3a3125'; q.fillRect(0, 0, bar - 1.4, H * 10); } });
    g.save(); g.translate(0, jolt);
    const s = slide && (t - slide.t < slide.hold ? 1 : 1 - ((t - slide.t - slide.hold) / 150) ** 2); if (slide && s <= 0) { if (slide.hold) jolt = Math.max(jolt, 1.6); slide = null; }
    const grey = over && !won ? (t - over) / 40 : -1, seenTop = height(game.rows);
    game.rows.forEach((r, y) => { const off = slide ? slide.from[y] * 10 * s : 0; if (Y(y) + off > -10) r.forEach((c, x) => c && block(g, X(x), Y(y) + off, c, y - TOP < grey)); });
    flash = flash.filter((f) => { const q = (t - f.t) / (f.cells ? 130 : 170); if (q >= 1) return false; g.globalAlpha = 1 - q; g.fillStyle = P; if (f.cells) for (const [x, y] of f.cells) g.fillRect(X(x), Y(y), 10, 10); else g.fillRect(bar + W * 5 * q, Y(f.y) + 5 * q, W * 10 * (1 - q), 10 * (1 - q)); g.globalAlpha = 1; return true; });
    if (trail) { const q = (t - trail.t) / 190; if (q >= 1) trail = null; else { g.globalAlpha = 0.35 * (1 - q); g.fillStyle = INKS[trail.c][0]; for (const [x, a, b] of trail.cells) g.fillRect(X(x) + 1, Y(a) + (b - a) * 10 * q, 8, (b - a) * 10 * (1 - q)); g.globalAlpha = 1; } }
    if (mate && !over) { mate.px += (mate.x - mate.px) * Math.min(1, dt * 14); mate.py += (mate.y - mate.py) * Math.min(1, dt * 14); g.globalAlpha = 0.72; cellsOf(g, mate, mate.px, mate.py, (x, y) => block(g, x, y, MINE + o)); g.globalAlpha = 1; }
    if (!game.out && !over && !v.series?.show) {
      const c = tint(game.t), y1 = game.ghost(); g.strokeStyle = INKS[c][0]; g.lineWidth = 1.1; if (y1 > game.y) cellsOf(g, game, game.x, y1, (x, y) => { g.globalAlpha = 0.16; g.fillStyle = INKS[c][0]; g.fillRect(x + 0.6, y + 0.6, 8.8, 8.8); g.globalAlpha = 0.85; g.strokeRect(x + 1.3, y + 1.3, 7.4, 7.4); }); g.globalAlpha = steady() ? 0.4 : 1;
      SHAPES[game.t][game.r].forEach(([a, b], i) => block(g, X(px + a), Y(py + b), i === game.star ? 10 : c)); g.globalAlpha = 1;
    }
    bits = bits.filter((b) => { b.t += dt; if (b.t > 0.75) return false; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; const z = b.s * (1 - b.t / 0.75); g.fillRect(-z / 2, -z / 2, z, z); g.restore(); return true; });
    g.restore();
    if (hexed.fog > sec) { const q = Math.min(1, (hexed.fog - sec) * 1.6, (LASTS - (hexed.fog - sec)) * 3), top = Math.max(5, H - Math.max(7, seenTop + 1)) * 10; g.save(); g.beginPath(); g.rect(bar, 0, W * 10, H * 10); g.clip(); g.fillStyle = P; for (let k = 0; k < 3; k++) for (let i = -1; i < 7; i++) { g.beginPath(); g.arc(bar + i * 19 + ((t / (60 + k * 25) + k * 7) % 19), H * 10 + 14 - q * (H * 10 - top - k * 24), 14 + (i * 7 + k * 5) % 5, 0, 7); g.fill(); } g.fillRect(bar, H * 10 + 10 - q * (H * 10 - top - 8), W * 10, H * 10); g.restore(); }
    if (!team) { // Was im Anflug ist, steht als Balken links
      const n = Math.min(H, game.pending(v.junk)); wet += (n - wet) * Math.min(1, dt * 12); g.fillStyle = n > 3 && t % 400 < 200 ? SUN : COL[o]; g.fillRect(0, H * 10 - wet * 10, bar - 1.4, wet * 10); g.fillStyle = K; for (let i = 1; i < wet; i++) g.fillRect(0, H * 10 - i * 10 - 0.4, bar - 1.4, 0.8);
      const on = ['fog', 'flip', 'fast'].filter((k) => hexed[k] > sec); on.forEach((k, i) => { g.fillStyle = COL[o]; g.fillRect(bar, i * 9, W * 10 * Math.min(1, (hexed[k] - sec) / LASTS), 8); g.fillStyle = P; g.font = '700 6px Familjen'; g.textAlign = 'left'; g.fillText(k === 'flip' ? 'Links ist rechts' : TRICKS[k][1], bar + 3, i * 9 + 6.1); });
    }
    if (!team && !v.series?.n && !game.count && !over) { g.fillStyle = P; g.textAlign = 'center'; g.font = '700 7.4px Familjen'; ['Wischen bewegt', 'Tippen dreht', 'Nach unten schnippen: fallen'].forEach((x, i) => g.fillText(x, X(W / 2), 104 + i * 12)); }
    if (note) { const q = (t - note.t) / note.ms; if (q >= 1) note = null; else { const e = Math.min(1, q * 9, (1 - q) * 7), dark = note.color === SUN; g.font = '900 22px Anybody'; const w = g.measureText(note.text).width, z = Math.min(1.25, (W * 10 - 8) / w); g.fillStyle = note.color; g.fillRect(bar, 64 - 15 * e, W * 10, 30 * e); g.save(); g.beginPath(); g.rect(bar, 64 - 15 * e, W * 10, 30 * e); g.clip(); g.translate(X(W / 2), 64 + 7.6 * z); g.scale(z, z); g.fillStyle = dark ? K : P; g.textAlign = 'center'; g.fillText(note.text, 0, 0); g.restore(); } }
  }
  function paintMini(g) {
    g.fillStyle = K; g.fillRect(0, 0, 100, H * 10); if (!foe) return; const dead = v.lost === o;
    foe.rows.forEach((r, y) => r.forEach((c, x) => { if (c && y >= TOP) { g.fillStyle = dead ? INKS[8][0] : INKS[c][c === 10 ? 1 : 0]; g.fillRect(x * 10 + 0.5, (y - TOP) * 10 + 0.5, 9, 9); } }));
    if (foe.p && !dead) { const [t, r, x, y] = foe.p; g.fillStyle = INKS[t][0]; for (const [a, b] of SHAPES[t][r]) if (y + b >= TOP) g.fillRect((x + a) * 10 + 0.5, (y + b - TOP) * 10 + 0.5, 9, 9); }
  }

  // ---------- Seitenleiste ----------
  const shown = {}; const put = (el, key, svg) => { if (!el || shown[key] === svg) return; shown[key] = svg; el.innerHTML = svg; };
  function drawSide() {
    if (!game || !ui.next) return; const c = team ? MINE + me : 0; game.ahead(ui.next.length).forEach((q, i) => put(ui.next[i], 'n' + i, piece(q.t, q.star, c))); for (let i = game.ahead(3).length; i < ui.next.length; i++) put(ui.next[i], 'n' + i, '');
    const hold = team ? v.hold : game.hold; put(ui.hold, 'h', hold ? piece(hold, team ? -1 : game.holdStar) : ''); ui.holdb.classList.toggle('off', game.used); ui.holdb.setAttribute('aria-label', hold ? 'Stein tauschen' : 'Stein ablegen');
    if (ui.trick) { const k = game.trick, [svg, name] = k ? TRICKS[k] : [STAR_ICON, 'Gemeinheit']; if (shown.t !== k) { shown.t = k; fill(ui.trick, h('i', { svg }), h('span', k ? name : 'Stern holen')); ui.trick.classList.toggle('on', !!k); ui.trick.setAttribute('aria-label', k ? `${name} einsetzen` : 'Noch keine Gemeinheit'); } }
    if (team) { ui.hearts.forEach((e, i) => e.classList.toggle('off', i >= v.hearts)); ui.level.textContent = 1 + Math.floor(v.lines / STEP); }
  }
  function build() {
    team = v.mode === 'team'; W = team ? TEAM : DUEL; bar = team ? 0 : 6; stage = stage2d(bar + W * 10, H * 10, paint); stage.el.classList.add('kzfield');
    const box = (label, ...kids) => h('div.kzbox', h('small', label), kids), many = (n) => Array.from({ length: n }, () => h('i')); ui = { next: many(team ? 2 : 3), hold: h('i') };
    ui.holdb = h('button.kzbox.kzhold', { onpointerdown: (e) => { e.preventDefault(); park(); } }, h('small', team ? 'Ablage' : 'Parken'), ui.hold);
    if (team) { ui.hearts = Array.from({ length: HEARTS }, () => h('b', '♥')); ui.level = h('b'); } else { mini = stage2d(100, H * 10, paintMini); if (v.tricks) ui.trick = h('button.kztrick', { onpointerdown: (e) => { e.preventDefault(); toss(); } }); }
    const side = h('div.kzside', { class: team ? 'team' : '' }, team ? h('div.kzlife', { 'aria-label': 'Leben' }, ui.hearts) : h('div.kzfoe', { class: pc(o) }, h('small', them), mini.el), box('Gleich', h('div.kznext', ui.next)), ui.holdb, team ? box('Stufe', ui.level) : ui.trick);
    const field = h('div.fitbox', stage.el), key = (svg, label, down, up) => h('button', { svg, 'aria-label': label, onpointerdown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); e.currentTarget.classList.add('down'); down(); }, onpointerup: (e) => { e.currentTarget.classList.remove('down'); up?.(); }, onpointercancel: (e) => { e.currentTarget.classList.remove('down'); up?.(); }, oncontextmenu: (e) => e.preventDefault() });
    fill(wrap, h('div.kzrow', { class: team ? 'team' : '' }, field, side), h('div.kzkeys', key(I.left, 'Nach links', () => hold(-1), () => letgo(-1)), key(I.right, 'Nach rechts', () => hold(1), () => letgo(1)), key(SPIN, 'Drehen', () => spin()), key(SLAM, 'Fallen lassen', slam)));
    gestures(field); stage.loop(); mini?.loop(() => false);
  }

  // ---------- Steuerung ----------
  function hold(d) { nudge(d); move = { dir: d, at: now() + 165 }; }
  function letgo(d) { if (move.dir === d) move.dir = 0; }
  // Auf dem Feld: ziehen bewegt Spalte für Spalte, langsam nach unten schiebt, schnippen lässt fallen, tippen dreht, nach oben legt ab
  function gestures(el) {
    let f = null; const cell = () => stage.el.clientWidth / (bar + W * 10) * 10;
    el.addEventListener('pointerdown', (e) => { if (f) return; e.preventDefault(); el.setPointerCapture?.(e.pointerId); f = { id: e.pointerId, x: e.clientX, y: e.clientY, ax: e.clientX, ay: e.clientY, n: 0, t: now(), i: born, used: '', track: [[now(), e.clientY]] }; });
    el.addEventListener('pointermove', (e) => {
      if (!f || e.pointerId !== f.id || !game) return; const c = cell(), t = now(); f.track.push([t, e.clientY]); if (f.track.length > 12) f.track.shift();
      if (f.i !== born && f.used !== 'y') Object.assign(f, { i: born, ax: e.clientX, n: 0 }); // neuer Stein: ab hier neu messen
      const dx = (e.clientX - f.ax) / c, dy = (e.clientY - f.ay) / c;
      // Der Stein bleibt unter dem Finger. Stößt er an, wird von dort neu gemessen, damit er beim Zurückziehen sofort folgt.
      if (f.used === 'x' || (Math.abs(dx) > (f.used ? 1.4 : 0.6) && Math.abs(dx) > Math.abs(dy) * 0.9)) { if (f.used === 'y') { f.i = born; f.ax = e.clientX - Math.sign(dx) * c; } f.used = 'x'; for (let want = Math.round((e.clientX - f.ax) / c); want !== f.n;) { const d = Math.sign(want - f.n); if (nudge(d)) f.n += d; else { f.ax = e.clientX - f.n * c; break; } } f.ay = e.clientY; return; }
      if (dy >= (f.used === 'y' ? 1 : 1.1) && dy > Math.abs(dx) && f.i === born) { for (let k = Math.floor(dy); k > 0; k--) { soft(); f.ay += c; } f.used = 'y'; f.ax = e.clientX; f.n = 0; }
    });
    const stop = (e) => {
      if (!f || e.pointerId !== f.id) return; const q = f, t = now(); f = null; if (e.type === 'pointercancel' || !game) return;
      const far = Math.hypot(e.clientX - q.x, e.clientY - q.y); if (!q.used && far < 14) { if (t - q.t < 450) spin(); return; }
      const old = q.track.find(([k]) => t - k < 130) || q.track[0], dy = e.clientY - old[1], quick = dy / Math.max(16, t - old[0]), all = e.clientY - q.y, side = Math.abs(e.clientX - q.x);
      if (all > 34 && quick > 0.55 && all > side && q.i === born) slam(); else if (all < -40 && (!q.used || quick < -0.35) && -all > side * 1.4) park();
    };
    el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop);
  }
  const KEYS = { ArrowLeft: () => hold(-1), ArrowRight: () => hold(1), ArrowUp: () => spin(), KeyX: () => spin(), KeyZ: () => spin(-1), Space: slam, KeyC: park, ShiftLeft: park, KeyE: toss };
  const typing = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
  function keydown(e) { if (typing() || e.metaKey || e.ctrlKey) return; if (e.code === 'ArrowDown') { e.preventDefault(); soft(); return; } const f = KEYS[e.code]; if (f) { e.preventDefault(); if (!e.repeat) f(); } }
  function keyup(e) { if (e.code === 'ArrowLeft') letgo(-1); if (e.code === 'ArrowRight') letgo(1); }
  addEventListener('keydown', keydown); addEventListener('keyup', keyup); root.append(wrap);

  // ---------- Neuer Spielstand ----------
  function begin() {
    if (team) { game = new Shaft(me, GATE[me]); game.sync(v); lastEv = v.ev?.id || 0; } else {
      const old = store.get('klotz'), mine = old?.seed === v.seed && old.well.count >= v.i; if (mine) { ({ sec, seen, hexed } = old); game = new Well(v.seed, old.well); } else { game = new Well(v.seed); if (v.i) { Object.assign(game, { count: v.i, lines: v.lines[me], sent: v.sent[me], taken: v.junk }); seen = v.hex.length; } }
      if (v.lost === me) game.out = true; else if (game.out && v.lost < 0) api.act({ t: 'out', i: Math.max(game.count, v.i + 1), n: game.lines, k: game.sent, d: true }); // im Moment des Verlierens neu geladen
    }
    wait = now() + GO; appear();
  }
  function syncTeam() {
    const ev = v.ev, fresh = ev && ev.id !== lastEv; if (fresh) lastEv = ev.id; const before = game.rows, jump = game.sync(v);
    if (jump) { swapAt = 0; appear(); dive = now(); }
    if (fresh) {
      if (ev.p === o) { mate = null; flash.push({ cells: SHAPES[ev.t][ev.r].map(([a, b]) => [ev.x + a, ev.y + b]), t: now() }); if (ev.ys.length) { collapse(ev.ys, ev.ys.map((y) => before[y]?.map((c) => c || MINE + o)), game.rows); api.hit(stage.px(X(W / 2), Y(ev.ys[0])), { lv: Math.min(3, ev.ys.length), text: ev.ys.length > 1 ? NAMES[Math.min(4, ev.ys.length)] : undefined, p: o, mine: false }); } else api.play('tock'); }
      if (ev.up && !ev.boom) { slide = { t: now(), from: game.rows.map(() => 1), hold: 0 }; api.play('land'); }
      if (ev.boom) { before.slice(-10).forEach((r, i) => crumble(r, before.length - 10 + i)); slide = { t: now(), from: game.rows.map((_, y) => (y >= 10 ? -10 : 0)), hold: 60 }; api.play('boom'); api.shake(stage.el, 4); api.buzz([50, 30, 80]); if (!v.over) say(v.hearts === 1 ? 'Letztes Herz!' : `Noch ${v.hearts} Herzen`, SUN, 1600); }
    }
    if (v.over) end(false); drawSide();
  }
  return {
    destroy() { stage?.stop(); mini?.stop(); removeEventListener('keydown', keydown); removeEventListener('keyup', keyup); }, wait: () => 0,
    fx(m) {
      if (!game) return; const p = Array.isArray(m.p) && SHAPES[m.p[0]]?.[m.p[1]] && m.p.every(Number.isInteger) ? m.p : null;
      if (team) { if (p) { const [t, r, x, y] = p; if (!mate || mate.t !== t || y < mate.y - 3) mate = { t, r, x, y, px: x, py: y }; else Object.assign(mate, { r, x, y }); } return; }
      if (typeof m.b === 'string' && m.b.length === (H + TOP) * DUEL && /^[0-9a]+$/.test(m.b)) foe = { rows: unpack(m.b, DUEL), p: foe?.p }; if (p && foe) foe.p = p; mini.wake(60);
    },
    update(n, prev) {
      v = n; if (!stage) build(); if (!game) begin(); else if (team) syncTeam();
      if (team) { const best = gameStats('klotz').best; return !v.lines ? 'Macht die Reihen voll' : best && v.lines > best ? `${v.lines} Reihen, Rekord!` : v.lines === 1 ? '1 Reihe' : `${v.lines} Reihen`; }
      const old = prev?.junk || 0; if (prev && v.junk > old && !over) { api.play('drop'); api.buzz(15); }
      while (seen < v.hex.length) { const k = v.hex[seen++]; if (!over) suffer(k); }
      if (v.lost === o && !over) end(true); if (v.lost >= 0) { if (v.lost === me) end(false); return v.lost === me ? 'Zugeklotzt!' : ''; }
      const near = game.pending(v.junk); return near > 3 ? `${near} Reihen im Anflug!` : v.low[me] ? 'Jetzt wird’s eng!' : v.low[o] ? `${them} wackelt!` : sec > FLOOD ? 'Der Boden steigt!' : 'Ab 2 Reihen: Angriff!';
    },
  };
}
