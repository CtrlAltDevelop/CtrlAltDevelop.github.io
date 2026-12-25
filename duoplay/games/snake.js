import { MAPS } from './snake-maps.js';

export const SIZE = 20;
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const DEFAULTS = { items: false, boost: false, edges: 'wall', map: 'none', goal: 'last' };
export const ITEMS = ['speed', 'slow', 'shield'];
export const MATCH_MS = 90000; // the timed match
export const ITEM_EVERY = 30; // ticks from taking an item to the next one
export const EFFECT_TICKS = 30;
export const BOOST_TICKS = 8;
export const SHIELD_WAIT = 4; // ticks to turn away after a shield saved you
export const RESPAWN_WAIT = 8;
const LENGTH = 3; // at the start; boosting never goes below it
const TICK_MS = 170;
const FASTEST_MS = 90;
const SPEED_UP_MS = 8; // per added wall

const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const has = (cells, c) => cells.some((s) => same(s, c));
const wrap = (v) => (v + SIZE) % SIZE;
const ahead = ([x, y], [dx, dy]) => [x + dx, y + dy];
const CELLS = Array.from({ length: SIZE * SIZE }, (_, i) => [i % SIZE, Math.floor(i / SIZE)]);
const START = [{ y: 5, x: [3, 2, 1], dir: 'right' }, { y: 14, x: [16, 17, 18], dir: 'left' }];
const NO_EFFECT = { speed: 0, slow: 0, shield: false, wait: 0 };

export const tickMs = (state) => Math.max(FASTEST_MS, TICK_MS - SPEED_UP_MS * state.walls.length);

// Nothing may be placed on a wall, a gate, a snake, the food or an item.
function taken(state, c) {
  const map = MAPS[state.opts.map];
  return has(state.walls, c) || has(map.walls, c) || has(map.portals.flat(), c) || state.snakes.some((s) => has(s, c))
    || (!!state.food && same(state.food, c)) || (!!state.item && same(state.item.at, c));
}

const pick = (cells, random) => cells[Math.floor(random() * cells.length)] ?? null;
const freeCell = (state, random) => pick(CELLS.filter((c) => !taken(state, c)), random);

// Moves between two cells, across the edges too when they are open.
const distance = (opts, a, b) => a.reduce((sum, v, axis) => {
  const d = Math.abs(v - b[axis]);
  return sum + (opts.edges === 'wrap' ? Math.min(d, SIZE - d) : d);
}, 0);

// Far enough from both heads and from every gate that nobody meets it without a chance to turn.
function clearOfHeads({ opts, snakes }, c) {
  return snakes.every(([head]) => distance(opts, head, c) > 4)
    && MAPS[opts.map].portals.flat().every((p) => distance(opts, p, c) > 2);
}

export function newSnake(random = Math.random, opts = {}) {
  const options = { ...DEFAULTS, ...opts };
  const snakes = START.map(({ x, y }) => x.map((v) => [v, y]));
  const dirs = START.map((s) => s.dir);
  const state = {
    opts: options, snakes, dirs, moved: dirs, food: null, walls: [], meals: 0, winner: null,
    fx: [NO_EFFECT, NO_EFFECT], item: null, itemIn: ITEM_EVERY, tick: 0, time: MATCH_MS,
  };
  return { ...state, food: freeCell(state, random) };
}

// A snake cannot reverse: not against the way it last moved, so two quick turns cannot either.
export function turn(state, player, dir) {
  if (!Object.hasOwn(DIRS, dir)) return state;
  const [dx, dy] = DIRS[dir];
  const [mx, my] = DIRS[state.moved[player]];
  if (dx === -mx && dy === -my) return state;
  return { ...state, dirs: state.dirs.with(player, dir) };
}

export const canBoost = (state, player) => state.opts.boost && state.winner === null && !state.ready
  && !state.fx[player].speed && !state.fx[player].wait && state.snakes[player].length > LENGTH;

// A burst of speed, paid with one cell of the tail.
export function boost(state, player) {
  if (!canBoost(state, player)) return state;
  return {
    ...state,
    snakes: state.snakes.with(player, state.snakes[player].slice(0, -1)),
    fx: state.fx.with(player, { ...state.fx[player], speed: BOOST_TICKS }),
  };
}

// Every fourth food is golden: it clears walls instead of adding one.
export const isGolden = (state) => state.meals % 4 === 3;
const CLEARED = 3;

// Where a snake's head goes next: across an edge in wrap mode, and out of the other end of a gate.
function target(state, i) {
  let head = ahead(state.snakes[i][0], DIRS[state.dirs[i]]);
  if (state.opts.edges === 'wrap') head = head.map(wrap);
  for (const [a, b] of MAPS[state.opts.map].portals) {
    if (same(head, a)) return b;
    if (same(head, b)) return a;
  }
  return head;
}

function eat(state, random) {
  const meals = state.meals + 1;
  const bare = { ...state, meals, food: null };
  if (isGolden(state)) {
    const fewer = { ...bare, walls: state.walls.slice(CLEARED) };
    return { ...fewer, food: freeCell(fewer, random) };
  }
  const open = CELLS.filter((c) => !taken(bare, c) && clearOfHeads(bare, c));
  const walled = open.length ? { ...bare, walls: [...state.walls, pick(open, random)] } : bare;
  return { ...walled, food: freeCell(walled, random) };
}

// Speed and the shield help the one who took it; slow hits the other.
function collect(state, player) {
  const { type } = state.item;
  const who = type === 'slow' ? 1 - player : player;
  const value = type === 'shield' ? true : EFFECT_TICKS;
  return { ...state, item: null, itemIn: ITEM_EVERY, fx: state.fx.with(who, { ...state.fx[who], [type]: value }) };
}

// Timed match: a snake that crashed starts again, short, and waits a moment.
function respawn(state, player) {
  const { x, y, dir } = START[player];
  const step = DIRS[dir];
  const rows = Array.from({ length: SIZE }, (_, i) => i).sort((a, b) => Math.abs(a - y) - Math.abs(b - y));
  const others = { ...state, snakes: state.snakes.with(player, []) };
  const [rival] = state.snakes[1 - player];
  // The body and four cells in front of it must be empty, and not right by the rival's head.
  const open = (r) => Array.from({ length: LENGTH + 4 }, (_, n) => [x.at(-1) + n * step[0], r])
    .every((c) => !taken(others, c) && distance(state.opts, rival, c) > 2);
  const at = rows.find(open) ?? y;
  return {
    ...state,
    snakes: state.snakes.with(player, x.map((v) => [v, at])),
    dirs: state.dirs.with(player, dir),
    moved: state.moved.with(player, dir),
    fx: state.fx.with(player, { ...NO_EFFECT, wait: RESPAWN_WAIT }),
  };
}

// Moves the listed snakes one cell, all at once.
function advance(state, movers, random) {
  const map = MAPS[state.opts.map];
  let moving = movers;
  let { fx } = state;
  let heads;
  let eats;
  let bodies;
  let dead;
  for (;;) {
    heads = state.snakes.map((s, i) => (moving.includes(i) ? target(state, i) : s[0]));
    eats = heads.map((h, i) => moving.includes(i) && !!state.food && same(h, state.food));
    bodies = state.snakes.map((s, i) => (moving.includes(i) && !eats[i] ? s.slice(0, -1) : s));
    dead = heads.map((h, i) => moving.includes(i) && (h.some((v) => v < 0 || v >= SIZE)
      || bodies.some((b) => has(b, h)) || has(state.walls, h) || has(map.walls, h) || same(h, heads[1 - i])));
    // A shield is spent instead of crashing: the snake stays where it was for a moment.
    const saved = moving.filter((i) => dead[i] && fx[i].shield);
    if (!saved.length) break;
    fx = fx.map((f, i) => (saved.includes(i) ? { ...f, shield: false, wait: SHIELD_WAIT } : f));
    moving = moving.filter((i) => !saved.includes(i));
  }
  if (state.opts.goal === 'last' && dead.some(Boolean)) {
    return { ...state, fx, winner: dead[0] && dead[1] ? 'draw' : dead[0] ? 1 : 0 };
  }
  const alive = moving.filter((i) => !dead[i]);
  let next = {
    ...state,
    fx,
    snakes: state.snakes.map((s, i) => (alive.includes(i) ? [heads[i], ...bodies[i]] : s)),
    moved: state.moved.map((d, i) => (alive.includes(i) ? state.dirs[i] : d)),
  };
  for (const i of alive) if (next.item && same(heads[i], next.item.at)) next = collect(next, i);
  for (const i of [0, 1]) if (dead[i]) next = respawn(next, i);
  return alive.some((i) => eats[i]) ? eat(next, random) : next;
}

function spawnItem(state, random) {
  if (!state.opts.items || state.item) return state;
  if (state.itemIn > 1) return { ...state, itemIn: state.itemIn - 1 };
  const at = pick(CELLS.filter((c) => !taken(state, c) && clearOfHeads(state, c)), random);
  return at ? { ...state, item: { type: ITEMS[Math.floor(random() * ITEMS.length)], at } } : state;
}

// One tick. A slowed snake moves every other tick; a fast one takes a second step every other tick.
export function step(state, random = Math.random) {
  if (state.winner !== null) return state;
  const tick = state.tick + 1;
  const even = tick % 2 === 0;
  const first = [0, 1].filter((i) => !state.fx[i].wait && (even || !state.fx[i].slow));
  let next = advance({ ...state, tick }, first, random);
  const second = first.filter((i) => even && next.fx[i].speed && !next.fx[i].wait);
  if (next.winner === null && second.length) next = advance(next, second, random);
  if (next.winner !== null) return next;
  const fade = (n) => Math.max(0, n - 1);
  next = spawnItem({ ...next, fx: next.fx.map((f) => ({ ...f, speed: fade(f.speed), slow: fade(f.slow), wait: fade(f.wait) })) }, random);
  if (next.opts.goal !== 'time') return next;
  const time = Math.max(0, state.time - tickMs(state));
  if (time) return { ...next, time };
  const [a, b] = next.snakes.map((s) => s.length);
  return { ...next, time, winner: a === b ? 'tie' : a > b ? 0 : 1 };
}
