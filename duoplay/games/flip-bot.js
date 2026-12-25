// The reversi robot (player 1): corners and freedom of movement early, an exact count at the end.
import { flip, flips } from './flip.js';
import { range, DISC } from './board.js';
import { WIN, one, choose } from './xo-bot.js';
import createDefaultBot from './default-bot.js';

const DEPTH = 3;
const ENDGAME = 6; // empty cells from which the match is played out to the end
const SLIP = 0.1; // how often the normal robot grabs what looks best now
const EASY_RANDOM = 0.5;
const MOBILITY = 5;

// Corners never turn back; the cells next to an empty one give it away.
function weight(i, size) {
  const [x, y] = [i % size, Math.floor(i / size)];
  const [dx, dy] = [Math.min(x, size - 1 - x), Math.min(y, size - 1 - y)];
  if (!dx && !dy) return 100;
  if (dx === 1 && dy === 1) return -30;
  if ((!dx && dy === 1) || (!dy && dx === 1)) return -12;
  return dx && dy ? 1 : 8;
}

const legal = (s, who) => range(s.board.length).filter((i) => flips(s.board, i, who, s.locks).length);

const tree = {
  end(s) {
    const r = flip.result(s);
    if (r === null) return null;
    if (r === 'draw') return 0;
    return r === s.turn ? WIN : -WIN;
  },
  moves: (s) => legal(s, s.turn).map((a) => flip.play(s, a)),
  guess(s) {
    const size = Math.sqrt(s.board.length);
    const placed = s.board.reduce((sum, v, i) => (v === null ? sum : sum + (v === s.turn ? 1 : -1) * weight(i, size)), 0);
    return placed + MOBILITY * (legal(s, s.turn).length - legal(s, 1 - s.turn).length);
  },
};

// What the guest is shown, put back into the shape the rules take.
const rebuild = (view) => {
  const marked = (kind) => view.cells.flatMap((c, i) => (c.k === kind ? [i] : []));
  return {
    board: view.cells.map((c) => (c.t ? DISC.indexOf(c.t) : null)),
    turn: 1,
    locks: marked('lock'),
    bonus: marked('bonus'),
    moves: 0,
  };
};

export default function createFlipBot({ level, random }) {
  const fallback = createDefaultBot({ random }); // answers take-backs

  function pick(s) {
    const open = legal(s, 1);
    if (level === 'easy' && random() < EASY_RANDOM) return one(open, random);
    const empty = s.board.filter((v) => v === null).length;
    const depth = level === 'easy' || random() < SLIP ? 1 : empty <= ENDGAME ? empty : DEPTH;
    return choose(s, open.map((a) => ({ a, next: flip.play(s, a) })), depth, tree, random, 3).a;
  }

  return (msg) => {
    const { view, can, result, offer } = msg;
    if (!view) return undefined;
    if (offer) return fallback(msg);
    if (!can || result !== null) return [];
    return [{ send: { a: pick(rebuild(view)) } }];
  };
}
