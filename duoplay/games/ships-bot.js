// Places its fleet at random, then fires where the hits, the miss numbers and the scans point.
import { range, near, SIDES, AROUND } from './board.js';

const SIDE = 6;
const [CROSS, RADAR, RANDOM] = [-3, -4, -5];
const HULL = { shipsInfo: 7, shipsSunkInfo: 9 }; // ship squares in the classic and the long fleet
const WEAPON_CHANCE = 0.25;
const FOLLOW_CHANCE = 0.5; // how often the easy robot bothers to finish a ship it hit

const cross = (i) => [i, ...near(i, SIDE, SIDE, SIDES)];
const area = (i) => [i, ...near(i, SIDE, SIDE, AROUND)];
const wounded = (c) => c?.t === '💥' && c.k !== 'sunk';
const numbers = (c) => [/^\d$/.test(c.t) && Number(c.t), c.badge && Number(c.badge.replace(/\D/g, ''))].filter(Number.isInteger);

// How much each square not fired at is worth a shot: a share of a clue, more next to a hit.
export function odds(cells, hull) {
  const open = range(cells.length).filter((i) => cells[i].a !== null);
  // A miss and a scan both count the ship squares in the 3x3 around them.
  const clues = cells.flatMap((cell, at) => numbers(cell).map((n) => {
    const around = area(at);
    const unknown = around.filter((i) => open.includes(i));
    const left = n - around.filter((i) => cells[i].t === '💥').length;
    return { unknown, share: unknown.length ? left / unknown.length : 0 };
  }));
  const base = Math.max(0, hull - cells.filter((c) => c.t === '💥').length) / open.length;
  // Squares beside a hit that is still afloat, more so in line with two of them.
  const line = (i) => SIDES.reduce((sum, [dx, dy]) => {
    const at = (k) => {
      const x = (i % SIDE) + dx * k;
      return x >= 0 && x < SIDE ? cells[i + k * (dx + dy * SIDE)] : undefined;
    };
    return sum + (wounded(at(1)) ? 1 + (wounded(at(2)) ? 1 : 0) : 0);
  }, 0);
  return new Map(open.map((i) => {
    const shares = clues.filter((c) => c.unknown.includes(i)).map((c) => c.share);
    const share = !shares.length ? base : shares.includes(0) ? 0 : Math.max(...shares);
    return [i, share + line(i)];
  }));
}

export default function createShipsBot({ level, random }) {
  const easy = level === 'easy';
  const one = (list) => list[Math.floor(random() * list.length)];
  const best = (list, score) => {
    const top = Math.max(...list.map(score));
    return one(list.filter((i) => score(i) === top));
  };

  function choose(view) {
    const armed = view.actions.find((x) => x.pressed)?.a;
    const weapon = one(view.actions.filter((x) => !x.disabled));
    if (armed === undefined && weapon && random() < WEAPON_CHANCE) return weapon.a;
    const worth = odds(view.cells, HULL[view.info[0]]);
    const open = [...worth.keys()];
    if (armed === RADAR) return best(open, (i) => (view.cells[i].badge ? 0 : area(i).filter((c) => worth.has(c)).length));
    if (easy) {
      const near1 = open.filter((i) => worth.get(i) >= 1);
      return one(near1.length && random() < FOLLOW_CHANCE ? near1 : open);
    }
    if (armed === CROSS) return best(open, (i) => cross(i).reduce((sum, c) => sum + (worth.get(c) ?? 0), 0));
    return best(open, (i) => worth.get(i));
  }

  return ({ view, can, result }) => {
    if (!view) return undefined;
    if (!can || result !== null) return [];
    return [{ send: { a: view.phase === 'place' ? RANDOM : choose(view) } }];
  };
}
