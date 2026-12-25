// Room codes: six characters a person can read aloud. The first one names the game,
// and whether the second sits in the first or second half of the alphabet says local or online.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0/O or 1/I/L

const HALF = 15;

export function makeCode(game, local = false, random = crypto.getRandomValues(new Uint8Array(5))) {
  const [mode, ...rest] = random;
  const second = local ? HALF + (mode % (ALPHABET.length - HALF)) : mode % HALF;
  return ALPHABET[game] + ALPHABET[second] + rest.map((n) => ALPHABET[n % ALPHABET.length]).join('');
}

// Accepts what people type: lower case, spaces, dashes, Persian or Arabic digits.
export function parseCode(text) {
  const code = String(text ?? '')
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15))
    .replace(/[\s-]/g, '')
    .toUpperCase();
  if (code.length !== 6 || [...code].some((c) => !ALPHABET.includes(c))) return null;
  return { code, game: ALPHABET.indexOf(code[0]), local: ALPHABET.indexOf(code[1]) >= HALF };
}

export const RETRY_MS = 3000;
const ATTEMPT_MS = 20000; // phones on mobile data can take well over ten seconds
export const GIVE_UP_TRIES = 60;
// A friend who sends nothing for this long is gone, even if the browser has not noticed.
export const SILENT_MS = 15000;

// What to do on each retry tick: 'create', 'reconnect', 'dial', 'giveUp' or null.
export function nextStep({ destroyed, disconnected, open, host, connected, pending, waited, tries }) {
  if (destroyed) return 'create';
  if (disconnected) return 'reconnect';
  if (host || connected || !open || waited < (pending ? ATTEMPT_MS : RETRY_MS)) return null;
  return tries >= GIVE_UP_TRIES ? 'giveUp' : 'dial';
}

// The second seat is free, or this is the friend who already holds it.
export const admits = (holder, token) => !holder || holder === token;

// PeerJS's own default lists relay (TURN) hosts that no longer resolve.
// shortcut: no relay, so some mobile networks and VPNs cannot connect; add a TURN entry here to fix that.
export const ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];

// The public PeerJS server shares one id space between all its apps.
export const peerId = (code) => `duoplay-${code}`;
