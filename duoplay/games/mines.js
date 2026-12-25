import { range, other, most, near, AROUND } from './board.js';

const SIZE = 6;
const CELLS = SIZE * SIZE;
const MINES = 9;
const PLACE = 5; // mines each player hides when they are placed by hand
const LIVES = 3;
const FLAG = -2;
const SCAN = -3;

const around = (i) => near(i, SIZE, SIZE, AROUND);
const count = (s, i) => around(i).filter((n) => s.spots.includes(n)).length;
const placing = (s) => s.spots === null;
const found = (s, i) => s.found.find((f) => f.i === i);
// The squares a player may still pick: not their own hidden mines, which they know about.
const closed = (s, who) => range(CELLS).filter((i) => !s.opened.includes(i) && !s.blown.includes(i) && !found(s, i) && !s.mine[who].includes(i));

// The opened squares after opening a safe one; with the cascade, a zero opens its neighbours too.
function reveal(s, a) {
  if (!s.opts.cascade) return [...s.opened, a];
  const opened = new Set(s.opened);
  const queue = [a];
  while (queue.length) {
    const i = queue.pop();
    if (opened.has(i)) continue;
    opened.add(i);
    if (count(s, i) === 0) queue.push(...around(i));
  }
  return [...opened];
}

// Setup: each player taps their own secret mines, and may take one back until the last is down.
function place(s, a, player) {
  const chosen = s.mine[player];
  if (a < 0 || a >= CELLS) return null;
  const mine = s.mine.with(player, chosen.includes(a) ? chosen.filter((i) => i !== a) : [...chosen, a]);
  const done = mine.every((m) => m.length === PLACE);
  return { ...s, mine, spots: done ? [...new Set(mine.flat())] : null };
}

// A flag does not replace the move: a right one scores, a wrong one costs a point and opens the square.
function flag(s, a) {
  const right = s.spots.includes(a);
  const next = { ...s, armed: null, flagged: true, score: s.score.with(s.turn, s.score[s.turn] + (right ? 1 : -1)) };
  return right ? { ...next, found: [...s.found, { i: a, by: s.turn }] } : { ...next, opened: reveal(s, a) };
}

function open(s, a) {
  const next = { ...s, armed: null, flagged: false, turn: other(s.turn) };
  if (s.spots.includes(a)) return { ...next, blown: [...s.blown, a], lives: s.lives.with(s.turn, s.lives[s.turn] - 1) };
  return { ...next, opened: reveal(s, a) };
}

const toggle = (s, tool) => ({ ...s, armed: s.armed === tool ? null : tool });

export const mines = {
  options: [
    { key: 'lives', label: 'minesLives', choices: [[1, 'minesLives1'], [LIVES, 'minesLives3']] },
    { key: 'flags', label: 'minesFlags', choices: [[false, 'minesOff'], [true, 'minesOn']] },
    { key: 'cascade', label: 'minesCascade', choices: [[false, 'minesOff'], [true, 'minesOn']] },
    { key: 'scan', label: 'minesScanner', choices: [[false, 'minesOff'], [true, 'minesOn']] },
    { key: 'place', label: 'minesPlacing', choices: [[false, 'minesRandom'], [true, 'minesByHand']] },
  ],
  init(random, opts = {}) {
    const spots = opts.place ? null
      : range(CELLS).map((i) => [random(), i]).sort((a, b) => a[0] - b[0]).slice(0, MINES).map((x) => x[1]);
    const lives = opts.lives ?? 1;
    return {
      spots, mine: [[], []], opened: [], blown: [], found: [], score: [0, 0], lives: [lives, lives],
      flagged: false, armed: null, scanned: [null, null],
    };
  },
  canAct: (s, player) => (placing(s) ? s.mine[player].length < PLACE : player === s.turn),
  turnKey: (s) => (placing(s) ? 'place' : s.turn),
  seconds: (s) => (placing(s) ? 60 : 30),
  // A timeout puts an armed tool away first, so it never flags (and costs a point) at random.
  auto(s, player, random) {
    if (s.armed) return s.armed === 'flag' ? FLAG : SCAN;
    const list = placing(s) ? range(CELLS).filter((i) => !s.mine[player].includes(i)) : closed(s, player);
    return list[Math.floor(random() * list.length)];
  },
  play(s, a, random, player) {
    if (placing(s)) return place(s, a, player);
    if (a === FLAG) return s.opts.flags && !s.flagged ? toggle(s, 'flag') : null;
    if (a === SCAN) return s.opts.scan && !s.scanned[s.turn] ? toggle(s, 'scan') : null;
    if (!closed(s, s.turn).includes(a)) return null;
    if (s.armed === 'scan') return { ...s, armed: null, scanned: s.scanned.with(s.turn, [a, ...around(a)]) };
    return s.armed === 'flag' ? flag(s, a) : open(s, a);
  },
  result(s) {
    if (placing(s)) return null;
    const dead = s.lives.indexOf(0);
    if (dead >= 0) return other(dead);
    // Over once every safe square is open, or no mine is left hidden.
    if (s.opened.length < CELLS - s.spots.length && s.found.length + s.blown.length < s.spots.length) return null;
    const flags = most(...s.score);
    return flags === 'draw' ? most(...s.lives) : flags;
  },
  // The mines stay with the host until the match is over; a player sees only their own and what they scanned.
  view(s, me) {
    const setup = placing(s);
    const over = mines.result(s) !== null;
    const mayPick = setup ? [] : closed(s, me);
    const chosen = s.mine[me];
    const cell = (i) => {
      const n = i + 1;
      if (setup) {
        if (chosen.includes(i)) return { t: '💣', a: chosen.length < PLACE ? i : null, noAuto: true };
        return { t: '', a: chosen.length < PLACE ? i : null };
      }
      const flag = found(s, i);
      if (flag) return { t: '🚩', k: `p${flag.by}` };
      if (s.blown.includes(i)) return { t: '💥' };
      if (s.opened.includes(i)) return { t: String(count(s, i)), k: 'dim' };
      if (over && s.spots.includes(i)) return { t: '💣' };
      if (chosen.includes(i)) return { t: '', k: 'minesOwn', badge: '💣', label: ['minesOwnCell', { n }] };
      const a = mayPick.includes(i) ? i : null;
      if (!s.scanned[me]?.includes(i)) return { t: '', a };
      const mined = s.spots.includes(i);
      return { t: '', a, k: 'minesSeen', badge: mined ? '⚠️' : '✓', label: [mined ? 'minesSeenMine' : 'minesSeenSafe', { n }] };
    };
    const tool = (a, name, key, used) => ({ a, t: [key], disabled: me !== s.turn || used, pressed: me === s.turn && s.armed === name });
    const view = {
      cols: SIZE,
      phase: setup ? 'place' : 'play',
      cells: range(CELLS).map(cell),
    };
    if (setup) {
      return {
        ...view,
        info: ['minesPlaceInfo', { n: PLACE - chosen.length }],
        status: [chosen.length < PLACE ? 'minesPlaceNow' : 'minesPlaceWait'],
      };
    }
    const armed = me === s.turn && s.armed;
    const safe = CELLS - s.spots.length;
    // Hand-placed: the count would tell how many of your own squares the other player picked too.
    const hand = s.opts.place;
    const calm = hand ? ['minesInfoHand'] : ['minesInfo', { n: s.spots.length }];
    return {
      ...view,
      info: armed ? [armed === 'flag' ? 'minesFlagHint' : 'minesScanHint'] : calm,
      actions: [
        ...(s.opts.flags ? [tool(FLAG, 'flag', 'minesFlag', s.flagged)] : []),
        ...(s.opts.scan ? [tool(SCAN, 'scan', 'minesScan', !!s.scanned[me])] : []),
      ],
      panels: s.opts.flags ? [{ t: ['minesScore', { mine: s.score[me], theirs: s.score[other(me)] }] }] : [],
      meters: [
        ...(hand ? [] : [{ key: 'meterSafe', value: safe - s.opened.length, max: safe }]),
        ...(s.opts.lives > 1 ? [{ key: 'minesLivesLeft', mine: s.lives[me], theirs: s.lives[other(me)], max: LIVES }] : []),
      ],
    };
  },
};
