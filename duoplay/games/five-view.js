import { setText, apply } from '../i18n.js';

export const ui = {
  art: { '🪨': 'rock' },
  // Learning mode: point out where the opponent's fours can be completed.
  render({ grid, extra, view, prefs, result }) {
    const threats = prefs.warn && result === null ? view.threats : [];
    for (const i of threats) {
      grid.children[i].classList.add('warn');
      grid.children[i].dataset.label = 'fiveThreat';
    }
    if (threats.length) apply(grid);
    // Kept between draws so screen readers hear it change.
    let note = extra.querySelector('p');
    if (!note) {
      note = document.createElement('p');
      note.setAttribute('role', 'status');
      note.style.margin = '0'; // empty most of the time, so it must not leave a gap
      extra.append(note);
    }
    const key = threats.length ? 'fiveWarn' : '';
    if ((note.dataset.i18n ?? '') !== key) setText(note, key);
  },
};
