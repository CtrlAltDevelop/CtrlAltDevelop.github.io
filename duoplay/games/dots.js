import { range, other, DISC, most, shuffle } from './board.js';
import { ui } from './dots-view.js';

// Dots and boxes on a (2N+1) grid: odd-sum positions are edges, odd/odd are boxes.
const widthOf = (board) => Math.sqrt(board.length);
const isEdge = (i, w) => ((i % w) + Math.floor(i / w)) % 2 === 1;
const isBox = (i, w) => (i % w) % 2 === 1 && Math.floor(i / w) % 2 === 1;
const sides = (i, w) => [i - 1, i + 1, i - w, i + w];
const boxesOf = (w) => range(w * w).filter((i) => isBox(i, w));
const edgesOf = (w) => range(w * w).filter((i) => isEdge(i, w));

const ERASE = -2;
const CHAIN = 3; // boxes in one turn for a bonus point
const SHARE = 8; // one golden box and one bomb box for every this many boxes

// A drawn line can be erased while it is no side of a claimed box.
const erasable = (board, i) => board[i] !== null
  && boxesOf(widthOf(board)).every((b) => board[b] === null || !sides(b, widthOf(board)).includes(i));
const canErase = (s) => !!s.opts.eraser && s.erasers[s.turn] > 0 && edgesOf(widthOf(s.board)).some((i) => erasable(s.board, i));

const worth = (s, box) => (s.gold?.includes(box) ? 2 : s.traps?.includes(box) ? -1 : 1);
const score = (s, who) => boxesOf(widthOf(s.board))
  .filter((i) => s.board[i] === who)
  .reduce((sum, i) => sum + worth(s, i), s.bonus?.[who] ?? 0);

const erase = (s, a) => ({
  ...s,
  board: s.board.with(a, null),
  erasers: s.erasers.with(s.turn, 0),
  armed: false,
  streak: 0,
  turn: other(s.turn),
});

function draw(s, a) {
  const w = widthOf(s.board);
  const drawn = s.board.with(a, s.turn);
  const closed = boxesOf(w).filter((i) => drawn[i] === null && sides(i, w).every((e) => drawn[e] !== null));
  const board = drawn.map((v, i) => (closed.includes(i) ? s.turn : v));
  const before = s.streak ?? 0;
  const streak = closed.length ? before + closed.length : 0;
  const won = s.opts.chain && closed.length ? Math.floor(streak / CHAIN) - Math.floor(before / CHAIN) : 0;
  return {
    ...s,
    board,
    streak,
    armed: false,
    bonus: won ? s.bonus.with(s.turn, s.bonus[s.turn] + won) : s.bonus,
    turn: closed.length ? s.turn : other(s.turn),
  };
}

function boxCell(s, v, i) {
  const gold = s.gold?.includes(i);
  const trap = v !== null && s.traps?.includes(i); // a bomb stays hidden until its box is closed
  const t = v === null ? (gold ? '★' : '') : DISC[v];
  const k = ['box', gold && 'gold', trap && 'trap'].filter(Boolean).join(' ');
  const label = (gold && 'dotsGoldBox') || (trap && 'dotsBombBox');
  return {
    t,
    k,
    ...(label && { label: [label, { n: i + 1, v: v === null ? '' : t }] }),
    ...(v !== null && (gold || trap) && { badge: gold ? '×2' : '💣' }),
  };
}

function edgeCell(s, v, i) {
  const t = (i % widthOf(s.board)) % 2 === 1 ? '━' : '┃';
  if (v === null) return { t, k: 'edge', a: i };
  const open = s.armed && erasable(s.board, i);
  // A timeout draws a line; it never erases one.
  return {
    t,
    k: `edge p${v}${open ? ' erasable' : ''}`,
    a: open ? i : null,
    ...(open && { noAuto: true, label: ['dotsEraseEdge', { n: i + 1 }] }),
  };
}

const toggle = (key, label) => ({ key, label, choices: [[false, 'dotsOff'], [true, 'dotsOn']] });

export const dots = {
  colored: true,
  ui,
  options: [
    { key: 'size', label: 'dotsSize', choices: [[4, 'dotsSize4'], [3, 'dotsSize3'], [5, 'dotsSize5'], [6, 'dotsSize6']] },
    toggle('gold', 'dotsGold'),
    toggle('bombs', 'dotsBombs'),
    toggle('chain', 'dotsChain'),
    toggle('eraser', 'dotsEraser'),
  ],
  init(random, { size = 4, gold, bombs } = {}) {
    const w = 2 * size + 1;
    const spots = gold || bombs ? shuffle(boxesOf(w), random) : [];
    const each = Math.ceil((size * size) / SHARE);
    return {
      board: Array(w * w).fill(null),
      gold: gold ? spots.slice(0, each) : [],
      traps: bombs ? spots.slice(each, 2 * each) : [],
      bonus: [0, 0],
      streak: 0,
      erasers: [1, 1],
      armed: false,
    };
  },
  play(s, a) {
    if (a === ERASE) return canErase(s) ? { ...s, armed: !s.armed } : null;
    const w = widthOf(s.board);
    if (a < 0 || a >= w * w || !isEdge(a, w)) return null;
    if (s.board[a] === null) return draw(s, a);
    return s.armed && erasable(s.board, a) ? erase(s, a) : null;
  },
  result(s) {
    if (edgesOf(widthOf(s.board)).some((i) => s.board[i] === null)) return null;
    return most(score(s, 0), score(s, 1));
  },
  view(s, me) {
    const w = widthOf(s.board);
    const boxes = boxesOf(w).length;
    const points = s.opts.gold || s.opts.bombs || s.opts.chain;
    const mine = me === s.turn;
    return {
      cols: w,
      cells: s.board.map((v, i) => {
        if (isBox(i, w)) return boxCell(s, v, i);
        return isEdge(i, w) ? edgeCell(s, v, i) : { t: '•', k: 'dot' };
      }),
      meters: [{
        key: points ? 'meterPoints' : 'meterBoxes',
        mine: score(s, me),
        theirs: score(s, other(me)),
        max: boxes + (s.gold?.length ?? 0) + (s.opts.chain ? Math.floor(boxes / CHAIN) : 0),
      }],
      panels: s.opts.chain ? [{ t: ['dotsBonus', { mine: s.bonus[me], theirs: s.bonus[other(me)] }] }] : [],
      actions: s.opts.eraser ? [{ a: ERASE, t: ['dotsErase'], pressed: mine && s.armed, disabled: !mine || !canErase(s) }] : [],
      info: ['dotsInfo'],
    };
  },
};
