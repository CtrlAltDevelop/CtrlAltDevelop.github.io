// Ready-made walls and teleport gates on the 20x20 field. Rows 5 and 14, where the snakes start, stay open.
const row = (y, from, to) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);
const column = (x, from, to) => Array.from({ length: to - from + 1 }, (_, i) => [x, from + i]);
const block = (x, y) => [...row(y, x, x + 1), ...row(y + 1, x, x + 1)];

export const MAPS = {
  none: { walls: [], portals: [] },
  blocks: { walls: [...block(4, 9), ...block(14, 9), ...block(9, 1), ...block(9, 17)], portals: [] },
  bars: { walls: [...row(2, 4, 15), ...row(17, 4, 15), ...column(9, 8, 11), ...column(10, 8, 11)], portals: [] },
  // A wall across the middle: cross it by the narrow gap or through a gate.
  gates: { walls: [...row(10, 0, 8), ...row(10, 11, 19)], portals: [[[2, 7], [17, 13]], [[17, 7], [2, 13]]] },
};
