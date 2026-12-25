// The piece that just moved hops over from where it was and crushes the one it took.
export const ui = {
  render({ grid, view, previous, motion }) {
    if (!motion || !previous || !view.last || String(previous.last) === String(view.last)) return;
    const [from, to] = view.last;
    const cell = grid.children[to];
    cell.style.setProperty('--dx', (from % view.cols) - (to % view.cols));
    cell.style.setProperty('--dy', Math.floor(from / view.cols) - Math.floor(to / view.cols));
    cell.classList.add('hop');
  },
};
