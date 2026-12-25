import { range } from './board.js';

// The first choice of each option is the default: today's game.
export const OPTIONS = [
  { key: 'size', label: 'xoSize', choices: [['3', 'xoSize3'], ['4', 'xoSize4'], ['big', 'xoSizeBig']] },
  { key: 'reverse', label: 'xoGoal', choices: [[false, 'xoGoalWin'], [true, 'xoGoalLose']] },
  { key: 'lock', label: 'xoLock', choices: [[false, 'xoOff'], [true, 'xoOn']] },
  { key: 'blitz', label: 'xoSpeed', choices: [[false, 'xoSpeed30'], [true, 'xoSpeed5']] },
];

// `big` is nine small 3×3 boards: cell i is square i % 9 of board floor(i / 9).
const SPEC = { 3: { cells: 9, marks: 3 }, 4: { cells: 16, marks: 4 }, big: { cells: 81, marks: Infinity } };

// Every run of three on a square board.
const runs = (w) => range(w * w).flatMap((i) => [[1, 0], [0, 1], [1, 1], [-1, 1]].flatMap(([dx, dy]) => {
  const x = (i % w) + 2 * dx;
  const step = dy * w + dx;
  return x >= 0 && x < w && Math.floor(i / w) + 2 * dy < w ? [[i, i + step, i + 2 * step]] : [];
}));
const LINES = { 9: runs(3), 16: runs(4) };

const other = (mark) => (mark === 'X' ? 'O' : 'X');
export const turnSeconds = (state) => (state.blitz ? 5 : 30);

// A mark on the golden square never fades. Without `random` there is no golden square.
// Reverse keeps every mark: with fading, three in a row can be dodged forever.
export const newGame = (random, { size = '3', reverse = false, lock = false, blitz = false } = {}) => ({
  size,
  reverse,
  lock,
  blitz,
  board: Array(SPEC[size].cells).fill(''),
  turn: 'X',
  moves: { X: [], O: [] },
  gold: random && size !== 'big' && !reverse ? Math.floor(random() * SPEC[size].cells) : null,
  locks: { X: null, O: null }, // the square each player closed to the other
  boards: size === 'big' ? Array(9).fill('') : null, // who took each small board
  target: null, // the small board that must be played; null: any
});

// The mark that disappears when this player moves next.
const marksKept = (state) => (state.reverse ? Infinity : SPEC[state.size].marks);
export const fading = (state, mark) =>
  (state.moves[mark].length === marksKept(state) ? state.moves[mark][0] : null);

export const winLine = (board) => LINES[board.length]
  .find(([a, b, c]) => (board[a] === 'X' || board[a] === 'O') && board[a] === board[b] && board[a] === board[c]);

export function winner(board) {
  const line = winLine(board);
  return line ? board[line[0]] : '';
}

export function canPlace(state, i, mark) {
  if (state.board[i] !== '' || state.locks[other(mark)] === i) return false;
  if (state.size !== 'big') return true;
  const b = Math.floor(i / 9);
  return state.boards[b] === '' && (state.target === null || state.target === b);
}

export const openCells = (state, mark) => range(state.board.length).filter((i) => canPlace(state, i, mark));

// '' while the match runs, then 'X', 'O' or 'draw'.
export function result(state) {
  const made = winner(state.boards ?? state.board);
  if (made) return state.reverse ? other(made) : made;
  return openCells(state, state.turn).length ? '' : 'draw';
}

// Hands the turn over; in the big game the square just used picks the opponent's board.
function pass(state, i) {
  const next = { ...state, turn: other(state.turn) };
  if (state.size !== 'big') return next;
  const sent = { ...next, target: i % 9 };
  return openCells(sent, sent.turn).length ? sent : { ...next, target: null };
}

function claimBoard(boards, board, i) {
  const b = Math.floor(i / 9);
  const small = board.slice(b * 9, b * 9 + 9);
  return boards.with(b, winner(small) || (small.includes('') ? '' : 'draw'));
}

// Returns the same state when the move is illegal.
export function play(state, i, mark) {
  if (result(state) || mark !== state.turn || !canPlace(state, i, mark)) return state;
  const golden = i === state.gold;
  const old = golden ? null : fading(state, mark);
  const placed = state.board.with(i, mark);
  const board = old === null ? placed : placed.with(old, '');
  const moves = golden ? state.moves : { ...state.moves, [mark]: [...state.moves[mark], i].slice(-marksKept(state)) };
  return pass({ ...state, board, moves, boards: state.boards && claimBoard(state.boards, board, i) }, i);
}

// Instead of placing a mark, close an empty square to the opponent. Once per player.
export function shut(state, i, mark) {
  if (!state.lock || result(state) || mark !== state.turn || state.locks[mark] !== null || !canPlace(state, i, mark)) return state;
  return pass({ ...state, locks: { ...state.locks, [mark]: i } }, i);
}
