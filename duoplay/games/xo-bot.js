// The tic-tac-toe robot (mark O). The state the guest gets is the whole, public one.
// Its small alpha-beta search is shared with the four, flip and chess robots.
import { play, shut, result, openCells, winner } from './xo.js';

export const WIN = 1e6;

export const one = (list, random) => list[Math.floor(random() * list.length)];

// The value of `next` to whoever moved in `s`: a turn may stay with the mover.
export const follow = (s, next, depth, game, alpha = -Infinity, beta = Infinity) => (next.turn === s.turn
  ? negamax(next, depth, game, alpha, beta)
  : -negamax(next, depth, game, -beta, -alpha));

// `game`, all from the view of s.turn: end(s) a final score or null, moves(s) the next states,
// guess(s, alpha, beta) a score at the horizon, stuck(s) (optional) the score with no move.
export function negamax(s, depth, game, alpha = -Infinity, beta = Infinity) {
  const end = game.end(s);
  if (end !== null) return end * (depth + 1); // the sooner the win, the better
  if (!depth) return game.guess(s, alpha, beta);
  let best = -Infinity;
  let low = alpha;
  for (const next of game.moves(s)) {
    best = Math.max(best, follow(s, next, depth - 1, game, low, beta));
    low = Math.max(low, best);
    if (low >= beta) break;
  }
  return best === -Infinity ? (game.stuck ?? game.guess)(s, alpha, beta) : best;
}

// The best of [{ next, cost?, ... }] for the mover of `s`. `jitter` makes near-equal moves vary.
export function choose(s, moves, depth, game, random, jitter = 0.5) {
  let top = -Infinity;
  let found = moves[0];
  for (const move of moves) {
    const cost = move.cost ?? 0;
    const value = follow(s, move.next, depth - 1, game, top - jitter + cost) - cost + random() * jitter;
    if (value > top) [top, found] = [value, move];
  }
  return found;
}

const DEPTH = { 3: 4, 4: 3, big: 2 };
const SLIP = 0.1; // how often the normal robot looks only one reply ahead
const EASY_RANDOM = 0.4;
const LOCK_COST = 5; // the one lock is kept until it is worth more than a mark
const OWNED = 20;
const META = 30;

const foe = (mark) => (mark === 'X' ? 'O' : 'X');
const wins = (board, mark) => board.filter((v, i) => v === '' && winner(board.with(i, mark)) === mark).length;
const lean = (board, mark) => wins(board, mark) - wins(board, foe(mark));

function guess(s) {
  const sign = s.reverse ? -1 : 1; // lines are bad when they lose
  if (s.size !== 'big') return sign * lean(s.board, s.turn);
  const owned = (mark) => s.boards.filter((v) => v === mark).length;
  const small = s.boards.reduce((sum, v, b) => (v ? sum : sum + lean(s.board.slice(b * 9, b * 9 + 9), s.turn)), 0);
  return sign * (OWNED * (owned(s.turn) - owned(foe(s.turn))) + META * lean(s.boards, s.turn) + small);
}

const tree = {
  end(s) {
    const r = result(s);
    if (!r) return null;
    if (r === 'draw') return 0;
    return r === s.turn ? WIN : -WIN;
  },
  moves: (s) => openCells(s, s.turn).map((i) => play(s, i, s.turn)),
  guess,
};

export default function createXoBot({ level, random }) {
  function pick(state) {
    const free = openCells(state, state.turn);
    if (level === 'easy' && random() < EASY_RANDOM) return { move: one(free, random), lock: false };
    const places = free.map((move) => ({ move, lock: false, next: play(state, move, state.turn) }));
    const locks = state.lock && state.locks[state.turn] === null && level !== 'easy'
      ? free.map((move) => ({ move, lock: true, cost: LOCK_COST, next: shut(state, move, state.turn) }))
      : [];
    const depth = level === 'easy' ? 1 : random() < SLIP ? 2 : DEPTH[state.size];
    const { move, lock } = choose(state, [...places, ...locks], depth, tree, random);
    return { move, lock };
  }

  return ({ state }) => {
    if (!state) return undefined;
    if (state.turn !== 'O' || result(state)) return [];
    return [{ send: pick(state) }];
  };
}
