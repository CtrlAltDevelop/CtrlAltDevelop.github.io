// Billiards robot. It lines up ball and pocket, tries the best few shots on a copy of the table it
// was sent, with the game's own rules, and then aims a little off.
import { shoot, call, place, needsCall, onBlack, lowest, POCKETS } from './flick.js';
import { settle, jitter, towards } from './soccer-bot.js';

const ME = 1;
const BALL = 12;
const BEHIND = 70; // ball in hand: how far behind the ball to put the white one

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const at = (d) => [d.x, d.y];

// The balls it is allowed to go for.
const targets = (s) => (s.opts.mode === 'nine'
  ? s.discs.filter((d) => d.kind === 'number' && d.n === lowest(s.discs))
  : s.discs.filter((d) => (onBlack(s, ME) ? d.kind === 'black' : d.owner === ME)));

// Every ball and pocket, best first: a straight, short pot is the easiest.
function lines(s) {
  return targets(s).flatMap((ball) => POCKETS.map((hole, pocket) => {
    const [ux, uy] = towards(at(ball), hole);
    // Where the white ball has to be at the moment of the hit.
    const ghost = [ball.x - ux * BALL * 2, ball.y - uy * BALL * 2];
    return { ball, hole, pocket, ghost, away: [ux, uy] };
  }));
}

const ranked = (s, cue) => lines(s).map((line) => {
  const [vx, vy] = towards(at(cue), line.ghost);
  const cut = vx * line.away[0] + vy * line.away[1];
  return { ...line, cut, ease: cut / (1 + (dist(at(cue), line.ghost) + dist(at(line.ball), line.hole)) / 400) };
}).filter((line) => line.cut > 0.25).sort((a, b) => b.ease - a.ease);

// Higher is better for the robot.
function value(before, after) {
  if (after.winner !== null) return after.winner === ME ? 1e6 : -1e6;
  const gained = after.goals[ME] - before.goals[ME];
  const given = after.goals[1 - ME] - before.goals[1 - ME];
  const hit = targets(before).some((d) => d.id === after.first);
  return (after.turn === ME ? 300 : 0) + gained * 100 - given * 50 - (after.foul ? 500 : 0) + (hit ? 40 : 0);
}

export default function createPoolBot({ level, random }) {
  const easy = level === 'easy';
  let planned = null; // the table the pending message was made for
  let placed = false; // ball in hand: the white ball was already put down this turn

  // Where to put the white ball for the easiest pot, or nothing.
  function spot(s) {
    const spots = lines(s)
      .map((line) => ({ ...line, from: [line.ghost[0] - line.away[0] * BEHIND, line.ghost[1] - line.away[1] * BEHIND] }))
      .filter((line) => place(s, ME, ...line.from) !== s)
      .sort((a, b) => dist(at(a.ball), a.hole) - dist(at(b.ball), b.hole));
    return spots[easy ? Math.floor(random() * spots.length) : 0]?.from;
  }

  // The best shot found, and the pocket it is meant for.
  function choose(s) {
    const cue = s.discs.find((d) => d.kind === 'cue');
    const named = needsCall(s) && s.called !== null;
    const pots = ranked(s, cue).filter((line) => !named || line.pocket === s.called).slice(0, easy ? 2 : 5);
    const powers = easy ? [0.5, 0.8] : [0.4, 0.65, 0.95];
    const spare = () => (named ? s.called : Math.floor(random() * POCKETS.length));
    const tries = [
      ...pots.flatMap((line) => powers.map((power) => ({ pull: towards(at(cue), line.ghost, power), pocket: line.pocket }))),
      // Safety shots: straight at a ball, and one anywhere, so it is never without a move.
      ...targets(s).slice(0, easy ? 1 : 3).map((ball) => ({ pull: towards(at(cue), at(ball), 0.7), pocket: spare() })),
      { pull: towards([0, 0], [random() - 0.5, random() - 0.5], 0.8), pocket: spare() },
    ];
    let best = null;
    for (const idea of tries) {
      const ready = needsCall(s) && !named ? call(s, ME, idea.pocket) : s;
      const next = shoot(ready, ME, cue.id, ...idea.pull);
      if (next === ready) continue;
      const score = value(s, settle(next)) + random();
      if (!best || score > best.score) best = { ...idea, score };
    }
    return best;
  }

  return ({ state }) => {
    if (!state) return undefined;
    if (state.moving || state.winner !== null || state.turn !== ME) {
      planned = null;
      placed = false;
      return [];
    }
    const table = JSON.stringify([state.shots, state.called, state.discs]);
    if (table === planned) return undefined;
    planned = table;

    if (state.hand && !placed) {
      placed = true;
      const from = spot(state);
      if (from) return [{ send: { place: from } }];
    }
    const best = choose(state);
    if (!best) return [];
    // The pocket for the black is named first; the next table brings the shot.
    if (needsCall(state) && state.called === null) return [{ send: { call: best.pocket } }];
    const cue = state.discs.find((d) => d.kind === 'cue');
    return [{ send: { shot: [cue.id, ...jitter(best.pull, random, easy ? 0.12 : 0.035)] } }];
  };
}
