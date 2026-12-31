// Word games against the clock: charades, word on your forehead, forbidden words, three stages and team drawing.
import { PARTY_WORDS, PARTY_CATEGORY, TABOO } from './party-cards.js';
import { add, button, choice, drawCard, line, main, shuffle, who } from './party-kit.js';

const COUNTDOWN_MS = 3000;
const STAGES = 3;
const DRAWABLE = ['animal', 'food', 'object', 'nature', 'job', 'place'];
const SECONDS = choice('seconds', 'partySeconds', [60, 90, 120, 30]);
const ROUNDS = choice('rounds', 'partyRounds', [3, 1, 2, 5]);
const TEAMS = choice('teams', 'partyTeams', [2, 3, 4]);
const category = (names) => choice('category', 'partyCategory', [['all', 'partyCat_all'], ...names.map((name) => [name, `partyCat_${name}`])]);

const members = (s, side) => s.players.map((_, i) => i).filter((i) => i % s.sides === side);
export const sideOf = (s) => s.turn % s.sides;
export const performer = (s) => {
  const team = members(s, sideOf(s));
  return team[Math.floor(s.turn / s.sides) % team.length];
};

// solo: every player scores alone. taboo, sketch, stages: what sets the other three apart.
function teamGame({ solo, taboo, sketch, stages, min, categories = [] }) {
  const cards = taboo ? TABOO.length : PARTY_WORDS.length;
  const wordKey = (word) => `${taboo ? 'partyTaboo' : 'partyWord'}${word}`;
  const fits = (s) => (i) => {
    if (taboo || stages) return true;
    const chosen = s.opts.category;
    return chosen === 'all' ? !sketch || DRAWABLE.includes(PARTY_CATEGORY[i]) : PARTY_CATEGORY[i] === chosen;
  };

  function nextWord(s, { random }) {
    if (stages) return { ...s, word: s.queue[0] };
    const [word, deck] = drawCard(s, cards, random, fits(s));
    return { ...s, word, deck, peek: !!sketch };
  }
  const begin = (s, ctx) => nextWord({
    ...s, phase: 'play', results: [], until: ctx.now + s.opts.seconds * 1000,
    queue: stages ? shuffle(s.left, ctx.random) : null,
  }, ctx);
  const record = (s, points) => ({ ...s, results: [...s.results, [s.word, points]] });

  function hit(s, _, ctx) {
    const done = record(s, 1);
    if (!stages) return nextWord(done, ctx);
    const queue = s.queue.slice(1);
    return queue.length ? nextWord({ ...done, queue }, ctx) : { ...done, phase: 'review' };
  }
  const skip = (s, _, ctx) => (stages
    ? nextWord({ ...s, queue: [...s.queue.slice(1), s.queue[0]] }, ctx)
    : nextWord(record(s, 0), ctx));

  // Points count only after the review, so a wrong tap can still be put right.
  function settle(s) {
    const total = s.results.reduce((sum, [, points]) => sum + points, 0);
    const next = { ...s, scores: add(s.scores, sideOf(s), total), turn: s.turn + 1, results: [], phase: 'ready' };
    if (!stages) return next.turn === s.sides * s.opts.rounds ? { ...next, phase: 'over' } : next;
    const solved = s.results.filter(([, points]) => points > 0).map(([word]) => word);
    const left = s.left.filter((word) => !solved.includes(word));
    if (left.length) return { ...next, left };
    return s.stage === STAGES ? { ...next, phase: 'over' } : { ...next, stage: s.stage + 1, left: s.all };
  }

  return {
    min,
    cards,
    solo: !!solo,
    options: [SECONDS, ...(stages ? [choice('words', 'partyWords', [20, 30, 40])] : [ROUNDS]), ...(solo ? [] : [TEAMS]), ...(categories.length ? [category(categories)] : [])],
    start(s, { random }) {
      const sides = solo ? s.players.length : Math.min(s.opts.teams, Math.floor(s.players.length / 2));
      const base = { ...s, sides, scores: Array(sides).fill(0), turn: 0, results: [], phase: 'ready' };
      if (!stages) return base;
      const drawn = Array.from({ length: s.opts.words }).reduce(({ all, deck }) => {
        const [word, rest] = drawCard({ deck }, cards, random, (i) => !all.includes(i));
        return { all: [...all, word], deck: rest };
      }, { all: [], deck: s.deck });
      return { ...base, deck: drawn.deck, all: drawn.all, left: drawn.all, stage: 1 };
    },
    acts: {
      ready: { go: (s, _, ctx) => (solo ? { ...s, phase: 'count', until: ctx.now + COUNTDOWN_MS } : begin(s, ctx)) },
      count: { time: (s, _, ctx) => begin(s, ctx) },
      play: {
        hit,
        skip,
        foul: (s, _, ctx) => nextWord(record(s, -1), ctx),
        seen: (s) => ({ ...s, peek: false }),
        time: (s) => ({ ...record(s, 0), phase: 'review' }), // the last word may still have been guessed
      },
      review: {
        fix: (s, i) => ({ ...s, results: s.results.map(([word, points], at) => [word, at === i ? Number(points <= 0) : points]) }),
        next: settle,
      },
    },
    views: {
      ready: (s) => ({
        scores: true,
        lines: [
          ...(stages ? [line('text', `partyStage${s.stage}`), line('text', 'partyLeft', { n: s.left.length })] : []),
          ...(solo ? [] : [line('text', 'partyTeamTurn', { team: ['partyTeam', { n: sideOf(s) + 1 }] })]),
          line('big', 'partyGive', { name: who(s, performer(s)) }),
          line('text', solo ? 'partyForehead' : 'partyOnlyYou'),
        ],
        buttons: [main('partyStart', 'go')],
      }),
      count: (s) => ({ lines: [line('big', 'partyOnForehead')], clock: { until: s.until }, buttons: [] }),
      play(s) {
        const clock = { until: s.until };
        if (s.peek) return { clock, lines: [line('text', 'partyDrawIt'), line('word', wordKey(s.word))], buttons: [main('partySeen', 'seen'), button('partySkip', 'skip')] };
        return {
          clock,
          canvas: !!sketch,
          lines: [
            ...(stages ? [line('text', `partyStage${s.stage}`)] : []),
            ...(sketch ? [] : [line('word', wordKey(s.word))]),
            ...(taboo ? [line('bad', `partyForbidden${s.word}`)] : []),
          ],
          buttons: [main('partyHit', 'hit'), button('partySkip', 'skip'), ...(taboo ? [button('partyFoul', 'foul')] : [])],
        };
      },
      review: (s) => ({
        lines: [line('big', 'partyReview'), line('text', 'partyReviewNote')],
        rows: s.results.map(([word, points], i) => ({ key: wordKey(word), buttons: [button(points > 0 ? '✓ +1' : points < 0 ? '✗ −1' : '✗ 0', 'fix', { arg: i })] })),
        buttons: [main('partyNext', 'next')],
      }),
    },
  };
}

const LIVELY = ['animal', 'job', 'action', 'place', 'film', 'saying', 'food', 'object'];
export const charades = teamGame({ min: 4, categories: LIVELY });
export const headsup = teamGame({ min: 2, solo: true, categories: LIVELY });
export const taboo = teamGame({ min: 4, taboo: true });
export const threeStages = teamGame({ min: 4, stages: true });
export const teamDraw = teamGame({ min: 4, sketch: true, categories: DRAWABLE });
