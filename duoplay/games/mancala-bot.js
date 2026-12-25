import { range } from './board.js';
import { mancala } from './mancala.js';
import { turnBot, turns, lookAhead } from './bot-search.js';

const LEVEL = { easy: { depth: 1, slip: 0.5 }, normal: { depth: 6, slip: 0.1 } };
const REVERSE = -2;

const expand = (s) => turns(mancala, s, s.opts.reverse ? [[], [REVERSE]] : [[]], range(6).map((i) => s.turn * 7 + i));

const sum = (list) => list.reduce((a, b) => a + b, 0);
function value(s, me) {
  const side = (p) => {
    const store = p * 7 + 6;
    // A spent reverse is gone, so it has to be worth something.
    return 10 * (s.pits[store] + 2 * s.gold.filter((g) => g === store).length)
      + sum(s.pits.slice(p * 7, store)) - (s.reversed[p] ? 25 : 0);
  };
  return side(me) - side(1 - me);
}

// The top row is the other side right to left, the bottom row is ours; the stores are only in the info line.
function read(view, opts) {
  const top = view.cells.slice(0, 6).toReversed();
  const bottom = view.cells.slice(6);
  const { mine, theirs } = view.info[1];
  const [button] = view.actions;
  const gold = (row, from) => row.flatMap((c, i) => (c.k.includes('gold') ? [from + i] : []));
  return {
    turn: 1,
    opts: { ...opts, reverse: !!button },
    pits: [...top.map((c) => Number(c.t)), theirs, ...bottom.map((c) => Number(c.t)), mine],
    gold: [...gold(top, 0), ...gold(bottom, 7)],
    armed: !!button?.pressed,
    // shortcut: whether the opponent has spent the reverse is not tracked, it only shapes the lookahead.
    reversed: [false, !!button?.disabled],
    last: null,
  };
}

export default function createBot({ level, random }) {
  return turnBot(random, ({ view, opts }) => lookAhead({
    rules: mancala, state: read(view, opts), expand, value, random, ...LEVEL[level],
  }));
}
