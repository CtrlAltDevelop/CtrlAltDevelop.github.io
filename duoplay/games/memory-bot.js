// Remembers only some of the cards it has seen, like a person, and flips what completes a set.
const HIDDEN = '❔';
const JOKER = '🃏';
const MIX = '🌀';
const PEEK = -2;
const RECALL = { easy: 0.3, normal: 0.75 }; // the chance a card that turned up is remembered
const PEEK_CHANCE = 0.2;

const picture = (face) => face !== undefined && face !== JOKER && face !== MIX;

export default function createMemoryBot({ level, random }) {
  const recall = RECALL[level] ?? RECALL.normal;
  let known = new Map(); // cell -> face
  let visible = new Set(); // what was face up in the last message; a peeked cell counts apart (negative)
  let round = null;
  let shuffles = 0;
  const one = (list) => list[Math.floor(random() * list.length)];

  function look({ view, round: now }) {
    const { cells } = view;
    const spent = cells.filter((c) => c.t === MIX && c.k === 'dim').length;
    // A new match, or the hidden cards changed places: nothing remembered is worth anything.
    if (now !== round || spent !== shuffles) [known, visible] = [new Map(), new Set()];
    [round, shuffles] = [now, spent];
    const up = cells.flatMap((c, i) => (c.t === HIDDEN ? [] : [{ i, t: c.t, key: c.k === 'peek' ? -1 - i : i }]));
    // Three seconds of peeking is too little to learn the whole board.
    const fresh = up.filter((c) => !visible.has(c.key) && random() < (c.key < 0 ? recall / 2 : recall));
    known = new Map([...known, ...fresh.map((c) => [c.i, c.t])]);
    visible = new Set(up.map((c) => c.key));
  }

  // The flips known to get somewhere, given the cards already open in this turn.
  function sure(free, open, size) {
    const where = (face) => free.filter((i) => known.get(i) === face);
    const jokers = where(JOKER);
    const faces = open.filter((t) => t !== JOKER);
    if (faces.length) return where(faces[0]).length ? where(faces[0]) : jokers;
    const pictures = free.filter((i) => picture(known.get(i)));
    if (open.length) return pictures; // a joker is open: any picture completes its set
    const sets = pictures.filter((i) => jokers.length || where(known.get(i)).length >= size);
    return sets.length ? sets : jokers;
  }

  function choose(view) {
    const free = view.cells.flatMap((c, i) => (c.a === null ? [] : [i]));
    // Open in this turn: face up, nobody's, and not free to flip again.
    const open = view.cells.filter((c) => c.a === null && c.k === '' && c.t !== HIDDEN).map((c) => c.t);
    const good = sure(free, open, view.info[0] === 'memoryInfoThree' ? 3 : 2);
    if (good.length) return one(good);
    const peek = view.actions.find((x) => x.a === PEEK);
    if (peek && !peek.disabled && !open.length && random() < PEEK_CHANCE) return PEEK;
    const unknown = free.filter((i) => !known.has(i));
    const calm = free.filter((i) => known.get(i) !== MIX);
    return one(unknown.length ? unknown : calm.length ? calm : free);
  }

  return (msg) => {
    if (!msg.view) return undefined;
    look(msg);
    if (!msg.can || msg.result !== null) return [];
    return [{ send: { a: choose(msg.view) } }];
  };
}
