import { range, other, DISC, most, holes } from './board.js';
import { ui } from './flip-view.js';

// Discs that playing at `at` would turn over. Discs on lock cells stay as they are.
export function flips(board, at, who, locks = []) {
  if (board[at] !== null) return [];
  const size = Math.sqrt(board.length);
  return [-1, 0, 1].flatMap((dy) => [-1, 0, 1].flatMap((dx) => {
    if (!dx && !dy) return [];
    const run = [];
    let x = (at % size) + dx;
    let y = Math.floor(at / size) + dy;
    while (x >= 0 && x < size && y >= 0 && y < size && board[y * size + x] === other(who)) {
      run.push(y * size + x);
      x += dx;
      y += dy;
    }
    const closed = x >= 0 && x < size && y >= 0 && y < size && board[y * size + x] === who;
    return closed ? run.filter((i) => !locks.includes(i)) : [];
  }));
}
const canMove = (board, who, locks) => board.some((_, i) => flips(board, i, who, locks).length);
const count = (board, who) => board.filter((v) => v === who).length;

export const flip = {
  colored: true,
  ui,
  options: [
    { key: 'size', label: 'flipSize', choices: [[8, 'flipSize8'], [6, 'flipSize6']] },
    { key: 'special', label: 'flipSpecial', choices: [[false, 'flipOff'], [true, 'flipOn']] },
  ],
  offers: ['undo'],
  undoLimit: 1,
  // A player may move twice in a row, and a take-back should undo one move.
  turnKey: (s) => s.moves ?? 0,
  init(random, { size = 8, special } = {}) {
    const half = size / 2;
    const centre = [(half - 1) * size + half - 1, (half - 1) * size + half, half * size + half - 1, half * size + half];
    const corners = [0, size - 1, size * (size - 1), size * size - 1];
    const spots = special ? holes(random, size * size, 4, [...centre, ...corners]) : [];
    return {
      board: range(size * size).map((i) => [1, 0, 0, 1][centre.indexOf(i)] ?? null),
      locks: spots.slice(0, 2),
      bonus: spots.slice(2),
      moves: 0,
    };
  },
  play(s, a) {
    if (a < 0 || a >= s.board.length) return null;
    const turned = flips(s.board, a, s.turn, s.locks);
    if (!turned.length) return null;
    const board = s.board.map((v, i) => (i === a || turned.includes(i) ? s.turn : v));
    // A bonus cell gives another move; a player with no legal move is skipped.
    const stay = (s.bonus?.includes(a) && canMove(board, s.turn, s.locks)) || !canMove(board, other(s.turn), s.locks);
    return { ...s, board, turn: stay ? s.turn : other(s.turn), moves: (s.moves ?? 0) + 1 };
  },
  result: (s) => (canMove(s.board, 0, s.locks) || canMove(s.board, 1, s.locks) ? null : most(count(s.board, 0), count(s.board, 1))),
  view: (s, me) => ({
    cols: Math.sqrt(s.board.length),
    cells: s.board.map((v, i) => {
      const turned = flips(s.board, i, s.turn, s.locks);
      const special = (s.locks?.includes(i) && 'lock') || (s.bonus?.includes(i) && 'bonus') || '';
      const hint = turned.length > 0 && me === s.turn;
      const label = { lock: 'flipLock', bonus: 'flipBonus', '': hint ? 'flip' : null }[special];
      const t = v === null ? '' : DISC[v];
      return {
        t,
        a: turned.length ? i : null,
        ...(special && { k: special }),
        ...(hint && { badge: String(turned.length), preview: [i, ...turned] }),
        ...(label && { label: [hint ? `${label}Move` : label, { n: i + 1, v: t, count: turned.length }] }),
      };
    }),
    meters: [{ key: 'meterDiscs', mine: count(s.board, me), theirs: count(s.board, other(me)), max: s.board.length }],
    info: [`🔴 ${count(s.board, 0)} — 🟡 ${count(s.board, 1)}`],
  }),
};
