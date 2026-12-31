// The room: connection, invite link, score and voice. Each game lives in games/.
import { createXo } from './games/xo-view.js';
import { createRps } from './games/rps-view.js';
import { createDraw } from './games/draw-view.js';
import { createSnake } from './games/snake-view.js';
import { createBoard } from './games/board-view.js';
import { createFlick } from './games/flick-view.js';
import { four } from './games/four.js';
import { five } from './games/five.js';
import { flip } from './games/flip.js';
import { dots } from './games/dots.js';
import { memory } from './games/memory.js';
import { sticks } from './games/sticks.js';
import { mancala } from './games/mancala.js';
import { ships } from './games/ships.js';
import { dice } from './games/dice.js';
import { number } from './games/number.js';
import { nim } from './games/nim.js';
import { chomp } from './games/chomp.js';
import { domineering } from './games/domineering.js';
import { obstruct } from './games/obstruct.js';
import { clobber } from './games/clobber.js';
import { breakthrough } from './games/breakthrough.js';
import { flood } from './games/flood.js';
import { mines } from './games/mines.js';
import { isolation } from './games/isolation.js';
import { math } from './games/math.js';
import { chess } from './games/chess.js';
import { setText, show, toggle } from './i18n.js';
import { createVoice } from './voice.js';
import { makeCode, parseCode, peerId, nextStep, admits, GIVE_UP_TRIES, RETRY_MS, SILENT_MS, ICE_SERVERS } from './room.js';
import { say, muteButton } from './effects.js';
import { micPopup } from './mic-popup.js';
import { setName, setScore, stop as endClock } from './hud.js';
import { reactionBar, react } from './reactions.js';
import { createFeatures } from './features.js';
import { createBot, hasBot } from './bot.js';
import { ROBOT } from './games/features-data.js';
import { PARTY } from './games/party.js';
import { createParty } from './games/party-view.js';

const BOARD_GAMES = { four, five, flip, dots, memory, sticks, mancala, ships, dice, number, nim, chomp, domineering, obstruct, clobber, breakthrough, flood, mines, isolation, math };
const GAMES = {
  xo: createXo, rps: createRps, draw: createDraw, snake: createSnake,
  ...Object.fromEntries(Object.entries(BOARD_GAMES).map(([name, rules]) => [name, createBoard(rules, name)])),
  chess: createBoard(chess, 'chess'),
  soccer: createFlick('soccer'),
  pool: createFlick('pool'),
};
const $ = (id) => document.getElementById(id);
const features = createFeatures({ menu: $('menu-features') });
const params = new URLSearchParams(location.search);
const hash = new URLSearchParams(location.hash.slice(1));
// Game order is part of the room code: add new games at the end.
const NAMES = Object.keys(GAMES);
const RECOVERABLE = ['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id', 'peer-unavailable', 'webrtc'];
const NAME_MAX = 20;
const SAVE_VERSION = 2; // raise when a game's saved state changes shape

const myName = () => $('name').value.trim().slice(0, NAME_MAX);

// Lets the host tell a returning friend from a stranger.
function guestToken() {
  const fresh = String(Math.random()).slice(2);
  try {
    const token = sessionStorage.getItem('guest') ?? fresh;
    sessionStorage.setItem('guest', token);
    return token;
  } catch {
    return fresh;
  }
}

function drawQr(url) {
  $('qr').hidden = !window.qrcode; // the code and link still work without it
  if ($('qr').hidden) return;
  const qr = window.qrcode(0, 'M'); // 0: smallest size that fits
  qr.addData(url);
  qr.make();
  $('qr').innerHTML = qr.createSvgTag({ scalable: true, margin: 16, cellSize: 4 });
}

// Shows the rules window, then carries on once it is closed.
function explain(name, then) {
  setText($('help-title'), name);
  setText($('help-text'), `${name}Help`);
  $('help').onclose = then ?? null;
  $('help').showModal();
}

$('version').onclick = () => {
  setText($('help-title'), 'whatsNew');
  setText($('help-text'), 'changes');
  $('help').onclose = null;
  $('help').showModal();
};

// First time only, and before the room opens, so reading never eats into a running game.
function learn(name, then) {
  try {
    if (localStorage.getItem(`seen-${name}`)) return then();
    localStorage.setItem(`seen-${name}`, '1');
  } catch { /* private mode: show the rules every time */ }
  explain(name, then);
}

let wakeLock = null;
// Phones turn the screen off mid-game otherwise. The lock ends whenever the page is hidden.
async function stayAwake() {
  if (wakeLock && !wakeLock.released) return;
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* low battery or not allowed */ }
}

// A group game: one phone, so no room, robot, voice or scoreboard of two.
function startParty(key, resume = false) {
  $('menu').hidden = true;
  $('party').hidden = false;
  document.body.classList.add('playing');
  setText($('party-title'), key);
  $('party-how').onclick = () => explain(key);
  history.replaceState(null, '', `#party=${key}`);
  createParty({ root: $('party-play'), key, myName: myName(), resume });
  stayAwake();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') stayAwake(); });
}

// `bot` is the robot's level when playing alone: no room, voice or reactions then.
function start(first, joined, resumed, bot) {
  let name = first;
  $('how').onclick = () => explain(name);
  $('menu').hidden = true;
  $('game').hidden = false;
  if (!bot) {
    say('connecting');
    if (!window.Peer) return say('noLibrary');
  }

  const host = !joined;
  let code = bot ? 'bot' : joined ?? resumed ?? makeCode(NAMES.indexOf(name), $('local').checked);
  const local = !bot && parseCode(code).local;
  // A local room uses no outside STUN or relay servers, so only devices on the same network can connect.
  const options = { config: { iceServers: local ? [] : ICE_SERVERS } };
  $('mode').hidden = !!bot;
  setText($('mode'), local ? 'localMode' : 'onlineMode');
  // The code stays in the address, so a page the phone reloaded reopens the same room.
  const remember = () => { if (host) history.replaceState(null, '', bot ? `#bot=${name}` : `#host=${code}&game=${name}`); };
  remember();
  const token = host ? null : guestToken();
  let peer = null;
  let conn = null;
  if (!bot) reactionBar($('emoji'), (i) => conn?.send({ app: 'emoji', i }));
  let guest = null; // token of the friend holding the second seat
  let attempt = null;
  let attemptAt = 0;
  let tries = 0;
  let taken = 0;
  let heardAt = 0;
  let refused = 0;
  let foeName = '';

  const voice = bot ? null : createVoice(() => peer, () => conn?.peer, { button: $('mic'), hear: $('hear'), note: $('voice-note') });
  const create = () => GAMES[name]({
    root: $('play'),
    host,
    say,
    send: (msg) => conn?.send(msg),
    score: (mine, theirs) => setScore(mine, theirs, name === 'draw'),
  });
  let game = create();
  if (resumed) {
    try {
      const saved = JSON.parse(sessionStorage.getItem('match'));
      if (saved?.v === SAVE_VERSION && saved.code === code && saved.name === name) game.load(saved.data);
    } catch { /* nothing usable was saved: start fresh */ }
  }
  const keep = () => {
    if (!host) return;
    try { sessionStorage.setItem('match', JSON.stringify({ v: SAVE_VERSION, code, name, data: game.save() })); } catch { /* this page only */ }
  };
  function change(next) {
    if (next === name || !Object.hasOwn(GAMES, next)) return;
    game.stop();
    endClock();
    name = next;
    setScore(0, 0, false);
    game = create();
    $('switch').value = name;
    remember();
    if (conn) game.start();
    extras.changed();
  }
  // The host changes the game for both.
  function pick(next) {
    conn?.send({ app: 'game', name: next });
    change(next);
  }
  $('switch').value = name;
  choices.forEach((o) => { o.disabled = !!bot && !hasBot(o.value); });
  $('switch').onchange = () => pick($('switch').value);
  const extras = features.room({
    root: $('features'),
    host,
    send: (msg) => conn?.send({ ...msg, app: 'feature' }),
    game: () => name,
    games: bot ? NAMES.filter(hasBot) : NAMES,
    solo: !!bot,
    change: (next) => { if (host) pick(next); },
    names: () => ({ me: myName(), foe: foeName }), // '' for a friend with no name
    resumed: !!resumed,
  });
  $('play').hidden = true;
  if (bot) return playRobot();
  // Voice needs an opponent, but is shown from the start so players know it is there.
  const voiceReady = (ready) => {
    $('mic').disabled = !ready;
    setText($('voice-note'), ready ? '' : 'micWait');
  };
  $('voice').hidden = false;
  voiceReady(false);

  function drop() {
    conn = null;
    game.stop();
    // Nothing may be played or restarted while the friend is gone.
    $('play').inert = true;
    voice.stop();
    voiceReady(false);
    $('emoji').hidden = $('switcher').hidden = true;
    extras.disconnected();
  }

  // The friend is gone: free the seat; a guest dials again on the next tick.
  function lost(c) {
    if (c !== conn) return;
    drop();
    guest = null;
    attempt = null;
    if (host) $('invite').hidden = false;
    say('left');
    c.close();
  }

  function fromApp(msg) {
    if (msg.app === 'game' && !host && typeof msg.name === 'string') change(msg.name);
    if (msg.app === 'emoji') react('foe', msg.i);
    if (msg.app === 'feature') extras.data(msg);
    if (msg.app === 'name' && typeof msg.name === 'string') {
      foeName = msg.name.trim().slice(0, NAME_MAX);
      setName('foe', foeName);
    }
  }

  // The opponent is here: show the board and start.
  function seat() {
    $('invite').hidden = true;
    $('play').hidden = false;
    $('play').inert = false;
    $('switcher').hidden = !host;
    $('hud').hidden = false;
    document.body.classList.add('playing');
    setName('me', myName());
    setName('foe', foeName = '');
    conn.send({ app: 'name', name: myName() });
    if (host) conn.send({ app: 'game', name });
    game.start();
    extras.connected();
  }

  function receive(msg) {
    if (msg.app) fromApp(msg); else game.data(msg);
  }

  function attach(c) {
    c.on('open', () => {
      const old = conn;
      if (old) drop();
      conn = c;
      heardAt = Date.now();
      old?.close();
      tries = 0;
      voiceReady(true);
      $('emoji').hidden = false;
      seat();
      setTimeout(voice.resume, 1000); // give the other side time to see the connection
    });
    c.on('data', (msg) => {
      if (c !== conn || !msg || typeof msg !== 'object') return;
      heardAt = Date.now();
      // The host may still be holding our old connection, so try a few more times.
      if (msg.full && !host) { if (++refused > 6) tries = GIVE_UP_TRIES; drop(); attempt = null; return say('roomFull'); }
      receive(msg);
    });
    c.on('close', () => lost(c));
  }

  function dial() {
    attempt?.close();
    attempt = peer.connect(peerId(code), { reliable: true, metadata: { token } });
    attemptAt = Date.now();
    attach(attempt);
  }

  function showInvite() {
    $('code').textContent = code;
    $('link').value = `${location.origin}${location.pathname}?room=${code}`;
    drawQr($('link').value);
    $('invite').hidden = false;
    say('waiting');
  }

  function connect() {
    peer = host ? new Peer(peerId(code), options) : new Peer(options);
    voice.listen(peer);
    peer.on('open', () => {
      taken = 0;
      if (conn) return;
      if (host) showInvite(); else dial();
    });
    peer.on('error', (e) => {
      if (!RECOVERABLE.includes(e.type)) return say('peerError', { type: e.type });
      // The server may still hold our id from before; if it never frees it, take a new code.
      if (e.type === 'unavailable-id' && ++taken > 20) code = makeCode(NAMES.indexOf(name), local);
      if (e.type === 'peer-unavailable') attempt = null;
      if (!conn) say(e.type === 'peer-unavailable' ? 'waitingHost' : 'reconnecting');
    });
    peer.on('connection', (c) => {
      const from = c.metadata?.token;
      // Only a live connection holds the seat: a half-made one from a closed tab must not lock the friend out.
      if (!host || !admits(conn && guest, from)) {
        return c.on('open', () => { c.send({ full: true }); setTimeout(() => c.close(), 500); });
      }
      guest = from;
      attach(c);
    });
  }

  // Phones suspend the page while another app is open, which drops the server connection.
  function recover() {
    const step = nextStep({
      destroyed: peer.destroyed, disconnected: peer.disconnected, open: peer.open,
      host, connected: !!conn, pending: !!attempt, waited: Date.now() - attemptAt, tries,
    });
    if (step === 'create') connect();
    if (step === 'reconnect') peer.reconnect();
    if (step === 'giveUp') say(local ? 'localFailed' : 'roomGone');
    if (step === 'dial') { tries += 1; dial(); if (tries > 2) say('noRoute'); }
  }

  function tick() {
    keep();
    if (conn && Date.now() - heardAt > SILENT_MS) lost(conn);
    conn?.send({ app: 'ping' });
    recover();
  }

  function wake() {
    tries = 0;
    heardAt = Date.now(); // our own timers were paused, so give the friend time to be heard
    stayAwake();
    recover();
  }

  // The robot is in this page: no room to open or recover, only the match to save for a reload.
  function playRobot() {
    conn = createBot(name, { level: bot, reply: receive });
    seat();
    // The robot sends no name: its own is a string key, so it follows the page's language.
    foeName = ROBOT;
    setText($('foe-name'), 'robotName');
    stayAwake();
    setInterval(keep, RETRY_MS);
    addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') stayAwake(); else keep();
    });
  }

  connect();
  stayAwake();
  setInterval(tick, RETRY_MS);
  addEventListener('pagehide', keep);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') wake(); else keep();
  });
  // Moving between Wi-Fi and mobile data can leave a dead server socket that still looks open.
  addEventListener('online', () => {
    if (!peer.destroyed && !peer.disconnected) peer.disconnect();
    wake();
  });
}

// Who to play with, and how good the robot is; both are remembered.
const recall = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch { /* this page only */ } };
const robotLevel = () => ($('level-easy').checked ? 'easy' : 'normal');
const withRobot = () => $('vs-bot').checked;
const markCards = () => document.querySelectorAll('[data-game]').forEach((b) => { b.disabled = withRobot() && !hasBot(b.dataset.game); });
const inGroup = () => $('in-group').checked;
$('vs-bot').checked = recall('against') === 'bot';
$('in-group').checked = recall('against') === 'group';
$('level-easy').checked = recall('level') === 'easy';
$('against').onchange = () => { store('against', withRobot() ? 'bot' : inGroup() ? 'group' : 'friend'); markCards(); };
$('level').onchange = () => store('level', robotLevel());
markCards();
document.querySelectorAll('[data-game]').forEach((b) => {
  b.onclick = () => learn(b.dataset.game, () => start(b.dataset.game, null, null, withRobot() ? robotLevel() : null));
});
document.querySelectorAll('[data-party]').forEach((b) => {
  b.onclick = () => learn(b.dataset.party, () => startParty(b.dataset.party));
});
$('lang').onclick = toggle;
muteButton($('mute'));
try { $('name').value = localStorage.getItem('name') ?? ''; } catch { /* private mode */ }
$('name').onchange = () => { try { localStorage.setItem('name', myName()); } catch { /* this page only */ } };
const choices = NAMES.map((key) => {
  const option = new Option('', key);
  option.dataset.i18n = key;
  return option;
});
$('switch').replaceChildren(...choices);
navigator.serviceWorker?.register('sw.js').catch((e) => console.warn('offline cache unavailable', e));
const root = document.documentElement;
const system = matchMedia('(prefers-color-scheme: light)');
const systemTheme = () => (system.matches ? 'light' : 'dark');
const themeIcon = () => { $('theme').textContent = root.dataset.theme === 'light' ? '🌙' : '☀️'; };
$('theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  // Switching back to the browser's own mode forgets the choice, so the page follows the browser again.
  try {
    if (root.dataset.theme === systemTheme()) localStorage.removeItem('theme');
    else localStorage.setItem('theme', root.dataset.theme);
  } catch { /* lasts for this page only */ }
  themeIcon();
};
system.onchange = () => {
  try { if (localStorage.getItem('theme')) return; } catch { /* nothing saved */ }
  root.dataset.theme = systemTheme();
  themeIcon();
};
themeIcon();
show();
$('link').onfocus = (e) => e.target.select();
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('link').value);
    setText($('copy'), 'copied');
    setTimeout(() => { setText($('copy'), 'copy'); }, 2000);
  } catch {
    $('link').select();
    setText($('copy'), 'copyByHand');
  }
};
$('share').hidden = !navigator.share;
$('share').onclick = () => navigator.share({ title: 'DuoPlay', url: $('link').value }).catch(() => {}); // closing the sheet rejects

function join(text) {
  const parsed = parseCode(text);
  const name = parsed && NAMES[parsed.game];
  if (name) learn(name, () => start(name, parsed.code));
  return !!name;
}
$('join').onsubmit = (e) => {
  e.preventDefault();
  $('join-error').hidden = join($('join').elements.code.value);
};

const resumed = parseCode(hash.get('host'));
const resumedGame = hash.get('game');
const robotGame = hash.get('bot'); // a reloaded match against the robot
const resumedRobot = Object.hasOwn(GAMES, robotGame ?? '') && hasBot(robotGame);
const resumedParty = Object.hasOwn(PARTY, hash.get('party') ?? '') ? hash.get('party') : null;
// No microphone question when there is nobody to talk to.
const alone = resumed || resumedRobot || resumedParty || navigator.onLine === false || ((withRobot() || inGroup()) && !params.has('room'));
const asked = alone ? Promise.resolve() : micPopup();
if (params.has('room')) asked.then(() => { $('join-error').hidden = join(params.get('room')); });
else if (resumed) {
  const name = Object.hasOwn(GAMES, resumedGame) ? resumedGame : NAMES[resumed.game];
  if (name) start(name, null, resumed.code);
} else if (resumedRobot) start(robotGame, null, 'bot', robotLevel());
else if (resumedParty) startParty(resumedParty, true);
