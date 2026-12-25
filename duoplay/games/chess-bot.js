// The chess robot (black): a small alpha-beta search over material and placement, then captures.
// A move is two taps: the piece, then the square the host highlights.
import { chess, movesFrom, inCheck } from './chess.js';
import { range } from './board.js';
import { WIN, one, choose } from './xo-bot.js';
import createDefaultBot from './default-bot.js';

const COLORS = ['w', 'b'];
const KINDS = { '♚': 'k', '♛': 'q', '♜': 'r', '♝': 'b', '♞': 'n', '♟': 'p' };
const WORTH = { p: 100, n: 310, b: 320, r: 500, q: 900, k: 0 };
const DEPTH = 3; // the robot's move, the reply, and its answer
const QUIET_DEPTH = 3; // captures still looked at beyond that
const SLIP = 0.08; // how often the normal robot forgets to look at the reply
const EASY_RANDOM = 0.25;
const JITTER = { easy: 60, normal: 12 };
const CASTLE = 40;
const BACK_AGAIN = 30; // for undoing its own last move
const BARE = 500; // below this much material a side is chased to the edge
const LOW_CLOCK_MS = 40000;

const centre = (i) => 7 - Math.abs((i % 8) - 3.5) - Math.abs(Math.floor(i / 8) - 3.5); // 0 in a corner, 6 in the middle
const distance = (a, b) => Math.abs((a % 8) - (b % 8)) + Math.abs(Math.floor(a / 8) - Math.floor(b / 8));

function placement(kind, i, white) {
  const row = Math.floor(i / 8);
  const advance = white ? 6 - row : row - 1;
  if (kind === 'p') return advance * 6 + (centre(i) >= 5 ? 15 : 0);
  if (kind === 'n' || kind === 'b') return centre(i) * 8 - (row === (white ? 7 : 0) ? 20 : 0);
  return kind === 'q' ? centre(i) * 2 : 0;
}

// Centipawns for the side to move.
function evaluate(s) {
  const army = [0, 0];
  const score = [0, 0];
  const kings = [-1, -1];
  s.board.forEach((p, i) => {
    if (!p) return;
    const who = p[0] === 'w' ? 0 : 1;
    if (p[1] === 'k') { kings[who] = i; return; }
    army[who] += WORTH[p[1]];
    score[who] += WORTH[p[1]] + placement(p[1], i, !who);
  });
  for (const who of [0, 1]) {
    // With pieces about, the king hides; a bare one is driven to the edge, with the other king close.
    if (army[1 - who] > 1300) score[who] -= centre(kings[who]) * 10;
    if (army[who] <= BARE && army[1 - who] > army[who]) score[1 - who] += (6 - centre(kings[who])) * 20 + (14 - distance(kings[0], kings[1])) * 8;
  }
  return score[s.turn] - score[1 - s.turn];
}

const prey = (s, from, to) => (s.board[to] && s.board[to][0] !== s.board[from][0] ? s.board[to] : null);

// [from, to] pairs, the richest captures first.
function pairs(s) {
  const colour = COLORS[s.turn];
  const list = range(64).filter((i) => s.board[i]?.[0] === colour).flatMap((from) => movesFrom(s, from).map((to) => {
    const caught = prey(s, from, to);
    return { from, to, order: caught ? 10 * WORTH[caught[1]] - WORTH[s.board[from][1]] / 10 + 1 : 0 };
  }));
  return list.sort((a, b) => b.order - a.order);
}

const after = (s, { from, to }) => chess.play({ ...s, sel: from }, to);

// Plays captures out, so a piece taken on the last move is paid for.
function captures(s, alpha, beta, depth = QUIET_DEPTH) {
  let best = evaluate(s);
  if (!depth || best >= beta) return best;
  for (const move of pairs(s)) {
    if (!move.order) break;
    best = Math.max(best, -captures(after(s, move), -beta, -Math.max(alpha, best), depth - 1));
    if (best >= beta) break;
  }
  return best;
}

const mated = (s) => inCheck(s.board, s.turn) && chess.result(s) !== null;
const tree = {
  end: (s) => (mated(s) ? -WIN : null),
  // One at a time: after a cut-off the rest are never made.
  *moves(s) {
    for (const move of pairs(s)) yield after(s, move);
  },
  guess: captures,
  stuck: () => 0, // stalemate
};
const shallow = { ...tree, guess: evaluate };

// The view lists black's squares from its own side. Castling and en passant are read off the board:
// a wrong guess only means a square the host does not offer, and the robot picks another.
function rebuild(view, opts) {
  const cells = view.cells.toReversed();
  const board = cells.map((c) => (c.t ? `${c.k.includes('wman') ? 'w' : 'b'}${KINDS[c.t[0]]}` : null));
  const moved = range(64).filter((i) => cells[i].k.includes('moved'));
  const jumped = moved.find((to) => board[to] === 'wp' && moved.includes(to + 16) && !board[to + 16]);
  const rights = [0, 56].flatMap((start) => {
    const king = board.indexOf(start ? 'wk' : 'bk');
    const home = king >= start && king < start + 8 && (opts.mode === '960' || king % 8 === 4);
    return home ? range(8).map((x) => start + x).filter((i) => board[i] === `${board[king][0]}r`) : [];
  });
  return {
    state: { board, turn: 1, sel: null, passant: jumped === undefined ? null : jumped + 8, rights, quiet: 0, last: [], taken: [], opts },
    selected: cells.findIndex((c) => c.k.split(' ').includes('sel')),
    own: cells.flatMap((c, i) => (c.a !== null && board[i]?.[0] === 'b' ? [i] : [])),
    offered: range(64).filter((i) => cells[i].k.split(' ').some((k) => k === 'to' || k === 'castle')),
  };
}

export default function createChessBot({ level, random }) {
  const fallback = createDefaultBot({ random }); // answers take-backs and draw offers
  let chosen = null; // the move whose piece has just been tapped
  let last = null;

  function best(s, moves) {
    if (level === 'easy' && random() < EASY_RANDOM) return one(moves, random);
    const depth = level === 'easy' || random() < SLIP ? 1 : DEPTH;
    const list = moves.map((move) => {
      const castle = s.board[move.from][1] === 'k' && (Math.abs(move.to - move.from) === 2 || s.board[move.to] === 'br');
      const back = last && move.from === last.to && move.to === last.from;
      return { ...move, cost: (back ? BACK_AGAIN : 0) - (castle ? CASTLE : 0), next: after(s, move) };
    });
    // Easy does not follow the exchange through, so it takes defended pieces.
    return choose(s, list, depth, level === 'easy' ? shallow : tree, random, JITTER[level]);
  }

  function pick(view, opts) {
    const { state, selected, own, offered } = rebuild(view, opts);
    if (selected >= 0) {
      if (!offered.length) return selected; // put it down and start again
      const planned = chosen?.from === selected && offered.includes(chosen.to) ? chosen
        : best(state, movesFrom(state, selected).filter((to) => offered.includes(to)).map((to) => ({ from: selected, to })));
      last = { from: selected, to: planned?.to ?? offered[0] };
      chosen = null;
      return last.to;
    }
    const moves = pairs(state).filter((m) => own.includes(m.from));
    chosen = moves.length ? best(state, moves) : null;
    return chosen ? chosen.from : one(own, random);
  }

  return (msg) => {
    const { view, can, result, offer, clocks, opts } = msg;
    if (!view) return undefined;
    if (offer) return fallback(msg);
    if (!can || result !== null) { chosen = null; return []; }
    const { selected } = rebuild(view, opts);
    const hurry = clocks && clocks[1] < LOW_CLOCK_MS;
    const wait = hurry ? 100 : selected >= 0 ? 300 : undefined;
    return [{ send: { a: pick(view, opts) }, ...(wait && { wait }) }];
  };
}
