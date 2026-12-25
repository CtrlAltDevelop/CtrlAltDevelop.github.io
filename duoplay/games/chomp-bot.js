import { range } from './board.js';
import { turnBot, pickSolved } from './bot-search.js';

const SLIP = { easy: 0.7, normal: 0.25 };
const known = new Map();

// What is left is the first `rows[r]` squares of each row, and a bite cuts its row and every one below.
export function bites({ rows, width, poison, gold }) {
  return rows.flatMap((length, r) => range(length).map((c) => {
    const eats = (i) => i >= 0 && r <= Math.floor(i / width) && c <= i % width && i % width < rows[Math.floor(i / width)];
    const golden = eats(gold);
    return {
      a: r * width + c,
      dies: poison.some(eats),
      golden,
      next: { rows: rows.map((n, y) => (y < r ? n : Math.min(n, c))), width, poison, gold: golden ? -1 : gold },
    };
  }));
}

// Eating the golden square means moving again.
const winning = (m) => !m.dies && (m.golden ? canWin(m.next) : !canWin(m.next));

export function canWin(p) {
  const key = `${p.rows}|${p.width}|${p.poison}|${p.gold}`;
  if (!known.has(key)) known.set(key, bites(p).some(winning));
  return known.get(key);
}

export default function createBot({ level, random }) {
  return turnBot(random, ({ view }) => {
    const width = view.cols;
    const position = {
      width,
      rows: range(view.cells.length / width).map((r) => view.cells.slice(r * width, (r + 1) * width).filter((c) => c.t).length),
      poison: view.cells.flatMap((c, i) => (c.t === '☠️' ? [i] : [])),
      gold: view.cells.findIndex((c) => c.k === 'gold'),
    };
    const move = pickSolved(bites(position), { wins: winning, loses: (m) => m.dies, slip: SLIP[level], random });
    return move ? [move.a] : [];
  });
}
