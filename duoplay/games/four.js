import { range, other, DISC, holes } from './board.js';
import { ui } from './four-view.js';

const WIDTH = 7;
const HEIGHT = 6;
const NEED = 4;
const SIZE = WIDTH * HEIGHT;
const BOTTOM = SIZE - WIDTH;
const LINES = [[1, 0], [0, 1], [1, 1], [1, -1]];
// Popping can go round in circles, so a pop-out match is drawn after this many moves.
const MOVE_LIMIT = 150;
const DOUBLE = -2;
const SPIN = -3;

// Is the disc at `at` part of a line? With `wrap`, the left and right edges meet.
function lined(board, at, wrap) {
  const x = at % WIDTH;
  const y = Math.floor(at / WIDTH);
  return LINES.some(([dx, dy]) => {
    const run = (sign) => {
      for (let i = 1; ; i++) {
        const cx = x + dx * i * sign;
        const cy = y + dy * i * sign;
        const column = wrap ? (cx + WIDTH) % WIDTH : cx;
        if (i >= WIDTH || column < 0 || column >= WIDTH || cy < 0 || cy >= HEIGHT || board[cy * WIDTH + column] !== board[at]) return i - 1;
      }
    };
    return run(1) + run(-1) + 1 >= NEED;
  });
}

// After discs are removed or the board is turned, the discs above drop down.
function fall(board) {
  const columns = range(WIDTH).map((x) => {
    const discs = range(HEIGHT).map((y) => board[y * WIDTH + x]).filter((v) => v !== null);
    return [...Array(HEIGHT - discs.length).fill(null), ...discs];
  });
  return board.map((_, i) => columns[i % WIDTH][Math.floor(i / WIDTH)]);
}

// A move that shifts discs may make a line for either player; the mover's counts first.
const winner = (board, who, wrap) => [who, other(who)].find((p) => board.some((v, i) => v === p && lined(board, i, wrap))) ?? null;

// Every move ends here: while extra moves are owed, the turn stays.
function pass(s, changes, extra = 0) {
  const owed = (s.again ?? 0) + extra;
  return {
    ...s,
    ...changes,
    armed: false,
    moves: (s.moves ?? 0) + 1,
    turn: owed ? s.turn : other(s.turn),
    again: owed ? owed - 1 : 0,
  };
}

const shifted = (s, board, changes) => pass(s, { board, won: winner(board, s.turn, s.opts.wrap), ...changes });

function drop(s, a) {
  const at = range(HEIGHT).map((y) => y * WIDTH + (a % WIDTH)).reverse().find((i) => s.board[i] === null);
  if (at === undefined) return null;
  const board = s.board.with(at, s.turn);
  const golden = at === s.gold;
  return pass(s, {
    board,
    won: lined(board, at, s.opts.wrap) ? s.turn : null,
    ...(golden && { gold: null }),
    ...(s.armed && { doubles: s.doubles.with(s.turn, 0) }),
  }, Number(golden) + Number(!!s.armed));
}

const bomb = (s, a) => (s.bombs[s.turn] ? shifted(s, fall(s.board.with(a, null)), { bombs: s.bombs.with(s.turn, 0) }) : null);
const canPop = (s, a) => !!s.opts.pop && a >= BOTTOM && s.board[a] === s.turn;
const canSpin = (s) => !!s.opts.powers && s.spins[s.turn] > 0 && s.board.some((v) => v !== null);
const pop = (s, a) => shifted(s, fall(s.board.with(a, null)));
// Upside down, then everything falls again.
const spin = (s) => shifted(s, fall(s.board.toReversed()), { spins: s.spins.with(s.turn, 0) });

const toggle = (key, label, off = 'fourOff', on = 'fourOn') => ({ key, label, choices: [[false, off], [true, on]] });

export const four = {
  colored: true,
  ui,
  options: [
    toggle('pop', 'fourMode', 'fourClassic', 'fourPopOut'),
    toggle('wrap', 'fourShape', 'fourFlat', 'fourRound'),
    toggle('golden', 'fourGolden'),
    toggle('powers', 'fourPowers'),
  ],
  // The turn may stay with one player, so each move gets its own timer.
  turnKey: (s) => s.moves ?? 0,
  init: (random, { golden } = {}) => ({
    board: Array(SIZE).fill(null),
    won: null,
    bombs: [1, 1],
    doubles: [1, 1],
    spins: [1, 1],
    armed: false,
    again: 0,
    moves: 0,
    // Never in the bottom row, where the first disc would take it.
    gold: golden ? holes(random, BOTTOM, 1)[0] : null,
  }),
  // A timeout never spends the double disc: an armed one is switched off before the random move.
  auto(s, player, random) {
    if (s.armed) return DOUBLE;
    const moves = four.view(s, player).cells.filter((c) => c.a !== null && !c.noAuto);
    return moves[Math.floor(random() * moves.length)]?.a;
  },
  play(s, a) {
    if (a === DOUBLE) return s.opts.powers && s.doubles[s.turn] ? { ...s, armed: !s.armed } : null;
    if (a === SPIN) return canSpin(s) ? spin(s) : null;
    if (a < 0 || a >= SIZE) return null;
    if (s.board[a] === other(s.turn)) return bomb(s, a);
    return canPop(s, a) ? pop(s, a) : drop(s, a);
  },
  result(s) {
    const stuck = s.board.every((v) => v !== null) && !range(WIDTH).some((x) => canPop(s, BOTTOM + x));
    return s.won ?? (stuck || (s.opts.pop && s.moves >= MOVE_LIMIT) ? 'draw' : null);
  },
  view(s, me) {
    const foe = (i) => s.bombs[s.turn] > 0 && s.board[i] === other(s.turn);
    const open = (i) => s.board[i % WIDTH] === null && s.board[i] !== other(s.turn);
    const wins = (i) => s.won !== null && s.board[i] === s.won && lined(s.board, i, s.opts.wrap);
    const full = range(WIDTH).every((x) => s.board[x] !== null);
    const edge = (i) => s.opts.wrap && { 0: 'wrap-left', [WIDTH - 1]: 'wrap-right' }[i % WIDTH];
    const mine = me === s.turn;
    return {
      cols: WIDTH,
      cells: s.board.map((v, i) => {
        // Marked for the mover only: the other player's label must keep saying whose disc it is.
        const popable = mine && canPop(s, i);
        const golden = i === s.gold && v === null;
        const k = [wins(i) && 'win', golden && 'gold', popable && 'popable', edge(i)].filter(Boolean).join(' ');
        return {
          t: v === null ? '' : DISC[v],
          a: foe(i) || popable || open(i) ? i : null,
          ...(k && { k }),
          // A timeout drops a disc; it pops only when no column has room.
          ...((foe(i) || (popable && !full)) && { noAuto: true }),
          ...(popable && { confirm: true, label: ['fourPopCell', { n: i + 1 }] }),
          ...(golden && { label: ['fourGoldCell', { n: i + 1 }] }),
        };
      }),
      actions: s.opts.powers ? [
        { a: DOUBLE, t: ['fourDouble'], pressed: mine && s.armed, disabled: !mine || !s.doubles[me] },
        { a: SPIN, t: ['fourSpin'], disabled: !mine || !canSpin(s) },
      ] : [],
      spun: s.spins?.filter((n) => !n).length ?? 0,
      info: ['bombInfo', { mine: s.bombs[me], theirs: s.bombs[other(me)] }],
    };
  },
};
