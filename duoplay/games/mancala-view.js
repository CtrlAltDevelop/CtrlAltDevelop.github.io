const STEP_MS = 220;
let timers = [];

// The seeds drop into the pits one at a time.
export const ui = {
  face: (c) => [c.t, c.k],
  render({ grid, view, previous, fresh, motion, sfx }) {
    timers.forEach(clearTimeout);
    timers = [];
    const { sow } = view;
    if (!fresh || !sow) return;
    const end = sow.capture ? 'capture' : 'drop';
    if (!motion || !previous) { sfx(end); return; }
    const start = previous.cells.map((c, i) => (i === sow.from ? 0 : Number(c.t)));
    // The number is the first text of the button; a badge may follow it.
    const write = (i, value) => { grid.children[i].firstChild.nodeValue = String(value); };
    start.forEach((n, i) => write(i, n));
    timers = sow.steps.map((at, step) => setTimeout(() => {
      sfx('tick');
      if (at < 0) return; // a store
      write(at, start[at] + sow.steps.slice(0, step + 1).filter((x) => x === at).length);
      grid.children[at].classList.remove('pop', 'drop');
      void grid.children[at].offsetWidth; // restart the animation
      grid.children[at].classList.add('drop');
    }, step * STEP_MS));
    timers.push(setTimeout(() => {
      view.cells.forEach((c, i) => write(i, c.t));
      sfx(end);
    }, sow.steps.length * STEP_MS));
  },
};
