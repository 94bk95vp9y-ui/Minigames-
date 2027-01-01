// Gerätespeicher. Funktioniert auch, wenn der Browser ihn verbietet (dann nur bis zum Neuladen).
const mem = new Map();
const P = 'wirzwei:';
export const store = {
  get(k) { try { const v = localStorage.getItem(P + k); return v === null ? mem.get(k) ?? null : JSON.parse(v); } catch { return mem.get(k) ?? null; } },
  set(k, v) { mem.set(k, structuredClone(v)); try { localStorage.setItem(P + k, JSON.stringify(v)); } catch { /* nur im Speicher */ } },
  // Was schon dran war, merkt sich das Gerät über alle Räume hinweg. So kommen Fragen und Wörter auch in neuen Räumen nicht gleich wieder.
  seen(v) { const m = this.get('seen'); return m?.v === v ? m.m : {}; },
  del(k) { mem.delete(k); try { localStorage.removeItem(P + k); } catch { /* egal */ } },
};
