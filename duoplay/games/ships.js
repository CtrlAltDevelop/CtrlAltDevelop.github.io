import { range, other, near, SIDES, AROUND } from './board.js';
import { ui } from './ships-view.js';

const SIDE = 6;
const SEA = SIDE * SIDE;
const FLEETS = { classic: [1, 1, 1, 1, 1, 1, 1], long: [4, 3, 2] };
const MINES = 2;
const [ROTATE, CROSS, RADAR, RANDOM] = [-2, -3, -4, -5];
const WEAPONS = { [CROSS]: 'cross', [RADAR]: 'radar' };

const toggle = (key, label) => ({ key, label, choices: [[false, 'shipsOff'], [true, 'shipsOn']] });
const cross = (i) => [i, ...near(i, SIDE, SIDE, SIDES)];
const area = (i) => [i, ...near(i, SIDE, SIDE, AROUND)];
const AIM = { cross, radar: area };

// A fleet is a list of ships, each a list of cells.
const spec = (s) => FLEETS[s.opts.fleet] ?? FLEETS.classic;
const mineCount = (s) => (s.opts.mines ? MINES : 0);
const taken = (s, p) => [...s.ships[p].flat(), ...s.mines[p]];
const count = (list, value) => list.filter((n) => n === value).length;
// The length of the next ship to place, or undefined when the fleet is out.
const nextLength = (s, p) => spec(s).find((len) => count(s.ships[p].map((ship) => ship.length), len) < count(spec(s), len));
const ready = (s, p) => nextLength(s, p) === undefined && s.mines[p].length === mineCount(s);
const placing = (s) => !ready(s, 0) || !ready(s, 1);
const isDown = (ship, shots) => ship.every((c) => shots.includes(c));
const sunk = (s, p) => s.ships[other(p)].filter((ship) => isDown(ship, s.shots[p])).length;
// Who fires next; a turn burnt by a mine is skipped.
const pass = (s) => (s.burn === other(s.turn) ? { turn: s.turn, burn: null } : { turn: other(s.turn) });

// The cells a ship starting at `at` would cover, or null if it does not fit.
function berth(blocked, at, len, vertical) {
  if (!vertical && (at % SIDE) + len > SIDE) return null;
  const cells = range(len).map((k) => at + k * (vertical ? SIDE : 1));
  return cells.every((c) => c < SEA && !blocked.includes(c)) ? cells : null;
}

const addShip = (s, p, ship) => ({ ...s, ships: s.ships.with(p, [...s.ships[p], ship]) });
const addMine = (s, p, at) => ({ ...s, mines: s.mines.with(p, [...s.mines[p], at]) });
const settle = (s) => (ready(s, s.turn) ? { ...s, turn: other(s.turn) } : s);

// A tap places the next piece, a tap on a piece takes it back; the last one ends your placing.
function place(s, a) {
  const p = s.turn;
  if (s.ships[p].some((ship) => ship.includes(a))) return { ...s, ships: s.ships.with(p, s.ships[p].filter((ship) => !ship.includes(a))) };
  if (s.mines[p].includes(a)) return { ...s, mines: s.mines.with(p, s.mines[p].filter((i) => i !== a)) };
  const len = nextLength(s, p);
  if (len === undefined) return settle(addMine(s, p, a));
  const ship = berth(taken(s, p), a, len, s.vertical[p]);
  return ship && settle(addShip(s, p, ship));
}

// Everything still in the harbour goes to a random place.
function scatter(s, random) {
  const p = s.turn;
  const pick = (list) => list[Math.floor(random() * list.length)];
  let next = s;
  while (!ready(next, p)) {
    const len = nextLength(next, p);
    const blocked = taken(next, p);
    if (len === undefined) next = addMine(next, p, pick(range(SEA).filter((i) => !blocked.includes(i))));
    else {
      const spots = range(SEA).flatMap((i) => [false, true].map((v) => berth(blocked, i, len, v))).filter(Boolean);
      if (!spots.length) return null;
      next = addShip(next, p, pick(spots));
    }
  }
  return settle(next);
}

function fire(s, a) {
  const p = s.turn;
  const foe = other(p);
  const used = s.armed ? s.used.with(p, [...s.used[p], s.armed]) : s.used;
  if (s.armed === 'radar') {
    const hull = s.ships[foe].flat();
    const scan = { at: a, n: area(a).filter((c) => hull.includes(c)).length };
    return { ...s, scans: s.scans.with(p, [...s.scans[p], scan]), used, armed: null, blast: null, ...pass(s) };
  }
  const cells = (s.armed === 'cross' ? cross(a) : [a]).filter((c) => !s.shots[p].includes(c));
  const shots = [...s.shots[p], ...cells];
  const struck = s.ships[foe].filter((ship) => ship.some((c) => cells.includes(c)));
  const mine = cells.some((c) => s.mines[foe].includes(c));
  const blast = { by: p, cells, hit: struck.length > 0, mine, sunk: struck.filter((ship) => isDown(ship, shots)).flat() };
  // A mine ends the turn even after a hit, and burns the next one too. Two owed turns cancel out.
  const turn = mine ? { turn: foe, burn: s.burn === foe ? null : p } : struck.length ? {} : pass(s);
  return { ...s, shots: s.shots.with(p, shots), used, armed: null, blast, ...turn };
}

function arm(s, weapon) {
  if (!s.opts.weapons || s.used[s.turn].includes(weapon)) return null;
  return { ...s, armed: s.armed === weapon ? null : weapon, blast: null };
}

// My own sea: where my ships and mines are and where the other side has fired.
function fleetCells(s, me) {
  const shots = s.shots[other(me)];
  return range(SEA).map((i) => {
    const ship = s.ships[me].find((cells) => cells.includes(i));
    const shot = shots.includes(i);
    const mine = s.mines[me].includes(i);
    const t = ship ? (shot ? '💥' : '🚢') : mine ? '💣' : shot ? '•' : '🌊';
    return { t, k: ship && isDown(ship, shots) ? 'sunk' : mine && shot ? 'dim' : '' };
  });
}

function placeView(s, me) {
  const mine = s.turn === me;
  const len = nextLength(s, me);
  const blocked = taken(s, me);
  const done = ready(s, me);
  const cells = fleetCells(s, me).map((cell, i) => {
    if (!mine) return { ...cell, a: null };
    if (blocked.includes(i)) return { ...cell, a: i, noAuto: true }; // taking a piece back is never a chance move
    const ship = len === undefined ? [i] : berth(blocked, i, len, s.vertical[me]);
    return ship ? { ...cell, a: i, ...(ship.length > 1 && { preview: ship }) } : { ...cell, a: null };
  });
  let info = ['shipsWait'];
  if (!done && len === undefined) info = ['shipsMines', { n: mineCount(s) - s.mines[me].length }];
  else if (!done) info = len > 1 ? ['shipsPlaceLong', { len }] : ['shipsPlace', { n: spec(s).length - s.ships[me].length }];
  const actions = mine ? [
    ...(s.opts.fleet === 'long' ? [{ a: ROTATE, t: ['shipsVertical'], pressed: s.vertical[me] }] : []),
    { a: RANDOM, t: ['shipsRandom'] },
  ] : [];
  return { cols: SIDE, phase: 'place', cells, info, actions };
}

function fireView(s, me) {
  const foe = other(me);
  const shots = s.shots[me];
  const hull = s.ships[foe].flat();
  const down = s.ships[foe].filter((ship) => isDown(ship, shots)).flat();
  const aim = s.turn === me ? AIM[s.armed] : null;
  const cells = range(SEA).map((i) => {
    const shot = shots.includes(i);
    const hit = shot && hull.includes(i);
    const mine = shot && s.mines[foe].includes(i);
    // A miss tells how many ship squares touch it.
    const t = hit ? '💥' : mine ? '💣' : shot ? String(area(i).filter((c) => hull.includes(c)).length) : '🌊';
    const scan = s.scans[me].findLast((x) => x.at === i);
    // The colour and the badge are spoken too.
    const spoken = ['cell', { n: i + 1, v: t }];
    const marked = down.includes(i) ? ['shipsSunkCell', { cell: spoken }] : spoken;
    const label = scan ? ['shipsScanned', { cell: marked, k: scan.n }] : marked;
    return {
      t, k: down.includes(i) ? 'sunk' : shot && !hit ? 'dim' : '', a: shot ? null : i,
      ...(aim && !shot && { preview: aim(i) }),
      ...(scan && { badge: `📡${scan.n}` }),
      ...(label !== spoken && { label }),
    };
  });
  const [mine, theirs, all] = [sunk(s, me), sunk(s, foe), spec(s).length];
  const actions = s.opts.weapons && s.turn === me ? Object.entries(WEAPONS).map(([a, weapon]) => ({
    a: Number(a), t: [weapon === 'cross' ? 'shipsCross' : 'shipsRadar'], pressed: s.armed === weapon, disabled: s.used[me].includes(weapon),
  })) : [];
  const { blast } = s;
  return {
    cols: SIDE,
    phase: 'fire',
    cells,
    own: fleetCells(s, me),
    info: [s.opts.fleet === 'long' ? 'shipsSunkInfo' : 'shipsInfo', { mine, theirs, all }],
    actions,
    panels: s.burn === null ? [] : [{ t: [s.burn === me ? 'shipsBurnMe' : 'shipsBurnFoe'] }],
    // What the last shot touched, for the animation on whichever board shows it.
    blast: blast && { own: blast.by !== me, cells: blast.cells, sunk: blast.sunk },
    sound: blast ? (blast.mine ? 'boom' : blast.sunk.length ? 'capture' : blast.hit ? 'boom' : 'splash') : undefined,
    meters: [{ key: 'meterSunk', mine, theirs, max: all }],
  };
}

export const ships = {
  ui,
  seconds: 60,
  // A burnt turn leaves the same player on turn, with a full clock.
  turnKey: (s) => `${s.turn}:${s.burn}`,
  // A timeout never spends a weapon: it puts it away first.
  auto: (s, player, random) => {
    if (placing(s)) return RANDOM;
    if (s.armed) return s.armed === 'cross' ? CROSS : RADAR;
    const open = range(SEA).filter((i) => !s.shots[player].includes(i));
    return open[Math.floor(random() * open.length)];
  },
  options: [
    { key: 'fleet', label: 'shipsFleet', choices: [['classic', 'shipsClassic'], ['long', 'shipsLong']] },
    toggle('weapons', 'shipsWeapons'),
    toggle('mines', 'shipsMineOption'),
  ],
  init: () => ({
    ships: [[], []], mines: [[], []], shots: [[], []], scans: [[], []], used: [[], []],
    vertical: [false, false], armed: null, burn: null, blast: null,
  }),
  play(s, a, random) {
    const onSea = a >= 0 && a < SEA;
    if (placing(s)) {
      if (a === ROTATE) return s.opts.fleet === 'long' ? { ...s, vertical: s.vertical.with(s.turn, !s.vertical[s.turn]) } : null;
      if (a === RANDOM) return scatter(s, random);
      return onSea ? place(s, a) : null;
    }
    if (WEAPONS[a]) return arm(s, WEAPONS[a]);
    return onSea && !s.shots[s.turn].includes(a) ? fire(s, a) : null;
  },
  result: (s) => {
    if (placing(s)) return null;
    return sunk(s, 0) === spec(s).length ? 0 : sunk(s, 1) === spec(s).length ? 1 : null;
  },
  view: (s, me) => (placing(s) ? placeView(s, me) : fireView(s, me)),
};
