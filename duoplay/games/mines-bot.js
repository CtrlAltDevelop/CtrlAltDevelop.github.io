// Reads the numbers like a person: opens what is surely safe, flags what is surely mined, else guesses.
import { range, near, AROUND } from './board.js';

const SIZE = 6;
const [FLAG, SCAN] = [-2, -3];
const UNKNOWN_ODDS = 0.25; // when the number of mines is not told
const CARE = { easy: 0.35, normal: 0.9 }; // how often a move uses what the board says

const around = (i) => near(i, SIZE, SIZE, AROUND);
const isMine = (c) => c.t === '🚩' || c.t === '💥' || c.k === 'minesOwn' || c.badge === '⚠️';
const isOpen = (c) => c.k === 'dim';

// What the board tells for certain, and the chance of a mine on every other square.
export function read(cells, total) {
  const all = range(cells.length);
  let mines = new Set(all.filter((i) => isMine(cells[i])));
  let safe = new Set(all.filter((i) => isOpen(cells[i]) || cells[i].badge === '✓'));
  const numbers = all.filter((i) => isOpen(cells[i])).map((i) => ({ n: Number(cells[i].t), next: around(i) }));
  const unsure = (list) => list.filter((i) => !mines.has(i) && !safe.has(i));
  const left = ({ n, next }) => n - next.filter((i) => mines.has(i)).length;
  for (let changed = true; changed;) {
    changed = false;
    for (const clue of numbers) {
      const unknown = unsure(clue.next);
      if (!unknown.length || (left(clue) !== 0 && left(clue) !== unknown.length)) continue;
      if (left(clue) === 0) safe = new Set([...safe, ...unknown]);
      else mines = new Set([...mines, ...unknown]);
      changed = true;
    }
  }
  const base = total ? (total - mines.size) / unsure(all).length : UNKNOWN_ODDS;
  const odds = (i) => {
    const shares = numbers.filter((clue) => clue.next.includes(i)).map((clue) => left(clue) / unsure(clue.next).length);
    return shares.length ? Math.max(...shares) : base;
  };
  return { mines, safe, odds };
}

export default function createMinesBot({ level, random }) {
  const care = CARE[level] ?? CARE.normal;
  const one = (list) => list[Math.floor(random() * list.length)];
  const best = (list, score) => {
    const top = Math.max(...list.map(score));
    return one(list.filter((i) => score(i) === top));
  };

  function choose(view) {
    const free = view.cells.flatMap((c, i) => (c.a === null || c.a === undefined ? [] : [i]));
    if (view.phase === 'place') return one(free.filter((i) => view.cells[i].t !== '💣'));
    const { mines, safe, odds } = read(view.cells, view.info[1]?.n);
    const [flag, scan] = [FLAG, SCAN].map((a) => view.actions.find((x) => x.a === a));
    const surely = free.filter((i) => mines.has(i));
    // An armed tool is used, or put away when it has nothing to do.
    if (flag?.pressed) return surely.length ? one(surely) : FLAG;
    if (scan?.pressed) return best(free, (i) => [i, ...around(i)].filter((c) => !mines.has(c) && !safe.has(c)).length);
    const careful = random() < care;
    if (careful && flag && !flag.disabled && surely.length) return FLAG;
    const clear = free.filter((i) => safe.has(i));
    if (careful && clear.length) return one(clear);
    if (scan && !scan.disabled) return SCAN;
    const rest = free.filter((i) => !mines.has(i));
    return careful && rest.length ? best(rest, (i) => -odds(i)) : one(free);
  }

  return ({ view, can, result }) => {
    if (!view) return undefined;
    if (!can || result !== null) return [];
    return [{ send: { a: choose(view) } }];
  };
}
