import { range, other } from './board.js';
import { ui } from './sticks-view.js';

// What may be taken from each pile. Every list has a 1, so a pile with sticks is never stuck.
const TAKES = { 1: [[1, 2, 3]], 3: [[1, 2, 3], [1, 2], [1, 3, 5]] };
const ADDED = 2;
const ADD = -2; // add to pile p is ADD - p; taking n from pile p is p * 10 + n

const toggle = (key, label) => ({ key, label, choices: [[false, 'sticksOff'], [true, 'sticksOn']] });
const takes = (s) => TAKES[s.piles.length];
const total = (s) => s.piles.reduce((a, b) => a + b, 0);

// The number the opponent just took may not be repeated, unless nothing else is left.
function banned(s) {
  if (!s.ban || s.ban.by === s.turn) return null;
  const free = s.piles.some((left, p) => takes(s)[p].some((n) => n <= left && n !== s.ban.n));
  return free ? s.ban.n : null;
}
const mayTake = (s, p, n) => !!takes(s)[p]?.includes(n) && n <= s.piles[p] && n !== banned(s);
const mayAdd = (s, p) => !!s.opts.add && !s.added[s.turn] && p >= 0 && p < s.piles.length;
// Who moves next; a burnt turn is skipped.
const pass = (s, burn) => (burn === other(s.turn) ? { turn: s.turn, burn: null } : { turn: other(s.turn), burn });

function add(s, p) {
  if (!mayAdd(s, p)) return null;
  return {
    ...s, piles: s.piles.with(p, s.piles[p] + ADDED), added: s.added.with(s.turn, true),
    ban: null, last: { pile: p, add: ADDED }, ...pass(s, s.burn),
  };
}

export const sticks = {
  ui,
  // A burnt turn leaves the same player on turn, with a full clock.
  turnKey: (s) => `${s.turn}:${s.burn}`,
  options: [
    { key: 'piles', label: 'sticksPiles', choices: [[1, 'sticksPiles1'], [3, 'sticksPiles3']] },
    toggle('norepeat', 'sticksNoRepeat'),
    toggle('fire', 'sticksFire'),
    toggle('add', 'sticksAddOption'),
  ],
  init: (random, opts) => {
    const piles = opts.piles === 3 ? range(3).map(() => 6 + Math.floor(random() * 6)) : [21 + Math.floor(random() * 10)];
    const pile = Math.floor(random() * piles.length);
    // The fire match is never the bottom one of its pile.
    const fire = opts.fire ? { pile, at: 2 + Math.floor(random() * (piles[pile] - 1)) } : null;
    return { piles, fire, burn: null, ban: null, added: [false, false], taker: null, last: null };
  },
  play(s, a) {
    if (a <= ADD) return add(s, ADD - a);
    const p = Math.floor(a / 10);
    const n = a % 10;
    if (a < 0 || !mayTake(s, p, n)) return null;
    const left = s.piles[p] - n;
    const burnt = s.fire?.pile === p && s.fire.at > left && s.fire.at <= s.piles[p];
    return {
      ...s, piles: s.piles.with(p, left), taker: s.turn, fire: burnt ? null : s.fire,
      ban: s.opts.norepeat ? { by: s.turn, n } : null,
      last: { pile: p, n, burnt },
      ...pass(s, burnt ? s.turn : s.burn),
    };
  },
  // Whoever takes the last stick loses.
  result: (s) => (total(s) === 0 ? other(s.taker) : null),
  view: (s, me) => {
    const single = s.piles.length === 1;
    const left = total(s);
    const cells = takes(s).flatMap((list, p) => range(3).map((i) => {
      const n = list[i];
      if (n === undefined) return { t: '—', a: null };
      const t = single ? ['take', { n }] : ['sticksTakeFrom', { n, pile: p + 1 }];
      // The fire match is only drawn, so the takes that reach it say so.
      const burns = s.fire?.pile === p && n <= s.piles[p] && s.fire.at > s.piles[p] - n;
      return { t, a: mayTake(s, p, n) ? p * 10 + n : null, ...(burns && { badge: '🔥', label: ['sticksTakesFire', { take: t }] }) };
    }));
    const ban = banned(s);
    const notes = [
      ...(ban === null ? [] : [{ t: [s.turn === me ? 'sticksBanMe' : 'sticksBanFoe', { n: ban }] }]),
      ...(s.burn === null ? [] : [{ t: [s.burn === me ? 'sticksBurnMe' : 'sticksBurnFoe'] }]),
    ];
    return {
      cols: 3,
      cells,
      info: single ? ['sticksInfo', { left }] : ['sticksPilesInfo', { a: s.piles[0], b: s.piles[1], c: s.piles[2] }],
      actions: s.opts.add ? s.piles.map((_, p) => ({
        a: ADD - p, t: single ? ['sticksAdd'] : ['sticksAddTo', { pile: p + 1 }], disabled: s.turn !== me || !mayAdd(s, p),
      })) : [],
      panels: notes,
      piles: s.piles,
      fire: s.fire,
      last: s.last,
      sound: s.last?.burnt ? 'bad' : s.last ? 'drop' : undefined,
      meters: [{ key: 'meterLeft', value: left, max: (single ? 30 : 33) + (s.opts.add ? 2 * ADDED : 0) }],
    };
  },
};
