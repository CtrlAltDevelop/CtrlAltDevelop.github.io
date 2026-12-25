import { range, other, most, shuffle } from './board.js';

const THEMES = {
  fruit: ['🍎', '🍌', '🍇', '🍓', '🍒', '🥝', '🍉', '🍋', '🍍', '🥥', '🍑', '🥕'],
  flags: ['🇮🇷', '🇯🇵', '🇧🇷', '🇨🇦', '🇫🇷', '🇩🇪', '🇮🇹', '🇰🇷', '🇬🇧', '🇺🇸', '🇮🇳', '🇹🇷'],
  animals: ['🐶', '🐱', '🦊', '🐻', '🐼', '🦁', '🐸', '🐵', '🐔', '🐧', '🐢', '🐙'],
  food: ['🍕', '🍔', '🍟', '🌭', '🍣', '🍩', '🍪', '🎂', '🍿', '🥪', '🌮', '🍜'],
};
const GROUPS = { 2: 12, 3: 8 }; // how many different pictures, per set size
const JOKER = '🃏';
const MIX = '🌀';
const SPENT = 2; // a used joker or shuffle card belongs to nobody
const PEEK = -2;
const PEEK_MS = 3000;
const SOUNDS = { good: 'good', mix: 'drop' };

const toggle = (key, label) => ({ key, label, choices: [[false, 'memoryOff'], [true, 'memoryOn']] });
const pictureLeft = (s) => s.deck.some((c, i) => c !== JOKER && c !== MIX && s.found[i] === null);

// The whole set of one picture goes to the player on turn; jokers used for it are spent.
function claim(s, opened, face) {
  const jokers = opened.filter((i) => s.deck[i] === JOKER);
  const found = s.found.map((v, i) => {
    if (v !== null) return v;
    if (s.deck[i] === face) return s.turn;
    return jokers.includes(i) ? SPENT : v;
  });
  // With combos, the nth set in a row is worth n.
  const gain = s.opts.combo ? s.streak + 1 : 1;
  return { ...s, found, open: [], points: s.points.with(s.turn, s.points[s.turn] + gain), streak: s.streak + 1, last: 'good' };
}

// Every other face-down card changes place, and the turn passes.
function mix(s, at, random) {
  const hidden = range(s.deck.length).filter((i) => s.found[i] === null && i !== at);
  const mixed = shuffle(hidden.map((i) => s.deck[i]), random);
  const deck = s.deck.map((c, i) => (hidden.includes(i) ? mixed[hidden.indexOf(i)] : c));
  return { ...s, deck, found: s.found.with(at, SPENT), open: [], streak: 0, turn: other(s.turn), last: 'mix' };
}

export const memory = {
  options: [
    { key: 'theme', label: 'memoryTheme', choices: [['fruit', 'memoryFruit'], ['flags', 'memoryFlags'], ['animals', 'memoryAnimals'], ['food', 'memoryFood']] },
    { key: 'mode', label: 'memoryMode', choices: [[2, 'memoryTwos'], [3, 'memoryThrees']] },
    toggle('specials', 'memorySpecials'),
    toggle('combo', 'memoryCombo'),
    toggle('peek', 'memoryPeekOption'),
  ],
  init: (random, { theme, mode, specials }) => {
    const pictures = THEMES[theme].slice(0, GROUPS[mode]).flatMap((icon) => Array(mode).fill(icon));
    const deck = shuffle([...pictures, ...(specials ? [JOKER, JOKER, MIX, MIX] : [])], random);
    return { deck, found: Array(deck.length).fill(null), open: [], miss: false, points: [0, 0], streak: 0, peek: null, peeked: [false, false], last: null };
  },
  play(s, a, random) {
    if (a === PEEK) {
      return s.opts.peek && s.peek === null && !s.peeked[s.turn]
        ? { ...s, peek: s.turn, peeked: s.peeked.with(s.turn, true), last: null } : null;
    }
    // Open cards that did not match close on the next flip.
    const open = s.miss ? [] : s.open;
    if (a < 0 || a >= s.deck.length || s.found[a] !== null || open.includes(a)) return null;
    const base = { ...s, peek: null, miss: false, last: null };
    if (s.deck[a] === MIX) return mix(base, a, random);
    const opened = [...open, a];
    const faces = opened.map((i) => s.deck[i]).filter((c) => c !== JOKER);
    if (new Set(faces).size > 1) return { ...base, open: opened, miss: true, streak: 0, turn: other(s.turn) };
    const wild = faces.length > 0 && faces.length < opened.length;
    if (!wild && faces.length < s.opts.mode) return { ...base, open: opened };
    return claim(base, opened, faces[0]);
  },
  later: (s) => (s.peek === null ? null : { ms: PEEK_MS, next: (now) => ({ ...now, peek: null, last: null }) }),
  result: (s) => (pictureLeft(s) ? null : most(...s.points)),
  view: (s, me) => {
    const { mode, combo, peek } = s.opts;
    const peeking = s.peek === me;
    const groups = GROUPS[mode];
    return {
      cols: 4,
      cells: s.deck.map((icon, i) => {
        const owner = s.found[i];
        const up = owner !== null || s.open.includes(i);
        const free = owner === null && (s.miss || !s.open.includes(i));
        let k = peeking && !up ? 'peek' : '';
        if (owner !== null) k = owner === SPENT ? 'dim' : `p${owner}`;
        return { t: up || peeking ? icon : '❔', k, a: free ? i : null };
      }),
      info: [mode === 3 ? 'memoryInfoThree' : 'memoryInfo'],
      actions: peek ? [{ a: PEEK, t: ['memoryPeek'], disabled: s.turn !== me || s.peeked[me] || s.peek !== null }] : [],
      sound: SOUNDS[s.last],
      meters: [{
        key: combo ? 'meterPoints' : mode === 3 ? 'memorySets' : 'meterPairs',
        mine: s.points[me],
        theirs: s.points[other(me)],
        max: combo ? (groups * (groups + 1)) / 2 : groups,
      }],
    };
  },
};
