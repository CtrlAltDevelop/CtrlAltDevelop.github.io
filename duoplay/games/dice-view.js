// The last roll as tumbling 3D dice, drawn above the buttons.
// Which cells of a 3×3 face carry a pip, per value.
const PIPS = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

const make = (className, children = [], tag = 'span') => {
  const el = Object.assign(document.createElement(tag), { className });
  el.append(...children);
  return el;
};

const face = (value) => make(`face f${value}`, PIPS[value].map((p) => {
  const pip = make('pip', [], 'i');
  pip.style.gridArea = `${Math.ceil(p / 3)} / ${((p - 1) % 3) + 1}`;
  return pip;
}));

const die = (value, className) => make(className, [
  make('tumble', [make(`cube show${value}`, [1, 2, 3, 4, 5, 6].map(face))]),
]);

export const ui = {
  render({ extra, view, previous, motion }) {
    const { faces, rolls, gold } = view.dice;
    // Only a new roll tumbles; other redraws keep the dice still.
    const rolling = motion && previous !== null && previous.dice.rolls !== rolls;
    const className = ['die', rolling && 'rolling', gold && 'gold'].filter(Boolean).join(' ');
    extra.replaceChildren(...faces.map((value) => die(value, className)));
    extra.setAttribute('aria-hidden', 'true'); // the info line says the numbers
  },
};
