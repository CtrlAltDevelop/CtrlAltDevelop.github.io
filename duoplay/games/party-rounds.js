// Quick rounds for the whole group: word bomb, truth or dare, who is most likely, this or that, name-city and five seconds.
import { DARE_CARDS, EITHER, FIVES, LETTERS, MOST, TOPICS, TRUTHS } from './party-cards.js';
import { add, button, choice, drawCard, line, main, pickOne, playerButtons, who } from './party-kit.js';

const FUSE = { short: [10, 30], long: [20, 60] };
const FIVE_MS = 5000;
const SMALLEST_STEP = 5;
const over = (s) => ({ ...s, phase: 'over' });
const roundText = (s) => line('text', 'partyRound', { n: s.round + 1, all: s.opts.rounds });
const nextRound = (s, go) => (s.round + 1 >= s.opts.rounds ? over(s) : go({ ...s, round: s.round + 1 }));

export const wordBomb = {
  min: 3,
  cards: TOPICS.length,
  low: true, // the fewest bangs wins
  options: [choice('rounds', 'partyRounds', [5, 3, 10]), choice('fuse', 'partyFuse', [['short', 'partyFuseShort'], ['long', 'partyFuseLong']])],
  start: (s, { random }) => ({ ...s, round: 0, at: Math.floor(random() * s.players.length), phase: 'ready' }),
  acts: {
    ready: {
      go(s, _, { random, now }) {
        const [card, deck] = drawCard(s, TOPICS.length, random);
        const [from, to] = FUSE[s.opts.fuse];
        return { ...s, card, deck, until: now + (from + random() * (to - from)) * 1000, phase: 'play' };
      },
    },
    play: {
      pass: (s) => ({ ...s, at: (s.at + 1) % s.players.length }),
      time: (s) => ({ ...s, scores: add(s.scores, s.at, 1), phase: 'bang' }),
    },
    bang: { next: (s) => nextRound(s, (n) => ({ ...n, phase: 'ready' })) },
  },
  views: {
    ready: (s) => ({ scores: true, lines: [roundText(s), line('big', 'partyGive', { name: who(s, s.at) }), line('text', 'partyBombNote')], buttons: [main('partyLight', 'go')] }),
    play: (s) => ({
      clock: { until: s.until, hidden: true },
      lines: [line('word', `partyTopic${s.card}`), line('big', 'partyWho', { name: who(s, s.at) })],
      buttons: [main('partyPass', 'pass', { name: who(s, (s.at + 1) % s.players.length) })],
    }),
    bang: (s) => ({ lines: [line('word', 'partyBang'), line('big', 'partyBangOn', { name: who(s, s.at) })], buttons: [main('partyNext', 'next')] }),
  },
};

const someoneElse = (s, random) => pickOne(s.players.map((_, i) => i).filter((i) => i !== s.at), random);
const dare = (fits) => (s, _, { random }) => {
  const [card, deck] = drawCard(s, DARE_CARDS.length, random, fits);
  return { ...s, card, deck, phase: 'task' };
};
export const truthDare = {
  min: 3,
  cards: DARE_CARDS.length,
  options: [],
  start: (s, { random }) => ({ ...s, at: Math.floor(random() * s.players.length), phase: 'choose' }),
  acts: {
    choose: { truth: dare((i) => i < TRUTHS.length), dare: dare((i) => i >= TRUTHS.length), finish: over },
    task: {
      done: (s, _, { random }) => ({ ...s, scores: add(s.scores, s.at, 1), at: someoneElse(s, random), phase: 'choose' }),
      refuse: (s, _, { random }) => ({ ...s, at: someoneElse(s, random), phase: 'choose' }),
    },
  },
  views: {
    choose: (s) => ({
      scores: true,
      lines: [line('word', 'partyWho', { name: who(s, s.at) }), line('text', 'partyTruthOrDare')],
      buttons: [main('partyTruth', 'truth'), main('partyDareButton', 'dare'), button('partyFinish', 'finish')],
    }),
    task: (s) => ({
      lines: [line('text', 'partyWho', { name: who(s, s.at) }), line('word', `partyDare${s.card}`)],
      buttons: [main('partyDone', 'done'), button('partyRefuse', 'refuse')],
    }),
  },
};

const ask = (count) => (s, { random }) => {
  const [card, deck] = drawCard(s, count, random);
  return { ...s, card, deck, phase: 'ask' };
};
const askMost = ask(MOST.length);
export const mostLikely = {
  min: 3,
  cards: MOST.length,
  options: [choice('rounds', 'partyRounds', [10, 5, 20])],
  start: (s, ctx) => askMost({ ...s, round: 0 }, ctx),
  acts: {
    ask: {
      pick: (s, i, ctx) => nextRound({ ...s, scores: add(s.scores, i, 1) }, (n) => askMost(n, ctx)),
      swap: (s, _, ctx) => askMost(s, ctx),
    },
  },
  views: {
    ask: (s) => ({
      lines: [roundText(s), line('word', 'partyMostAsk', { what: [`partyMost${s.card}`] }), line('text', 'partyMostNote')],
      buttons: [...playerButtons(s, 'pick'), button('partySwap', 'swap')],
    }),
  },
};

const askEither = ask(EITHER.length);
export const thisThat = {
  min: 3,
  cards: EITHER.length,
  options: [choice('rounds', 'partyRounds', [10, 5, 20])],
  start: (s, ctx) => askEither({ ...s, round: 0 }, ctx),
  acts: {
    ask: { mark: (s) => ({ ...s, sides: s.players.map(() => 0), phase: 'mark' }), swap: (s, _, ctx) => askEither(s, ctx) },
    mark: {
      flip: (s, i) => ({ ...s, sides: s.sides.with(i, 1 - s.sides[i]) }),
      save(s, _, ctx) {
        const second = s.sides.filter(Boolean).length * 2 - s.sides.length; // above 0: most chose the second
        const scores = s.scores.map((n, i) => n + Number(second !== 0 && (second > 0) === (s.sides[i] === 1)));
        return nextRound({ ...s, scores }, (n) => askEither(n, ctx));
      },
    },
  },
  views: {
    ask: (s) => ({
      lines: [roundText(s), line('word', `partyEitherA${s.card}`), line('text', 'partyOr'), line('word', `partyEitherB${s.card}`), line('text', 'partyEitherNote')],
      buttons: [main('partyMark', 'mark'), button('partySwap', 'swap')],
    }),
    mark: (s) => ({
      lines: [line('big', 'partyMarkNote')],
      rows: s.players.map((_, i) => ({ key: 'partyWho', params: { name: who(s, i) }, buttons: [button(`partyEither${s.sides[i] ? 'B' : 'A'}${s.card}`, 'flip', { arg: i })] })),
      buttons: [main('partySave', 'save')],
    }),
  },
};

export const nameCity = {
  min: 2,
  cards: LETTERS.length,
  options: [choice('rounds', 'partyRounds', [5, 3, 10]), choice('seconds', 'partySeconds', [90, 60, 120, 180])],
  start: (s) => ({ ...s, round: 0, phase: 'ready' }),
  acts: {
    ready: {
      go(s, _, { random, now }) {
        const [card, deck] = drawCard(s, LETTERS.length, random);
        return { ...s, card, deck, until: now + s.opts.seconds * 1000, phase: 'play' };
      },
    },
    play: Object.fromEntries(['stop', 'time'].map((type) => [type, (s) => ({ ...s, points: s.players.map(() => 0), phase: 'count' })])),
    count: {
      add: (s, [i, n]) => ({ ...s, points: s.points.with(i, Math.max(0, s.points[i] + n)) }),
      save: (s) => nextRound({ ...s, scores: s.scores.map((n, i) => n + s.points[i]) }, (n) => ({ ...n, phase: 'ready' })),
    },
  },
  views: {
    ready: (s) => ({ scores: true, lines: [roundText(s), line('big', 'partyPaper'), line('text', 'partyColumns')], buttons: [main('partyLetterGo', 'go')] }),
    play: (s) => ({ clock: { until: s.until }, lines: [line('word', `partyLetter${s.card}`), line('text', 'partyColumns')], buttons: [main('partyStop', 'stop')] }),
    count: (s) => ({
      lines: [line('big', 'partyPoints'), line('text', 'partyPointsNote')],
      rows: s.players.map((_, i) => ({
        key: 'partyPointsOf', params: { name: who(s, i), n: s.points[i] },
        buttons: [-SMALLEST_STEP, SMALLEST_STEP, SMALLEST_STEP * 2].map((n) => button(n > 0 ? `+${n}` : `−${-n}`, 'add', { arg: [i, n] })),
      })),
      buttons: [main('partySave', 'save')],
    }),
  },
};

const askFive = (s, { random }) => {
  const [card, deck] = drawCard(s, FIVES.length, random);
  return { ...s, card, deck, phase: 'ready' };
};
const judge = (points) => (s, _, ctx) => {
  const next = { ...s, scores: add(s.scores, s.turn % s.players.length, points), turn: s.turn + 1 };
  return next.turn === s.players.length * s.opts.rounds ? over(next) : askFive(next, ctx);
};
const answering = (s) => ({ name: who(s, s.turn % s.players.length) });
export const fiveSeconds = {
  min: 2,
  cards: FIVES.length,
  options: [choice('rounds', 'partyRounds', [5, 3, 10])],
  start: (s, ctx) => askFive({ ...s, turn: 0 }, ctx),
  acts: {
    ready: { go: (s, _, { now }) => ({ ...s, until: now + FIVE_MS, phase: 'play' }), swap: (s, _, ctx) => askFive(s, ctx) },
    play: { time: (s) => ({ ...s, phase: 'judge' }) },
    judge: { yes: judge(1), no: judge(0) },
  },
  views: {
    ready: (s) => ({ scores: true, lines: [line('big', 'partyReadTo', answering(s)), line('word', 'partyFiveAsk', { what: [`partyFive${s.card}`] })], buttons: [main('partyFiveGo', 'go'), button('partySwap', 'swap')] }),
    play: (s) => ({ clock: { until: s.until }, lines: [line('big', 'partyWho', answering(s)), line('word', `partyFive${s.card}`)], buttons: [] }),
    judge: (s) => ({ lines: [line('big', 'partyDidIt', answering(s)), line('text', `partyFive${s.card}`)], buttons: [main('partyYes', 'yes'), button('partyNo', 'no')] }),
  },
};
