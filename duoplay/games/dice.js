import { range, other } from './board.js';
import { ui } from './dice-view.js';

const [ROLL, HOLD, STEAL, DOUBLE] = [0, 1, -2, -3];

// What one roll does to the turn: the points it adds, or how it goes wrong.
function judge(s, faces) {
  const sum = faces.reduce((a, b) => a + b, 0);
  // One die: a 1, or a second six in a row, loses the turn total.
  if (faces.length === 1) return faces[0] === 1 || (faces[0] === 6 && s.pot > 0 && s.last[0] === 6) ? { event: 'bust' } : { gain: sum };
  const ones = faces.filter((f) => f === 1).length;
  if (ones) return { event: ones === 2 ? 'burn' : 'bust' };
  return faces[0] === faces[1] ? { gain: sum * 2, event: 'bonus' } : { gain: sum };
}

function roll(s, random) {
  const faces = range(s.opts.dice).map(() => 1 + Math.floor(random() * 6));
  const { gain, event = 'roll' } = judge(s, faces);
  const next = { ...s, last: faces, rolls: s.rolls + 1, event, gold: s.armed, armed: false, doubled: s.armed ? s.doubled.with(s.turn, true) : s.doubled };
  if (gain) return { ...next, pot: s.pot + gain * (s.armed ? 2 : 1) };
  return { ...next, pot: 0, turn: other(s.turn), total: event === 'burn' ? s.total.with(s.turn, 0) : s.total };
}

const SOUNDS = { roll: 'tick', bonus: 'good', bust: 'bad', burn: 'boom', steal: 'capture', hold: 'coin' };

export const dice = {
  ui,
  options: [
    { key: 'target', label: 'diceTarget', choices: [[50, 'diceTarget50'], [100, 'diceTarget100']] },
    { key: 'dice', label: 'diceCount', choices: [[1, 'diceOne'], [2, 'diceTwo']] },
    { key: 'steal', label: 'diceStealRule', choices: [[false, 'diceStealOff'], [true, 'diceStealOn']] },
    { key: 'double', label: 'diceDoubleRule', choices: [[false, 'diceDoubleOff'], [true, 'diceDoubleOn']] },
  ],
  init: () => ({ total: [0, 0], pot: 0, last: [], rolls: 0, stole: [false, false], doubled: [false, false], armed: false, gold: false, event: null }),
  // Stealing is the one move made on the other player's turn.
  canAct: (s, player, a) => (a === STEAL ? player !== s.turn : player === s.turn),
  // A timeout puts an armed die away first, so it is never spent by chance.
  auto: (s, player, random) => (s.armed ? DOUBLE : s.pot && random() < 0.5 ? HOLD : ROLL),
  play(s, a, random, player) {
    if (a === ROLL) return roll(s, random);
    if (a === HOLD) return s.pot ? { ...s, total: s.total.with(s.turn, s.total[s.turn] + s.pot), pot: 0, last: [], armed: false, event: 'hold', turn: other(s.turn) } : null;
    if (a === STEAL) {
      if (!s.opts.steal || s.stole[player] || !s.pot) return null;
      return { ...s, total: s.total.with(player, s.total[player] + s.pot), pot: 0, stole: s.stole.with(player, true), event: 'steal' };
    }
    if (a === DOUBLE) return s.opts.double && !s.doubled[s.turn] ? { ...s, armed: !s.armed, event: null } : null;
    return null;
  },
  result: (s) => (s.total[0] >= s.opts.target ? 0 : s.total[1] >= s.opts.target ? 1 : null),
  view: (s, me) => ({
    cols: 2,
    cells: [{ t: ['roll'], a: ROLL }, { t: ['hold'], a: s.pot ? HOLD : null }],
    info: [s.last.length ? 'diceRolled' : 'diceInfo', { last: s.last.join(' + '), pot: s.pot, mine: s.total[me], theirs: s.total[other(me)], target: s.opts.target }],
    actions: [
      ...(s.opts.steal ? [{ a: STEAL, t: ['diceSteal'], disabled: s.turn === me || s.stole[me] || !s.pot }] : []),
      ...(s.opts.double ? [{ a: DOUBLE, t: ['diceDouble'], pressed: s.turn === me && s.armed, disabled: s.turn !== me || s.doubled[me] }] : []),
    ],
    meters: [{ key: 'meterPoints', mine: s.total[me], theirs: s.total[other(me)], max: s.opts.target }],
    dice: { faces: s.last, rolls: s.rolls, gold: s.gold },
    sound: SOUNDS[s.event],
  }),
};
