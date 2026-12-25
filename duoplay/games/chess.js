// Chess as pure rules for the board view. Player 0 is white and sits at the bottom.
// Pieces are two letters (colour, kind); index 0 is a8. A pawn always promotes to a queen.
// Castling is tapped as the king's destination; in Chess960 as the king's own rook.
// shortcut: no threefold repetition; the fifty-move rule still ends dead games.
import { range, other } from './board.js';

const COLORS = ['w', 'b'];
const BACK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const TEXT_STYLE = '\uFE0E'; // keeps the pawn from turning into an emoji
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const JUMPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const RAYS = { r: STRAIGHT, b: DIAGONAL, q: [...STRAIGHT, ...DIAGONAL] };
const STEPS = { n: JUMPS, k: [...STRAIGHT, ...DIAGONAL] };
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const QUIET_LIMIT = 100; // half moves without a capture or pawn move

const at = (x, y) => (x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1);
const shift = (i, dx, dy) => at((i % 8) + dx, Math.floor(i / 8) + dy);
const owner = (piece) => (piece ? COLORS.indexOf(piece[0]) : -1);
const forward = (who) => (who ? 1 : -1);

export function attacked(board, square, by) {
  const c = COLORS[by];
  const pawn = [-1, 1].some((dx) => { const i = shift(square, dx, -forward(by)); return i >= 0 && board[i] === `${c}p`; });
  const step = (kind) => STEPS[kind].some(([dx, dy]) => { const i = shift(square, dx, dy); return i >= 0 && board[i] === c + kind; });
  const ray = (dirs, kinds) => dirs.some(([dx, dy]) => {
    for (let i = shift(square, dx, dy); i >= 0; i = shift(i, dx, dy)) {
      if (board[i]) return board[i][0] === c && kinds.includes(board[i][1]);
    }
    return false;
  });
  return pawn || step('n') || step('k') || ray(STRAIGHT, 'rq') || ray(DIAGONAL, 'bq');
}

export const inCheck = (board, who) => attacked(board, board.indexOf(`${COLORS[who]}k`), other(who));

function pawnTargets(s, from, who) {
  const dy = forward(who);
  const one = shift(from, 0, dy);
  const out = [];
  if (one >= 0 && !s.board[one]) {
    out.push(one);
    const two = shift(from, 0, 2 * dy);
    if (Math.floor(from / 8) === (who ? 1 : 6) && !s.board[two]) out.push(two);
  }
  for (const dx of [-1, 1]) {
    const i = shift(from, dx, dy);
    if (i >= 0 && (owner(s.board[i]) === other(who) || i === s.passant)) out.push(i);
  }
  return out;
}

const span = (a, b) => range(Math.abs(a - b) + 1).map((n) => Math.min(a, b) + n);

// Where castling ends: king on the c or g file, rook beside it on d or f.
function castling(king, rook) {
  const row = king - (king % 8);
  return rook > king ? { kingTo: row + 6, rookTo: row + 5 } : { kingTo: row + 2, rookTo: row + 3 };
}

// `rights` holds only rooks whose king has not moved either.
function castleTargets(s, from, who) {
  const bare = s.board.with(from, null);
  const rank = Math.floor(from / 8);
  return s.rights
    .filter((rook) => rank === (who ? 0 : 7) && Math.floor(rook / 8) === rank && s.board[rook] === `${COLORS[who]}r`)
    .flatMap((rook) => {
      const { kingTo, rookTo } = castling(from, rook);
      const clear = [...span(from, kingTo), ...span(rook, rookTo)].every((i) => i === from || i === rook || !s.board[i]);
      const safe = clear && span(from, kingTo).every((i) => !attacked(bare, i, other(who)));
      return safe ? [s.opts?.mode === '960' ? rook : kingTo] : [];
    });
}

function targets(s, from) {
  const who = owner(s.board[from]);
  const kind = s.board[from][1];
  if (kind === 'p') return pawnTargets(s, from, who);
  const free = (i) => i >= 0 && owner(s.board[i]) !== who;
  if (STEPS[kind]) {
    const steps = STEPS[kind].map(([dx, dy]) => shift(from, dx, dy)).filter(free);
    return kind === 'k' ? [...steps, ...castleTargets(s, from, who)] : steps;
  }
  return RAYS[kind].flatMap(([dx, dy]) => {
    const out = [];
    for (let i = shift(from, dx, dy); free(i); i = shift(i, dx, dy)) {
      out.push(i);
      if (s.board[i]) break;
    }
    return out;
  });
}

// The position after a move, without asking whether it is legal.
function apply(s, from, to) {
  const piece = s.board[from];
  const who = owner(piece);
  const [color, kind] = piece;
  // A king never steps two files or onto its own rook except to castle.
  const castle = kind === 'k' && (s.board[to] === `${color}r` || Math.abs(to - from) === 2);
  const board = s.board.slice();
  board[from] = null;
  let last = [from, to];
  let caught = null;
  if (castle) {
    const rook = s.board[to] ? to : from - (from % 8) + (to > from ? 7 : 0);
    const { kingTo, rookTo } = castling(from, rook);
    board[rook] = null;
    board[kingTo] = piece;
    board[rookTo] = `${color}r`;
    last = [from, rook, kingTo, rookTo];
  } else {
    const at = kind === 'p' && to === s.passant ? to - 8 * forward(who) : to;
    caught = s.board[at];
    board[at] = null;
    board[to] = kind === 'p' && (to < 8 || to >= 56) ? `${color}q` : piece;
  }
  const rank = who ? 0 : 7;
  return {
    ...s,
    board,
    turn: other(s.turn),
    sel: null,
    passant: kind === 'p' && Math.abs(to - from) === 16 ? (from + to) / 2 : null,
    rights: s.rights.filter((i) => i !== from && i !== to && !(kind === 'k' && Math.floor(i / 8) === rank)),
    quiet: kind === 'p' || caught ? 0 : s.quiet + 1,
    last,
    taken: caught ? [...(s.taken ?? []), caught] : s.taken ?? [],
  };
}

export const movesFrom = (s, from) => targets(s, from).filter((to) => !inCheck(apply(s, from, to).board, owner(s.board[from])));
const movable = (s, who) => range(64).filter((i) => owner(s.board[i]) === who && movesFrom(s, i).length);
const tooFew = (board) => {
  const rest = board.filter((p) => p && p[1] !== 'k');
  return rest.length === 0 || (rest.length === 1 && 'bn'.includes(rest[0][1]));
};

// The Chess960 back rank: bishops on both colours, the king between the rooks.
export function backRank960(random) {
  const rank = Array(8).fill(null);
  const free = () => range(8).filter((i) => !rank[i]);
  const put = (kind, files) => { rank[files[Math.floor(random() * files.length)]] = kind; };
  put('b', [0, 2, 4, 6]);
  put('b', [1, 3, 5, 7]);
  for (const kind of ['q', 'n', 'n']) put(kind, free());
  free().forEach((i, n) => { rank[i] = 'rkr'[n]; });
  return rank;
}

export const chess = {
  seconds: 120,
  first: 0, // white always opens
  colored: true,
  mark: (me) => ['⚪', '⚫'][me],
  options: [
    { key: 'mode', label: 'chessMode', choices: [['classic', 'chessClassic'], ['960', 'chess960']] },
    { key: 'time', label: 'chessTime', choices: [[0, 'chessPerMove'], [1, 'chess1'], [5, 'chess5'], [10, 'chess10']] },
  ],
  clock: (opts) => (opts.time ?? 0) * 60,
  // Out of time loses, unless the other side has nothing left to mate with.
  flag: (s, player) => (s.board.some((p) => owner(p) === other(player) && p[1] !== 'k') ? other(player) : 'draw'),
  offers: ['undo', 'draw', 'resign'],
  ui: { plain: true }, // the last move comes from the state, so it survives take-backs and reloads
  init(random, opts) {
    const back = opts?.mode === '960' ? backRank960(random) : BACK;
    return {
      board: range(64).map((i) => {
        const y = Math.floor(i / 8);
        if (y === 0 || y === 7) return (y ? 'w' : 'b') + back[i % 8];
        return y === 1 ? 'bp' : y === 6 ? 'wp' : null;
      }),
      sel: null,
      passant: null,
      rights: back.flatMap((kind, x) => (kind === 'r' ? [x, 56 + x] : [])), // rooks that may still castle
      quiet: 0,
      last: [],
      taken: [],
    };
  },
  // The first tap picks a piece, the second a square. Tapping the piece again puts it down.
  play(s, a) {
    if (a < 0 || a > 63) return null;
    if (a === s.sel) return { ...s, sel: null };
    if (s.sel !== null && movesFrom(s, s.sel).includes(a)) return apply(s, s.sel, a);
    return owner(s.board[a]) === s.turn && movesFrom(s, a).length ? { ...s, sel: a } : null;
  },
  result(s) {
    if (!movable(s, s.turn).length) return inCheck(s.board, s.turn) ? other(s.turn) : 'draw';
    return s.quiet >= QUIET_LIMIT || tooFew(s.board) ? 'draw' : null;
  },
  view(s, me) {
    const mine = me === s.turn;
    const to = mine && s.sel !== null ? movesFrom(s, s.sel) : [];
    const own = mine ? movable(s, me) : [];
    const king = inCheck(s.board, s.turn) ? s.board.indexOf(`${COLORS[s.turn]}k`) : -1;
    const face = (p) => GLYPH[p[1]] + TEXT_STYLE;
    const cells = s.board.map((p, i) => {
      const moved = s.last?.includes(i);
      const classes = [(i + Math.floor(i / 8)) % 2 ? 'dark' : 'light', p && `${p[0]}man`, moved && 'moved',
        mine && i === s.sel && 'sel', to.includes(i) && (!p ? 'to' : owner(p) === me ? 'castle' : 'to take'), i === king && 'check'];
      const t = p ? face(p) : '';
      return {
        t, k: classes.filter(Boolean).join(' '), a: to.includes(i) || own.includes(i) ? i : null,
        ...(mine && i === s.sel && { noAuto: true }), // a timeout must move, not put the piece down
        ...(moved && { label: ['chessMoved', { n: me ? 64 - i : i + 1, v: t }] }),
      };
    });
    // What each side still has, in the usual piece points.
    const army = (who) => s.board.reduce((n, p) => n + (owner(p) === who ? WORTH[p[1]] : 0), 0);
    const lost = (who, title) => ({ t: [title], items: (s.taken ?? []).filter((p) => owner(p) === who).map(face), k: `chess-${COLORS[who]}` });
    return {
      cols: 8,
      cells: me ? cells.reverse() : cells, // black sees the board from their own side
      info: king >= 0 ? ['chessCheck'] : null,
      panels: [lost(other(me), 'chessITook'), lost(me, 'chessFoeTook')],
      meters: [{ key: 'meterArmy', mine: army(me), theirs: army(other(me)), max: 39 }],
    };
  },
};
