// Quick reactions: a speech bubble on the sender's card and a burst of the emoji.
import { setText, apply } from './i18n.js';
import { chime } from './effects.js';

export const REACTIONS = [['👏', 'reactBravo'], ['😂', 'reactLaugh'], ['😮', 'reactWow'], ['😢', 'reactSad'],
  ['😡', 'reactAngry'], ['🔥', 'reactFire'], ['⏳', 'reactHurry'], ['❤️', 'reactLove']];
const SHOW_MS = 2200;
const COOLDOWN_MS = 1200; // one reaction at a time, both ways
const PIECES = 14;
const $ = (id) => document.getElementById(id);
const last = { me: 0, foe: 0 };
const timers = {};

export const isReaction = (i) => Number.isInteger(i) && i >= 0 && i < REACTIONS.length;

function show(side, i) {
  const [face, key] = REACTIONS[i];
  const bubble = $(`${side}-bubble`);
  clearTimeout(timers[side]);
  const words = document.createElement('span');
  setText(words, key);
  bubble.replaceChildren(face, ' ', words);
  bubble.hidden = false;
  timers[side] = setTimeout(() => { bubble.hidden = true; }, SHOW_MS);
  const burst = Array.from({ length: PIECES }, () => {
    const piece = document.createElement('i');
    piece.textContent = face;
    piece.style.cssText = `left:${(side === 'me' ? 0 : 50) + Math.random() * 45}%;font-size:${1.4 + Math.random() * 2}rem;animation-delay:${Math.random() * 0.5}s`;
    piece.onanimationend = () => piece.remove();
    return piece;
  });
  $('burst').append(...burst);
  chime();
}

// Returns false while this side is still cooling down.
export function react(side, i) {
  if (!isReaction(i) || Date.now() - last[side] < COOLDOWN_MS) return false;
  last[side] = Date.now();
  show(side, i);
  return true;
}

export function reactionBar(box, send) {
  box.replaceChildren(...REACTIONS.map(([face, key], i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: face });
    b.dataset.label = key;
    b.onclick = () => { if (react('me', i)) send(i); };
    return b;
  }));
  apply(box);
}
