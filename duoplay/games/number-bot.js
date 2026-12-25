// Guess the number: halve what is left of the range, or on easy guess anywhere in it.
// The range may be 1 to 1000, where there are no squares for the default robot to tap.
export default function createNumberBot({ level, random }) {
  const between = (low, high) => low + Math.floor(random() * (high - low + 1));
  return ({ view, can, result }) => {
    if (!view) return undefined;
    if (!can || result !== null) return [];
    const { low, high, max, setup } = view.range;
    if (!setup) return [{ send: { a: level === 'easy' ? between(low, high) : Math.floor((low + high) / 2) } }];
    // Choosing a secret or bombs: any number not picked already.
    const picked = (view.panels?.[0]?.items ?? []).map(([, { n }]) => n);
    let n = between(1, max);
    while (picked.includes(n)) n = between(1, max);
    return [{ send: { a: n } }];
  };
}
