// The group games: one phone, no room and no connection. Pure rules; party-view.js draws them.
import { charades, headsup, taboo, teamDraw, threeStages } from './party-teams.js';
import { oddWord, spy } from './party-roles.js';
import { mafia } from './party-mafia.js';
import { fiveSeconds, mostLikely, nameCity, thisThat, truthDare, wordBomb } from './party-rounds.js';
import { button, line, main, who } from './party-kit.js';

export const PARTY = { charades, headsup, taboo, threeStages, teamDraw, wordBomb, spy, oddWord, mafia, truthDare, mostLikely, thisThat, nameCity, fiveSeconds };
export const MAX_PLAYERS = 20;

// `deck` is what the last match left unused, so a new match brings new cards first.
export function startMatch(key, players, opts, deck, ctx) {
  const game = PARTY[key];
  const usable = Array.isArray(deck) ? deck.filter((i) => Number.isInteger(i) && i >= 0 && i < game.cards) : [];
  return game.start({ key, players, opts, deck: usable, scores: players.map(() => 0) }, ctx);
}

// An action that does not belong to the current screen changes nothing.
export const act = (s, type, arg, ctx) => PARTY[s.key].acts[s.phase]?.[type]?.(s, arg, ctx) ?? s;

// [name, score] with the leader first.
export function standings(s) {
  const { low, teamed } = { low: PARTY[s.key].low, teamed: s.scores.length !== s.players.length };
  return s.scores
    .map((score, i) => ({ name: teamed ? ['partyTeam', { n: i + 1 }] : who(s, i), score }))
    .sort((a, b) => (low ? a.score - b.score : b.score - a.score));
}

function ending(s) {
  const ranks = standings(s);
  const best = ranks.filter((r) => r.score === ranks[0].score);
  const result = PARTY[s.key].ending?.(s)
    ?? [best.length === 1 ? line('word', 'partyWinner', { name: best[0].name }) : line('word', 'partyTie')];
  return { scores: true, lines: result, buttons: [main('again', 'again'), button('partyChange', 'change')] };
}

export const view = (s) => (s.phase === 'over' ? ending(s) : PARTY[s.key].views[s.phase](s));
