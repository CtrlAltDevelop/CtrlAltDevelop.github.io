import { range } from './board.js';
import { moves, wins } from './nim-coach.js';
import { turnBot, pickSolved } from './bot-search.js';

const SLIP = { easy: 0.7, normal: 0.25 };
const SPLIT = -2;

export default function createBot({ level, random }) {
  let rows = 0;
  let foeSplit = false;
  let mover = null; // whose turn it was in the position before
  const watch = ({ view, turn }, fresh) => {
    const now = view.cells.length / view.cols;
    // A new row during their turn means they used their split.
    foeSplit = !fresh && (foeSplit || (mover === 0 && now > rows));
    [rows, mover] = [now, turn];
  };
  const think = ({ view, opts }) => {
    const width = view.cols;
    const piles = range(view.cells.length / width)
      .map((row) => view.cells.slice(row * width, (row + 1) * width).filter((c) => c.t).length);
    const locked = view.cells.findIndex((c) => c.badge === '🔒');
    const [button] = view.actions;
    const armed = !!button?.pressed;
    const misere = view.info[0] === 'nimSplitHint' ? opts?.last === 'loses' : view.info[0] === 'nimInfoLoses';
    const position = {
      piles,
      lock: locked < 0 ? null : { row: Math.floor(locked / width), col: locked % width, left: view.info[1]?.lock?.[1]?.left ?? 1 },
      splits: [!!button && !foeSplit, !!button && !button.disabled],
      turn: 1,
    };
    const move = pickSolved(moves(position), {
      wins: (m) => !wins(m.next, misere),
      // Taking the last stick when that loses.
      loses: (m) => misere && m.next.piles.every((n) => !n),
      slip: SLIP[level],
      random,
    });
    if (!move) return [];
    const at = move.row * width + move.col;
    // The split button switches between the two kinds of move.
    return (move.kind === 'split') === armed ? [at] : [SPLIT, at];
  };
  return turnBot(random, think, watch);
}
