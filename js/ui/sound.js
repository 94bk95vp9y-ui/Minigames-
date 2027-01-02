// Kleine Töne aus dem Browser selbst, keine Audiodateien.
import { store } from '../room/store.js';
let ctx;
export const sound = { on: store.get('sound') !== false };
export function setSound(on) { sound.on = on; store.set('sound', on); if (on) play('good'); }
// iOS erlaubt Ton erst nach einer Berührung.
addEventListener('pointerup', () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch { /* ohne Ton */ } }, { capture: true });
const TUNES = {
  tap: [[520, 0, 0.05, 0.05]], tock: [[330, 0, 0.03, 0.035]], land: [[110, 0, 0.12, 0.22], [1500, 0, 0.02, 0.05]],
  great: [[659, 0, 0.1, 0.1], [831, 0.06, 0.1, 0.1], [988, 0.12, 0.12, 0.11], [1319, 0.18, 0.34, 0.12], [2637, 0.22, 0.4, 0.035], [82, 0, 0.16, 0.24]],
  epic: [[65, 0, 0.35, 0.32], ['noise', 0, 0.3, 0.16], [523, 0.02, 0.12, 0.1], [659, 0.09, 0.12, 0.1], [784, 0.16, 0.12, 0.11], [1047, 0.23, 0.5, 0.11], [1319, 0.3, 0.5, 0.09], [1568, 0.37, 0.7, 0.09], [3136, 0.42, 0.6, 0.03]], drop: [[300, 0, 0.09, 0.12], [180, 0.05, 0.1, 0.1]],
  turn: [[587, 0, 0.09, 0.08], [784, 0.09, 0.13, 0.08]], good: [[659, 0, 0.09, 0.1], [988, 0.08, 0.16, 0.1]],
  bad: [[233, 0, 0.14, 0.12], [175, 0.11, 0.2, 0.12]], tick: [[880, 0, 0.04, 0.06]],
  win: [[65, 0, 0.4, 0.3], [523, 0, 0.13, 0.12], [659, 0.11, 0.13, 0.12], [784, 0.22, 0.13, 0.12], [1047, 0.33, 0.2, 0.13], [784, 0.5, 0.1, 0.1], [1047, 0.6, 0.9, 0.13], [1319, 0.6, 0.9, 0.09], [1568, 0.6, 0.9, 0.08], [131, 0.6, 0.7, 0.2], [3136, 0.68, 0.7, 0.03]],
  lose: [[440, 0, 0.16, 0.1], [392, 0.15, 0.16, 0.1], [330, 0.3, 0.32, 0.1]], join: [[523, 0, 0.1, 0.1], [784, 0.1, 0.22, 0.1]],
  msg: [[880, 0, 0.07, 0.12], [1319, 0.08, 0.1, 0.13], [1760, 0.17, 0.26, 0.1]],
  click: [[1900, 0, 0.035, 0.1], [900, 0, 0.03, 0.06]], pot: [[220, 0, 0.12, 0.16], [130, 0.06, 0.16, 0.14]], putt: [[700, 0, 0.04, 0.1]], cup: [[880, 0, 0.06, 0.1], [1175, 0.06, 0.08, 0.1], [1568, 0.13, 0.2, 0.1]],
  boom: [['noise', 0, 0.55, 0.35], [70, 0, 0.4, 0.3]], shoot: [['noise', 0, 0.14, 0.18], [140, 0, 0.12, 0.2]], splash: [['noise', 0, 0.32, 0.1], [420, 0, 0.09, 0.05]], flip: [[420, 0, 0.05, 0.07], [620, 0.04, 0.05, 0.06]],
  heart: [[62, 0, 0.13, 0.26], [54, 0.17, 0.15, 0.2]], radar: [[1200, 0, 0.3, 0.06], [1200, 0.35, 0.3, 0.03]],
};
let hiss;
function noise() { // dumpfes Rauschen für Explosionen und Wasser
  if (hiss) return hiss;
  hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); let v = 0;
  for (let i = 0; i < d.length; i++) { v += (Math.random() * 2 - 1 - v) * 0.12; d[i] = v * 3; }
  return hiss;
}
export function play(name) {
  if (!sound.on || !ctx || ctx.state !== 'running') return;
  sing(TUNES[name]);
}
// Tonleiter für Serien: jeder weitere Erfolg klingt eine Stufe höher.
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33];
export function note(k, vol = 1) { if (!sound.on || !ctx || ctx.state !== 'running') return; const f = 523.25 * 2 ** (STEPS[Math.max(0, Math.min(14, k))] / 12); sing([[f, 0, 0.16, 0.1 * vol], [f * 2, 0, 0.1, 0.04 * vol], [f * 3, 0.01, 0.05, 0.015 * vol]]); }
// Ein Klavierton (MIDI-Nummer), auf Wunsch mit Bass darunter
export function piano(n, bass) { if (!sound.on || !ctx || ctx.state !== 'running') return; const f = 440 * 2 ** ((n - 69) / 12); sing([[f, 0, 0.42, 0.13], [f * 2, 0, 0.22, 0.045], [f * 3, 0, 0.1, 0.02], ...(bass ? [[f / 4, 0, 0.5, 0.15]] : [])]); }
function sing(list) {
  for (const [f, at, len, vol] of list) {
    const noisy = f === 'noise', o = noisy ? ctx.createBufferSource() : ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    if (noisy) o.buffer = noise(); else { o.type = 'triangle'; o.frequency.value = f; }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
  }
}
// Safari kennt keine Vibration, dort passiert einfach nichts.
export const buzz = (ms = 15) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch { /* egal */ } };
