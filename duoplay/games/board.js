// Turn-based games as pure rules. The host runs them and sends each player only their view,
// so hidden cards and ships never reach the other browser.
// A rule: init(random, opts), play(state, action, random, player) -> next state or null if illegal,
// view(state, player) -> { cols, cells: [{ t, k, a }], info }, result(state) -> null | 0 | 1 | 'draw'.

export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const other = (p) => 1 - p;
export const DISC = ['🔴', '🟡'];

// The first choice of every option is the default.
export const defaults = (options = []) => Object.fromEntries(options.map((o) => [o.key, o.choices[0][0]]));

export const newMatch = (rules, first = 0, random = Math.random, opts = defaults(rules.options)) => ({ ...rules.init(random, opts), turn: first, opts });

// Who may act. Without an action: whether this player may tap the board at all.
export const canAct = (rules, state, player, action) => (rules.canAct ? rules.canAct(state, player, action) : player === state.turn);

export function act(rules, state, player, action, random = Math.random) {
  if (rules.result(state) !== null || !Number.isInteger(action) || !canAct(rules, state, player, action)) return state;
  const next = rules.play(state, action, random, player);
  return next ? { ...next, opts: state.opts } : state;
}

export const most = (a, b) => (a === b ? 'draw' : a > b ? 0 : 1);

export function shuffle(items, random) {
  return items.map((v) => [random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

// Square grids, indexed row by row.
export const BLOCKED = -1;
export const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const AROUND = [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const inside = (x, y, w, h) => x >= 0 && x < w && y >= 0 && y < h;
// Indexes of the neighbours of `i` on a w×h board, in the given directions.
export const near = (i, w, h, dirs) => dirs
  .map(([dx, dy]) => [(i % w) + dx, Math.floor(i / w) + dy])
  .filter(([x, y]) => inside(x, y, w, h))
  .map(([x, y]) => y * w + x);
// `n` different random cells of `size`, leaving out `keep`.
export const holes = (random, size, n, keep = []) => shuffle(range(size).filter((i) => !keep.includes(i)), random).slice(0, n);

// Stones of one player in a row through `at`, counting both directions.
export function inRow(board, width, at, need) {
  const who = board[at];
  const x = at % width;
  const y = Math.floor(at / width);
  return [[1, 0], [0, 1], [1, 1], [1, -1]].some(([dx, dy]) => {
    const count = (sign) => {
      let n = 0;
      for (let i = 1; ; i++) {
        const cx = x + dx * i * sign;
        const cy = y + dy * i * sign;
        if (cx < 0 || cx >= width || cy < 0 || cy * width + cx >= board.length || board[cy * width + cx] !== who) return n;
        n++;
      }
    };
    return count(1) + count(-1) + 1 >= need;
  });
}
