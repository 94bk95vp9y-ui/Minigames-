// Was Robo beim Faltmonster malt: einfache Teile aus Linien und Ellipsen, mittig an dem, was oben herausschaut.
import { pack, unpack } from '../ink.js';
import { H, PEEK } from './rules.js';
const K = '#17130e', R = Math.random, any = (a) => a[Math.floor(R() * a.length)];
const line = (w, c, ...pts) => [['b', c, w], ['p', ...pts]], oval = (w, c, x, y, a, b = a, from = 0, to = 6.4) => line(w, c, ...Array.from({ length: 23 }, (_, i) => { const u = from + (to - from) * i / 22; return [x + Math.cos(u) * a, y + Math.sin(u) * b]; }).flat()), paint = (c, x, y) => [['f', c, Math.round(x), Math.round(y)]];
const TONES = ['#0c8a5b', '#ff8a2b', '#7a3ff0', '#ff9fca', '#2b55f5', '#ffc81e', '#f23c22'];
const eye = (x, y, r) => [oval(10, K, x, y, r), line(24, K, x + r * 0.2, y + 4)];
const neck = (x, y, w) => [line(10, K, x - w, y, x - w, H + 8), line(10, K, x + w, y, x + w, H + 8)];
const HEADS = [
  (x, c) => [oval(10, K, x, 270, 190, 170), ...eye(x - 70, 230, 40), ...eye(x + 70, 230, 40), oval(10, K, x, 300, 90, 60, 0.3, 2.84), line(10, K, x - 90, 120, x - 130, 30), line(10, K, x + 90, 120, x + 130, 30), oval(24, c, x - 130, 26, 14), oval(24, c, x + 130, 26, 14), ...neck(x, 425, 60), paint(c, x, 130)],
  (x, c) => [line(10, K, x - 170, 430, x - 170, 130, x - 110, 60, x - 60, 140, x, 50, x + 60, 140, x + 110, 60, x + 170, 130, x + 170, 430, x - 170, 430), ...eye(x, 220, 62), line(10, K, x - 110, 340, x - 70, 375, x - 35, 340, x, 375, x + 35, 340, x + 70, 375, x + 110, 340), ...neck(x, 430, 50), paint(c, x - 140, 400)],
  (x, c) => [oval(10, K, x, 300, 150, 140), oval(10, K, x - 130, 130, 60, 80), oval(10, K, x + 130, 130, 60, 80), ...eye(x - 55, 260, 30), ...eye(x + 55, 260, 30), oval(56, c, x, 330, 16, 8), line(10, K, x - 30, 375, x, 395, x + 30, 375), line(10, K, x - 60, 340, x - 190, 320), line(10, K, x + 60, 340, x + 190, 320), ...neck(x, 432, 46)],
];
const BODIES = [
  (x, c) => [line(10, K, x - 55, 0, x - 60, 60, x - 190, 120, x - 210, 420, x - 120, 500, x - 110, H + 8), line(10, K, x + 55, 0, x + 60, 60, x + 190, 120, x + 210, 420, x + 120, 500, x + 110, H + 8), oval(10, K, x, 300, 110, 130), line(10, K, x - 195, 180, x - 330, 90, x - 380, 130), line(10, K, x + 195, 180, x + 330, 260, x + 390, 220), paint(c, x, 300)],
  (x, c) => [line(10, K, x - 50, 0, x - 50, 70, x - 160, 90, x - 120, H + 8), line(10, K, x + 50, 0, x + 50, 70, x + 160, 90, x + 120, H + 8), ...[170, 290, 410].map((y) => line(56, c, x - 90, y, x + 90, y)), line(24, K, x - 150, 110, x - 300, 260, x - 260, 400), line(24, K, x + 150, 110, x + 300, 30, x + 340, 90)],
  (x, c) => [oval(10, K, x, 260, 230, 210), line(10, K, x - 52, 0, x - 50, 60), line(10, K, x + 52, 0, x + 50, 60), line(10, K, x - 80, 455, x - 90, H + 8), line(10, K, x + 80, 455, x + 90, H + 8), ...[[-90, 200], [80, 170], [-20, 330], [110, 310], [-130, 300]].map(([a, b]) => oval(24, c, x + a, b, 26)), line(10, K, x - 225, 220, x - 350, 180, x - 400, 240), line(10, K, x + 225, 220, x + 350, 180, x + 400, 240)],
];
const LEGS = [
  (x, c) => [line(10, K, x - 110, 0, x - 110, 60, x + 110, 60, x + 110, 0), line(56, c, x - 70, 90, x - 80, 400), line(56, c, x + 70, 90, x + 80, 400), line(56, K, x - 80, 430, x - 190, 440), line(56, K, x + 80, 430, x + 190, 440)],
  (x, c) => [line(10, K, x - 110, 0, x - 180, 200, x + 180, 200, x + 110, 0), ...[-120, -40, 40, 120].flatMap((a) => [line(24, K, x + a, 210, x + a * 1.2, 420), oval(24, c, x + a * 1.2, 450, 30, 16)]), paint(c, x, 120)],
  (x, c) => [line(10, K, x - 100, 0, x - 130, 120, x - 60, 260, x - 190, 400, x - 120, 480, x + 120, 480, x + 230, 380, x + 330, 420), line(10, K, x + 100, 0, x + 130, 130, x + 190, 260, x + 290, 330, x + 330, 420), ...[140, 250, 380].map((y, i) => line(24, c, x - 60 + i * 20, y, x + 70 + i * 30, y))],
];
export function part(i, above) {
  const xs = unpack(above || '').flatMap((st) => st.slice(1).flatMap((op) => op.slice(1).flatMap((_, k, a) => (k % 2 || a[k + 1] < H - PEEK ? [] : [a[k]])))); // Punkte am unteren Rand
  const x = i && xs.length ? Math.max(260, Math.min(640, (Math.min(...xs) + Math.max(...xs)) / 2)) : 450; return pack(any([HEADS, BODIES, LEGS][i])(x, any(TONES)));
}
