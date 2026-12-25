import { range, other, DISC, near, holes, AROUND } from './board.js';
import { ui } from './isolation-view.js';

// Step to another square, then remove any free square. Unable to step loses.
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
// Board width: where the discs start, and how many squares start removed.
const BOARDS = { 6: { pos: [32, 3], holes: 4 }, 7: { pos: [45, 3], holes: 6 } };

const free = (s, i) => !s.gone.includes(i) && !s.pos.includes(i);
const steps = (s, who) => near(s.pos[who], s.width, s.width, s.opts.move === 'knight' ? KNIGHT : AROUND).filter((i) => free(s, i));
// Once per match: a straight leap of two squares over a removed one.
const jumps = (s, who) => (!s.opts.jump || s.jumped[who] ? [] : AROUND.flatMap(([dx, dy]) => {
  const [over] = near(s.pos[who], s.width, s.width, [[dx, dy]]);
  const [land] = near(s.pos[who], s.width, s.width, [[2 * dx, 2 * dy]]);
  return land !== undefined && s.gone.includes(over) && free(s, land) ? [land] : [];
}));
// Once per match, instead of removing a square, bring one back.
const repairs = (s) => (s.opts.repair && s.stepped && !s.repaired[s.turn] ? s.gone : []);

export const isolation = {
  colored: true,
  ui,
  options: [
    { key: 'size', label: 'isolationSize', choices: [[6, 'isolationSize6'], [7, 'isolationSize7']] },
    { key: 'move', label: 'isolationMove', choices: [['king', 'isolationKing'], ['knight', 'isolationKnight']] },
    { key: 'jump', label: 'isolationJump', choices: [[false, 'isolationOff'], [true, 'isolationOn']] },
    { key: 'repair', label: 'isolationRepair', choices: [[false, 'isolationOff'], [true, 'isolationOn']] },
  ],
  init(random, opts = {}) {
    const width = opts.size ?? 6;
    const { pos, holes: n } = BOARDS[width];
    return { width, pos, gone: holes(random, width * width, n, pos), stepped: false, jumped: [false, false], repaired: [false, false] };
  },
  play(s, a) {
    if (!s.stepped) {
      const jump = jumps(s, s.turn).includes(a);
      if (!jump && !steps(s, s.turn).includes(a)) return null;
      return { ...s, pos: s.pos.with(s.turn, a), stepped: true, jumped: jump ? s.jumped.with(s.turn, true) : s.jumped };
    }
    const repair = repairs(s).includes(a);
    if (!repair && (a < 0 || a >= s.width * s.width || !free(s, a))) return null;
    return {
      ...s,
      gone: repair ? s.gone.filter((i) => i !== a) : [...s.gone, a],
      repaired: repair ? s.repaired.with(s.turn, true) : s.repaired,
      stepped: false,
      turn: other(s.turn),
    };
  },
  result: (s) => (s.stepped || steps(s, s.turn).length || jumps(s, s.turn).length ? null : other(s.turn)),
  view(s, me) {
    const walk = s.stepped ? [] : steps(s, s.turn);
    const leap = s.stepped ? [] : jumps(s, s.turn);
    const mend = repairs(s);
    return {
      cols: s.width,
      cells: range(s.width * s.width).map((i) => {
        const who = s.pos.indexOf(i);
        if (who >= 0) return { t: DISC[who], k: `p${who}` };
        if (s.gone.includes(i)) {
          if (!mend.includes(i)) return { t: '✖', k: 'dim' };
          // A second tap on touch, and never on a timeout: the repair is spent only on purpose.
          return { t: '✖', a: i, noAuto: true, confirm: true, preview: [i], badge: '🔧', label: ['isolationRepairCell', { n: i + 1 }] };
        }
        if (s.stepped) return { t: '', a: i };
        if (leap.includes(i)) return { t: '·', a: i, noAuto: walk.length > 0, badge: '⤴', label: ['isolationJumpCell', { n: i + 1 }] };
        return walk.includes(i) ? { t: '·', a: i } : { t: '', a: null };
      }),
      info: [!s.stepped ? 'isoStep' : mend.length ? 'isolationRemoveOrRepair' : 'isoRemove'],
      meters: [{ key: 'meterWays', mine: steps(s, me).length, theirs: steps(s, other(me)).length, max: 8 }],
    };
  },
};
