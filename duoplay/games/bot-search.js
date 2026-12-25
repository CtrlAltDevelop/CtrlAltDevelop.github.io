// Shared by the robots of the turn-based games: one tap per message, and looking ahead with the game's own rules.
import { shuffle } from './board.js';

const WIN = 1e9;
const OUT = Symbol('out of budget');
const tap = (a) => a !== null && a !== undefined;
const one = (list, random) => list[Math.floor(random() * list.length)];

// The state after a list of taps, or null if the rules refuse one.
export const after = (rules, state, path) => path.reduce((s, a) => {
  const next = s && rules.play(s, a);
  return next ? { ...next, opts: s.opts } : null;
}, state);

// [path, next state] for every prefix (a power, a picked piece) followed by every tap the rules accept.
export const turns = (rules, state, prefixes, taps) => prefixes.flatMap((prefix) => {
  const base = after(rules, state, prefix);
  return base ? taps.flatMap((a) => {
    const next = after(rules, base, [a]);
    return next ? [[[...prefix, a], next]] : [];
  }) : [];
});

// think(msg) returns the taps of the whole turn; watch(msg, newMatch) sees every position, the opponent's too.
export function turnBot(random, think, watch) {
  let rest = [];
  let seq = null;
  let round = null;
  return (msg) => {
    const { view, can, result } = msg;
    // The same position sent again (an option changed): keep the plan.
    if (!view || (seq !== null && msg.seq === seq)) return undefined;
    const fresh = msg.round !== round;
    [round, seq] = [msg.round, msg.seq ?? null];
    watch?.(msg, fresh);
    if (fresh || result !== null || !can) rest = [];
    if (result !== null || !can) return [];
    const cells = view.cells.map((c) => c.a).filter(tap);
    const offered = [...cells, ...(view.actions ?? []).filter((x) => !x.disabled).map((x) => x.a)];
    if (!offered.includes(rest[0])) rest = think(msg);
    // A position read wrongly must never leave the match waiting.
    if (!offered.includes(rest[0])) rest = [one(cells.length ? cells : offered, random)];
    const [a, ...left] = rest;
    rest = left;
    return tap(a) ? [{ send: { a } }] : [];
  };
}

// Alpha-beta, one ply deeper each time until `budget` positions are spent. expand(state) gives [path, next].
// `slip` of the time the robot just picks a move that does not lose at once, so it can be beaten.
export function lookAhead({ rules, state, expand, roots = expand(state), value, depth, slip, random, budget = 8000 }) {
  const me = state.turn;
  const ending = (s) => {
    const r = rules.result(s);
    return r === null ? null : r === 'draw' ? 0 : r === me ? WIN : -WIN;
  };
  let list = shuffle(roots, random);
  if (!list.length) return [];
  if (random() < slip) {
    const safe = list.filter(([, s]) => ending(s) !== -WIN);
    return one(safe.length ? safe : list, random)[0];
  }
  let left = budget;
  const score = (s, d, alpha, beta, limited) => {
    const over = ending(s);
    if (over !== null) return over * (d + 1); // a sooner win, a later loss
    if (!d) return value(s, me);
    const kids = expand(s);
    if (limited && (left -= kids.length) < 0) throw OUT;
    if (!kids.length) return value(s, me);
    const mine = s.turn === me;
    let best = mine ? -Infinity : Infinity;
    let [low, high] = [alpha, beta];
    for (const [, next] of kids) {
      const v = score(next, d - 1, low, high, limited);
      best = mine ? Math.max(best, v) : Math.min(best, v);
      if (mine) low = Math.max(low, v);
      else high = Math.min(high, v);
      if (low >= high) break;
    }
    return best;
  };
  for (let d = 0; d < depth; d += 1) {
    let top = -Infinity;
    let pick = list[0];
    try {
      for (const root of list) {
        const v = score(root[1], d, top, Infinity, d > 0);
        if (v > top) [top, pick] = [v, root];
      }
    } catch (error) {
      if (error !== OUT) throw error;
      break;
    }
    list = [pick, ...list.filter((root) => root !== pick)];
    if (Math.abs(top) >= WIN) break;
  }
  return list[0][0];
}

// For games solved exactly: a winning move, except that the robot slips `slip` of the time.
export function pickSolved(moves, { wins, loses, slip, random }) {
  const good = moves.filter(wins);
  if (good.length && random() >= slip) return one(good, random);
  const safe = moves.filter((m) => !loses(m));
  return one(safe.length ? safe : moves, random);
}
