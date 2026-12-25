// Football robot. It tries flicks on a copy of the table it was sent, with the game's own rules,
// picks the best one and then aims it a little off.
import { shoot, tick, WIDTH, HEIGHT } from './flick.js';

const ME = 1; // plays downwards: its goal mouth to score in is at the bottom
const REPLAY_WAIT_MS = 4200; // after a goal the other screen shows it again

// Where a flick ends up.
export function settle(state) {
  let s = state;
  for (let frame = 0; s.moving && frame < 900; frame += 1) s = tick(s);
  return s;
}

// The same flick as a person would manage it: a bit off in angle and strength.
export function jitter([dx, dy], random, spread) {
  const angle = Math.atan2(dy, dx) + (random() + random() - 1) * spread;
  const power = Math.min(1, Math.hypot(dx, dy) * (1 + (random() - 0.5) * spread * 2));
  return [Math.cos(angle) * power, Math.sin(angle) * power];
}

export const towards = (from, to, power = 1) => {
  const size = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  return [((to[0] - from[0]) / size) * power, ((to[1] - from[1]) / size) * power];
};

// Each of its pieces (8 ideas each), hitting the ball straight or so as to send it at the goal.
function ideas(state, random) {
  const ball = state.discs.find((d) => d.kind === 'ball');
  const own = state.discs.filter((d) => d.kind === 'piece' && d.owner === ME);
  return own.flatMap((piece) => {
    const at = [piece.x, piece.y];
    // The spot the piece must reach for the ball to leave towards `aim`.
    const behind = (aim) => {
      const [ux, uy] = towards([ball.x, ball.y], aim);
      return [ball.x - ux * (piece.r + ball.r) * 0.9, ball.y - uy * (piece.r + ball.r) * 0.9];
    };
    const aimed = [WIDTH / 2 - 55, WIDTH / 2, WIDTH / 2 + 55]
      .flatMap((x) => [1, 0.65].map((power) => towards(at, behind([x, HEIGHT]), power)));
    const wild = towards(at, [random() * WIDTH, random() * HEIGHT]);
    return [...aimed, towards(at, [ball.x, ball.y]), wild].map((pull) => ({ id: piece.id, pull, fire: false }));
  });
}

// Higher is better for the robot.
function value(before, after) {
  if (after.goals[ME] > before.goals[ME]) return 1e6;
  if (after.goals[1 - ME] > before.goals[1 - ME]) return -1e6;
  const ball = after.discs.find((d) => d.kind === 'ball');
  const reach = Math.min(...after.discs.filter((d) => d.kind === 'piece' && d.owner !== ME)
    .map((d) => Math.hypot(d.x - ball.x, d.y - ball.y)));
  // The ball far down the table, far from the other side's pieces, and away from its own goal.
  return ball.y + reach * 0.3 - Math.max(0, 200 - ball.y) * 3;
}

export default function createSoccerBot({ level, random }) {
  const easy = level === 'easy';
  let planned = null; // the table the pending flick was made for

  function choose(state) {
    const list = ideas(state, random);
    // Easy looks at a handful; normal at about half, plus its fire shot, which it saves for a goal.
    const some = Array.from({ length: easy ? 4 : 12 }, () => list[Math.floor(random() * list.length)]);
    const hot = !easy && state.fire[ME] ? list.filter((_, i) => i % 8 === 2).map((idea) => ({ ...idea, fire: true })) : [];
    const tried = [...some, ...hot];
    let best = null;
    for (const idea of tried) {
      const next = shoot(state, ME, idea.id, ...idea.pull, { fire: idea.fire });
      if (next === state) continue;
      const score = value(state, settle(next)) - (idea.fire ? 200 : 0);
      if (!best || score > best.score) best = { ...idea, score };
    }
    return best;
  }

  return ({ state }) => {
    if (!state) return undefined;
    if (state.moving || state.winner !== null || state.turn !== ME) {
      planned = null;
      return [];
    }
    const table = JSON.stringify([state.shots, state.discs]);
    if (table === planned) return undefined;
    planned = table;
    const best = choose(state);
    if (!best) return [];
    const shot = [best.id, ...jitter(best.pull, random, easy ? 0.3 : 0.12)];
    return [{ send: { shot, ...(best.fire && { fire: true }) }, ...(state.scored && { wait: REPLAY_WAIT_MS }) }];
  };
}
