import { setText } from '../i18n.js';

const CORNERS = [56, 7];
const STEP_MS = 60;
const away = (i, from) => Math.abs((i % 8) - (from % 8)) + Math.abs(Math.floor(i / 8) - Math.floor(from / 8));

export const ui = {
  render({ root, grid, view, previous, fresh, motion, prefs }) {
    // Colour-blind mode: a symbol on every colour, on the board and in the line above it.
    grid.classList.toggle('symbols', !!prefs.symbols);
    if (prefs.symbols) {
      const [key, params] = view.info;
      setText(root.querySelector('.info'), key, { ...params, x: params.x + view.marks[0], y: params.y + view.marks[1] });
    }
    if (!fresh || !motion || !previous) return;
    // Newly taken squares light up in a wave that leaves the owner's corner.
    CORNERS.forEach((corner, p) => {
      const taken = view.cells.flatMap((c, i) => (c.k === `p${p}` && previous.cells[i].k !== c.k ? [i] : []));
      const first = Math.min(...taken.map((i) => away(i, corner)));
      for (const i of taken) {
        const cell = grid.children[i];
        cell.classList.remove('pop');
        cell.animate(
          [{ transform: 'scale(.3)', filter: 'brightness(2)' }, { transform: 'scale(1.15)' }, { transform: 'none', filter: 'none' }],
          { duration: 350, delay: (away(i, corner) - first) * STEP_MS, fill: 'backwards', easing: 'ease-out' },
        );
      }
    });
  },
};
