// Flick games (disc football and billiards) as pure rules. The host runs them.
// A table is 400 wide and 600 tall; player 0 plays from the bottom, player 1 from the top.
import { other } from './board.js';
import { WIDTH, HEIGHT, SUBSTEPS, disc, slide, slow, pocketAt, advance } from './flick-physics.js';
import { eightRack, nineRack, lowest, needsCall, settlePool } from './flick-pool.js';

export { WIDTH, HEIGHT, GOAL_HALF, POCKETS } from './flick-physics.js';
export { onBlack, needsCall, call, place, lowest } from './flick-pool.js';

export const GOALS_TO_WIN = 3;
export const MAX_PULL = 1;
export const TEAM_COUNT = 6;
const MAX_SPEED = 24; // units per frame at full power
const FIRE_SPEED = 1.5;
const FIRE_MASS = 4;
const PIECE_MASS = 2;
const DRAG = { soccer: 0.972, pool: 0.978 };

// Game settings; `team` is each player's own colour and crest, the rest are the room maker's.
export const OPTIONS = {
  soccer: [
    { key: 'extra', label: 'soccerExtra', choices: [['none', 'soccerExtraNone'], ['keeper', 'soccerExtraKeeper'], ['block', 'soccerExtraBlock']] },
    { key: 'team', label: 'soccerTeam', local: true, choices: [[-1, 'soccerTeamAuto'], ...Array.from({ length: TEAM_COUNT }, (_, i) => [i, `soccerTeam${i}`])] },
  ],
  pool: [
    { key: 'mode', label: 'poolMode', choices: [['eight', 'poolEight'], ['nine', 'poolNine']] },
    { key: 'hand', label: 'poolHand', choices: [[false, 'poolHandOff'], [true, 'poolHandOn']] },
    { key: 'call', label: 'poolCall', choices: [[false, 'poolCallOff'], [true, 'poolCallOn']] },
  ],
};

const slider = (id, kind, owner, y, r, swing, pace, phase) => slide({ ...disc(id, kind, owner, 0, y, r), fixed: true, swing, pace, phase }, 0);
const EXTRAS = {
  keeper: () => [slider(7, 'keeper', 0, HEIGHT - 40, 22, 55, 14, 0), slider(8, 'keeper', 1, 40, 22, 55, 14, Math.PI)],
  block: () => [slider(7, 'block', null, 360, 18, 130, 30, -Math.PI / 2), slider(8, 'block', null, 240, 18, 130, 30, Math.PI / 2)],
};

const lineUp = (extra) => [
  ...[[100, 500], [300, 500], [200, 420]].map(([x, y], i) => disc(i, 'piece', 0, x, y, 26, PIECE_MASS)),
  ...[[300, 100], [100, 100], [200, 180]].map(([x, y], i) => disc(i + 3, 'piece', 1, x, y, 26, PIECE_MASS)),
  disc(6, 'ball', null, WIDTH / 2, HEIGHT / 2, 15),
  ...(EXTRAS[extra]?.() ?? []),
];

export const newTable = (sport, turn = 0, opts = {}) => ({
  sport,
  turn,
  opts,
  discs: sport === 'soccer' ? lineUp(opts.extra) : opts.mode === 'nine' ? nineRack() : eightRack(),
  goals: [0, 0],
  potted: [], // balls down during this shot
  winner: null,
  moving: false,
  clock: 0, // frames of play, for the sliding discs
  fire: [true, true], // who still has their one fire shot
  scored: null, // where the discs were when the last goal went in, for the replay
  spin: null,
  first: null, // the first ball the cue ball met in this shot
  target: null, // the ball it had to meet (nine-ball)
  called: null, // the pocket named for the black
  foul: null,
  hand: false,
});

// Which discs the player to move may flick.
export const canFlick = (s, d, player) => !s.moving && s.winner === null && s.turn === player
  && (s.sport === 'soccer' ? d.kind === 'piece' && d.owner === player : d.kind === 'cue');

const isSpin = (spin) => Array.isArray(spin) && spin.length === 2 && spin.every((v) => [-1, 0, 1].includes(v));

// (dx, dy) is the launch direction, at most MAX_PULL long. Anything not allowed returns the same state.
export function shoot(s, player, id, dx, dy, { fire = false, spin } = {}) {
  const target = s.discs.find((d) => d.id === id);
  if (!target || !canFlick(s, target, player) || typeof dx !== 'number' || typeof dy !== 'number') return s;
  const size = Math.hypot(dx, dy);
  if (!(size > 0.05) || !Number.isFinite(size)) return s;
  if (fire !== false && !(fire === true && s.sport === 'soccer' && s.fire[player])) return s;
  if (spin !== undefined && !(s.sport === 'pool' && isSpin(spin))) return s;
  if (needsCall(s) && s.called === null) return s;
  const power = (Math.min(size, MAX_PULL) / size) * MAX_SPEED * (fire ? FIRE_SPEED : 1);
  const hot = fire && { mass: FIRE_MASS, fire: true };
  return {
    ...s,
    moving: true,
    potted: [],
    scored: null,
    foul: null,
    hand: false,
    first: null,
    spin: spin ?? null,
    target: s.opts.mode === 'nine' ? lowest(s.discs) : null,
    fire: fire ? s.fire.with(player, false) : s.fire,
    discs: s.discs.map((d) => (d === target ? { ...d, ...hot, vx: dx * power, vy: dy * power } : d)),
  };
}

function goal(s, discs, scorer) {
  const goals = s.goals.with(scorer, s.goals[scorer] + 1);
  // The side that conceded kicks off. The clock starts again too, so the sliding discs do not jump on the next shot.
  const next = newTable('soccer', other(scorer), s.opts);
  return { ...next, goals, fire: s.fire, scored: discs, winner: goals[scorer] >= GOALS_TO_WIN ? scorer : null };
}

// One frame of movement. Returns the same state when nothing is moving.
export function tick(s) {
  if (!s.moving) return s;
  let { discs, potted, spin, first } = s;
  const clock = s.clock + 1;
  for (let i = 1; i <= SUBSTEPS; i++) {
    const slid = discs.map((d) => slide(d, s.clock + i / SUBSTEPS));
    ({ discs, spin, first } = advance(slid, s.sport, { spin, first }));
    if (s.sport === 'pool') {
      const down = discs.flatMap((d) => (pocketAt(d) < 0 ? [] : [{ ...d, pocket: pocketAt(d) }]));
      potted = [...potted, ...down];
      discs = discs.filter((d) => pocketAt(d) < 0);
      continue;
    }
    const ball = discs.find((d) => d.kind === 'ball');
    if (ball.y < 0 || ball.y > HEIGHT) return goal(s, discs, ball.y < 0 ? 0 : 1);
  }
  const drag = DRAG[s.sport];
  discs = discs.map((d) => (slow(d) ? { ...d, vx: 0, vy: 0 } : { ...d, vx: d.vx * drag, vy: d.vy * drag }));
  const moving = { ...s, discs, potted, spin, first, clock };
  if (!discs.every(slow)) return moving;
  const cooled = discs.map((d) => (d.fire ? { ...d, mass: PIECE_MASS, fire: false } : d));
  const rest = { ...moving, discs: cooled, moving: false, spin: null };
  return s.sport === 'pool' ? settlePool(rest) : { ...rest, turn: other(s.turn) };
}
