import { range } from './board.js';
import { sticks } from './sticks.js';
import { turnBot, turns, pickSolved } from './bot-search.js';

const SLIP = { easy: 0.7, normal: 0.25 };
const ADD = -2;
const known = new Map(); // position -> can the player to move force a win

const expand = (s) => turns(sticks, s, [[]], s.piles.flatMap((_, p) => [ADD - p, ...[1, 2, 3, 5].map((n) => p * 10 + n)]));
// Whether this child is a win for the player who moved into it.
const winsFor = (who, next) => {
  const r = sticks.result(next);
  if (r !== null) return r === who;
  return next.turn === who ? canWin(next) : !canWin(next);
};

function canWin(s) {
  const key = [
    s.piles, s.fire?.pile, s.fire?.at, s.burn === null ? '' : s.burn === s.turn,
    s.ban && s.ban.by !== s.turn ? s.ban.n : '', s.added[s.turn], s.added[1 - s.turn], s.opts.add, s.opts.norepeat,
  ].join();
  if (!known.has(key)) known.set(key, expand(s).some(([, next]) => winsFor(s.turn, next)));
  return known.get(key);
}

export default function createBot({ level, random }) {
  let foeAdded = false;
  let mover = null; // whose turn it was in the position before
  const watch = ({ view, turn }, fresh) => {
    if (fresh) foeAdded = false;
    else if (mover === 0 && view.last?.add) foeAdded = true;
    mover = turn;
  };
  const think = ({ view, opts }) => {
    const note = (key) => view.panels.find((n) => n.t[0] === key);
    const ban = note('sticksBanMe');
    const state = {
      turn: 1,
      opts: { ...opts, add: view.actions.length > 0 },
      piles: view.piles,
      fire: view.fire,
      burn: note('sticksBurnFoe') ? 0 : note('sticksBurnMe') ? 1 : null,
      ban: ban ? { by: 0, n: ban.t[1].n } : null,
      added: [foeAdded, range(view.actions.length).every((i) => view.actions[i].disabled)],
      taker: null,
    };
    return pickSolved(expand(state), {
      wins: ([, next]) => winsFor(1, next),
      loses: ([, next]) => sticks.result(next) === 0,
      slip: SLIP[level],
      random,
    })?.[0] ?? [];
  };
  return turnBot(random, think, watch);
}
