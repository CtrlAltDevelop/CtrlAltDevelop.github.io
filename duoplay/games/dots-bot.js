// The dots-and-boxes robot (player 1): take every box, then never hand one over while it can help it.
// Bomb boxes are hidden from the guest, so it cannot avoid them.
// shortcut: no double-cross at the end of a chain; add it if strong players find it too easy.
import { one } from './xo-bot.js';

const EASY_TAKE = 0.85;
const EASY_CARE = 0.4;

// What the guest is shown: for each box its value and sides, and which lines are on the board.
function read(view) {
  const w = view.cols;
  const lines = new Set();
  const open = [];
  const erasable = [];
  const boxes = [];
  view.cells.forEach((c, i) => {
    if (c.k === 'edge') { open.push(i); return; }
    if (c.k.startsWith('edge')) {
      lines.add(i);
      if (c.a !== null) erasable.push(i);
    }
    if (c.k.startsWith('box')) {
      const taken = c.t !== '' && c.t !== '★';
      if (!taken) boxes.push({ worth: c.k.includes('gold') ? 2 : 1, sides: [i - 1, i + 1, i - w, i + w] });
    }
  });
  return { lines, open, erasable, boxes };
}

const missing = (box, lines) => box.sides.filter((e) => !lines.has(e));
// The most drawn sides of any open box beside `edge`.
const crowd = (edge, boxes, lines) => Math.max(0, ...boxes.filter((b) => b.sides.includes(edge)).map((b) => 4 - missing(b, lines).length));

// The points the other side can collect one box after another once these lines are drawn.
function harvest(boxes, lines) {
  const box = boxes.find((b) => missing(b, lines).length === 1);
  if (!box) return 0;
  const drawn = new Set([...lines, ...missing(box, lines)]);
  const done = boxes.filter((b) => !missing(b, drawn).length);
  return done.reduce((n, b) => n + b.worth, 0) + harvest(boxes.filter((b) => !done.includes(b)), drawn);
}

export default function createDotsBot({ level, random }) {
  const easy = level === 'easy';

  function pick(view) {
    const { lines, open, erasable, boxes } = read(view);
    if (!open.length) return one(erasable, random);

    const takes = boxes.filter((b) => missing(b, lines).length === 1);
    if (takes.length && (!easy || random() < EASY_TAKE)) {
      return missing(takes.sort((a, b) => b.worth - a.worth)[0], lines)[0];
    }
    if (easy && random() >= EASY_CARE) return one(open, random);

    const safe = open.filter((e) => crowd(e, boxes, lines) < 2);
    // With the eraser switched on, take back the line that leaves the other side the fewest quiet moves.
    const [eraser] = view.actions;
    if (eraser?.pressed && !safe.length && erasable.length) {
      const quiet = (gone) => {
        const after = new Set([...lines].filter((e) => e !== gone));
        return [...open, gone].filter((e) => crowd(e, boxes, after) < 2).length + random();
      };
      return erasable.map((e) => [quiet(e), e]).sort((a, b) => a[0] - b[0])[0][1];
    }
    if (safe.length) return one(safe, random);

    const given = open.map((e) => ({ e, cost: harvest(boxes, new Set([...lines, e])) + random() * 0.5 }))
      .sort((a, b) => a.cost - b.cost)[0];
    if (!easy && eraser && !eraser.disabled && !eraser.pressed && given.cost >= 2) return eraser.a;
    return given.e;
  }

  return ({ view, can, result }) => {
    if (!view) return undefined;
    if (!can || result !== null) return [];
    return [{ send: { a: pick(view) } }];
  };
}
