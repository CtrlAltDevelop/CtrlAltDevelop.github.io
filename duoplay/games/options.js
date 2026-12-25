// Game settings. The room maker picks them; they apply from the next match.
// An option: { key, label, choices: [[value, labelKey], ...], local? }. The first choice is the default.
// `local: true` is a personal preference: each player sets their own, and it applies at once.
import { setText } from '../i18n.js';
import { defaults } from './board.js';

// Only listed values are accepted, from storage or from the other player.
export const sanitize = (list, saved) => Object.fromEntries(list.map((o) => [
  o.key, o.choices.some(([v]) => v === saved?.[o.key]) ? saved[o.key] : o.choices[0][0],
]));

const node = (tag, key) => {
  const el = document.createElement(tag);
  if (key) setText(el, key);
  return el;
};

export function createOptions(name, list = [], { host, onChange = () => {}, onNew } = {}) {
  let values = defaults(list);
  try { values = sanitize(list, JSON.parse(localStorage.getItem(`opts-${name}`))); } catch { /* nothing usable saved */ }
  const el = node(list.length ? 'details' : 'div');
  el.className = 'options';
  el.hidden = !list.length;
  const selects = list.map((o) => {
    const select = document.createElement('select');
    select.replaceChildren(...o.choices.map(([, key], i) => Object.assign(node('option', key), { value: String(i) })));
    select.value = String(o.choices.findIndex(([v]) => v === values[o.key]));
    select.disabled = !host && !o.local;
    select.onchange = () => {
      values = { ...values, [o.key]: o.choices[Number(select.value)][0] };
      try { localStorage.setItem(`opts-${name}`, JSON.stringify(values)); } catch { /* this page only */ }
      onChange(values);
    };
    const label = node('label');
    label.append(node('span', o.label), select);
    return { o, select, label };
  });
  if (list.length) {
    const shared = list.some((o) => !o.local);
    el.append(node('summary', 'options'), ...selects.map((s) => s.label));
    if (shared) el.append(node('p', host ? 'optNext' : 'optHostOnly'));
    if (shared && host && onNew) {
      const button = node('button', 'optNewMatch');
      button.type = 'button';
      button.onclick = onNew;
      el.append(button);
    }
  }
  return {
    el,
    values: () => values,
    // What the other player is told: everything that is not a personal preference.
    shared: () => Object.fromEntries(list.filter((o) => !o.local).map((o) => [o.key, values[o.key]])),
    // The guest shows the host's choices.
    show(incoming) {
      const sharedList = list.filter((o) => !o.local);
      values = { ...values, ...sanitize(sharedList, incoming) };
      for (const { o, select } of selects) select.value = String(o.choices.findIndex(([v]) => v === values[o.key]));
    },
  };
}
