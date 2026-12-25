import { range, other, holes } from './board.js';
import { ui } from './chomp-view.js';

const up = (random, from, to) => from + Math.floor(random() * (to - from + 1));
const bar = (width, rows) => ({ width, eaten: Array(width * rows).fill(false) });

// A square that is missing from the start counts as already eaten.
const SIZES = {
  normal: (random) => bar(5, up(random, 4, 6)),
  big: (random) => bar(7, up(random, 8, 9)),
  odd: (random) => {
    const lengths = range(6).map(() => up(random, 2, 7));
    return { width: 7, eaten: range(42).map((i) => i % 7 >= lengths[Math.floor(i / 7)]) };
  },
};

// Eating a square also eats everything right of and below it.
const bite = ({ width, eaten }, a) => range(eaten.length)
  .filter((i) => !eaten[i] && i % width >= a % width && i >= a - (a % width));

export const chomp = {
  ui,
  options: [
    { key: 'size', label: 'chompSize', choices: [['normal', 'chompNormal'], ['big', 'chompBig'], ['odd', 'chompOdd']] },
    { key: 'poisons', label: 'chompPoisons', choices: [[1, 'chompOne'], [2, 'chompTwo']] },
    { key: 'gold', label: 'chompGold', choices: [[false, 'chompGoldOff'], [true, 'chompGoldOn']] },
  ],
  init(random, opts) {
    const { width, eaten } = SIZES[opts.size](random);
    // Two poisons sit beside and below the top-left corner, which still takes both with it.
    const poison = opts.poisons === 2 ? [1, width] : [0];
    // The golden square is never the corners, which the first or last bite takes anyway.
    const keep = [0, ...poison, eaten.length - 1, ...range(eaten.length).filter((i) => eaten[i])];
    const gold = opts.gold ? holes(random, eaten.length, 1, keep)[0] : null;
    return { width, eaten, poison, gold, loser: null, moves: 0, total: eaten.filter((v) => !v).length };
  },
  // A second turn in a row gets a fresh timer.
  turnKey: (s) => s.moves,
  play(s, a) {
    if (a < 0 || a >= s.eaten.length || s.eaten[a]) return null;
    const taken = bite(s, a);
    const golden = taken.includes(s.gold);
    return {
      ...s,
      eaten: s.eaten.map((v, i) => v || taken.includes(i)),
      gold: golden ? null : s.gold,
      loser: taken.some((i) => s.poison.includes(i)) ? s.turn : null,
      moves: s.moves + 1,
      turn: golden ? s.turn : other(s.turn),
    };
  },
  result: (s) => (s.loser === null ? null : other(s.loser)),
  view: (s) => ({
    cols: s.width,
    cells: s.eaten.map((v, i) => {
      if (v) return { t: '', a: null };
      const cell = { t: s.poison.includes(i) ? '☠️' : '🍫', a: i, preview: bite(s, i), confirm: true };
      return i === s.gold ? { ...cell, k: 'gold', label: ['chompGoldCell', { n: i + 1 }] } : cell;
    }),
    info: ['chompInfo', { gold: s.gold === null ? '' : ['chompGoldInfo'] }],
    meters: [{ key: 'meterLeft', value: s.eaten.filter((v) => !v).length, max: s.total }],
    sound: s.moves ? 'bite' : undefined,
  }),
};
