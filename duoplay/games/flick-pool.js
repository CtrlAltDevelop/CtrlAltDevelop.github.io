// Billiards rules: the racks, the called pocket, ball in hand, and settling a finished shot.
import { range, other } from './board.js';
import { WIDTH, HEIGHT, disc, pocketAt } from './flick-physics.js';

const BALL = 12;
const CUE_Y = 450;

const cueBall = (y) => disc(0, 'cue', null, WIDTH / 2, y, BALL);
const inRack = (row, col, width) => [WIDTH / 2 + (col - (width - 1) / 2) * 25, 180 - row * 22];

// Fifteen balls in a triangle: the black in the middle, the two colours mixed around it.
export function eightRack() {
  const owners = [0, 1, 0, 1, null, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1];
  let n = 0;
  const balls = range(5).flatMap((row) => range(row + 1).map((col) => {
    const owner = owners[n++];
    return disc(n, owner === null ? 'black' : 'object', owner, ...inRack(row, col, row + 1), BALL);
  }));
  return [cueBall(CUE_Y), ...balls];
}

// Nine numbered balls in a diamond: 1 at the front, 9 in the middle. A ball's id is its number.
export function nineRack() {
  const rows = [[1], [2, 3], [4, 9, 5], [6, 7], [8]];
  const balls = rows.flatMap((numbers, row) => numbers.map((n, col) => (
    { ...disc(n, 'number', null, ...inRack(row, col, numbers.length), BALL), n })));
  return [cueBall(CUE_Y), ...balls];
}

// The ball that must be hit first in nine-ball.
export const lowest = (discs) => Math.min(...discs.filter((d) => d.kind === 'number').map((d) => d.n));

const left = (discs, who) => discs.some((d) => d.owner === who);
// Whether the black is this player's ball now, and whether its pocket has to be named first.
export const onBlack = (s, player) => s.sport === 'pool' && s.opts.mode !== 'nine' && !left(s.discs, player);
export const needsCall = (s) => !!s.opts.call && onBlack(s, s.turn);

const waiting = (s, player) => s.sport === 'pool' && !s.moving && s.winner === null && s.turn === player;

export function call(s, player, pocket) {
  const ok = waiting(s, player) && needsCall(s) && Number.isInteger(pocket) && pocket >= 0 && pocket < 6;
  return ok && pocket !== s.called ? { ...s, called: pocket } : s;
}

// Ball in hand: after a foul the next player may put the white ball anywhere free.
export function place(s, player, x, y) {
  if (!waiting(s, player) || !s.hand || !Number.isFinite(x) || !Number.isFinite(y)) return s;
  const inside = x >= BALL && x <= WIDTH - BALL && y >= BALL && y <= HEIGHT - BALL && pocketAt({ x, y }) < 0;
  const free = s.discs.every((d) => d.kind === 'cue' || Math.hypot(d.x - x, d.y - y) >= d.r + BALL);
  if (!inside || !free) return s;
  return { ...s, discs: s.discs.map((d) => (d.kind === 'cue' ? { ...d, x, y } : d)) };
}

// The first free spot on the middle line, searching from `from` in steps.
function freeSpot(discs, from, step) {
  const free = (y) => discs.every((d) => Math.hypot(d.x - WIDTH / 2, d.y - y) > d.r + 13);
  return range(20).map((i) => from + i * step).find(free) ?? from;
}

const respotCue = (discs, scratch) => (scratch ? [cueBall(freeSpot(discs, CUE_Y, 7)), ...discs] : discs);

function settleEight(s) {
  const me = s.turn;
  const scratch = s.potted.some((d) => d.kind === 'cue');
  const goals = [0, 1].map((who) => 7 - s.discs.filter((d) => d.owner === who).length);
  const next = { ...s, discs: respotCue(s.discs, scratch), goals, called: null, foul: scratch ? 'scratch' : null, hand: scratch && !!s.opts.hand };
  const black = s.potted.find((d) => d.kind === 'black');
  if (black) {
    const good = !left(s.discs, me) && !scratch && (!s.opts.call || black.pocket === s.called);
    return { ...next, winner: good ? me : other(me) };
  }
  const again = !scratch && s.potted.some((d) => d.owner === me);
  return { ...next, turn: again ? me : other(me) };
}

function settleNine(s) {
  const me = s.turn;
  const scratch = s.potted.some((d) => d.kind === 'cue');
  const foul = scratch ? 'scratch' : s.first !== s.target ? 'wrong' : null;
  const balls = s.potted.filter((d) => d.kind === 'number');
  const nine = balls.find((d) => d.n === 9);
  let discs = respotCue(s.discs, scratch);
  // A nine that fell on a foul comes back.
  if (nine && foul) discs = [...discs, { ...disc(9, 'number', null, WIDTH / 2, freeSpot(discs, 136, -7), BALL), n: 9 }];
  const goals = foul ? s.goals : s.goals.with(me, s.goals[me] + balls.length);
  const next = { ...s, discs, goals, foul, hand: !!foul && !!s.opts.hand };
  if (nine && !foul) return { ...next, winner: me };
  return { ...next, turn: !foul && balls.length ? me : other(me) };
}

export const settlePool = (s) => (s.opts.mode === 'nine' ? settleNine(s) : settleEight(s));
