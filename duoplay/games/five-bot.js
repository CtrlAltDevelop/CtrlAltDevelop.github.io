// The five-in-a-row robot (player 1). It scores every empty cell by the lines through it, for both sides.
// shortcut: no look-ahead, so a double threat beats it; add a search if normal gets too easy.
import { five, threats } from './five.js';
import { range, DISC, BLOCKED, AROUND } from './board.js';
import { one } from './xo-bot.js';

const LINES = [[1, 0], [0, 1], [1, 1], [1, -1]];
const WIN = 1e7;
const CAPTURE = 4000; // a pair taken
const SAVE = 1500; // a pair of its own kept
const RISK = 1500; // leaving a pair that can be taken
const EASY_WILD = 0.4;
const EASY_TOP = 8;

// The index `n` steps from `at`, or -1 outside the board.
function step(width, at, [dx, dy], n) {
  const x = (at % width) + dx * n;
  const y = Math.floor(at / width) + dy * n;
  return x >= 0 && x < width && y >= 0 && y < width ? y * width + x : -1;
}

// What the guest is shown, put back into the shape the rules take.
function rebuild(view, opts) {
  const [, { mine, theirs }] = view.info;
  const pairs = view.meters.find((m) => m.key === 'fivePairs');
  const left = view.panels.find((p) => p.t[0] === 'fiveLeft');
  return {
    board: view.cells.map((c) => (c.t === '🪨' ? BLOCKED : c.t ? DISC.indexOf(c.t) : null)),
    turn: 1,
    opts,
    won: null,
    bombs: [theirs, mine],
    pairs: [pairs?.theirs ?? 0, pairs?.mine ?? 0],
    moves: 0,
    left: left?.t[1].n ?? 1,
  };
}

// Discs of both colours in every line of `need` through `at` that has no rock.
function windowsAt(board, at, need) {
  const width = Math.sqrt(board.length);
  return LINES.flatMap((dir) => range(need).flatMap((back) => {
    const cells = range(need).map((n) => step(width, at, dir, n - back));
    if (cells.some((i) => i < 0 || board[i] === BLOCKED)) return [];
    return [[cells.filter((i) => board[i] === 1).length, cells.filter((i) => board[i] === 0).length]];
  }));
}

function lineScore(s, at, guard) {
  const need = s.opts.two ? 6 : 5;
  const perTurn = s.opts.two ? 2 : 1;
  const attack = (gap) => {
    if (gap === 0) return WIN;
    if (gap < s.left) return WIN / 10; // finished later in this turn
    return [3000, 300, 30][gap - perTurn] ?? 3;
  };
  const defend = (missing) => (missing <= perTurn ? 1e5 : [1000, 100][missing - perTurn - 1] ?? 10);
  return windowsAt(s.board, at, need).reduce((sum, [mine, theirs]) => sum
    + (theirs ? 0 : attack(need - mine - 1))
    + (mine || !theirs ? 0 : guard * defend(need - theirs)), 0);
}

// Would the disc just put at `at` be half of a pair the other side can take?
function exposed(board, at) {
  const width = Math.sqrt(board.length);
  return AROUND.some((dir) => {
    const [before, pair, after] = [-1, 1, 2].map((n) => step(width, at, dir, n));
    if (before < 0 || after < 0 || board[pair] !== 1) return false;
    return (board[before] === 0 && board[after] === null) || (board[before] === null && board[after] === 0);
  });
}

function captureScore(s, at, next) {
  const taken = next.pairs[1] - s.pairs[1];
  const theirs = five.play({ ...s, turn: 0 }, at).pairs[0] - s.pairs[0];
  return CAPTURE * taken + SAVE * theirs - (exposed(next.board, at) ? RISK : 0);
}

// Removing one of their discs, when they have more winning cells than it can fill.
function rescue(s, foes) {
  const need = s.opts.two ? 6 : 5;
  const open = threats(s.board, 0, need).length;
  if (open <= s.left) return undefined;
  const after = foes.map((a) => ({ a, open: threats(s.board.with(a, null), 0, need).length }));
  const best = after.sort((x, y) => x.open - y.open)[0];
  return best && best.open < open ? best.a : undefined;
}

export default function createFiveBot({ level, random }) {
  function pick(view, s) {
    const offered = view.cells.flatMap((c) => (c.a === null || c.a === undefined ? [] : [c.a]));
    const empty = offered.filter((a) => s.board[a] === null);
    const foes = offered.filter((a) => s.board[a] === 0);
    if (!empty.length) return one(offered, random);
    const width = view.cols;
    const off = (a) => Math.abs((a % width) - (width - 1) / 2) + Math.abs(Math.floor(a / width) - (width - 1) / 2);
    const easy = level === 'easy';
    const ranked = empty.map((a) => {
      const next = five.play(s, a);
      const value = next.won === 1 ? WIN * 10
        : lineScore(s, a, easy ? 0.3 : 0.9) + (s.opts.capture && !easy ? captureScore(s, a, next) : 0);
      return { a, value: value - off(a) * 0.1 + random() };
    }).sort((x, y) => y.value - x.value);
    if (ranked[0].value >= WIN) return ranked[0].a;
    const save = easy ? undefined : rescue(s, foes);
    if (save !== undefined) return save;
    return easy && random() < EASY_WILD ? one(ranked.slice(0, EASY_TOP), random).a : ranked[0].a;
  }

  return ({ view, can, result, opts }) => {
    if (!view) return undefined;
    if (!can || result !== null) return [];
    return [{ send: { a: pick(view, rebuild(view, opts)) } }];
  };
}
