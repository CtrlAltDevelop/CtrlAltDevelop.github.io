// Snake robot (the second snake). It steers from the last table it was sent: its own safety first
// (room to move in), then the shortest way to the food or item.
import { SIZE, DIRS, canBoost } from './snake.js';
import { MAPS } from './snake-maps.js';

const ME = 1;
const FAR = SIZE * SIZE;
const key = ([x, y]) => y * SIZE + x;
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

// The next cell that way, through edges and gates, or null off the board.
function ahead({ opts }, [x, y], dir) {
  let next = [x + DIRS[dir][0], y + DIRS[dir][1]];
  if (opts.edges === 'wrap') next = next.map((v) => (v + SIZE) % SIZE);
  else if (next.some((v) => v < 0 || v >= SIZE)) return null;
  for (const [a, b] of MAPS[opts.map].portals) {
    if (same(next, a)) return b;
    if (same(next, b)) return a;
  }
  return next;
}

// How many cells can be reached from `start`, and how many steps it is to the nearest goal.
function explore(state, start, blocked, goals) {
  const steps = new Map([[key(start), 0]]);
  let queue = [start];
  let nearest = FAR;
  for (let n = 0; queue.length; n += 1) {
    if (nearest === FAR && queue.some((c) => goals.has(key(c)))) nearest = n;
    queue = queue.flatMap((c) => Object.keys(DIRS).flatMap((dir) => {
      const next = ahead(state, c, dir);
      if (!next || blocked.has(key(next)) || steps.has(key(next))) return [];
      steps.set(key(next), n + 1);
      return [next];
    }));
  }
  return { room: steps.size, nearest };
}

export default function createSnakeBot({ level, random }) {
  const easy = level === 'easy';

  function think(state) {
    const mine = state.snakes[ME];
    const rival = state.snakes[1 - ME];
    const [head] = mine;
    const [hx, hy] = DIRS[state.moved[ME]];
    // Tails move out of the way, unless that snake is waiting or slowed.
    const bodies = state.snakes.flatMap((s, i) => (state.fx[i].wait || state.fx[i].slow ? s : s.slice(0, -1)));
    const blocked = new Set([...state.walls, ...MAPS[state.opts.map].walls, ...bodies].map(key));
    const rivalNext = new Set(Object.keys(DIRS).map((d) => ahead(state, rival[0], d)).filter(Boolean).map(key));
    const prizes = [state.food, state.item?.at].filter(Boolean);
    const goals = new Set(prizes.map(key));
    const open = (cell) => !!cell && !blocked.has(key(cell));

    const moves = Object.keys(DIRS)
      .filter((dir) => !(DIRS[dir][0] === -hx && DIRS[dir][1] === -hy))
      .map((dir) => ({ dir, cell: ahead(state, head, dir) }))
      .filter((m) => open(m.cell))
      .map((m) => ({ ...m, straight: open(ahead(state, m.cell, m.dir)) }));
    if (!moves.length) return undefined;

    // Often looks away from the food for a tick, so a quick player can get there first.
    const hungry = random() < 0.65;
    const rate = ({ dir, cell, straight }) => {
      if (easy) {
        // Looks one step ahead and heads straight for the food, walls in the way or not.
        const gap = Math.min(FAR, ...prizes.map(([x, y]) => Math.abs(x - cell[0]) + Math.abs(y - cell[1])));
        return -gap + random() * 3;
      }
      const { room, nearest } = explore(state, cell, blocked, goals);
      const tight = room < mine.length + 4;
      return (tight ? room * 100 - 100000 : 0) - (rivalNext.has(key(cell)) ? 50000 : 0)
        // A burst of speed takes two steps the same way.
        - (state.fx[ME].speed && !straight ? 20000 : 0) - (hungry ? nearest * 10 : 0) + (dir === state.moved[ME] ? 1 : 0) + random();
    };
    const [best] = moves.map((m) => ({ ...m, value: rate(m) })).sort((a, b) => b.value - a.value);

    const gap = prizes.length ? explore(state, best.cell, blocked, goals).nearest : FAR;
    const boost = canBoost(state, ME) && mine.length > (easy ? 4 : 5) && best.straight && gap > 1 && gap < 9
      && random() < (easy ? 0.02 : 0.25);
    return [
      ...(best.dir === state.dirs[ME] ? [] : [{ send: { dir: best.dir }, wait: 0 }]),
      ...(boost ? [{ send: { boost: true }, wait: 0 }] : []),
    ];
  }

  return ({ state }) => {
    if (!state || state.winner !== null || state.ready || state.fx[ME].wait > 1) return undefined;
    // Now and then it reacts a tick late, which is what makes it beatable.
    if (random() < (easy ? 0.08 : 0.01)) return undefined;
    const plan = think(state);
    return plan?.length ? plan : undefined;
  };
}
