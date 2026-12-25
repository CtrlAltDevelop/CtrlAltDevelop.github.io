// The missile falling on what was shot, and ships going down.
export const ui = {
  render({ root, grid, view, fresh, motion }) {
    const { blast } = view;
    if (!fresh || !motion || !blast) return;
    const board = blast.own ? root.querySelector('.own') : grid;
    blast.cells.forEach((i) => board.children[i]?.classList.add('missile'));
    blast.sunk.forEach((i) => board.children[i]?.classList.add('sinking'));
  },
};
