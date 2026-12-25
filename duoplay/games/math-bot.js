// Works the sum out from the question on the screen, then answers as slowly and as surely as its level.
const PACE = { easy: { skill: 0.6, ms: 6000, spread: 3000 }, normal: { skill: 0.85, ms: 3000, spread: 2500 } };

// "7 × 8", or "7 × ▢ = 56" where the missing number is asked.
export function solve(question) {
  const [x, op, y, , value] = question.split(' ').map((part, i) => (i === 1 ? part : Number(part)));
  if (value === undefined) return { '+': x + y, '−': x - y, '×': x * y, '÷': x / y }[op];
  return { '+': value - x, '−': x - value, '×': value / x, '÷': x / value }[op];
}

export default function createMathBot({ level, random }) {
  const { skill, ms, spread } = PACE[level] ?? PACE.normal;
  let planned = null; // the question being thought about, so a redraw does not restart the clock

  return ({ view, can, result, round }) => {
    if (!view) return undefined;
    if (!can || result !== null) { planned = null; return []; }
    const question = `${round}:${view.cells[0].a}`;
    if (question === planned) return undefined;
    planned = question;
    const answer = solve(view.info[1].q);
    const right = view.cells.find((c) => Number(c.t) === answer);
    const wrong = view.cells.filter((c) => c !== right);
    const pick = right && random() < skill ? right : wrong[Math.floor(random() * wrong.length)];
    return [{ send: { a: pick.a }, wait: ms + random() * spread }];
  };
}
