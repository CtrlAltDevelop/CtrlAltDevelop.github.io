// Rolls up to a limit and then keeps the points; steals a fat pot and spends the golden die.
const [ROLL, HOLD, STEAL, DOUBLE] = [0, 1, -2, -3];
const HOLD_AT = 20;
const DESPERATE_AT = 30; // the other player is nearly there
const NEARLY = 0.8; // share of the target
const STEAL_AT = 16;
const STEAL_PAUSE_MS = 1500; // long enough for a quick player to keep the points first

export default function createDiceBot({ level, random }) {
  const easy = level === 'easy';
  const act = (a, wait) => [{ send: { a }, ...(wait && { wait }) }];

  return ({ view, can, result }) => {
    if (!view) return undefined;
    if (result !== null) return [];
    const { pot, mine, theirs, target } = view.info[1];
    const [steal, double] = [STEAL, DOUBLE].map((a) => view.actions.find((x) => x.a === a));
    // Stealing is played on the other player's turn, so it comes before `can`.
    if (steal && !steal.disabled) {
      const worth = mine + pot >= target || (easy ? pot >= 8 && random() < 0.3 : pot >= STEAL_AT || theirs + pot >= target);
      return worth ? act(STEAL, STEAL_PAUSE_MS * (1 + random())) : [];
    }
    if (!can) return [];
    if (double?.pressed) return act(ROLL);
    const limit = easy ? 8 + Math.floor(random() * 25) : theirs >= target * NEARLY ? DESPERATE_AT : HOLD_AT;
    if (pot && (mine + pot >= target || pot >= limit)) return act(HOLD);
    if (double && !double.disabled && random() < (easy ? 0.1 : 0.4)) return act(DOUBLE);
    return act(ROLL);
  };
}
