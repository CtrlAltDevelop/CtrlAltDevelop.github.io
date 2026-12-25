import { other, most } from './board.js';

const GOAL = 10;
const CAP = 60; // with penalties the score may never reach the goal, so the match ends here
const COMBO = 3; // this many right answers in a row make each further one worth two
const [KID, NORMAL, HARD] = [0, 1, 2];
// Largest number to start from and its growth per point of the leader, for sums and for products.
const SIZES = { [KID]: { sum: [8, 1], times: [4, 0] }, [NORMAL]: { sum: [20, 10], times: [5, 1] }, [HARD]: { sum: [80, 20], times: [11, 1] } };

function question(random, lead, { level = NORMAL, extra = false }) {
  const pick = (n) => Math.floor(random() * n);
  const basic = level === KID ? ['+', '−'] : ['+', '−', '×'];
  const ops = extra ? [...basic, '÷', '▢'] : basic;
  let op = ops[pick(ops.length)];
  const blank = op === '▢';
  if (blank) op = basic[pick(basic.length)];
  const [base, growth] = SIZES[level][op === '×' || op === '÷' ? 'times' : 'sum'];
  const size = base + lead * growth;
  let x = 2 + pick(size);
  let y = 2 + pick(size);
  if (level === KID && op === '−' && x < y) [x, y] = [y, x];
  if (op === '÷') x *= y;
  const value = { '+': x + y, '−': x - y, '×': x * y, '÷': x / y }[op];
  const right = blank ? y : value;
  const wrong = [right + 1 + pick(3), right - 1 - pick(3), right + 10];
  if (level === KID && wrong[1] < 0) wrong[1] += 7;
  const at = pick(4);
  const text = blank ? `${x} ${op} ▢ = ${value}` : `${x} ${op} ${y}`;
  return { text, blank, options: [...wrong.slice(0, at), right, ...wrong.slice(at)], right: at };
}

const race = (s) => s.opts.mode === 'race';
// A cell's action names its question, so a late answer never counts for the next one.
const cellAction = (s, i) => 4 * s.n + i;
const passAction = (s) => -2 - s.n;

export const math = {
  options: [
    { key: 'mode', label: 'mathMode', choices: [['turns', 'mathTurns'], ['race', 'mathRaceMode']] },
    { key: 'level', label: 'mathLevel', choices: [[NORMAL, 'mathNormal'], [KID, 'mathKid'], [HARD, 'mathHard']] },
    { key: 'extra', label: 'mathExtra', choices: [[false, 'mathOff'], [true, 'mathOn']] },
    { key: 'combo', label: 'mathCombo', choices: [[false, 'mathOff'], [true, 'mathOn']] },
    { key: 'penalty', label: 'mathPenalty', choices: [[false, 'mathOff'], [true, 'mathOn']] },
  ],
  init: (random, opts = {}) => ({ q: question(random, 0, opts), n: 0, points: [0, 0], streak: [0, 0], locked: [false, false], scorer: null }),
  canAct: (s, player) => (race(s) ? !s.locked[player] : player === s.turn),
  turnKey: (s) => (race(s) ? `q${s.n}` : s.turn),
  // A timeout answers at random in turns; in a race it only passes.
  auto: (s, player, random) => (race(s) ? passAction(s) : cellAction(s, Math.floor(random() * 4))),
  // shortcut: a race goes by arrival at the host, which favours the host by the network delay; time answers on each phone if that shows.
  play(s, a, random, player) {
    const pass = race(s) && a === passAction(s);
    const choice = a - cellAction(s, 0);
    if (!pass && !(choice >= 0 && choice < 4)) return null;
    const ok = choice === s.q.right;
    let streak = s.streak.with(player, ok ? s.streak[player] + 1 : 0);
    // In a race, the other player taking the point breaks your run too.
    if (ok && race(s)) streak = streak.with(other(player), 0);
    const gain = !ok ? (s.opts.penalty && !pass ? -1 : 0) : s.opts.combo && streak[player] >= COMBO ? 2 : 1;
    const points = s.points.with(player, Math.max(0, s.points[player] + gain));
    const locked = s.locked.with(player, true);
    if (race(s) && !ok && !locked.every(Boolean)) return { ...s, points, streak, locked };
    return {
      ...s,
      q: question(random, Math.min(GOAL, Math.max(...points)), s.opts),
      n: s.n + 1,
      points,
      streak,
      locked: [false, false],
      scorer: ok ? player : null,
      turn: race(s) ? s.turn : other(s.turn),
    };
  },
  result(s) {
    if (s.points[0] >= GOAL) return 0;
    if (s.points[1] >= GOAL) return 1;
    return s.opts.penalty && s.n >= CAP ? most(...s.points) : null;
  },
  view(s, me) {
    const foe = other(me);
    const mine = Math.min(GOAL, s.points[me]);
    const theirs = Math.min(GOAL, s.points[foe]);
    // In turns the mark is the last answer; in a race, who took the last question.
    const taken = race(s) ? (s.scorer === null ? '➖' : s.scorer === me ? '✅' : '❌') : s.scorer === null ? '❌' : '✅';
    return {
      cols: 2,
      cells: s.q.options.map((n, i) => ({ t: String(n), a: cellAction(s, i) })),
      meters: [{ key: 'meterPoints', mine, theirs, max: GOAL }],
      info: [s.q.blank ? 'mathEquation' : 'mathInfo', { q: s.q.text, last: s.n ? taken : '', mine: s.points[me], theirs: s.points[foe], goal: GOAL }],
      panels: s.opts.combo ? [{ t: ['mathStreak', { mine: s.streak[me], theirs: s.streak[foe] }] }] : [],
      ...(race(s) && {
        status: [s.locked[me] ? 'mathLocked' : 'mathNow'],
        actions: [{ a: passAction(s), t: ['mathPass'], disabled: s.locked[me] }],
      }),
    };
  },
};
