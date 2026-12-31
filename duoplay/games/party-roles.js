// Hidden roles passed round on one phone: the spy, and the player whose word is different.
import { ODD, PLACES } from './party-cards.js';
import { button, choice, drawCard, line, main, playerButtons, shuffle, who } from './party-kit.js';

const TWO_SPIES_FROM = 6;

// `card` is what a player sees; `spy` adds the talking clock and the spy's guess at the place.
function hiddenRole({ min, cards, options, spy, reveal, card }) {
  function newRound(s, { random }) {
    const [secret, deck] = drawCard(s, cards, random);
    const order = shuffle(s.players.map((_, i) => i), random);
    const count = spy && s.opts.spies === 2 && s.players.length >= TWO_SPIES_FROM ? 2 : 1;
    return { ...s, deck, secret, bad: order.slice(0, count), first: Math.floor(random() * order.length), swap: random() < 0.5, at: 0, shown: false, phase: 'pass' };
  }
  const finish = (s, caught) => ({
    ...s, caught, phase: 'result',
    scores: s.scores.map((n, i) => n + (s.bad.includes(i) ? (caught ? 0 : 2) : Number(caught))),
  });
  const talk = (s, now) => ({ ...s, phase: 'talk', until: spy ? now + s.opts.minutes * 60000 : null });
  const toVote = (s) => ({ ...s, phase: 'vote' });
  const names = (s) => s.bad.map((i) => line('word', 'partyWho', { name: who(s, i) }));

  return {
    min,
    cards,
    options,
    start: newRound,
    acts: {
      pass: { show: (s) => ({ ...s, phase: 'see' }) },
      see: { hide: (s, _, { now }) => (s.at + 1 < s.players.length ? { ...s, at: s.at + 1, phase: 'pass' } : talk(s, now)) },
      talk: { vote: toVote, time: toVote },
      vote: {
        pick(s, i) {
          const caught = s.bad.includes(i);
          return spy && caught ? { ...s, accused: i, phase: 'guess' } : finish({ ...s, accused: i }, caught);
        },
      },
      guess: {
        open: (s) => ({ ...s, shown: true }),
        right: (s) => finish(s, false),
        wrong: (s) => finish(s, true),
      },
      result: { next: (s, _, ctx) => newRound(s, ctx), finish: (s) => ({ ...s, phase: 'over' }) },
    },
    views: {
      pass: (s) => ({ lines: [line('big', 'partyGive', { name: who(s, s.at) }), line('text', 'partyOnlyYou')], buttons: [main('partyShow', 'show')] }),
      see: (s) => ({ lines: card(s), buttons: [main('partyHide', 'hide')] }),
      talk: (s) => ({
        clock: spy ? { until: s.until } : undefined,
        lines: [line('big', spy ? 'partySpyTalk' : 'partyOddTalk'), line('text', 'partyFirst', { name: who(s, s.first) })],
        more: spy ? { key: 'partyPlaces', items: PLACES.map((_, i) => `partyPlace${i}`) } : undefined,
        buttons: [main('partyVote', 'vote')],
      }),
      vote: (s) => ({ lines: [line('big', 'partyVoteNow'), line('text', 'partyVoteNote')], buttons: playerButtons(s, 'pick') }),
      guess: (s) => ({
        lines: [line('big', 'partySpyCaught', { name: who(s, s.accused) }), ...(s.shown ? reveal(s) : [line('text', 'partySpyGuess')])],
        more: s.shown ? undefined : { key: 'partyPlaces', items: PLACES.map((_, i) => `partyPlace${i}`) },
        buttons: s.shown ? [main('partyGuessWrong', 'wrong'), button('partyGuessRight', 'right')] : [main('partyShowPlace', 'open')],
      }),
      result: (s) => ({
        scores: true,
        lines: [line('big', s.caught ? 'partyGroupWins' : spy ? 'partySpyWins' : 'partyOddWins'), line('text', spy ? 'partySpyWas' : 'partyOddWas'), ...names(s), ...reveal(s)],
        buttons: [main('partyNextRound', 'next'), button('partyFinish', 'finish')],
      }),
    },
  };
}

const oddKeys = (s) => (s.swap ? ['partyOddB', 'partyOddA'] : ['partyOddA', 'partyOddB']).map((prefix) => `${prefix}${s.secret}`);

export const spy = hiddenRole({
  min: 3,
  cards: PLACES.length,
  spy: true,
  options: [choice('minutes', 'partyMinutes', [5, 3, 8]), choice('spies', 'partySpies', [1, 2])],
  card: (s) => (s.bad.includes(s.at)
    ? [line('word', 'partyYouSpy'), line('text', 'partyYouSpyNote')]
    : [line('text', 'partyPlaceIs'), line('word', `partyPlace${s.secret}`), line('text', 'partyPlaceNote')]),
  reveal: (s) => [line('text', 'partyPlaceIs'), line('word', `partyPlace${s.secret}`)],
});

export const oddWord = hiddenRole({
  min: 4,
  cards: ODD.length,
  options: [],
  // The odd player gets no hint: finding out is part of the game.
  card: (s) => [line('text', 'partyYourWord'), line('word', oddKeys(s)[Number(s.bad.includes(s.at))])],
  reveal: (s) => [line('text', 'partyBothWords', { common: [oddKeys(s)[0]], odd: [oddKeys(s)[1]] })],
});
