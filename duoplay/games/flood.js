import { range, other, DISC, most, near, shuffle, SIDES } from './board.js';
import { ui } from './flood-view.js';

// Take over the board from your corner by choosing its next colour.
const COLORS = ['🟥', '🟧', '🟨', '🟩', '🟦', '🟪'];
const SYMBOLS = ['●', '▲', '■', '✚', '◆', '✿']; // the same as in flood.css
const CORNERS = [56, 7];
const DOUBLE = -2;
const BONUS_PAIRS = 3;
const BONUS_WORTH = 3;

function spread(board, owner, who, color) {
  const next = [...owner];
  const queue = next.flatMap((o, i) => (o === who ? [i] : []));
  while (queue.length) {
    for (const n of near(queue.pop(), 8, 8, SIDES)) {
      if (next[n] === null && board[n] === color) { next[n] = who; queue.push(n); }
    }
  }
  return next;
}
const score = (s, who) => s.owner.reduce((sum, o, i) => (o !== who ? sum : sum + (s.bonus.includes(i) ? BONUS_WORTH : 1)), 0);
const total = (s) => 64 + s.bonus.length * (BONUS_WORTH - 1);
const allowed = (s, color) => color !== undefined && !s.color.includes(color);
// The squares a colour would add to the area of the player to move.
const gains = (s, color) => spread(s.board, s.owner, s.turn, color).flatMap((o, i) => (o !== s.owner[i] ? [i] : []));

// Bonus squares mirror each other between the two corners, and nobody starts with one.
function bonusSquares(owner, random) {
  const open = range(32).filter((i) => owner[i] === null && owner[63 - i] === null);
  return shuffle(open, random).slice(0, BONUS_PAIRS).flatMap((i) => [i, 63 - i]);
}

export const flood = {
  colored: true,
  ui,
  options: [
    { key: 'bonus', label: 'floodBonus', choices: [[false, 'floodOff'], [true, 'floodOn']] },
    { key: 'double', label: 'floodDouble', choices: [[false, 'floodOff'], [true, 'floodOn']] },
    { key: 'symbols', label: 'floodSymbols', local: true, choices: [[false, 'floodOff'], [true, 'floodOn']] },
  ],
  init(random, opts = {}) {
    const board = range(64).map(() => Math.floor(random() * COLORS.length));
    // The corners start with different colours, so neither side owns the other's.
    board[CORNERS[1]] = (board[CORNERS[0]] + 1) % COLORS.length;
    let owner = Array(64).fill(null).with(CORNERS[0], 0).with(CORNERS[1], 1);
    owner = spread(board, owner, 0, board[CORNERS[0]]);
    owner = spread(board, owner, 1, board[CORNERS[1]]);
    return {
      board, owner, color: [board[CORNERS[0]], board[CORNERS[1]]],
      bonus: opts.bonus ? bonusSquares(owner, random) : [], used: [false, false], armed: false,
    };
  },
  // The second pick of a double is a new turn for the timer, so it gets its full time.
  turnKey: (s) => `${s.turn} ${s.used}`,
  // A timeout puts an armed double away first, so the timer never spends it.
  auto(s, player, random) {
    if (s.armed) return DOUBLE;
    const open = range(64).filter((i) => s.owner[i] === null && allowed(s, s.board[i]));
    return open[Math.floor(random() * open.length)];
  },
  play(s, a) {
    if (a === DOUBLE) return s.opts.double && !s.used[s.turn] ? { ...s, armed: !s.armed } : null;
    const color = s.board[a];
    if (s.owner[a] !== null || !allowed(s, color)) return null;
    return {
      ...s,
      owner: spread(s.board, s.owner, s.turn, color),
      color: s.color.with(s.turn, color),
      used: s.armed ? s.used.with(s.turn, true) : s.used,
      armed: false,
      turn: s.armed ? s.turn : other(s.turn),
    };
  },
  result(s) {
    const [a, b] = [score(s, 0), score(s, 1)];
    const movable = s.board.some((c, i) => s.owner[i] === null && !s.color.includes(c));
    return a > total(s) / 2 || b > total(s) / 2 || !movable ? most(a, b) : null;
  },
  view(s, me) {
    const previews = COLORS.map((_, c) => (me === s.turn && allowed(s, c) ? gains(s, c) : undefined));
    return {
      meters: [{ key: 'meterLand', mine: score(s, me), theirs: score(s, other(me)), max: total(s) }],
      cols: 8,
      cells: s.board.map((c, i) => {
        const o = s.owner[i];
        const bonus = s.bonus.includes(i) ? { badge: `×${BONUS_WORTH}`, label: ['floodBonusCell', { n: i + 1, v: o === null ? COLORS[c] : DISC[o] }] } : {};
        if (o !== null) return { t: DISC[o], k: `p${o}`, ...bonus };
        // On touch the first tap shows what the colour takes, the second one plays it.
        return { t: COLORS[c], a: allowed(s, c) ? i : null, preview: previews[c], confirm: true, ...bonus };
      }),
      actions: s.opts.double
        ? [{ a: DOUBLE, t: ['floodDoubleUse'], disabled: me !== s.turn || s.used[me], pressed: me === s.turn && s.armed }]
        : [],
      marks: s.color.map((c) => SYMBOLS[c]),
      info: ['floodInfo', { a: score(s, 0), b: score(s, 1), x: COLORS[s.color[0]], y: COLORS[s.color[1]] }],
    };
  },
};
