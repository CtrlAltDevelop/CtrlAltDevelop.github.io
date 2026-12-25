import { range, DISC, BLOCKED } from './board.js';
import { domineering } from './domineering.js';
import { turnBot, turns, lookAhead } from './bot-search.js';

const LEVEL = { easy: { depth: 1, slip: 0.5 }, normal: { depth: 4, slip: 0.1 } };
const TURN = -2;
const TRI = -3;
const OFF = -2;

const expand = (s) => turns(domineering, s, [
  [], ...(s.opts.turn ? [[TURN]] : []), ...(s.opts.tri ? [[TRI]] : []),
], range(s.board.length));

function value(s, me) {
  const cols = Math.sqrt(s.board.length);
  // Places a domino still fits: upright for player 0, flat for player 1.
  const places = (who) => s.board.flatMap((v, i) => {
    const j = who === 1 ? i + 1 : i + cols;
    return v === null && s.board[j] === null && (who === 0 || j % cols) ? [[i, j]] : [];
  });
  const ours = places(me);
  const theirs = places(1 - me);
  const side = (who) => (s.opts.score ? 4 * s.board.filter((v) => v === who).length : 0)
    - 3 * (s.used?.filter((u) => u.endsWith(who)).length ?? 0);
  // Squares only one side can still cover are what is worth keeping.
  const reach = [ours, theirs].map((list) => new Set(list.flat()));
  const own = (a, b) => [...a].filter((c) => !b.has(c)).length;
  return 3 * (ours.length - theirs.length) + 2 * (own(reach[0], reach[1]) - own(reach[1], reach[0])) + side(me) - side(1 - me);
}

function read(view, opts, foeUsed) {
  const buttons = [[TURN, 'turn'], [TRI, 'tri']].map(([a, power]) => [power, view.actions.find((x) => x.a === a)]);
  return {
    turn: 1,
    opts: {
      // Only the width matters for where a piece fits; the missing squares are already in the board.
      shape: view.cols === 6 ? 'square' : 'cross',
      turn: !!buttons[0][1],
      tri: !!buttons[1][1],
      score: opts?.score,
    },
    board: view.cells.map((c) => (c.k === 'off' ? OFF : c.t === '✖' ? BLOCKED : DISC.includes(c.t) ? DISC.indexOf(c.t) : null)),
    used: [...foeUsed, ...buttons.filter(([, b]) => b?.disabled).map(([power]) => `${power}1`)],
    arm: buttons.find(([, b]) => b?.pressed)?.[0] ?? null,
  };
}

export default function createBot({ level, random }) {
  let before = [];
  let foeUsed = [];
  // The opponent's powers show in the shape of what they laid: three squares, or a flat domino.
  const watch = ({ view }, fresh) => {
    const laid = view.cells.flatMap((c, i) => (c.t === DISC[0] && before[i]?.t !== DISC[0] ? [i] : []));
    if (fresh) foeUsed = [];
    else if (laid.length === 3) foeUsed = [...foeUsed, 'tri0'];
    else if (laid.length === 2 && laid[1] - laid[0] === 1) foeUsed = [...foeUsed, 'turn0'];
    before = view.cells;
  };
  const think = ({ view, opts }) => lookAhead({
    rules: domineering, state: read(view, opts, foeUsed), expand, value, random, ...LEVEL[level],
  });
  return turnBot(random, think, watch);
}
