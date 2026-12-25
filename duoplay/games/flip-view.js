import { DISC } from './board.js';

const STEP_MS = 90;

export const ui = {
  // Turned discs flip one after another, outwards from the new one.
  render({ grid, view, previous, changed, fresh, motion }) {
    if (!fresh || !motion || !previous) return;
    const placed = changed.find((i) => previous.cells[i].t === '');
    if (placed === undefined) return;
    const size = view.cols;
    for (const i of changed) {
      const was = previous.cells[i].t;
      if (!was) continue;
      const away = Math.max(Math.abs((i % size) - (placed % size)), Math.abs(Math.floor(i / size) - Math.floor(placed / size)));
      const cell = grid.children[i];
      cell.classList.remove('pop');
      cell.classList.add('turning', was === DISC[0] ? 'from0' : 'from1');
      cell.style.setProperty('--delay', `${away * STEP_MS}ms`);
    }
  },
};
