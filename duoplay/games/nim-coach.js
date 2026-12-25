// Every legal move of a position, and whether the player to move can force a win.
// A position: { piles, lock: null | { row, col, left }, splits: [can player 0 split, can 1], turn }.
import { range, other } from './board.js';

// A lock that would leave no stick to take does not hold.
export const lockHolds = ({ piles, lock }) => lock !== null
  && piles.some((n, row) => n > (row === lock.row ? lock.col + 1 : 0));

const tick = (lock) => (lock && lock.left > 1 ? { ...lock, left: lock.left - 1 } : null);

// Where the locked stick ends up when `row` splits before stick `col`.
function moved(lock, row, col) {
  if (!lock || lock.row < row) return lock;
  if (lock.row > row) return { ...lock, row: lock.row + 1 };
  return lock.col < col ? lock : { ...lock, row: row + 1, col: lock.col - col };
}

export function moves({ piles, lock, splits, turn }) {
  const holds = lockHolds({ piles, lock });
  const base = { splits, turn: other(turn) };
  return piles.flatMap((n, row) => {
    const locked = holds && row === lock.row ? lock.col : -1;
    const takes = range(n).filter((col) => col > locked).map((col) => ({
      kind: 'take', row, col, size: n,
      next: { ...base, piles: piles.with(row, col), lock: lock && row === lock.row && col <= lock.col ? null : tick(lock) },
    }));
    if (!splits[turn]) return takes;
    return [...takes, ...range(n).slice(1).map((col) => ({
      kind: 'split', row, col, size: n,
      next: { ...base, splits: splits.with(turn, false), piles: piles.toSpliced(row, 1, col, n - col), lock: tick(moved(lock, row, col)) },
    }))];
  });
}

const known = new Map();

// Rows may be swapped without changing who wins, so they are sorted in the key.
const keyOf = ({ piles, lock, splits, turn }, misere) => [
  piles.map((n, row) => (lock?.row === row ? `${n}:${lock.col}:${lock.left}` : n)).filter((v) => v !== 0).sort().join(),
  +splits[turn], +splits[other(turn)], +misere,
].join('|');

// Exact: the boards are small enough to search completely.
export function wins(position, misere) {
  // With nothing left, the other player took the last stick.
  if (position.piles.every((n) => !n)) return misere;
  const key = keyOf(position, misere);
  if (!known.has(key)) known.set(key, moves(position).some((m) => !wins(m.next, misere)));
  return known.get(key);
}
