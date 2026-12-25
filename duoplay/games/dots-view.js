// An edge changes by class alone, and dots and lines are drawn by CSS, not as faces.
export const ui = {
  plain: true,
  face: (c) => [c.t, c.k],
  // The stylesheet lays out as many rows and columns as there are boxes.
  render({ grid, view }) {
    grid.style.setProperty('--n', (view.cols - 1) / 2);
  },
};
