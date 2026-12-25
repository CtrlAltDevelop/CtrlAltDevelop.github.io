import { defaults } from './board.js';

export const HANDS = ['rock', 'paper', 'scissors', 'lizard', 'spock'];
const BEATS = {
  rock: ['scissors', 'lizard'],
  paper: ['rock', 'spock'],
  scissors: ['paper', 'lizard'],
  lizard: ['paper', 'spock'],
  spock: ['rock', 'scissors'],
};
const GOLD_CHANCE = 0.25;

// The first choice of each option is the default: today's game.
export const OPTIONS = [
  { key: 'hands', label: 'rpsHands', choices: [[3, 'rpsHands3'], [5, 'rpsHands5']] },
  { key: 'target', label: 'rpsTarget', choices: [[0, 'rpsEndless'], [5, 'rpsTo5']] },
  { key: 'gold', label: 'rpsGold', choices: [[false, 'rpsOff'], [true, 'rpsOn']] },
  { key: 'spy', label: 'rpsSpy', choices: [[false, 'rpsOff'], [true, 'rpsOn']] },
  { key: 'bluff', label: 'rpsBluff', choices: [[false, 'rpsOff'], [true, 'rpsOn']] },
];

// 0: draw, 1: a wins, -1: b wins.
export const judge = (a, b) => (a === b ? 0 : BEATS[a].includes(b) ? 1 : -1);

export const handsOf = (state) => HANDS.slice(0, state.opts.hands);
const rollGold = (opts, random) => opts.gold && random() < GOLD_CHANCE;

// Players are 0 (host) and 1 (guest); every pair below is indexed by player.
export const newMatch = (opts = defaults(OPTIONS), random = Math.random) => ({
  opts,
  round: 1,
  gold: rollGold(opts, random), // this round is worth double
  picks: [null, null],
  previous: [null, null], // a hand may not be repeated at once
  claims: [null, null], // what each said they would play
  spying: [false, false],
  spied: [false, false], // the once-a-match spy is used up
  wins: [0, 0],
  last: null,
});

// The player who reached the target, or null while the match runs.
export const winnerOf = ({ opts, wins }) =>
  (opts.target && Math.max(...wins) >= opts.target ? (wins[0] > wins[1] ? 0 : 1) : null);

// Returns the same state when the choice is not allowed.
export function pick(state, player, hand, random = Math.random) {
  const { picks, previous, wins, gold, round, claims } = state;
  if (winnerOf(state) !== null || picks[player] || previous[player] === hand || !handsOf(state).includes(hand)) return state;
  const both = picks.with(player, hand);
  if (!both[1 - player]) return { ...state, picks: both };
  const result = judge(both[0], both[1]);
  const points = gold ? 2 : 1;
  return {
    ...state,
    round: round + 1,
    gold: rollGold(state.opts, random),
    picks: [null, null],
    previous: both,
    claims: [null, null],
    spying: [false, false],
    wins: wins.map((w, p) => w + (result === (p === 0 ? 1 : -1) ? points : 0)),
    last: { n: round, picks: both, claims, result, points },
  };
}

// See the other hand as soon as it is chosen. Both cannot sit waiting for each other.
export function canSpy(state, player) {
  const foe = 1 - player;
  return !!state.opts.spy && winnerOf(state) === null && !state.spied[player] && !state.picks[player]
    && !(state.spying[foe] && !state.picks[foe]);
}

export const spy = (state, player) => (canSpy(state, player)
  ? { ...state, spying: state.spying.with(player, true), spied: state.spied.with(player, true) }
  : state);

const canClaim = (state, player) =>
  !!state.opts.bluff && winnerOf(state) === null && !state.picks[player] && !state.claims[player];

// Announce a hand before choosing; it may be a lie.
export const claim = (state, player, hand) => (canClaim(state, player) && handsOf(state).includes(hand)
  ? { ...state, claims: state.claims.with(player, hand) }
  : state);

// What one player may see: the other's choice only after the round, or through their own spy.
export function view(state, me) {
  const foe = 1 - me;
  const { last, opts } = state;
  const over = winnerOf(state);
  return {
    hands: handsOf(state),
    target: opts.target,
    gold: !!state.gold && over === null,
    mine: state.picks[me],
    blocked: state.previous[me],
    spy: opts.spy ? {
      can: canSpy(state, me),
      watching: state.spying[me],
      seen: state.spying[me] ? state.picks[foe] : null,
      watched: state.spying[foe],
    } : null,
    claim: opts.bluff ? { can: canClaim(state, me), mine: state.claims[me], theirs: state.claims[foe] } : null,
    score: [state.wins[me], state.wins[foe]],
    last: last && {
      n: last.n,
      mine: last.picks[me],
      theirs: last.picks[foe],
      claim: last.claims[foe],
      result: (me === 0 ? last.result : -last.result) || 0,
      points: last.points,
    },
    over: over === null ? null : over === me,
  };
}
