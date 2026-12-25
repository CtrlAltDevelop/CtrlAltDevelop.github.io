import { range, near, SIDES } from './board.js';
import { flood } from './flood.js';
import { turnBot, turns, lookAhead } from './bot-search.js';

const LEVEL = { easy: { depth: 1, slip: 0.6 }, normal: { depth: 4, slip: 0.1 } };
const DOUBLE = -2;

// One square of each colour that may be chosen.
function picks(s) {
  const colors = new Map(s.board.flatMap((c, i) => (s.owner[i] === null && !s.color.includes(c) ? [[c, i]] : [])));
  return [...colors.values()];
}
const expand = (s) => turns(flood, s, s.opts.double ? [[], [DOUBLE]] : [[]], picks(s));

const owned = (s, who) => s.owner.filter((o) => o === who).length;
function value(s, me) {
  const side = (who) => {
    const points = owned(s, who) + 2 * s.bonus.filter((i) => s.owner[i] === who).length;
    const border = range(64).filter((i) => s.owner[i] === null && near(i, 8, 8, SIDES).some((j) => s.owner[j] === who)).length;
    // A spent double is gone, so it has to win something.
    return 10 * points + border - (s.used[who] ? 40 : 0);
  };
  return side(me) - side(1 - me);
}

// The colour strings themselves serve as colours: the rules only compare them.
function read(view) {
  const [button] = view.actions;
  const { x, y } = view.info[1];
  return {
    turn: 1,
    opts: { double: !!button },
    board: view.cells.map((c) => c.t),
    owner: view.cells.map((c) => (c.k === 'p0' ? 0 : c.k === 'p1' ? 1 : null)),
    color: [x, y],
    bonus: view.cells.flatMap((c, i) => (c.badge ? [i] : [])),
    // shortcut: whether the opponent has spent the double is not tracked, it only shapes the lookahead.
    used: [false, !!button?.disabled],
    armed: !!button?.pressed,
  };
}

export default function createBot({ level, random }) {
  return turnBot(random, ({ view }) => {
    const state = read(view);
    const all = expand(state);
    // Taking something whenever possible keeps two careful players from stalling for ever.
    const growing = all.filter(([, next]) => owned(next, 1) > owned(state, 1));
    return lookAhead({
      rules: flood, state, expand, roots: growing.length ? growing : all, value, random, ...LEVEL[level],
    });
  });
}
