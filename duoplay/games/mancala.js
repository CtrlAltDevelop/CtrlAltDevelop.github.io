import { range, other, most } from './board.js';
import { ui } from './mancala-view.js';

// Pits 0-5 and store 6 belong to player 0; pits 7-12 and store 13 to player 1.
const REVERSE = -2;
const GOLD_EXTRA = 2; // a golden seed counts as three
const START = 4;

const toggle = (key, label) => ({ key, label, choices: [[false, 'mancalaOff'], [true, 'mancalaOn']] });
const store = (p) => p * 7 + 6;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const score = (s, p) => s.pits[store(p)] + GOLD_EXTRA * s.gold.filter((g) => g === store(p)).length;

// Sows one pit, with its capture and the sweep at the end of the game.
function sow(s, a, back) {
  const side = a < 7 ? 0 : 1;
  const own = side * 7;
  const path = [];
  for (let at = a; path.length < s.pits[a];) {
    at = (at + (back ? 13 : 1)) % 14;
    if (at !== store(other(side))) path.push(at);
  }
  const at = path.at(-1);
  let pits = s.pits.map((n, i) => (i === a ? 0 : n) + path.filter((p) => p === i).length);
  // Golden seeds are the last ones out of the hand.
  const held = s.gold.filter((g) => g === a).length;
  let gold = [...s.gold.filter((g) => g !== a), ...path.slice(path.length - held)];
  const capture = at >= own && at <= own + 5 && pits[at] === 1 && pits[12 - at] > 0;
  if (capture) {
    const taken = [at, 12 - at];
    const won = sum(taken.map((i) => pits[i]));
    pits = pits.map((n, i) => (taken.includes(i) ? 0 : i === store(side) ? n + won : n));
    gold = gold.map((g) => (taken.includes(g) ? store(side) : g));
  }
  const empty = (p) => pits.slice(p * 7, p * 7 + 6).every((n) => !n);
  if (empty(0) || empty(1)) {
    const left = [0, 1].map((p) => sum(pits.slice(p * 7, p * 7 + 6)));
    pits = pits.map((n, i) => (i % 7 === 6 ? n + left[(i - 6) / 7] : 0));
    gold = gold.map((g) => store(g < 7 ? 0 : 1));
  }
  return { pits, gold, path, at, capture };
}

export const mancala = {
  ui,
  // A timeout never spends the reverse: it switches it off first.
  auto: (s, player, random) => {
    if (s.armed) return REVERSE;
    const pits = range(6).map((i) => player * 7 + i).filter((i) => s.pits[i]);
    return pits[Math.floor(random() * pits.length)];
  },
  options: [
    { key: 'start', label: 'mancalaStart', choices: [['random', 'mancalaRandom'], ['kalah', 'mancalaKalah']] },
    toggle('gold', 'mancalaGoldOption'),
    toggle('reverse', 'mancalaReverseOption'),
  ],
  // Both sides get the same start, so it is fair.
  init: (random, opts) => {
    const side = range(6).map(() => (opts.start === 'kalah' ? START : 3 + Math.floor(random() * 3)));
    const at = opts.gold ? Math.floor(random() * 6) : null;
    return { pits: [...side, 0, ...side, 0], gold: at === null ? [] : [at, at + 7], armed: false, reversed: [false, false], last: null };
  },
  play(s, a) {
    if (a === REVERSE) return s.opts.reverse && !s.reversed[s.turn] ? { ...s, armed: !s.armed, last: null } : null;
    const own = s.turn * 7;
    if (a < own || a > own + 5 || !s.pits[a]) return null;
    const { pits, gold, path, at, capture } = sow(s, a, s.armed);
    return {
      ...s, pits, gold, armed: false,
      reversed: s.armed ? s.reversed.with(s.turn, true) : s.reversed,
      last: { from: a, path, capture },
      turn: at === store(s.turn) ? s.turn : other(s.turn),
    };
  },
  result: (s) => (s.pits.every((n, i) => i % 7 === 6 || !n) ? most(score(s, 0), score(s, 1)) : null),
  view(s, me) {
    const own = me * 7;
    const foe = other(me) * 7;
    // The top row is the other side, right to left; stores have no cell (-1).
    const order = [...range(6).map((i) => foe + 5 - i), ...range(6).map((i) => own + i)];
    const cell = (pit) => order.indexOf(pit);
    const back = s.armed && s.turn === me;
    const mine = score(s, me);
    const theirs = score(s, other(me));
    return {
      cols: 6,
      cells: order.map((pit, i) => {
        const n = s.pits[pit];
        const gold = s.gold.includes(pit);
        const spoken = [gold ? 'mancalaGoldPit' : 'cell', { n: i + 1, v: n }];
        const out = { t: String(n), k: [i < 6 ? 'dim' : '', gold ? 'gold' : ''].join(' ').trim(), ...(gold && { label: spoken }) };
        if (i < 6) return out;
        if (!n) return { ...out, a: null };
        // Where the last seed would land, and what it would capture.
        const { at, capture } = sow(s, pit, back);
        const preview = (capture ? [at, 12 - at] : [at]).map(cell).filter((c) => c >= 0);
        return { ...out, a: pit, preview, ...(at === store(me) && { badge: '★', label: ['mancalaStarPit', { pit: spoken }] }) };
      }),
      info: ['mancalaInfo', { mine, theirs }],
      actions: s.opts.reverse ? [{ a: REVERSE, t: ['mancalaReverse'], pressed: back, disabled: s.turn !== me || s.reversed[me] }] : [],
      sow: s.last && { from: cell(s.last.from), steps: s.last.path.map(cell), capture: s.last.capture },
      meters: [{ key: 'meterStore', mine, theirs, max: sum(s.pits) + GOLD_EXTRA * s.gold.length }],
    };
  },
};
