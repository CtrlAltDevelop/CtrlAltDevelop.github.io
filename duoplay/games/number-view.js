// A bar showing what is left of the range, and typed input for the number.
import { setText, apply, t } from '../i18n.js';

// The typed number if it is within min..max, else null. Persian and Arabic digits count too.
export function typed(text, min, max) {
  const plain = text.trim().replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15);
  const n = /^\d+$/.test(plain) ? Number(plain) : NaN;
  return n >= min && n <= max ? n : null;
}

function rangeBar(extra, { low, high, max }) {
  let bar = extra.querySelector('.range');
  if (!bar) { // kept between draws, so the change slides
    bar = Object.assign(document.createElement('span'), { className: 'range' });
    bar.append(document.createElement('i'));
    bar.setAttribute('role', 'img');
    extra.append(bar);
  }
  bar.style.setProperty('--from', (low - 1) / max);
  bar.style.setProperty('--size', (high - low + 1) / max);
  Object.assign(bar.dataset, { label: 'numberRange', args: JSON.stringify({ low, high, max }) });
  apply(extra);
}

function guessForm(below) {
  let form = below.querySelector('form');
  if (!form) { // only once, so typing is not lost
    form = Object.assign(document.createElement('form'), { className: 'number-form' });
    form.innerHTML = '<input type="text" inputmode="numeric" autocomplete="off" required data-label="numberInput" data-hint="numberInput"><button></button>';
    below.append(form);
    apply(form);
  }
  return form;
}

export const ui = {
  render({ extra, below, view, can, result, choose }) {
    const { low, high, max, setup } = view.range;
    rangeBar(extra, { low, high, max });
    const form = guessForm(below);
    const input = form.querySelector('input');
    const button = form.querySelector('button');
    const [min, top] = setup ? [1, max] : [low, high];
    input.setCustomValidity?.('');
    input.oninput = () => input.setCustomValidity('');
    input.disabled = button.disabled = !can || result !== null;
    setText(button, setup ? 'numberSet' : 'numberSend');
    form.onsubmit = (e) => {
      e.preventDefault();
      const n = typed(input.value, min, top);
      if (n === null) {
        input.setCustomValidity(t('numberOutOfRange', { low: min, high: top }));
        input.reportValidity();
        return;
      }
      input.value = '';
      choose(n);
    };
  },
};
