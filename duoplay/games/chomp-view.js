// The squares just eaten are chewed away.
export const ui = {
  render({ grid, changed, fresh, motion }) {
    if (!fresh || !motion) return;
    for (const i of changed) grid.children[i]?.classList.add('chomped');
  },
};
