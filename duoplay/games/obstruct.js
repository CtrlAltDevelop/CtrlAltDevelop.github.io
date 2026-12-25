import { range, other, holes, near, DISC, AROUND, BLOCKED } from './board.js';
import { ui } from './obstruct-view.js';

// A mark blocks every square around it; whoever places the last one wins.
const SMALL = -2; // action: a mark that blocks only the cross around it, once
const ERASE = -3; // action: remove one mark, once
const POWERS = { [SMALL]: 'small', [ERASE]: 'eraser' };

const size = (s) => s.opts.size ?? 6;
const isMark = (v) => v === 0 || v === 1;
const diagonal = (i, j, n) => i % n !== j % n && Math.floor(i / n) !== Math.floor(j / n);
const open = (s, i) => s.board[i] === null && near(i, size(s), size(s), AROUND)
  .every((j) => !isMark(s.board[j]) || (s.small?.includes(j) && diagonal(i, j, size(s))));
const anyOpen = (s) => s.board.some((_, i) => open(s, i));
const available = (s, who, power) => !!s.opts[power] && !s.used?.includes(power + who)
  && (power === 'small' ? anyOpen(s) : s.board.some(isMark));
// The eraser is armed for you when it is the only way left to move.
const armed = (s) => s.arm ?? (!anyOpen(s) && available(s, s.turn, 'eraser') ? 'eraser' : null);
const canPlay = (s, i) => (armed(s) === 'eraser' ? isMark(s.board[i]) : open(s, i));
// The square itself and the free squares a mark there would close.
const covered = (s, i, small) => [i, ...near(i, size(s), size(s), AROUND)
  .filter((j) => open(s, j) && !(small && diagonal(i, j, size(s))))];

export const obstruct = {
  ui,
  colored: true,
  options: [
    { key: 'size', label: 'obstructSize', choices: [[6, 'obstructSize6'], [8, 'obstructSize8']] },
    { key: 'small', label: 'obstructSmallOption', choices: [[false, 'obstructOff'], [true, 'obstructOn']] },
    { key: 'eraser', label: 'obstructEraserOption', choices: [[false, 'obstructOff'], [true, 'obstructOn']] },
  ],
  init: (random, { size: n = 6 } = {}) => {
    const out = holes(random, n * n, n === 8 ? 6 : 4);
    return { board: range(n * n).map((i) => (out.includes(i) ? BLOCKED : null)), small: [], used: [], arm: null };
  },
  // A timeout never spends a power you only armed: it disarms it first.
  auto(s, me, random) {
    if (s.arm) return s.arm === 'small' ? SMALL : ERASE;
    const moves = obstruct.view(s, me).cells.filter((c) => c.a !== null);
    return moves[Math.floor(random() * moves.length)]?.a;
  },
  play(s, a) {
    const who = s.turn;
    const power = POWERS[a];
    if (power) return available(s, who, power) ? { ...s, arm: s.arm === power ? null : power } : null;
    if (!canPlay(s, a)) return null;
    const mode = armed(s);
    const small = s.small ?? [];
    return {
      ...s,
      board: s.board.with(a, mode === 'eraser' ? null : who),
      small: mode === 'eraser' ? small.filter((i) => i !== a) : mode === 'small' ? [...small, a] : small,
      used: mode ? [...(s.used ?? []), mode + who] : s.used,
      arm: null,
      turn: other(who),
    };
  },
  result: (s) => (anyOpen(s) || available(s, s.turn, 'eraser') ? null : other(s.turn)),
  view(s, me) {
    const mode = armed(s);
    return {
      cols: size(s),
      cells: s.board.map((v, i) => {
        const can = canPlay(s, i);
        const small = isMark(v) && !!s.small?.includes(i);
        return {
          t: v === BLOCKED ? '✖' : v !== null ? DISC[v] : open(s, i) ? '' : '·',
          k: [small && 'small', can && mode === 'eraser' && 'erase'].filter(Boolean).join(' '),
          a: can ? i : null,
          ...(small && { label: ['obstructSmallCell', { n: i + 1, v: DISC[v] }] }),
          ...(can && mode !== 'eraser' && { preview: covered(s, i, mode === 'small'), confirm: true }),
        };
      }),
      actions: Object.entries(POWERS).filter(([, power]) => s.opts[power]).map(([a, power]) => ({
        a: Number(a),
        t: [power === 'small' ? 'obstructSmall' : 'obstructEraser'],
        disabled: s.turn !== me || !available(s, me, power),
        pressed: s.turn === me && mode === power,
      })),
      info: [mode === 'eraser' ? 'obstructEraseInfo' : mode === 'small' ? 'obstructSmallInfo' : 'obstructInfo'],
      meters: [{ key: 'meterRoom', value: s.board.filter((_, i) => open(s, i)).length, max: size(s) ** 2 - (size(s) === 8 ? 6 : 4) }],
    };
  },
};
