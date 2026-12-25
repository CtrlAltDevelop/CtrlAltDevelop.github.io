import { range, other, DISC, inRow, holes, AROUND, BLOCKED } from './board.js';
import { ui } from './five-view.js';

const WIDTH = 10;
const NEED = 5;
const NEED_PAIRED = 6; // two discs a turn would make five far too easy (Connect6)
const FOUR = 4;
const PAIRS_TO_WIN = 5; // as in Pente; it also keeps a capturing match from going on for ever
const ROCKS = 8;
const GROW_FROM = 8;
const GROW_TO = 14;
const GROW_EVERY = 10;
const LINES = [[1, 0], [0, 1], [1, 1], [1, -1]];

// Boards are square, and may grow.
const widthOf = (board) => Math.sqrt(board.length);
const needOf = (opts) => (opts.two ? NEED_PAIRED : NEED);

// The index `n` steps from `at`, or -1 outside the board.
function step(width, at, [dx, dy], n) {
  const x = (at % width) + dx * n;
  const y = Math.floor(at / width) + dy * n;
  return x >= 0 && x < width && y >= 0 && y < width ? y * width + x : -1;
}

// Pairs of the other player caught between the disc at `at` and another of `who`.
const caught = (board, at, who) => AROUND.flatMap((dir) => {
  const [a, b, c] = [1, 2, 3].map((n) => step(widthOf(board), at, dir, n));
  return board[a] === other(who) && board[b] === other(who) && board[c] === who ? [a, b] : [];
});

// Empty cells of any open line in which `who` already has four.
export function threats(board, who, need) {
  const width = widthOf(board);
  const found = board.flatMap((_, start) => LINES.flatMap((dir) => {
    const line = range(need).map((n) => step(width, start, dir, n));
    const open = line.every((i) => i >= 0 && (board[i] === who || board[i] === null));
    return open && line.filter((i) => board[i] === who).length >= FOUR ? line.filter((i) => board[i] === null) : [];
  }));
  return [...new Set(found)];
}

// A ring of empty cells around the board.
function grow(board) {
  const width = widthOf(board);
  const wider = width + 2;
  return range(wider * wider).map((i) => {
    const x = (i % wider) - 1;
    const y = Math.floor(i / wider) - 1;
    return x >= 0 && x < width && y >= 0 && y < width ? board[y * width + x] : null;
  });
}

const hasLine = (board, who, need) => board.some((v, i) => v === who && inRow(board, widthOf(board), i, need));

function bomb(s, a) {
  if (!s.bombs[s.turn]) return null;
  const board = s.board.with(a, null);
  return { board, won: hasLine(board, s.turn, needOf(s.opts)) ? s.turn : null, bombs: s.bombs.with(s.turn, 0) };
}

function place(s, a) {
  if (s.board[a] !== null) return null;
  const placed = s.board.with(a, s.turn);
  const taken = s.opts.capture ? caught(placed, a, s.turn) : [];
  const board = placed.map((v, i) => (taken.includes(i) ? null : v));
  const before = s.pairs ?? [0, 0];
  const pairs = before.with(s.turn, before[s.turn] + taken.length / 2);
  const won = inRow(board, widthOf(board), a, needOf(s.opts)) || pairs[s.turn] >= PAIRS_TO_WIN;
  return { board, pairs, won: won ? s.turn : null };
}

const toggle = (key, label) => ({ key, label, choices: [[false, 'fiveOff'], [true, 'fiveOn']] });

export const five = {
  colored: true,
  ui,
  options: [
    toggle('capture', 'fiveCapture'),
    toggle('rocks', 'fiveRocks'),
    toggle('grow', 'fiveGrow'),
    toggle('two', 'fiveTwo'),
    { ...toggle('warn', 'fiveWarnOption'), local: true },
  ],
  init(random, { rocks, grow: growing } = {}) {
    const width = growing ? GROW_FROM : WIDTH;
    const stones = rocks ? holes(random, width * width, ROCKS) : [];
    return {
      board: range(width * width).map((i) => (stones.includes(i) ? BLOCKED : null)),
      won: null,
      bombs: [1, 1],
      pairs: [0, 0],
      moves: 0,
      left: 1, // discs still to place this turn; the opener places one
    };
  },
  play(s, a) {
    if (a < 0 || a >= s.board.length) return null;
    const move = s.board[a] === other(s.turn) ? bomb(s, a) : place(s, a);
    if (!move) return null;
    const moves = (s.moves ?? 0) + 1;
    const left = (s.left ?? 1) - 1;
    const growing = s.opts.grow && move.won === null && widthOf(move.board) < GROW_TO && moves % GROW_EVERY === 0;
    return {
      ...s,
      ...move,
      board: growing ? grow(move.board) : move.board,
      moves,
      left: left || (s.opts.two ? 2 : 1),
      turn: left ? s.turn : other(s.turn),
    };
  },
  result: (s) => s.won ?? (s.board.every((v) => v !== null) ? 'draw' : null),
  view(s, me) {
    const width = widthOf(s.board);
    const need = needOf(s.opts);
    const foe = (i) => s.bombs[s.turn] > 0 && s.board[i] === other(s.turn);
    const wins = (i) => s.won !== null && s.board[i] === s.won && inRow(s.board, width, i, need);
    return {
      cols: width,
      phase: `size${width}`, // old last-move marks point at the wrong cells after growing
      cells: s.board.map((v, i) => (v === BLOCKED ? { t: '🪨', label: ['fiveRock', { n: i + 1 }] } : {
        t: v === null ? '' : DISC[v],
        a: foe(i) || v === null ? i : null,
        ...(foe(i) && { noAuto: true }),
        ...(wins(i) && { k: 'win' }),
      })),
      threats: threats(s.board, other(me), need),
      meters: s.opts.capture ? [{ key: 'fivePairs', mine: s.pairs[me], theirs: s.pairs[other(me)], max: PAIRS_TO_WIN }] : [],
      panels: [
        ...(s.opts.two ? [{ t: ['fiveLeft', { n: s.left }] }] : []),
        ...(s.opts.grow && width < GROW_TO ? [{ t: ['fiveGrowIn', { n: GROW_EVERY - (s.moves % GROW_EVERY) }] }] : []),
      ],
      info: ['bombInfo', { mine: s.bombs[me], theirs: s.bombs[other(me)] }],
    };
  },
};
