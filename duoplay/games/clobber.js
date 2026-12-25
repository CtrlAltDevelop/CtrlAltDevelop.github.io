import { range, other, holes, near, shuffle, DISC, SIDES, BLOCKED } from './board.js';
import { ui } from './clobber-view.js';

// Move onto an enemy piece next to yours. Nothing to take loses.
const checkered = (i) => ((i % 5) + Math.floor(i / 5)) % 2;

// What the piece on `i` can take. A king also reaches two squares away over an empty one.
const targets = (s, i) => {
  const who = s.board[i];
  return SIDES.flatMap(([dx, dy]) => {
    const [next] = near(i, 5, 6, [[dx, dy]]);
    if (s.board[next] === other(who)) return [next];
    if (s.kings?.[who] !== i || s.board[next] !== null) return [];
    return near(i, 5, 6, [[dx * 2, dy * 2]]).filter((n) => s.board[n] === other(who));
  });
};
const canMove = (s, who) => s.board.some((v, i) => v === who && targets(s, i).length > 0);

// One king each. The same piece turned half way round, when the setup allows it.
const crown = (board, random) => {
  const pick = (who) => {
    const own = range(30).filter((i) => board[i] === who);
    return own[Math.floor(random() * own.length)];
  };
  const first = pick(0);
  return [first, board[29 - first] === 1 ? 29 - first : pick(1)];
};

export const clobber = {
  ui,
  colored: true,
  options: [
    { key: 'king', label: 'clobberKingOption', choices: [[false, 'clobberOff'], [true, 'clobberOn']] },
    { key: 'mixed', label: 'clobberSetup', choices: [[false, 'clobberCheckered'], [true, 'clobberRandom']] },
    { key: 'walls', label: 'clobberWalls', choices: [[false, 'clobberOff'], [true, 'clobberOn']] },
  ],
  init: (random, { king, mixed, walls } = {}) => {
    // Walls come in pairs half a turn apart: one square of each colour in the checkered setup.
    const wall = walls ? holes(random, 15, 2).flatMap((i) => [i, 29 - i]) : [];
    const free = range(30).filter((i) => !wall.includes(i));
    const colours = free.map(checkered);
    const dealt = mixed ? shuffle(colours, random) : colours;
    const board = range(30).map((i) => (wall.includes(i) ? BLOCKED : dealt[free.indexOf(i)]));
    return { board, kings: king ? crown(board, random) : [null, null], sel: null, last: null };
  },
  play(s, a) {
    const who = s.turn;
    if (s.board[a] === who) return targets(s, a).length ? { ...s, sel: a } : null;
    if (s.sel === null || !targets(s, s.sel).includes(a)) return null;
    const kings = (s.kings ?? [null, null]).map((at, p) => {
      if (p === who) return at === s.sel ? a : at;
      return at === a ? null : at;
    });
    return { board: s.board.with(a, who).with(s.sel, null), kings, sel: null, last: [s.sel, a], turn: other(who) };
  },
  result: (s) => (canMove(s, s.turn) ? null : other(s.turn)),
  view(s, me) {
    const left = (who) => s.board.filter((v) => v === who).length;
    const max = s.board.filter((v) => v !== BLOCKED).length / 2;
    const goals = s.sel === null ? [] : targets(s, s.sel);
    return {
      cols: 5,
      cells: s.board.map((v, i) => {
        if (v === BLOCKED) return { t: '✖', a: null };
        const mine = v === s.turn && targets(s, i).length > 0;
        const goal = goals.includes(i);
        const king = v !== null && s.kings?.[v] === i;
        return {
          t: v === null ? '' : DISC[v],
          k: [i === s.sel && `p${s.turn}`, king && 'king'].filter(Boolean).join(' '),
          a: mine || goal ? i : null,
          ...(king && { badge: '♛', label: ['clobberKingCell', { n: i + 1, v: DISC[v] }] }),
        };
      }),
      arrows: goals.map((to) => [s.sel, to]),
      last: s.last,
      // Only a finished move leaves a last move and nothing selected.
      sound: s.last && s.sel === null ? 'capture' : undefined,
      info: ['clobberInfo'],
      meters: [{ key: 'meterPieces', mine: left(me), theirs: left(other(me)), max }],
    };
  },
};
