import { range, near, DISC, SIDES, BLOCKED } from './board.js';
import { clobber } from './clobber.js';
import { turnBot, after, lookAhead } from './bot-search.js';

const LEVEL = { easy: { depth: 1, slip: 0.5 }, normal: { depth: 5, slip: 0.1 } };
// Next to the piece, or for a king also two squares away.
const REACH = [...SIDES, ...SIDES.map(([x, y]) => [x * 2, y * 2])];

const expand = (s) => range(30).filter((from) => s.board[from] === s.turn).flatMap((from) => {
  const targets = near(from, 5, 6, REACH).filter((to) => s.board[to] === 1 - s.turn);
  const picked = targets.length ? after(clobber, s, [from]) : null;
  return picked ? targets.flatMap((to) => {
    const next = after(clobber, picked, [to]);
    return next ? [[[from, to], next]] : [];
  }) : [];
});

// The last capture wins, so what counts is how many of each side can still take something.
function value(s, me) {
  const active = (who) => s.board.filter((v, i) => v === who && near(i, 5, 6, SIDES).some((j) => s.board[j] === 1 - who)).length;
  const king = (who) => (s.kings[who] === null ? 0 : 1);
  return 2 * (active(me) - active(1 - me)) + 3 * (king(me) - king(1 - me));
}

function read(view) {
  const board = view.cells.map((c) => (c.t === '✖' ? BLOCKED : DISC.includes(c.t) ? DISC.indexOf(c.t) : null));
  const kings = [0, 1].map((who) => {
    const at = view.cells.findIndex((c, i) => board[i] === who && c.k.includes('king'));
    return at < 0 ? null : at;
  });
  return { turn: 1, opts: {}, board, kings, sel: null, last: null };
}

export default function createBot({ level, random }) {
  return turnBot(random, ({ view }) => lookAhead({ rules: clobber, state: read(view), expand, value, random, ...LEVEL[level] }));
}
