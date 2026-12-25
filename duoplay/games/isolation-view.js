// A removed square shakes and falls into its hole.
export const ui = {
  render({ grid, view, previous, fresh, motion, sfx }) {
    if (!fresh || !previous) return;
    const fallen = view.cells.flatMap((c, i) => (c.t === '✖' && previous.cells[i].t !== '✖' ? [i] : []));
    if (!fallen.length) return;
    sfx('drop');
    if (!motion) return;
    for (const i of fallen) {
      grid.children[i].classList.remove('pop');
      grid.children[i].animate([
        { transform: 'none', filter: 'brightness(2)' },
        { transform: 'rotate(-12deg) scale(1.1)' },
        { transform: 'rotate(12deg) scale(1.05)' },
        { transform: 'rotate(160deg) scale(.15)', opacity: 0, offset: 0.75 },
        { transform: 'none', filter: 'none', opacity: 1 },
      ], { duration: 650, easing: 'ease-in' });
    }
  },
};
