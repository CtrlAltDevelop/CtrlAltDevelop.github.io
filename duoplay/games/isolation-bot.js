import { range, near, DISC, AROUND } from './board.js';
import { isolation } from './isolation.js';
import { turnBot, after, lookAhead } from './bot-search.js';

const LEVEL = { easy: { depth: 1, slip: 0.5 }, normal: { depth: 4, slip: 0.08 } };
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const LEAPS = AROUND.map(([x, y]) => [x * 2, y * 2]);

const free = (s, i) => !s.gone.includes(i) && !s.pos.includes(i);
const dirs = (s) => (s.opts.move === 'knight' ? KNIGHT : AROUND);
const around = (s, i, ways) => near(i, s.width, s.width, ways).filter((j) => free(s, j));

// Squares worth removing: where the opponent could go next. Worth repairing: the ones next to us.
function removals(s) {
  const foe = s.pos[1 - s.turn];
  const aimed = [...around(s, foe, dirs(s)), ...(s.opts.jump ? around(s, foe, LEAPS) : [])];
  const mends = s.opts.repair && !s.repaired[s.turn]
    ? near(s.pos[s.turn], s.width, s.width, dirs(s)).filter((i) => s.gone.includes(i))
    : [];
  const list = [...aimed, ...mends];
  return list.length ? list : range(s.width * s.width).filter((i) => free(s, i)).slice(0, 4);
}

// Whole turns: a step and then a removal.
function expand(s) {
  const from = s.pos[s.turn];
  const moves = s.stepped ? [[]] : [...around(s, from, dirs(s)), ...(s.opts.jump ? around(s, from, LEAPS) : [])].map((a) => [a]);
  return moves.flatMap((path) => {
    const base = after(isolation, s, path);
    return base ? removals(base).flatMap((a) => {
      const next = after(isolation, base, [a]);
      return next ? [[[...path, a], next]] : [];
    }) : [];
  });
}

// Room to roam: every square still reachable, the ones at hand counting most.
function room(s, who) {
  const seen = new Set();
  const queue = [s.pos[who]];
  while (queue.length) {
    for (const j of around(s, queue.pop(), dirs(s))) {
      if (!seen.has(j)) { seen.add(j); queue.push(j); }
    }
  }
  return seen.size + 4 * around(s, s.pos[who], dirs(s)).length
    - (s.jumped[who] ? 3 : 0) - (s.repaired[who] ? 3 : 0);
}
const value = (s, me) => room(s, me) - room(s, 1 - me);

const where = (view) => ({
  pos: DISC.map((disc) => view.cells.findIndex((c) => c.t === disc)),
  gone: view.cells.flatMap((c, i) => (c.t === '✖' ? [i] : [])),
});

export default function createBot({ level, random }) {
  let before = null;
  let jumped = [false, false];
  let repaired = [false, false];
  // Who has used which power shows in what changed from one position to the next.
  const watch = ({ view, turn }, fresh) => {
    const now = where(view);
    if (fresh) [before, jumped, repaired] = [null, [false, false], [false, false]];
    if (before) {
      // A jump is a straight two squares, which no ordinary step is.
      jumped = jumped.map((used, p) => {
        const dx = Math.abs((now.pos[p] % view.cols) - (before.pos[p] % view.cols));
        const dy = Math.abs(Math.floor(now.pos[p] / view.cols) - Math.floor(before.pos[p] / view.cols));
        return used || (Math.max(dx, dy) === 2 && [0, 2].includes(Math.min(dx, dy)));
      });
      if (before.gone.some((i) => !now.gone.includes(i))) repaired = repaired.with(before.turn, true);
    }
    before = { ...now, turn };
  };
  const think = ({ view, opts }) => {
    const state = {
      turn: 1,
      opts: { move: opts?.move, jump: opts?.jump, repair: opts?.repair },
      width: view.cols,
      ...where(view),
      stepped: view.info[0] !== 'isoStep',
      jumped,
      repaired,
    };
    return lookAhead({ rules: isolation, state, expand, value, random, ...LEVEL[level] });
  };
  return turnBot(random, think, watch);
}
