// Result window, sounds and vibration.
import { setText } from './i18n.js';
import { onStatus, scoreLine, matchTime, FINAL } from './hud.js';

const ENDINGS = { won: '🏆', handWon: '🎉', correct: '🎉', lost: '💔', handLost: '💔', timeUp: '⏰', tie: '🤝', handTie: '🤝', bothLost: '💥' };
const CHEERS = ['won', 'handWon', 'correct'];
const POPUP_MS = 2500;
const FLASH_MS = 1600;
const STARS = { won: 3, correct: 3, tie: 2 };
const TURN_KEYS = ['yourTurn', 'yourTurnAs'];
const TUNES = {
  react: [880, 1175], turn: [660], cheer: [523, 659, 784], other: [330, 247],
  move: [440], tick: [1200], good: [660, 880], bad: [220, 160], coin: [988, 1319], drop: [300, 200],
  capture: [520, 260], bite: [180, 140], splash: [500, 350, 250], boom: [120, 80, 55],
};
const BUZZ = { react: 60, turn: 60, cheer: [80, 60, 80], other: [80, 60, 80] };
const $ = (id) => document.getElementById(id);
let popupTimer = null;
let audio = null;
let muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch { /* private mode */ }

// Browsers only allow sound after a tap. (Optional call: rule tests load this without a page.)
globalThis.addEventListener?.('pointerdown', () => {
  audio ??= window.AudioContext ? new AudioContext() : null;
  audio?.resume();
});

export function muteButton(button) {
  const icon = () => { button.textContent = muted ? '🔇' : '🔊'; button.setAttribute('aria-pressed', String(muted)); };
  button.onclick = () => {
    muted = !muted;
    try { localStorage.setItem('muted', muted ? '1' : '0'); } catch { /* this page only */ }
    icon();
  };
  icon();
}

export const chime = () => play('react');

// A game sound: a name from TUNES, or a list of pitches in hertz. Silent when muted.
export const sfx = (tune) => play(tune);
export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// A banner for something that happens mid-game, such as a goal. It does not touch the status.
let flashTimer = null;
export function flash(key, good) {
  const banner = $('flash');
  clearTimeout(flashTimer);
  setText(banner, key);
  banner.hidden = true;
  void banner.offsetWidth; // restart the animation
  banner.hidden = false;
  flashTimer = setTimeout(() => { banner.hidden = true; }, FLASH_MS);
  play(good ? 'cheer' : 'other');
}

function play(tune) {
  if (muted) return;
  if (Object.hasOwn(BUZZ, tune)) navigator.vibrate?.(BUZZ[tune]);
  if (audio?.state !== 'running') return;
  (Array.isArray(tune) ? tune : TUNES[tune] ?? []).forEach((hz, i) => {
    const at = audio.currentTime + i * 0.12;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    tone.connect(gain).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.2);
  });
}

// Round results flash and let taps through; the end of a match stays until answered.
function celebrate(key, params) {
  const box = $('result');
  clearTimeout(popupTimer);
  box.hidden = !ENDINGS[key];
  if (box.hidden) return;
  const final = FINAL.includes(key);
  box.classList.toggle('final', final);
  $('result-notes').hidden = !final; // filled by features.js
  $('result-icon').textContent = ENDINGS[key];
  setText($('result-text'), key, params);
  const stars = STARS[key] ?? 1;
  $('result-stars').textContent = final ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
  // Views update the score and their "play again" button just after announcing the result.
  setTimeout(() => {
    $('result-score').textContent = scoreLine();
    $('result-time').textContent = final ? `⏱ ${matchTime()}` : '';
    const again = $('play').querySelector('.again');
    $('result-again').hidden = !final || !again || again.hidden;
    $('result-close').hidden = !final;
    $('result-again').onclick = () => { box.hidden = true; again.click(); };
    $('result-close').onclick = () => { box.hidden = true; };
  });
  const confetti = Array.from({ length: CHEERS.includes(key) ? 60 : 0 }, (_, i) => {
    const piece = document.createElement('i');
    piece.style.cssText = `left:${Math.random() * 100}%;background:hsl(${i * 47} 90% 65%);animation-delay:${Math.random() * 0.8}s`;
    return piece;
  });
  $('confetti').replaceChildren(...confetti);
  if (!final) popupTimer = setTimeout(() => { box.hidden = true; }, POPUP_MS);
}

export function say(key, params) {
  const changed = $('status').dataset.i18n !== key;
  setText($('status'), key, params);
  onStatus(key, params);
  if (!changed) return;
  celebrate(key, params);
  if (ENDINGS[key]) play(CHEERS.includes(key) ? 'cheer' : 'other');
  else if (TURN_KEYS.includes(key)) play('turn');
}
