// Draws the table on a canvas. `flip` turns table points around for the player at the top.
import { WIDTH, HEIGHT, GOAL_HALF, POCKETS } from './flick.js';
import { predict } from './flick-aim.js';

const TEAMS = [['#ff3d74', '⭐'], ['#ffc22e', '⚡'], ['#2f80ff', '🐬'], ['#b6f23c', '🐸'], ['#9b51e0', '🦄'], ['#ff7a1a', '🐯']];
const AUTO = [{ color: TEAMS[0][0], mark: '🔴' }, { color: TEAMS[1][0], mark: '🟡' }];
const FIXED_COLORS = { ball: '#fff', cue: '#fff', black: '#111', block: '#8b8fa8' };
const NUMBER_COLORS = ['#f4c20d', '#2457c5', '#d62d20', '#6a2c91', '#ff7a1a', '#1b8a3a', '#7a1f1f', '#111', '#f4c20d'];

const chosen = (team) => ({ color: TEAMS[team][0], mark: TEAMS[team][1], badge: TEAMS[team][1] });

// Each side's colour and crest; -1 keeps the usual red and yellow. The two are never the same colour.
export function kits(teams) {
  const [a, b] = [0, 1].map((p) => (TEAMS[teams[p]] ? chosen(teams[p]) : AUTO[p]));
  if (a.color !== b.color) return [a, b];
  return [a, chosen((TEAMS.findIndex(([color]) => color === a.color) + 1) % TEAMS.length)];
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
}

function ring(ctx, x, y, r, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.stroke();
}

function line(ctx, from, to, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
}

function text(ctx, value, x, y, size, color = '#fff') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function field(ctx, sport) {
  ctx.fillStyle = sport === 'soccer' ? '#1f8a4c' : '#12705c';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (sport === 'pool') return POCKETS.forEach(([x, y]) => circle(ctx, x, y, 24, '#07130f'));
  line(ctx, [0, HEIGHT / 2], [WIDTH, HEIGHT / 2], '#fff8', 3);
  ring(ctx, WIDTH / 2, HEIGHT / 2, 60, '#fff8', 3);
  for (const y of [4, HEIGHT - 4]) line(ctx, [WIDTH / 2 - GOAL_HALF, y], [WIDTH / 2 + GOAL_HALF, y], '#fff', 10);
}

function oneDisc(ctx, d, x, y, kit) {
  circle(ctx, x + 2, y + 3, d.r, '#0005');
  if (d.fire) circle(ctx, x, y, d.r + 9, '#ff6a0099');
  const fill = d.kind === 'number' ? NUMBER_COLORS[d.n - 1] : FIXED_COLORS[d.kind] ?? kit[d.owner].color;
  circle(ctx, x, y, d.r, fill);
  if (d.n === 9) ring(ctx, x, y, d.r - 2, '#fff', 4);
  circle(ctx, x - d.r / 3, y - d.r / 3, d.r / 4, '#fff7');
  if (d.n) {
    circle(ctx, x, y, d.r * 0.6, '#fff');
    text(ctx, d.n, x, y + 1, 10, '#111');
  }
  const badge = d.fire ? '🔥' : d.kind === 'keeper' ? '🧤' : d.kind === 'piece' ? kit[d.owner].badge : null;
  if (badge) text(ctx, badge, x, y + 1, Math.round(d.r * 0.9));
}

// `active` says which discs get the "you may flick this" ring.
export function drawTable(ctx, { sport, discs, flip, kit, active, called }) {
  field(ctx, sport);
  if (called !== null) ring(ctx, ...flip(...POCKETS[called]), 30, '#ffc75f', 6);
  for (const d of discs) {
    const [x, y] = flip(d.x, d.y);
    oneDisc(ctx, d, x, y, kit);
    if (active(d)) ring(ctx, x, y, d.r + 5, '#fff', 3);
  }
}

// The aim line up to the first touch, the way on from there, and the power bar. (dx, dy) is at most 1 long.
export function drawAim(ctx, { discs, from, dx, dy, flip }) {
  const power = Math.min(1, Math.hypot(dx, dy));
  if (!(power > 0.05)) return;
  const hit = predict(discs, from, dx / power, dy / power);
  const way = (x, y, [vx, vy], length, color) => line(ctx, flip(x, y), flip(x + vx * length, y + vy * length), color, 3);
  ctx.setLineDash([10, 8]);
  line(ctx, flip(from.x, from.y), flip(hit.x, hit.y), '#fff', 2 + 4 * power);
  ctx.setLineDash([]);
  ring(ctx, ...flip(hit.x, hit.y), from.r, '#fff9', 2);
  way(hit.x, hit.y, hit.next, 40, '#fff9');
  if (hit.away) way(hit.target.x, hit.target.y, hit.away, 60, '#ffc75f');

  const [x, base, height] = [WIDTH - 18, HEIGHT - 30, 180];
  ctx.fillStyle = '#0008';
  ctx.fillRect(x - 7, base - height, 14, height);
  ctx.fillStyle = `hsl(${120 - 120 * power} 90% 55%)`;
  ctx.fillRect(x - 7, base - height * power, 14, height * power);
  text(ctx, `${Math.round(power * 100)}%`, x - 14, base + 14, 16);
}
