/* The rules of the street, without anything from Cloudflare, so that test.mjs can run them in node. */
export const PEOPLE = 24;                  // in one street; the next one starts a new street
export const STREETS = 5;                  // 120 people at once; more would let one flood use up the day's free quota
export const FLUSH_MS = 200;               // at most five broadcasts a second per street
export const IDLE_MS = 15 * 60_000;        // no step and no gesture for this long: the line is closed
export const SILENT_MS = 3 * 60_000;       // no sign of life at all: the browser is gone. The page pings every 45 s
export const SWEEP_MS = 5 * 60_000;
export const INVITE_MS = 50_000;           // the page gives up after 45 s
export const INVITE_GAP_MS = 8_000;
export const WAVE_GAP_MS = 2_000;          // between two gestures of one person
export const NAMES = 48, TINTS = 7;        // both lists live in assets/js/live.js: only a number travels
const GESTURES = 4, MAX_CHARS = 48;
const BURST = 20, PER_SECOND = 3, ABUSE = -40;

const ID = /^[a-z0-9]{8}$/;
const bit = (v) => v === 0 || v === 1;
const pick = (chars, n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => chars[b % chars.length]).join('');
export const makeId = () => pick('abcdefghijklmnopqrstuvwxyz0123456789', 8);

/* A DuoPlay room (duoplay/room.js): the first sign is the game, 6 = Four in a row; the second, from the first half, says "online".
   It is made here, so a visitor can never send another one an address or a word of his own. */
const SIGNS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const makeCode = () => '6' + pick(SIGNS.slice(0, 15), 1) + pick(SIGNS, 4);

/* What a visitor may say; anything else is null and ends the connection.
   ["m", x, riding, outside, carries]  ["g", gesture, to or ""]  ["i", id] invite  ["a", id] accept  ["d", id] decline or take back */
export function read(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_CHARS) return null;
  let m; try { m = JSON.parse(raw); } catch (e) { return null; }
  if (!Array.isArray(m)) return null;
  const [kind, a, b, c, d] = m;
  if (kind === 'm') return m.length === 5 && typeof a === 'number' && a >= 0 && a <= 1 && bit(b) && bit(c) && bit(d) ? { kind, x: Math.round(a * 1000) / 1000, riding: b, out: c, take: d } : null;
  if (kind === 'g') return m.length === 3 && Number.isInteger(a) && a >= 0 && a < GESTURES && (b === '' || ID.test(b)) ? { kind, gesture: a, id: b } : null;
  return ['i', 'a', 'd'].includes(kind) && m.length === 2 && typeof a === 'string' && ID.test(a) ? { kind, id: a } : null;
}

/* a bucket of messages that fills up again: below zero they are not passed on, far below it is abuse */
export const FULL = BURST;
export const spend = (left, ms) => Math.min(BURST, left + ms / 1000 * PER_SECOND) - 1;
export const isAbuse = (left) => left < ABUSE;
