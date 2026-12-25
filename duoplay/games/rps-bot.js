// Rock-paper-scissors robot. It knows its own view only: the other hand after a round, or through its own spy.
import { judge } from './rps.js';

const SPY_PATIENCE_MS = 8000; // spied and the other still has not chosen: choose anyway

export default function createRpsBot({ level, random }) {
  const easy = level === 'easy';
  const one = (list) => list[Math.floor(random() * list.length)];
  let shown = {}; // how often the other player played each hand
  let round = null; // decided once a round: { n, spy, pick, said }

  // Sometimes the hand that does best against the other's habits and words, otherwise any hand.
  function guess({ hands, blocked, last, claim }) {
    const allowed = hands.filter((h) => h !== blocked);
    if (easy || random() < 0.5) return one(allowed);
    // A hand cannot be repeated at once, so the other cannot play their last one.
    const theirs = hands.filter((h) => h !== last?.theirs);
    const weight = (f) => 1 + (shown[f] ?? 0) + (claim?.theirs === f ? 2 : 0);
    const value = (h) => theirs.reduce((sum, f) => sum + judge(h, f) * weight(f), 0);
    const best = Math.max(...allowed.map(value));
    return one(allowed.filter((h) => value(h) === best));
  }

  function begin(view, n) {
    const { last, score, gold, hands, claim } = view;
    if (last) shown = { ...shown, [last.theirs]: (shown[last.theirs] ?? 0) + 1 };
    const spy = random() < (easy ? 0.1 : gold || score[0] < score[1] ? 0.6 : 0.2);
    if (!claim || random() >= (easy ? 0.3 : 0.6)) return { n, spy, pick: null, said: null };
    const pick = guess(view);
    const said = random() < (easy ? 0.8 : 0.5) ? pick : one(hands.filter((h) => h !== pick));
    return { n, spy, pick, said };
  }

  return ({ view }) => {
    if (!view) return undefined;
    const { hands, mine, blocked, over, spy, claim, last } = view;
    if (over !== null || mine) return [];
    const n = last?.n ?? 0;
    if (round?.n !== n) round = begin(view, n);
    if (spy?.watching) {
      if (!spy.seen) return [{ send: { pick: guess(view) }, wait: SPY_PATIENCE_MS }];
      const allowed = hands.filter((h) => h !== blocked);
      const best = Math.max(...allowed.map((h) => judge(h, spy.seen)));
      return [{ send: { pick: one(allowed.filter((h) => judge(h, spy.seen) === best)) } }];
    }
    if (spy?.can && round.spy) return [{ send: { spy: true } }];
    if (claim?.can && round.said) return [{ send: { claim: round.said } }];
    return [{ send: { pick: round.pick ?? guess(view) } }];
  };
}
