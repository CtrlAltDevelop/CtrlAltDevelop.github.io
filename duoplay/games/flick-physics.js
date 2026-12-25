// Moving discs on a 400x600 table: walls, hits, pockets and the sliding goalkeepers.
export const WIDTH = 400;
export const HEIGHT = 600;
export const GOAL_HALF = 75; // half the width of a goal mouth
export const SUBSTEPS = 6; // small enough that no disc jumps through another
export const POCKETS = [[0, 0], [WIDTH, 0], [0, HEIGHT / 2], [WIDTH, HEIGHT / 2], [0, HEIGHT], [WIDTH, HEIGHT]];
const POCKET = 26;
const STILL = 0.35; // slower than this looks stopped, so the turn can pass
const SIDE_GRIP = 0.45; // share of the speed that side spin throws along a cushion
const ROLL_GRIP = 0.5; // share of the speed that follows on (or comes back) after a ball is hit

export const disc = (id, kind, owner, x, y, r, mass = 1) => ({ id, kind, owner, x, y, vx: 0, vy: 0, r, mass });

export const slow = (d) => Math.hypot(d.vx, d.vy) < STILL;
export const pocketAt = (d) => POCKETS.findIndex(([x, y]) => Math.hypot(d.x - x, d.y - y) < POCKET);

// Goalkeepers and blockers (`fixed` discs) slide to and fro while the table is in play.
export const slide = (d, clock) => (d.fixed ? { ...d, x: WIDTH / 2 + d.swing * Math.sin(clock / d.pace + d.phase) } : d);

const inMouth = (x) => Math.abs(x - WIDTH / 2) < GOAL_HALF;

function walls(d, sport) {
  let { x, y, vx, vy } = d;
  if (x < d.r) { x = d.r; vx = Math.abs(vx); }
  if (x > WIDTH - d.r) { x = WIDTH - d.r; vx = -Math.abs(vx); }
  const open = sport === 'soccer' && d.kind === 'ball' && inMouth(x);
  if (y < d.r && !open) { y = d.r; vy = Math.abs(vy); }
  if (y > HEIGHT - d.r && !open) { y = HEIGHT - d.r; vy = -Math.abs(vy); }
  return { ...d, x, y, vx, vy };
}

// Works on fresh copies made by `advance`, so it can push two discs apart in place.
function collide(discs, contact) {
  for (let i = 0; i < discs.length; i++) {
    for (let j = i + 1; j < discs.length; j++) {
      const a = discs[i];
      const b = discs[j];
      const gap = Math.hypot(b.x - a.x, b.y - a.y);
      const overlap = a.r + b.r - gap;
      // A fixed disc weighs infinitely much: it never gives way.
      const ia = a.fixed ? 0 : 1 / a.mass;
      const ib = b.fixed ? 0 : 1 / b.mass;
      if (overlap <= 0 || !gap || !(ia + ib)) continue;
      const nx = (b.x - a.x) / gap;
      const ny = (b.y - a.y) / gap;
      const wa = ia / (ia + ib);
      const wb = 1 - wa;
      a.x -= nx * overlap * wa;
      a.y -= ny * overlap * wa;
      b.x += nx * overlap * wb;
      b.y += ny * overlap * wb;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      contact(a, b);
      const push = 1.92 * closing; // a little energy is lost on each hit
      a.vx -= push * wa * nx;
      a.vy -= push * wa * ny;
      b.vx += push * wb * nx;
      b.vy += push * wb * ny;
    }
  }
}

// Side spin grips the cushion and throws the ball to the shooter's left (-1) or right (1).
function english(before, after, side) {
  if (after.vx !== before.vx) return { ...after, vy: after.vy + SIDE_GRIP * side * before.vx };
  return { ...after, vx: after.vx - SIDE_GRIP * side * before.vy };
}

// One substep. `spin` is [side, roll] of the cue ball, each used once; `first` is the first ball it met.
export function advance(discs, sport, { spin, first }) {
  let side = spin?.[0] ?? 0;
  let roll = spin?.[1] ?? 0;
  let met = first;
  let cueHit = null;
  const moved = discs.map((d) => {
    if (d.fixed) return { ...d };
    const next = { ...d, x: d.x + d.vx / SUBSTEPS, y: d.y + d.vy / SUBSTEPS };
    const out = walls(next, sport);
    if (d.kind !== 'cue' || !side || (out.vx === next.vx && out.vy === next.vy)) return out;
    const spun = english(next, out, side);
    side = 0;
    return spun;
  });
  collide(moved, (a, b) => {
    const cue = [a, b].find((d) => d.kind === 'cue');
    if (!cue || (met ?? null) !== null) return;
    met = (cue === a ? b : a).id;
    cueHit = { cue, vx: cue.vx, vy: cue.vy };
  });
  if (cueHit && roll) {
    cueHit.cue.vx += cueHit.vx * roll * ROLL_GRIP;
    cueHit.cue.vy += cueHit.vy * roll * ROLL_GRIP;
    roll = 0;
  }
  return { discs: moved, spin: spin ? [side, roll] : null, first: met ?? null };
}
