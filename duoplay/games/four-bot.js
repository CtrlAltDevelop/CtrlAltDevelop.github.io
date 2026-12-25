// The four-in-a-row robot (player 1). It rebuilds the board from its view and searches with the rules.
import { four } from './four.js';
import { range, DISC } from './board.js';
import { WIN, one, choose } from './xo-bot.js';

const WIDTH = 7;
const HEIGHT = 6;
const DEPTH = 4;
const SLIP = 0.1; // how often the normal robot looks only one reply ahead
const EASY_RANDOM = 0.35;
const POWER_COST = { bomb: 40, spin: 30 }; // one-time powers are kept until they are worth it
const WORTH = [0, 1, 4, 16, 0]; // of a window holding so many discs of one colour only

const windows = (wrap) => range(WIDTH * HEIGHT).flatMap((at) => [[1, 0], [0, 1], [1, 1], [1, -1]].flatMap(([dx, dy]) => {
  const cells = range(4).map((n) => {
    const x = (at % WIDTH) + dx * n;
    const y = Math.floor(at / WIDTH) + dy * n;
    const column = wrap ? (x + WIDTH) % WIDTH : x;
    return column >= 0 && column < WIDTH && y >= 0 && y < HEIGHT ? y * WIDTH + column : -1;
  });
  return cells.includes(-1) ? [] : [cells];
}));
const FLAT = windows(false);
const ROUND = windows(true);

function guess(s) {
  let score = 0;
  for (const cells of s.opts.wrap ? ROUND : FLAT) {
    let mine = 0;
    let theirs = 0;
    for (const i of cells) {
      if (s.board[i] === s.turn) mine += 1;
      else if (s.board[i] !== null) theirs += 1;
    }
    if (!theirs) score += WORTH[mine];
    if (!mine) score -= WORTH[theirs];
  }
  const centre = range(HEIGHT).map((y) => s.board[y * WIDTH + 3]);
  return score + centre.reduce((n, v) => n + (v === null ? 0 : v === s.turn ? 2 : -2), 0);
}

// The top empty cell of each open column, and in pop-out the mover's own discs at the bottom.
function plain(s) {
  const drops = range(WIDTH).map((x) => range(HEIGHT).map((y) => y * WIDTH + x).findLast((i) => s.board[i] === null));
  const pops = s.opts.pop ? range(WIDTH).map((x) => (HEIGHT - 1) * WIDTH + x).filter((i) => s.board[i] === s.turn) : [];
  return [...drops.filter((i) => i !== undefined), ...pops];
}
const moves = (s) => plain(s).map((a) => four.play(s, a));

const tree = {
  end(s) {
    if (s.won !== null) return s.won === s.turn ? WIN : -WIN;
    return four.result(s) === 'draw' ? 0 : null;
  },
  moves,
  guess,
};

// What the guest is shown, put back into the shape the rules take.
function rebuild(view, opts) {
  const [, { mine, theirs }] = view.info;
  const [double, spin] = view.actions;
  const gold = view.cells.findIndex((c) => c.k?.includes('gold'));
  return {
    board: view.cells.map((c) => (c.t ? DISC.indexOf(c.t) : null)),
    turn: 1,
    opts,
    won: null,
    bombs: [theirs, mine],
    doubles: [1, double && !double.disabled ? 1 : 0],
    spins: [1, spin && !spin.disabled ? 1 : 0],
    armed: !!double?.pressed,
    again: 0,
    moves: 0,
    gold: gold < 0 ? null : gold,
  };
}

// Two discs in one turn are worth switching on to win now, or to block two threats at once.
function wantsDouble(s) {
  const armed = { ...s, armed: true };
  const winsNow = (state) => moves(state).some((next) => next.won === 1);
  if (winsNow(s)) return false;
  const threats = moves({ ...s, turn: 0 }).filter((next) => next.won === 0).length;
  return threats > 1 || moves(armed).some((next) => next.turn === 1 && next.won === null && winsNow(next));
}

export default function createFourBot({ level, random }) {
  function pick(view, s) {
    const offered = new Set(view.cells.flatMap((c) => (c.a === null ? [] : [c.a])));
    const [double, spin] = view.actions;
    const drops = plain(s).filter((a) => offered.has(a));
    if (level === 'easy') {
      if (random() < EASY_RANDOM && drops.length) return one(drops, random);
    } else if (double && !double.disabled && !s.armed && wantsDouble(s)) return double.a;

    const moveTo = (a, cost = 0) => ({ a, cost, next: four.play(s, a) });
    const bombs = level === 'easy' ? [] : [...offered].filter((a) => s.board[a] === 0).map((a) => moveTo(a, POWER_COST.bomb));
    const spins = level !== 'easy' && spin && !spin.disabled ? [moveTo(spin.a, POWER_COST.spin)] : [];
    const list = [...drops.map((a) => moveTo(a)), ...bombs, ...spins];
    if (!list.length) return one([...offered], random);
    const depth = level === 'easy' ? (random() < 0.5 ? 1 : 2) : random() < SLIP ? 2 : DEPTH;
    return choose(s, list, depth, tree, random, level === 'easy' ? 8 : 1).a;
  }

  return ({ view, can, result, opts }) => {
    if (!view?.info) return undefined; // not a board of this game
    if (!can || result !== null) return [];
    return [{ send: { a: pick(view, rebuild(view, opts)) } }];
  };
}
