// Shared by the group games, which run on one phone passed around the group.
// A game: { min, cards, options, start(s, ctx), acts: { phase: { type(s, arg, ctx) } }, views: { phase(s) } }.
// `s` is plain data, so a reloaded page carries on; `ctx` is { random, now }.
// A view: { lines, buttons, rows, more, canvas, clock } and nothing in it touches the page.
export const line = (kind, key, params) => ({ kind, key, params });
export const button = (key, type, { arg, params, kind = '' } = {}) => ({ key, type, arg, params, kind });
export const main = (key, type, params) => button(key, type, { params, kind: 'again' });

export const who = (s, i) => s.players[i] || ['partyPlayer', { n: i + 1 }];
export const add = (scores, i, n) => scores.with(i, scores[i] + n);
export const pickOne = (list, random) => list[Math.floor(random() * list.length)];

export function shuffle(list, random) {
  return list
    .map((item) => [random(), item])
    .sort(([a], [b]) => a - b)
    .map(([, item]) => item);
}

// The next card that fits. When none is left, the fitting ones are shuffled back in.
export function drawCard(s, count, random, fits = () => true) {
  const all = Array.from({ length: count }, (_, i) => i).filter(fits);
  const deck = s.deck.some(fits) ? s.deck : [...s.deck, ...shuffle(all, random)];
  const at = deck.findIndex(fits);
  return [deck[at], deck.toSpliced(at, 1)];
}

export const playerButtons = (s, type, fits = () => true) =>
  s.players.flatMap((_, i) => (fits(i) ? [button('partyWho', type, { arg: i, params: { name: who(s, i) } })] : []));

export const choice = (key, label, values) => ({ key, label, choices: values.map((v) => (Array.isArray(v) ? v : [v, String(v)])) });
