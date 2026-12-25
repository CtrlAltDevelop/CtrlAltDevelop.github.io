// Playing against the robot: an in-page guest. It is handed what the data channel would carry and
// answers with what a real guest sends, so no game has a special case. It never sees the host's state.
//
// A game's robot, games/<key>-bot.js:
//   export default function createBot({ level, random }) {   // level: 'easy' or 'normal'
//     return (msg) => plan;                                  // msg: what this game's guest receives
//   }
// plan: undefined keeps what is already planned, [] drops it, [{ send, wait }, ...] replaces it.
// `send` is a guest message; `wait` is in ms after the step before, a human-like pause when left out.
import { AVATARS } from './games/features-data.js';
import defaultBot from './games/default-bot.js';
import breakthrough from './games/breakthrough-bot.js';
import chess from './games/chess-bot.js';
import chomp from './games/chomp-bot.js';
import clobber from './games/clobber-bot.js';
import dice from './games/dice-bot.js';
import domineering from './games/domineering-bot.js';
import dots from './games/dots-bot.js';
import draw from './games/draw-bot.js';
import five from './games/five-bot.js';
import flip from './games/flip-bot.js';
import flood from './games/flood-bot.js';
import four from './games/four-bot.js';
import isolation from './games/isolation-bot.js';
import mancala from './games/mancala-bot.js';
import math from './games/math-bot.js';
import memory from './games/memory-bot.js';
import mines from './games/mines-bot.js';
import nim from './games/nim-bot.js';
import number from './games/number-bot.js';
import obstruct from './games/obstruct-bot.js';
import pool from './games/pool-bot.js';
import rps from './games/rps-bot.js';
import ships from './games/ships-bot.js';
import snake from './games/snake-bot.js';
import soccer from './games/soccer-bot.js';
import sticks from './games/sticks-bot.js';
import xo from './games/xo-bot.js';

// A game listed here has its own robot (null would mean none). A new turn-based game starts with the default.
const OWN = {
  breakthrough, chess, chomp, clobber, dice, domineering, dots, draw, five, flip, flood, four,
  isolation, mancala, math, memory, mines, nim, number, obstruct, pool, rps, ships, snake, soccer,
  sticks, xo,
};
const THINK_MS = 600; // the shortest pause; the longest is twice this
const LOOK = { avatar: AVATARS.indexOf('🤖'), color: 0 };

export const botFor = (game) => (Object.hasOwn(OWN, game) ? OWN[game] : defaultBot);
export const hasBot = (game) => botFor(game) !== null;

// Stands where the connection to a friend stands: send() takes the host's messages, reply() gets the answers.
export function createBot(game, { level = 'normal', reply, random = Math.random }) {
  const brain = (name) => botFor(name)?.({ level, random }) ?? (() => []);
  let think = brain(game);
  let timer = null;
  let closed = false;
  const drop = () => clearTimeout(timer);
  const after = (ms, fn) => setTimeout(() => { if (!closed) fn(); }, ms);

  function follow([step, ...rest]) {
    if (!step) return;
    timer = after(step.wait ?? THINK_MS * (1 + random()), () => {
      follow(rest); // first, so that whatever the reply sets off can still replace it
      reply(structuredClone(step.send));
    });
  }

  function receive(msg) {
    if (msg.app === 'game') { drop(); think = brain(msg.name); return; }
    if (msg.app === 'name') return reply({ app: 'feature', look: LOOK });
    if (msg.app) return;
    const plan = think(msg);
    if (plan === undefined) return;
    drop();
    follow(plan);
  }

  return {
    // Copied and delivered later, like a real channel: a robot can never touch or stall the host.
    send(msg) {
      const got = structuredClone(msg);
      after(0, () => receive(got));
    },
    close() {
      closed = true;
      drop();
    },
  };
}
