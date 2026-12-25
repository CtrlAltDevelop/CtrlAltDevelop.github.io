import { range, other } from './board.js';
import { moves, wins, lockHolds } from './nim-coach.js';

const SPLIT = -2;
const LOCK_TURNS = 4;
const up = (random, from, to) => from + Math.floor(random() * (to - from + 1));

const LAYOUTS = {
  random: (random) => ({ width: 5, piles: range(4).map(() => up(random, 2, 5)) }),
  pyramid: () => ({ width: 7, piles: [1, 3, 5, 7] }),
  many: (random) => ({ width: 7, piles: range(up(random, 5, 6)).map(() => up(random, 1, 7)) }),
};

const sum = (list) => list.reduce((a, b) => a + b, 0);
const misere = (s) => s.opts.last === 'loses';

// Taking the last stick wins, or loses, as the host chose.
function result(s) {
  if (s.piles.some(Boolean)) return null;
  return misere(s) ? other(s.taker) : s.taker;
}

function move(s, a) {
  const kind = s.armed ? 'split' : 'take';
  const all = moves(s);
  const chosen = all.find((m) => m.kind === kind && m.row === Math.floor(a / s.width) && m.col === a % s.width);
  if (!chosen) return null;
  // A mistake: a won position handed to the other player.
  const slipped = wins(s, misere(s)) && wins(chosen.next, misere(s));
  const best = slipped && all.find((m) => !wins(m.next, misere(s)));
  const mistakes = best ? [...s.mistakes, { n: s.moves + 1, by: s.turn, kind: best.kind, row: best.row, col: best.col, size: best.size }] : s.mistakes;
  return { ...s, ...chosen.next, armed: false, taker: s.turn, moves: s.moves + 1, mistakes };
}

const coach = (s, me) => ({
  t: ['nimCoach'],
  k: 'coach',
  items: s.mistakes.length
    ? s.mistakes.map(({ n, by, kind, row, col, size }) => [kind === 'take' ? 'nimCoachTake' : 'nimCoachSplit',
      { n, who: [by === me ? 'nimYou' : 'nimFoe'], row: row + 1, count: size - col, first: col, second: size - col }])
    : [['nimCoachNone']],
});

function cells(s) {
  const offered = new Set(moves(s).filter((m) => m.kind === (s.armed ? 'split' : 'take')).map((m) => m.row * s.width + m.col));
  const locked = lockHolds(s) ? s.lock.row * s.width + s.lock.col : -1;
  return range(s.piles.length * s.width).map((i) => {
    const there = i % s.width < s.piles[Math.floor(i / s.width)];
    const cell = { t: there ? '🥢' : '', a: offered.has(i) ? i : null };
    return i === locked ? { ...cell, badge: '🔒', label: ['nimLockedCell', { n: i + 1 }] } : cell;
  });
}

// A row needs two sticks to be split.
const splittable = (s) => s.piles.some((n) => n > 1);

function info(s, me) {
  if (s.armed && s.turn === me) return ['nimSplitHint'];
  return [misere(s) ? 'nimInfoLoses' : 'nimInfo', { lock: lockHolds(s) ? ['nimLockInfo', { left: s.lock.left }] : '' }];
}

export const nim = {
  options: [
    { key: 'layout', label: 'nimLayout', choices: [['random', 'nimRandom'], ['pyramid', 'nimPyramid'], ['many', 'nimMany']] },
    { key: 'last', label: 'nimLast', choices: [['wins', 'nimLastWins'], ['loses', 'nimLastLoses']] },
    { key: 'split', label: 'nimSplitRule', choices: [[false, 'nimSplitOff'], [true, 'nimSplitOn']] },
    { key: 'lock', label: 'nimLockRule', choices: [[false, 'nimLockOff'], [true, 'nimLockOn']] },
  ],
  init(random, opts) {
    const { width, piles } = LAYOUTS[opts.layout](random);
    const row = opts.lock ? up(random, 0, piles.length - 1) : 0;
    return {
      width,
      piles,
      max: sum(piles),
      lock: opts.lock ? { row, col: up(random, 0, piles[row] - 1), left: LOCK_TURNS } : null,
      splits: [opts.split, opts.split],
      armed: false,
      taker: null,
      moves: 0,
      mistakes: [],
    };
  },
  play(s, a) {
    if (a === SPLIT) return s.splits[s.turn] && splittable(s) ? { ...s, armed: !s.armed } : null;
    return a < 0 ? null : move(s, a);
  },
  result,
  // A timeout puts the split away first, so it is never spent by chance.
  auto(s, player, random) {
    if (s.armed) return SPLIT;
    const takes = moves(s).filter((m) => m.kind === 'take');
    const { row, col } = takes[Math.floor(random() * takes.length)];
    return row * s.width + col;
  },
  view: (s, me) => ({
    cols: s.width,
    cells: cells(s),
    info: info(s, me),
    actions: s.opts.split ? [{ a: SPLIT, t: ['nimSplit'], pressed: s.turn === me && s.armed, disabled: s.turn !== me || !s.splits[me] || !splittable(s) }] : [],
    // Advice would be a hint while the game runs, so it waits for the end.
    panels: result(s) === null ? [] : [coach(s, me)],
    meters: [{ key: 'meterLeft', value: sum(s.piles), max: s.max }],
  }),
};
