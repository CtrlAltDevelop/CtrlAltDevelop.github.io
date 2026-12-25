const SPIN_MS = 600;

export const ui = {
  // The board visibly turns over when somebody spins it.
  render({ grid, view, previous, fresh, motion }) {
    if (motion && fresh && previous && view.spun !== previous.spun) grid.animate?.([{ rotate: '180deg' }, { rotate: '0deg' }], SPIN_MS);
  },
};
