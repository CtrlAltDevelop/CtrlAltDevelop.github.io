import { range, DISC, BLOCKED } from './board.js';
import { obstruct } from './obstruct.js';
import { turnBot, turns, lookAhead } from './bot-search.js';

// Deep on purpose: the budget stops it early on an open board, and the end is searched to the last mark.
const LEVEL = { easy: { depth: 1, slip: 0.5 }, normal: { depth: 8, slip: 0.1 } };
const SMALL = -2;
const ERASE = -3;
const POWERS = [[SMALL, 'small'], [ERASE, 'eraser']];

const expand = (s) => turns(obstruct, s, [
  [], ...POWERS.filter(([, power]) => s.opts[power]).map(([a]) => [a]),
], range(s.board.length));

// Short of seeing the end, all there is to go on is holding on to the powers.
const value = (s, me) => s.used.reduce((sum, u) => sum + (u.endsWith(me) ? -1 : 1), 0);

function read(view, foeUsed) {
  const buttons = POWERS.map(([a, power]) => [power, view.actions.find((x) => x.a === a)]);
  return {
    turn: 1,
    opts: { size: view.cols, small: !!buttons[0][1], eraser: !!buttons[1][1] },
    board: view.cells.map((c) => (c.t === '✖' ? BLOCKED : DISC.includes(c.t) ? DISC.indexOf(c.t) : null)),
    small: view.cells.flatMap((c, i) => (c.k.includes('small') ? [i] : [])),
    used: [...foeUsed, ...buttons.filter(([, b]) => b?.disabled).map(([power]) => `${power}1`)],
    arm: buttons.find(([, b]) => b?.pressed)?.[0] ?? null,
  };
}

export default function createBot({ level, random }) {
  let before = [];
  let foeUsed = [];
  let mover = null; // whose turn it was in the position before
  const watch = ({ view, turn }, fresh) => {
    if (fresh) foeUsed = [];
    else if (mover === 0) {
      const changed = view.cells.flatMap((c, i) => (c.t !== before[i].t ? [[c, before[i]]] : []));
      if (changed.some(([, was]) => DISC.includes(was.t))) foeUsed = [...foeUsed, 'eraser0'];
      if (changed.some(([now]) => now.t === DISC[0] && now.k.includes('small'))) foeUsed = [...foeUsed, 'small0'];
    }
    [before, mover] = [view.cells, turn];
  };
  const think = ({ view }) => lookAhead({ rules: obstruct, state: read(view, foeUsed), expand, value, random, ...LEVEL[level] });
  return turnBot(random, think, watch);
}
