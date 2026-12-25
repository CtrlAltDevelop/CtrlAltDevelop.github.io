// The robot for turn-based rules games that have none of their own. It knows only the view a guest
// gets. It never spends a power, resigns or makes an offer: it taps cells a timeout could also tap.
const tap = (a) => a !== null && a !== undefined;

// A draw is taken unless the robot is ahead on some two-sided meter; a take-back is always allowed.
const accepts = (kind, view) => kind === 'undo' || !view.meters?.some((m) => m.mine > m.theirs);

export default function createDefaultBot({ random }) {
  let offered = []; // the cells on offer at the last tap
  const one = (list) => list[Math.floor(random() * list.length)];

  function choose(view) {
    const cells = view.cells.filter((c) => tap(c.a));
    // Some moves are never made by chance (a bomb, putting a piece down): only when nothing else is left.
    const safe = cells.filter((c) => !c.noAuto);
    let list = safe.length ? safe : cells;
    // After a piece is picked, its targets are what was not on offer before.
    const targets = offered.length ? list.filter((c) => !offered.includes(c.a)) : [];
    if (targets.length) list = targets;
    offered = cells.map((c) => c.a);
    if (list.length) return one(list).a;
    // No square can be tapped, so the only way on is a button.
    return one((view.actions ?? []).filter((x) => !x.disabled && !x.pressed))?.a;
  }

  return ({ view, can, result, offer }) => {
    if (!view) return undefined;
    if (result !== null) { offered = []; return []; }
    if (offer) return offer.by === 1 ? [] : [{ send: { answer: accepts(offer.kind, view) } }];
    if (!can) { offered = []; return []; }
    const a = choose(view);
    return tap(a) ? [{ send: { a } }] : [];
  };
}
