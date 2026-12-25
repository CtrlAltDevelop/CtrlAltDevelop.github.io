// The pure part of the features shared by all games: looks, bets, medals, the record and the series.
export const AVATARS = ['', '🦊', '🐼', '🐸', '🦁', '🐙', '🤖', '👻', '🦄']; // '' keeps the usual face
// [colour, string key]; '' keeps the usual colour.
export const COLORS = [['', 'lookDefault'], ['#8b5cf6', 'lookPurple'], ['#2f80ed', 'lookBlue'],
  ['#e8710a', 'lookOrange'], ['#2e9e44', 'lookGreen'], ['#e5484d', 'lookRed']];
export const BETS = ['betNone', 'betJoke', 'betSong', 'betCompliment', 'betVoice', 'betTea', 'betFace'];
export const MEDALS = ['medalFirst', 'medalStreak', 'medalFast', 'medalExplorer', 'medalChampion'];
export const SERIES_WINS = 3;
export const ROBOT = '🤖'; // the robot's name in the record
export const SERIES_GAMES = 5;

const FAST_MS = 60000;
const STREAK = 3;
const EXPLORER_GAMES = 5;
const MAX_FRIENDS = 20;
const NAME_MAX = 20;

const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
export const pickIndex = (list, i) => (Number.isInteger(i) && i >= 0 && i < list.length ? i : 0);
export const sanitizeLook = (look) => ({ avatar: pickIndex(AVATARS, look?.avatar), color: pickIndex(COLORS, look?.color) });

// What this device remembers. Storage can hold anything, so every field is checked.
export const sanitizeStats = (saved) => ({
  friends: (Array.isArray(saved?.friends) ? saved.friends : []).filter((f) => typeof f?.name === 'string').slice(0, MAX_FRIENDS)
    .map((f) => ({ name: f.name.slice(0, NAME_MAX), win: count(f.win), loss: count(f.loss), draw: count(f.draw) })),
  wins: count(saved?.wins),
  streak: count(saved?.streak),
  games: Array.isArray(saved?.games) ? saved.games.filter((g) => typeof g === 'string') : [],
  medals: MEDALS.filter((m) => Array.isArray(saved?.medals) && saved.medals.includes(m)),
});

export const award = (stats, ...medals) => ({ ...stats, medals: MEDALS.filter((m) => stats.medals.includes(m) || medals.includes(m)) });

// One finished match against `foe`; `result` is 'win', 'loss' or 'draw'. The latest friend goes first.
export function addResult(stats, { result, game, foe, ms }) {
  const old = stats.friends.find((f) => f.name === foe) ?? { name: foe, win: 0, loss: 0, draw: 0 };
  const friends = [{ ...old, [result]: old[result] + 1 }, ...stats.friends.filter((f) => f !== old)].slice(0, MAX_FRIENDS);
  if (result !== 'win') return { ...stats, friends, streak: 0 };
  const next = { ...stats, friends, wins: stats.wins + 1, streak: stats.streak + 1, games: [...new Set([...stats.games, game])] };
  return award(next, ...[
    'medalFirst',
    next.streak >= STREAK && 'medalStreak',
    ms < FAST_MS && 'medalFast',
    next.games.length >= EXPLORER_GAMES && 'medalExplorer',
  ]);
}

// A random game, not the one on screen and, while any are left, not one already played.
function draw(games, used, current, random) {
  const others = games.filter((g) => g !== current);
  const unused = others.filter((g) => !used.includes(g));
  const pool = unused.length ? unused : others;
  return pool[Math.floor(random() * pool.length)];
}

// Player 0 is the host, player 1 the guest. `counted`: the current game has given its result.
export function newSeries(games, current, random = Math.random) {
  const game = draw(games, [], current, random);
  return { score: [0, 0], played: 0, game, used: [game], counted: false, winner: null };
}

export function nextGame(series, games, current, random = Math.random) {
  const game = draw(games, series.used, current, random);
  return { ...series, game, used: [...series.used, game], counted: false };
}

// First to three wins; after five games whoever leads. Level after five: play on until someone leads.
export function recordSeries(series, winner) {
  if (series.counted || series.winner !== null) return series;
  const score = winner === 'draw' ? series.score : series.score.with(winner, series.score[winner] + 1);
  const played = series.played + 1;
  const lead = score[0] === score[1] ? null : Number(score[1] > score[0]);
  const over = lead !== null && (score[lead] >= SERIES_WINS || played >= SERIES_GAMES);
  return { ...series, score, played, counted: true, winner: over ? lead : null };
}

// A series from storage or from the other player.
export function sanitizeSeries(saved, games) {
  if (!games.includes(saved?.game)) return null;
  return {
    score: [count(saved.score?.[0]), count(saved.score?.[1])],
    played: count(saved.played),
    game: saved.game,
    used: Array.isArray(saved.used) ? saved.used.filter((g) => games.includes(g)) : [saved.game],
    counted: saved.counted === true,
    winner: [0, 1].includes(saved.winner) ? saved.winner : null,
  };
}
