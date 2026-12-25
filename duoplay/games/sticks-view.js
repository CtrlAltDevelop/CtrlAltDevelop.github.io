const match = (className = '') => Object.assign(document.createElement('span'), { className: `match ${className}`.trim() });

// The matches left, one row per pile, drawn above the buttons.
export const ui = {
  render({ extra, view, fresh, motion }) {
    const { piles, fire, last } = view;
    const total = piles.reduce((a, b) => a + b, 0);
    const moved = fresh && motion ? last : null;
    extra.replaceChildren(...piles.map((left, p) => {
      const row = document.createElement('div');
      row.className = 'match-pile';
      const sticks = Array.from({ length: left }, (_, i) => match([
        fire?.pile === p && fire.at === i + 1 ? 'fire' : '',
        total === 1 ? 'lit' : '',
        moved?.pile === p && i >= left - (moved.add ?? 0) ? 'new' : '',
      ].join(' ')));
      // The ones just taken fly off.
      const gone = Array.from({ length: moved?.pile === p ? moved.n ?? 0 : 0 }, () => {
        const el = match(moved.burnt ? 'gone fire' : 'gone');
        el.onanimationend = () => el.remove();
        return el;
      });
      row.replaceChildren(...sticks, ...gone);
      return row;
    }), ...(total === 0 ? [match('lit last-match')] : []));
    extra.setAttribute('aria-hidden', 'true');
  },
};
