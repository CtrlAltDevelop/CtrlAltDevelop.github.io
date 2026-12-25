import { range, other, most, near, DISC } from './board.js';

// Player 0 marches up, player 1 down: forward or diagonally, capturing only diagonally.
const SHIELD = -2; // action: protect one of your pieces through the opponent's next turn, once
// Only the special piece can move for ever: this many such moves in a row, taking nothing, is a draw.
const QUIET_LIMIT = 30;

const size = (s) => s.opts.size ?? 6;
const needed = (s) => s.opts.goal ?? 1;
const rowOf = (s, i) => Math.floor(i / size(s));
const goalRow = (s, who) => (who === 0 ? 0 : size(s) - 1);
const arrived = (s, i, who) => rowOf(s, i) === goalRow(s, who);
const scored = (s, who) => s.board.filter((v, i) => v === who && arrived(s, i, who)).length;

// An arrived piece stays put. The special piece may also step backward.
const targets = (s, i) => {
  const n = size(s);
  const who = s.board[i];
  if (arrived(s, i, who)) return [];
  const ahead = who === 0 ? -1 : 1;
  const ways = s.heroes?.[who] === i ? [ahead, -ahead] : [ahead];
  return near(i, n, n, ways.flatMap((dy) => [[-1, dy], [0, dy], [1, dy]]))
    .filter((to) => (to % n === i % n ? s.board[to] === null : s.board[to] !== who && to !== s.shield));
};
const canMove = (s, who) => s.board.some((v, i) => v === who && targets(s, i).length > 0);
const shieldable = (s, i, who) => s.board[i] === who && !arrived(s, i, who);
const canShield = (s, who) => !!s.opts.shield && !s.used?.includes(who) && s.board.some((_, i) => shieldable(s, i, who));

export const breakthrough = {
  colored: true,
  options: [
    { key: 'size', label: 'breakthroughSize', choices: [[6, 'breakthroughSize6'], [8, 'breakthroughSize8']] },
    { key: 'goal', label: 'breakthroughGoal', choices: [[1, 'breakthroughGoal1'], [2, 'breakthroughGoal2']] },
    { key: 'hero', label: 'breakthroughHeroOption', choices: [[false, 'breakthroughOff'], [true, 'breakthroughOn']] },
    { key: 'shield', label: 'breakthroughShieldOption', choices: [[false, 'breakthroughOff'], [true, 'breakthroughOn']] },
  ],
  init: (random, { size: n = 6, hero } = {}) => {
    const board = range(n * n).map((i) => (i < n * 2 ? 1 : i >= n * (n - 2) ? 0 : null));
    // The special piece is in the same back-row column for both, seen from their own side.
    const column = hero ? Math.floor(random() * n) : null;
    const heroes = hero ? [n * (n - 1) + column, n - 1 - column] : [null, null];
    return { board, heroes, sel: null, shield: null, arm: false, used: [], last: null };
  },
  // A timeout never spends a shield you only armed: it disarms it first.
  auto(s, me, random) {
    if (s.arm) return SHIELD;
    const moves = breakthrough.view(s, me).cells.filter((c) => c.a !== null);
    return moves[Math.floor(random() * moves.length)]?.a;
  },
  play(s, a) {
    const who = s.turn;
    // Forgetting the last move keeps the warning sound from repeating.
    if (a === SHIELD) return canShield(s, who) ? { ...s, arm: !s.arm, sel: null, last: null } : null;
    if (s.arm) {
      return shieldable(s, a, who) ? { ...s, arm: false, shield: a, used: [...(s.used ?? []), who], last: null } : null;
    }
    if (s.board[a] === who) return targets(s, a).length ? { ...s, sel: a } : null;
    if (s.sel === null || !targets(s, s.sel).includes(a)) return null;
    const board = s.board.with(a, who).with(s.sel, null);
    const heroes = (s.heroes ?? [null, null]).map((at, p) => {
      if (p === who) return at === s.sel ? a : at;
      return at === a ? null : at;
    });
    // A shield follows its own piece, and the opponent's move ends it.
    const held = s.shield === s.sel ? a : s.shield ?? null;
    const shield = held !== null && board[held] === who ? held : null;
    const quiet = s.heroes?.[who] === s.sel && s.board[a] === null ? (s.quiet ?? 0) + 1 : 0;
    const next = { ...s, board, heroes, shield, quiet, sel: null, last: [s.sel, a], turn: other(who) };
    // A shield that would leave the opponent without any move is dropped, and can be used again.
    if (shield === null || canMove(next, next.turn)) return next;
    return { ...next, shield: null, used: next.used.filter((p) => p !== who) };
  },
  result(s) {
    const [a, b] = [scored(s, 0), scored(s, 1)];
    if (a >= needed(s)) return 0;
    if (b >= needed(s)) return 1;
    if (canMove(s, s.turn)) return (s.quiet ?? 0) >= QUIET_LIMIT ? 'draw' : null;
    // Stuck: whoever has brought more across wins, and level means the player who was blocked loses.
    return a === b ? other(s.turn) : most(a, b);
  },
  view(s, me) {
    const n = size(s);
    const foe = other(me);
    const left = (who) => s.board.filter((v) => v === who).length;
    const goals = s.sel === null ? [] : targets(s, s.sel);
    // Opposing pieces one row from my end.
    const beforeGoal = goalRow(s, foe) + (foe === 0 ? 1 : -1);
    const threats = s.board.flatMap((v, i) => (v === foe && rowOf(s, i) === beforeGoal ? [i] : []));
    return {
      cols: n,
      cells: s.board.map((v, i) => {
        const can = s.arm ? shieldable(s, i, s.turn)
          : goals.includes(i) || (v === s.turn && targets(s, i).length > 0);
        const hero = v !== null && s.heroes?.[v] === i;
        const shielded = i === s.shield;
        const threat = threats.includes(i);
        const badge = `${hero ? '↕' : ''}${shielded ? '🛡' : ''}`;
        return {
          t: v === null ? (goals.includes(i) ? '✳️' : '') : DISC[v],
          k: [i === s.sel && `p${s.turn}`, threat && 'threat', hero && 'hero', s.arm && can && 'guard'].filter(Boolean).join(' '),
          a: can ? i : null,
          ...(badge && { badge }),
          ...((hero || shielded || threat) && {
            label: ['breakthroughCell', {
              n: i + 1,
              v: DISC[v],
              hero: hero ? ['breakthroughHero'] : '',
              shield: shielded ? ['breakthroughShielded'] : '',
              threat: threat ? ['breakthroughThreat'] : '',
            }],
          }),
        };
      }),
      sound: threats.length && s.last && s.sel === null && !s.arm ? 'bad' : undefined,
      actions: s.opts.shield ? [{
        a: SHIELD,
        t: ['breakthroughShield'],
        disabled: s.turn !== me || !canShield(s, me),
        pressed: s.turn === me && !!s.arm,
      }] : [],
      info: [s.arm && s.turn === me ? 'breakthroughShieldInfo' : threats.length ? 'breakthroughDanger' : 'breakthroughInfo'],
      meters: [
        { key: 'meterPieces', mine: left(me), theirs: left(foe), max: n * 2 },
        ...(needed(s) > 1 ? [{ key: 'meterPoints', mine: scored(s, me), theirs: scored(s, foe), max: needed(s) }] : []),
      ],
    };
  },
};
