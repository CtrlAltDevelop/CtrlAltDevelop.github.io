import { range, other, most, holes, DISC, BLOCKED } from './board.js';

// Player 0 lays upright dominoes, player 1 flat ones. No room to move loses.
const OFF = -2; // outside the board's shape
const TURN = -2; // action: rotate your domino, once
const TRI = -3; // action: a three-square piece, once
const POWERS = { [TURN]: 'turn', [TRI]: 'tri' };

const SHAPES = {
  square: { cols: 6, holes: 4, on: () => true },
  cross: { cols: 8, holes: 2, on: (x, y) => (x > 1 && x < 6) || (y > 1 && y < 6) },
  diamond: { cols: 8, holes: 2, on: (x, y) => Math.abs(x - 3.5) + Math.abs(y - 3.5) <= 4 },
  ring: { cols: 6, holes: 2, on: (x, y) => x < 2 || x > 3 || y < 2 || y > 3 },
};
const shapeOf = (s) => SHAPES[s.opts.shape] ?? SHAPES.square;

// The squares a piece starting at `a` covers, or null if it does not fit.
function piece(s, a, flat, length) {
  const { cols } = shapeOf(s);
  const cells = range(length).map((k) => a + k * (flat ? 1 : cols));
  const fits = a >= 0 && (!flat || (a % cols) + length <= cols) && cells.every((c) => s.board[c] === null);
  return fits ? cells : null;
}
const hasRoom = (s, flat, length) => s.board.some((_, i) => piece(s, i, flat, length));
const unused = (s, who, power) => !!s.opts[power] && !s.used?.includes(power + who);
const available = (s, who, power) => unused(s, who, power)
  && (power === 'turn' ? hasRoom(s, who === 0, 2) : hasRoom(s, who === 1, 3));
const canMove = (s, who) => hasRoom(s, who === 1, 2) || available(s, who, 'turn');
// Rotating is armed for you when it is the only way left to move.
const armed = (s) => s.arm ?? (!hasRoom(s, s.turn === 1, 2) && available(s, s.turn, 'turn') ? 'turn' : null);
const isFlat = (s) => (s.turn === 1) !== (armed(s) === 'turn');
const footprint = (s, a) => piece(s, a, isFlat(s), armed(s) === 'tri' ? 3 : 2);

const filled = (s, who) => s.board.filter((v) => v === who).length;
const reach = (s, who) => new Set(s.board.flatMap((_, i) => piece(s, i, who === 1, 2) ?? []));
// Squares `who` can still cover and the opponent cannot.
const onlyOf = (s, who) => {
  const theirs = reach(s, other(who));
  return new Set([...reach(s, who)].filter((c) => !theirs.has(c)));
};

export const domineering = {
  colored: true,
  // A new clock for every domino, also when a passed-over opponent leaves the turn where it was.
  turnKey: (s) => s.board.filter((v) => v === 0 || v === 1).length,
  options: [
    { key: 'shape', label: 'domineeringShape', choices: [['square', 'domineeringSquare'], ['cross', 'domineeringCross'], ['diamond', 'domineeringDiamond'], ['ring', 'domineeringRing']] },
    { key: 'turn', label: 'domineeringTurnOption', choices: [[false, 'domineeringOff'], [true, 'domineeringOn']] },
    { key: 'tri', label: 'domineeringTriOption', choices: [[false, 'domineeringOff'], [true, 'domineeringOn']] },
    { key: 'score', label: 'domineeringScore', choices: [[false, 'domineeringOff'], [true, 'domineeringOn']] },
  ],
  init: (random, opts = {}) => {
    const { cols, holes: count, on } = shapeOf({ opts });
    const cells = range(cols * cols);
    const off = cells.filter((i) => !on(i % cols, Math.floor(i / cols)));
    const out = holes(random, cells.length, count, off);
    return { board: cells.map((i) => (off.includes(i) ? OFF : out.includes(i) ? BLOCKED : null)), used: [], arm: null };
  },
  // A timeout never spends a power you only armed: it disarms it first.
  auto(s, me, random) {
    if (s.arm) return s.arm === 'turn' ? TURN : TRI;
    const moves = domineering.view(s, me).cells.filter((c) => c.a !== null);
    return moves[Math.floor(random() * moves.length)]?.a;
  },
  play(s, a) {
    const who = s.turn;
    const power = POWERS[a];
    if (power) return available(s, who, power) ? { ...s, arm: s.arm === power ? null : power } : null;
    const cells = footprint(s, a);
    if (!cells) return null;
    const mode = armed(s);
    const next = {
      ...s,
      board: s.board.map((v, i) => (cells.includes(i) ? who : v)),
      used: mode ? [...(s.used ?? []), mode + who] : s.used,
      arm: null,
    };
    // Scoring: a player without room is passed over until neither has any.
    const passed = s.opts.score && !canMove(next, other(who));
    return { ...next, turn: passed ? who : other(who) };
  },
  result(s) {
    if (!s.opts.score) return canMove(s, s.turn) ? null : other(s.turn);
    return canMove(s, 0) || canMove(s, 1) ? null : most(filled(s, 0), filled(s, 1));
  },
  view(s, me) {
    const { cols } = shapeOf(s);
    const flat = isFlat(s);
    const room = (who) => s.board.filter((_, i) => piece(s, i, who === 1, 2)).length;
    const mine = s.opts.score ? onlyOf(s, me) : new Set();
    const way = [flat ? 'flat' : 'upright'];
    return {
      cols,
      meters: [
        { key: 'meterRoom', mine: room(me), theirs: room(other(me)), max: cols * (cols - 1) },
        ...(s.opts.score ? [
          { key: 'meterPoints', mine: filled(s, me), theirs: filled(s, other(me)), max: s.board.length },
          { key: 'domineeringOwn', mine: mine.size, theirs: onlyOf(s, other(me)).size, max: s.board.length },
        ] : []),
      ],
      cells: s.board.map((v, i) => {
        if (v === OFF) return { t: '', k: 'off', a: null };
        const cover = footprint(s, i);
        return {
          t: v === null ? '' : v === BLOCKED ? '✖' : DISC[v],
          k: mine.has(i) ? 'mine' : '',
          a: cover ? i : null,
          ...(mine.has(i) && { label: ['domineeringOwnCell', { n: i + 1 }] }),
          ...(cover && { preview: cover, confirm: true }),
        };
      }),
      actions: Object.entries(POWERS).filter(([, power]) => s.opts[power]).map(([a, power]) => ({
        a: Number(a),
        t: [power === 'turn' ? 'domineeringTurn' : 'domineeringTri'],
        disabled: s.turn !== me || !available(s, me, power),
        pressed: s.turn === me && armed(s) === power,
      })),
      info: [armed(s) === 'tri' ? 'domineeringTriInfo' : 'dominoInfo', { way }],
    };
  },
};
