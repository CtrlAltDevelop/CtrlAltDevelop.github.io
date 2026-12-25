import { range, other, shuffle } from './board.js';
import { ui } from './number-view.js';

const BOMBS = 3;
const GRID_MAX = 100; // a longer range is played by typing only
// How close a guess was, as a share of the whole range.
const HEAT = [[0.03, 'numberBoiling'], [0.1, 'numberWarm'], [0.25, 'numberCool'], [1, 'numberFreezing']];

const own = (s) => s.opts.mode === 'own';
const manual = (s) => s.opts.traps === 'manual';
// Before guessing, each player may have to pick their secret, then bombs for the other.
const need = (s) => (own(s) ? 1 : 0) + (manual(s) ? BOMBS : 0);
const placing = (s) => s.picks.some((p) => p.length < need(s));
const target = (s, player) => (own(s) ? s.picks[other(player)][0] : s.secret);
const traps = (s, player) => (manual(s) ? s.picks[other(player)].slice(own(s) ? 1 : 0) : s.bombs);

function place(s, a, player) {
  if (a < 1 || a > s.opts.max || s.picks[player].includes(a)) return null;
  return { ...s, picks: s.picks.with(player, [...s.picks[player], a]) };
}

function guess(s, a) {
  const me = s.turn;
  if (a < s.low[me] || a > s.high[me]) return null;
  const next = { ...s, guesses: s.guesses.with(me, a), by: me };
  if (a === target(s, me)) return { ...next, found: me };
  if (traps(s, me).includes(a)) return { ...next, found: other(me), boom: true };
  // A shared secret narrows for both; your own narrows only for you.
  const narrow = (list, p, v) => (!own(s) || p === me ? v : list[p]);
  const below = a < target(s, me);
  return {
    ...next,
    low: s.low.map((v, p) => (below ? narrow(s.low, p, a + 1) : v)),
    high: s.high.map((v, p) => (below ? v : narrow(s.high, p, a - 1))),
    turn: other(me),
  };
}

function heat(s, me) {
  const by = own(s) ? me : s.by;
  const n = s.guesses[by];
  if (!s.opts.hints || by === null || n === null) return '';
  const share = Math.abs(n - target(s, by)) / s.opts.max;
  return [HEAT.find(([limit]) => share <= limit)[1], { guess: n }];
}

function info(s, me) {
  const { max } = s.opts;
  if (s.found !== null) return ['numberReveal', { n: target(s, me) }];
  if (!placing(s)) return ['numberInfo', { hint: heat(s, me), low: s.low[me], high: s.high[me] }];
  const picked = s.picks[me].length;
  if (picked >= need(s)) return ['numberWaiting'];
  return own(s) && !picked ? ['numberPickSecret', { max }] : ['numberPickBombs', { left: need(s) - picked, max }];
}

function cells(s, me) {
  const { max } = s.opts;
  if (max > GRID_MAX) return [];
  const setup = placing(s);
  const open = setup ? s.picks[me].length < need(s) : true;
  const reveal = s.found !== null ? [...traps(s, 0), ...traps(s, 1)] : [];
  return range(max).map((i) => {
    const n = i + 1;
    const mine = s.picks[me].indexOf(n);
    const free = setup ? open && mine < 0 : n >= s.low[me] && n <= s.high[me];
    // Marked only while picking: later the grid is for guessing, and the list below keeps them.
    const k = !setup || mine < 0 ? undefined : own(s) && mine === 0 ? 'secret' : 'bomb';
    return { t: reveal.includes(n) ? '💣' : String(n), k, a: free ? n : null };
  });
}

export const number = {
  ui,
  options: [
    { key: 'mode', label: 'numberMode', choices: [['shared', 'numberShared'], ['own', 'numberOwn']] },
    { key: 'max', label: 'numberMax', choices: [[100, 'numberMax100'], [1000, 'numberMax1000']] },
    { key: 'traps', label: 'numberTraps', choices: [['random', 'numberTrapsRandom'], ['manual', 'numberTrapsManual']] },
    { key: 'hints', label: 'numberHints', choices: [[false, 'numberHintsOff'], [true, 'numberHintsOn']] },
  ],
  init: (random, { max }) => {
    const [secret, ...bombs] = shuffle(range(max).map((i) => i + 1), random).slice(0, BOMBS + 1);
    return { secret, bombs, picks: [[], []], low: [1, 1], high: [max, max], guesses: [null, null], by: null, found: null, boom: false };
  },
  canAct: (s, player) => (placing(s) ? s.picks[player].length < need(s) : player === s.turn),
  turnKey: (s) => (placing(s) ? 'setup' : s.turn),
  play: (s, a, random, player) => (placing(s) ? place(s, a, player) : guess(s, a)),
  // A timeout, also when there is no grid to pick from.
  auto(s, player, random) {
    if (!placing(s)) return s.low[player] + Math.floor(random() * (s.high[player] - s.low[player] + 1));
    const free = range(s.opts.max).map((i) => i + 1).filter((n) => !s.picks[player].includes(n));
    return free[Math.floor(random() * free.length)];
  },
  result: (s) => s.found,
  view(s, me) {
    const size = (p) => s.high[p] - s.low[p] + 1;
    const { max } = s.opts;
    // Only your own picks are ever listed.
    const picked = s.picks[me].map((n, i) => [own(s) && i === 0 ? 'numberSecretItem' : 'numberBombItem', { n }]);
    return {
      cols: 10,
      cells: cells(s, me),
      phase: placing(s) ? 'setup' : 'play',
      info: info(s, me),
      panels: picked.length ? [{ t: ['numberMine'], items: picked }] : [],
      meters: [own(s) ? { key: 'meterRange', mine: size(me), theirs: size(other(me)), max } : { key: 'meterRange', value: size(me), max }],
      range: { low: s.low[me], high: s.high[me], max, setup: placing(s) },
      sound: s.boom ? 'boom' : undefined,
    };
  },
};
