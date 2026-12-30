// Kleine Töne aus dem Browser selbst, keine Audiodateien.
import { store } from '../room/store.js';
let ctx;
export const sound = { on: store.get('sound') !== false };
export function setSound(on) { sound.on = on; store.set('sound', on); if (on) play('good'); }
// iOS erlaubt Ton erst nach einer Berührung.
addEventListener('pointerup', () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch { /* ohne Ton */ } }, { capture: true });
const TUNES = {
  tap: [[520, 0, 0.05, 0.05]], drop: [[300, 0, 0.09, 0.12], [180, 0.05, 0.1, 0.1]],
  turn: [[587, 0, 0.09, 0.08], [784, 0.09, 0.13, 0.08]], good: [[659, 0, 0.09, 0.1], [988, 0.08, 0.16, 0.1]],
  bad: [[233, 0, 0.14, 0.12], [175, 0.11, 0.2, 0.12]], tick: [[880, 0, 0.04, 0.06]],
  win: [[523, 0, 0.12, 0.12], [659, 0.11, 0.12, 0.12], [784, 0.22, 0.12, 0.12], [1047, 0.33, 0.32, 0.13]],
  lose: [[440, 0, 0.16, 0.1], [392, 0.15, 0.16, 0.1], [330, 0.3, 0.32, 0.1]], join: [[523, 0, 0.1, 0.1], [784, 0.1, 0.22, 0.1]],
};
export function play(name) {
  if (!sound.on || !ctx || ctx.state !== 'running') return;
  for (const [f, at, len, vol] of TUNES[name]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
  }
}
// Safari kennt keine Vibration, dort passiert einfach nichts.
export const buzz = (ms = 15) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch { /* egal */ } };
