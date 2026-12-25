// Where a disc sent along the unit vector (ux, uy) first touches something, for the aim line.
// shortcut: straight lines only (spin, the sliding discs' motion and pockets are ignored); simulate with tick() if it ever misleads.
import { WIDTH, HEIGHT } from './flick-physics.js';

const toWall = (at, dir, r, size) => (dir > 0 ? (size - r - at) / dir : dir < 0 ? (r - at) / dir : Infinity);

export function predict(discs, from, ux, uy) {
  const sides = toWall(from.x, ux, from.r, WIDTH);
  const ends = toWall(from.y, uy, from.r, HEIGHT);
  let far = Math.max(0, Math.min(sides, ends));
  let target = null;
  for (const d of discs) {
    if (d.id === from.id) continue;
    const [ox, oy] = [d.x - from.x, d.y - from.y];
    const along = ox * ux + oy * uy;
    const inside = along * along - (ox * ox + oy * oy - (from.r + d.r) ** 2);
    if (along <= 0 || inside < 0 || along - Math.sqrt(inside) >= far) continue;
    far = Math.max(0, along - Math.sqrt(inside));
    target = d;
  }
  const [x, y] = [from.x + ux * far, from.y + uy * far];
  // `away`: where the struck disc goes. `next`: where the sent disc carries on.
  if (!target) return { x, y, target, away: null, next: sides <= ends ? [-ux, uy] : [ux, -uy] };
  const reach = Math.hypot(target.x - x, target.y - y) || 1;
  const [nx, ny] = [(target.x - x) / reach, (target.y - y) / reach];
  const into = (ux * nx + uy * ny) * (target.fixed ? 2 : 1);
  return { x, y, target, away: target.fixed ? null : [nx, ny], next: [ux - into * nx, uy - into * ny] };
}
