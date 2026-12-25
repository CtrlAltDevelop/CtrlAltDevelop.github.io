import { range, near, DISC } from './board.js';
import { breakthrough } from './breakthrough.js';
import { turnBot, after, lookAhead } from './bot-search.js';

const LEVEL = { easy: { depth: 1, slip: 0.4 }, normal: { depth: 4, slip: 0.08 } };
const SHIELD = -2;
const WAYS = [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]];

const sizeOf = (s) => s.opts.size;
const forward = (who) => (who === 0 ? -1 : 1);

// Every [from, to] of the player to move.
const steps = (s, prefix = []) => range(s.board.length).filter((i) => s.board[i] === s.turn).flatMap((from) => {
  const picked = after(breakthrough, s, [from]);
  return picked ? near(from, sizeOf(s), sizeOf(s), WAYS).filter((to) => s.board[to] !== s.turn).flatMap((to) => {
    const next = after(breakthrough, picked, [to]);
    return next ? [[[...prefix, from, to], next]] : [];
  }) : [];
});

// A shield is only worth looking at for a piece that can be taken right now.
const attacked = (s, i) => near(i, sizeOf(s), sizeOf(s), [[-1, forward(s.turn)], [1, forward(s.turn)]])
  .some((j) => s.board[j] === 1 - s.turn);
const shields = (s) => (!s.opts.shield || s.used.includes(s.turn) ? [] : range(s.board.length)
  .filter((i) => s.board[i] === s.turn && (s.arm || attacked(s, i)))
  .flatMap((i) => {
    const base = after(breakthrough, s, s.arm ? [i] : [SHIELD, i]);
    return base ? steps(base, s.arm ? [i] : [SHIELD, i]) : [];
  }));
// shortcut: shields are tried for this move only, not deeper in the lookahead.
const roots = (s) => (s.arm ? shields(s) : [...steps(s), ...shields(s)]);

function value(s, me) {
  const n = sizeOf(s);
  const side = (who) => s.board.reduce((sum, v, i) => {
    if (v !== who) return sum;
    const row = Math.floor(i / n);
    const gone = who === 0 ? n - 1 - row : row; // rows marched
    return sum + 30 + gone * gone + (gone === n - 1 ? 100 : 0);
  }, 0) - (s.used.includes(who) ? 15 : 0);
  return side(me) - side(1 - me);
}

function read(view, foeShielded) {
  const n = view.cols;
  const board = view.cells.map((c) => (DISC.includes(c.t) ? DISC.indexOf(c.t) : null));
  const find = (test) => {
    const at = view.cells.findIndex(test);
    return at < 0 ? null : at;
  };
  const [button] = view.actions;
  return {
    turn: 1,
    opts: { size: n, goal: view.meters.find((m) => m.key === 'meterPoints')?.max ?? 1, shield: !!button },
    board,
    heroes: [0, 1].map((who) => find((c, i) => board[i] === who && !!c.k?.includes('hero'))),
    sel: null,
    shield: find((c) => !!c.badge?.includes('🛡')),
    arm: !!button?.pressed,
    used: [...(foeShielded ? [0] : []), ...(button?.disabled ? [1] : [])],
    last: null,
  };
}

export default function createBot({ level, random }) {
  let foeShielded = false;
  const watch = ({ view }, fresh) => {
    foeShielded = (!fresh && foeShielded) || view.cells.some((c) => c.t === DISC[0] && !!c.badge?.includes('🛡'));
  };
  const think = ({ view }) => {
    const state = read(view, foeShielded);
    return lookAhead({ rules: breakthrough, state, expand: steps, roots: roots(state), value, random, ...LEVEL[level] });
  };
  return turnBot(random, think, watch);
}
