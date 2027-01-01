// Große Klappe: Abwechselnd überbieten, wie viele man nennen kann, bis jemand „Beweis es!“ sagt. Dann wird getippt.
import { isInt } from '../util.js';
import { TOPICS } from './topics.js';
import { find, bare } from './match.js';
export const BID = 20000, FIRST = 30000, JUDGE = 9000, SHOW = 16000, MAXBID = 30;
export const proveTime = (v) => Math.min(90, 15 + 4 * v) * 1000;
const top = (s) => Math.min(MAXBID, TOPICS[s.t].all ? TOPICS[s.t].list.length : MAXBID);
export const count = (s) => s.words.filter((w) => w.ok !== false).length;
function round(s, x) { Object.assign(s, { phase: 'bid', t: s.list[s.n], turn: (s.first + s.n) % 2, bid: 0, by: -1, words: [], got: null, ok: [false, false], ups: 0, deadline: x.now + FIRST }); }
function prove(s, x) { s.phase = 'prove'; s.turn = s.by; s.deadline = x.now + proveTime(s.bid); }
function show(s, x) {
  const good = count(s) >= s.bid, w = good ? s.by : 1 - s.by; s.got = good; s.pts[w]++; s.turn = null; if (good) { s.kept[s.by]++; s.big[s.by] = Math.max(s.big[s.by], s.bid); }
  const used = new Set(s.words.map((q) => q.i)), easy = TOPICS[s.t].list.map((e, i) => i).filter((i) => !used.has(i)); s.more = x.shuffle(easy.slice(0, 24)).slice(0, 5); s.phase = 'show'; s.deadline = x.now + SHOW;
}
function check(s, x, late) { // genug Wörter oder Zeit um: Erst entscheidet der andere über die unbekannten
  const open = s.words.some((w) => w.ok === null);
  if (count(s) < s.bid) { if (late) show(s, x); return; }
  if (open) { s.rest = late ? 0 : Math.max(0, s.deadline - x.now); s.phase = 'judge'; s.turn = 1 - s.by; s.deadline = x.now + JUDGE; } else show(s, x);
}
function judged(s, x) { // zurück zum Tippen, falls nach dem Streichen etwas fehlt und noch Zeit ist
  if (count(s) >= s.bid || s.rest < 2500) { show(s, x); return; } s.phase = 'prove'; s.turn = s.by; s.deadline = x.now + s.rest;
}
export default {
  options: { goal: { label: 'Punkte', values: [[2, '2'], [3, '3'], [5, '5']], def: 3, info: { 2: 'Wer zuerst 2 Punkte hat', 3: 'Wer zuerst 3 Punkte hat', 5: 'Wer zuerst 5 Punkte hat' } } },
  create(x) { const s = { list: x.fresh('brag', TOPICS.length, x.opt.goal * 2 - 1), n: 0, first: x.starter, goal: x.opt.goal, pts: [0, 0], kept: [0, 0], big: [0, 0], over: false }; round(s, x); return s; },
  action(s, p, a, x) {
    if (a.n !== s.n) return false;
    if (s.phase === 'show') { if (a.t !== 'next' || s.ok[p]) return false; s.ok[p] = true; if (s.ok[0] && s.ok[1]) this.timeout(s, x); return; }
    if (s.phase === 'bid') {
      if (s.turn !== p) return false;
      if (a.t === 'prove') { if (!s.bid) return false; prove(s, x); return; }
      if (a.t !== 'bid' || !isInt(a.v, s.bid + 1, top(s))) return false;
      s.bid = a.v; s.by = p; s.ups++; if (a.v === top(s)) { prove(s, x); return; } s.turn = 1 - p; s.deadline = x.now + BID; return;
    }
    if (a.t === 'judge') { // der andere streicht ein unbekanntes Wort oder winkt es durch
      if (p === s.by || !isInt(a.i, 0, s.words.length - 1) || s.words[a.i].ok !== null) return false; s.words[a.i].ok = a.ok === true;
      if (s.phase === 'judge' && !s.words.some((w) => w.ok === null)) judged(s, x); return;
    }
    if (s.phase !== 'prove' || p !== s.by) return false;
    if (a.t === 'stop') { show(s, x); return; }
    if (a.t !== 'word' || typeof a.w !== 'string' || a.w.length > 40) return false;
    const w = a.w.trim().replace(/[<>&]/g, ''), i = find(s.t, w); if (bare(w).length < 2) return false;
    if (i >= 0) { if (s.words.some((q) => q.i === i)) return false; s.words.push({ w: TOPICS[s.t].list[i][0], i, ok: true }); }
    else { if (TOPICS[s.t].all || s.words.some((q) => bare(q.w) === bare(w))) return false; s.words.push({ w: w[0].toUpperCase() + w.slice(1), i: -1, ok: null }); }
    if (count(s) >= s.bid) check(s, x, false);
  },
  timeout(s, x) {
    if (s.phase === 'show') { s.n++; if (Math.max(...s.pts) >= s.goal) { s.over = true; s.deadline = 0; } else round(s, x); }
    else if (s.phase === 'bid') { if (s.bid) prove(s, x); else this.action(s, s.turn, { t: 'bid', n: s.n, v: 3 }, x); }
    else if (s.phase === 'prove') check(s, x, true); else judged(s, x);
  },
  result: (s) => (s.over ? { winner: s.pts[0] > s.pts[1] ? 0 : 1, text: 'Genug angegeben für heute', best: s.big, rows: [['Punkte', ...s.pts], ['Wort gehalten', ...s.kept], ['Höchstes geschafftes Gebot', ...s.big]] } : null),
  view(s, p) {
    const T = TOPICS[s.t], sh = s.phase === 'show';
    return { phase: s.phase, n: s.n, t: s.t, e: T.e, q: T.q, all: T.all, top: top(s), turn: s.turn, bid: s.bid, by: s.by, points: s.pts, goal: s.goal, words: s.words, num: s.words.length, cnt: count(s), open: s.words.filter((w) => w.ok === null).length, got: s.got, ok: s.ok, more: sh ? s.more.map((i) => T.list[i][0]) : null, span: s.phase === 'prove' ? proveTime(s.bid) : 0 };
  },
};
