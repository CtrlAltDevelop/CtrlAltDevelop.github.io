// Progress bars under a game. { key, mine, theirs, max } compares the two sides;
// { key, value, max } is one shared count.
import { setText } from '../i18n.js';

const el = (tag, className) => Object.assign(document.createElement(tag), { className });

function bar(value, max, side) {
  const row = el('div', `meter ${side}`);
  const track = el('span', 'track');
  track.style.setProperty('--fill', Math.min(1, value / max));
  const number = el('b', '');
  number.textContent = value;
  row.append(track, number);
  return row;
}

export function showMeters(box, meters = []) {
  box.replaceChildren(...meters.flatMap(({ key, mine, theirs, value, max }) => {
    const title = el('p', 'meter-title');
    setText(title, key);
    return value === undefined ? [title, bar(mine, max, 'me'), bar(theirs, max, 'foe')] : [title, bar(value, max, 'all')];
  }));
}
