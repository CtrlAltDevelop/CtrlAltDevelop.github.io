// The game screen's scoreboard: players, scores, whose turn it is and the clocks.
import { setText } from './i18n.js';

const DRAW_SECONDS = 60;
// Statuses shown before or between games; anything else means a match is running.
const IDLE = ['connecting', 'waiting', 'waitingHost', 'reconnecting', 'noLibrary', 'localFailed', 'roomGone', 'roomFull', 'peerError', 'noRoute'];
const OUTCOMES = { won: 'win', lost: 'loss', tie: 'draw', bothLost: 'draw', correct: 'team', timeUp: 'team' };
const listeners = [];
// Called once when a match ends, on each player's own page: { result: 'win'|'loss'|'draw'|'team', key, params, ms }.
export const onResult = (fn) => { listeners.push(fn); };
export const FINAL = ['won', 'lost', 'tie', 'bothLost', 'correct', 'timeUp'];
const $ = (id) => document.getElementById(id);
let startedAt = 0;
let ticker = null;

export const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
export const matchTime = () => $('timer').textContent;

export function setName(side, name) {
  const el = $(`${side}-name`);
  if (!name) return setText(el, side === 'me' ? 'you' : 'friendName');
  delete el.dataset.i18n;
  el.textContent = name;
}

export function setScore(mine, theirs, team) {
  $('hud').dataset.team = team ? '1' : '';
  for (const [id, value] of [['me-score', mine], ['foe-score', theirs]]) {
    const el = $(id);
    if (el.textContent === String(value)) continue;
    el.textContent = value;
    // Restart the bump animation.
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }
}

export const scoreLine = () => `${$('me-score').textContent} : ${$('foe-score').textContent}`;

// The shrinking bar for a turn; the CSS animation does the counting.
export function countdown(seconds) {
  const bar = $('timebar');
  bar.classList.remove('run');
  bar.hidden = !seconds;
  if (!seconds) return;
  void bar.offsetWidth;
  bar.style.setProperty('--secs', `${seconds}s`);
  bar.classList.add('run');
}

// Also called when the game changes, so an abandoned match is not timed into the next one.
export function stop() {
  clearInterval(ticker);
  ticker = null;
}

export function onStatus(key, params) {
  $('hud').dataset.turn = key.startsWith('yourTurn') ? 'me' : key.startsWith('foeTurn') ? 'foe' : '';
  $('timebar').hidden = key !== 'clock';
  $('timebar').classList.remove('run');
  if (key === 'clock') $('timebar').style.setProperty('--left', params.s / DRAW_SECONDS);
  if (FINAL.includes(key)) {
    // Only a match that was running counts: a result shown again after a reconnect is not a new one.
    if (ticker) listeners.forEach((fn) => fn({ result: OUTCOMES[key], key, params, ms: Date.now() - startedAt }));
    return stop();
  }
  if (key === 'left') return stop();
  if (IDLE.includes(key) || ticker) return;
  startedAt = Date.now();
  $('timer').textContent = clockText(0);
  ticker = setInterval(() => { $('timer').textContent = clockText(Math.floor((Date.now() - startedAt) / 1000)); }, 1000);
}
