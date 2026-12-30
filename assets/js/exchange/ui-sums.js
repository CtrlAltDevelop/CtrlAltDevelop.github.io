/* The sums of the exchange's interface: reading what a visitor types, and what an order costs. No page here, so node can test it. */
export const toCents = (s) => Math.round(+s * 100);

/* What was typed as a plain decimal string for the desk, or null. Persian and Arabic digits are fine. A single point or comma is the decimal
   mark, unless exactly three digits follow it and it is what this language puts between thousands (`group`). */
export function readNumber(text, group = ',') {
  let s = String(text).replace(/[\u06F0-\u06F9\u0660-\u0669]/g, (d) => d.charCodeAt(0) & 15).replace(/[\s\u00A0\u202F\u066C]/g, '');
  if (s.includes('\u066B')) s = s.replace(/[.,]/g, '').replace('\u066B', '.');
  const marks = s.match(/[.,]/g) || [], last = marks[marks.length - 1];
  if (marks.length) {
    const at = s.lastIndexOf(last), whole = marks.length > 1 ? marks.every((m) => m === last) : last === group && s.length - at - 1 === 3;
    s = whole ? s.replace(/[.,]/g, '') : s.slice(0, at).replace(/[.,]/g, '') + '.' + s.slice(at + 1);
  }
  return /^\d{1,7}(\.\d{1,8})?$/.test(s) ? s : null;
}

/* what a market buy of `units` costs, in cents, walking up the sellers [[price, qty]]; null when they do not have that many */
export function costOf(units, asks) {
  let cost = 0;
  for (const [price, qty] of asks) { const n = Math.min(units, +qty); cost += n * toCents(price); units -= n; if (!units) return cost; }
  return units ? null : cost;
}
/* how many units `cash` cents buy from them */
export function canBuy(cash, asks) {
  let units = 0;
  for (const [price, qty] of asks) { const n = Math.min(+qty, Math.floor(cash / toCents(price))); units += n; cash -= n * toCents(price); if (n < +qty) break; }
  return units;
}
/* a part of the most you can afford, in whole units and at least one */
export const share = (most, part) => (most > 0 ? Math.max(1, Math.floor(most * part)) : 0);
/* the start and the end of a fingerprint: enough to compare by eye */
export const shortHash = (h) => (h ? h.slice(0, 12) + '…' + h.slice(-6) : '');
