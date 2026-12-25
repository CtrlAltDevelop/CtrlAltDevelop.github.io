// The block spreads over the squares a new mark has just closed. CSS stops it for reduced motion.
export const ui = {
  render({ grid, view, changed, fresh, previous }) {
    if (!fresh || !previous) return;
    for (const i of changed) if (view.cells[i].t === '·' && previous.cells[i].t === '') grid.children[i].classList.add('spread');
  },
};
