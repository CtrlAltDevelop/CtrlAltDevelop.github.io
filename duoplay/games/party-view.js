// The screen of every group game: who plays, then whatever party.js says to show.
import { PARTY, MAX_PLAYERS, act, standings, startMatch, view } from './party.js';
import { shuffle } from './party-kit.js';
import { createCanvas } from './party-canvas.js';
import { createOptions } from './options.js';
import { apply, setText } from '../i18n.js';
import { sfx } from '../effects.js';

const NAME_MAX = 20;
const TICK_MS = 200;
const LOW_SECONDS = 5;
const TAP_GUARD_MS = 350; // a double tap must not skip a secret the next player has not seen
const SAVED = 'party';

// Keeps the minus sign on the left of a score inside Persian text.
const isolate = (n) => `\u2066${n}\u2069`;

const read = (storage, key) => { try { return JSON.parse(globalThis[storage].getItem(key)); } catch { return null; } };
const write = (storage, key, value) => { try { globalThis[storage].setItem(key, JSON.stringify(value)); } catch { /* this page only */ } };

function node(tag, { key, params, className, children = [] } = {}) {
  const el = document.createElement(tag);
  if (key) setText(el, key, params);
  if (className) el.className = className;
  el.append(...children);
  return el;
}

function savedNames(first, min) {
  const saved = read('localStorage', 'party-players');
  const names = Array.isArray(saved) ? saved.filter((n) => typeof n === 'string').map((n) => n.slice(0, NAME_MAX)).slice(0, MAX_PLAYERS) : [first];
  return [...names, ...Array(Math.max(0, min - names.length)).fill('')];
}

export function createParty({ root, key, myName, resume }) {
  const game = PARTY[key];
  const options = createOptions(key, game.options, { host: true });
  const context = () => ({ random: Math.random, now: Date.now() });
  let names = savedNames(myName, game.min);
  let state = null;
  let screen = null;
  let clock = null;
  let shownSeconds = null;
  let lockedUntil = 0;

  function begin() {
    names = names.map((n) => n.trim());
    write('localStorage', 'party-players', names);
    show(startMatch(key, names, options.values(), read('localStorage', `deck-${key}`), context()));
  }

  function setup() {
    state = screen = clock = null;
    write('sessionStorage', SAVED, null);
    const change = (next) => { names = next; setup(); };
    const rows = names.map((name, i) => {
      const input = document.createElement('input');
      Object.assign(input, { value: name, maxLength: NAME_MAX, dir: 'auto', autocomplete: 'off' });
      const label = { n: i + 1 };
      Object.assign(input.dataset, { label: 'partyPlayer', args: JSON.stringify(label) });
      input.oninput = () => { names = names.with(i, input.value); };
      const remove = node('button', { key: '✕' });
      remove.type = 'button';
      Object.assign(remove.dataset, { label: 'partyRemove', args: JSON.stringify(label) });
      remove.disabled = names.length <= game.min;
      remove.onclick = () => change(names.toSpliced(i, 1));
      return node('div', { className: 'party-row', children: [node('span', { key: 'partyPlayer', params: label }), input, remove] });
    });
    const more = node('button', { key: 'partyAdd' });
    more.disabled = names.length >= MAX_PLAYERS;
    more.onclick = () => change([...names, '']);
    const mix = node('button', { key: 'partyShuffle' });
    mix.onclick = () => change(shuffle(names, Math.random));
    const go = node('button', { key: 'partyBegin', className: 'again' });
    go.onclick = begin;
    const teamed = game.options.some((o) => o.key === 'teams');
    root.replaceChildren(
      node('p', { key: 'partyPlayers', className: 'party-big' }),
      node('p', { key: 'partyMin', params: { n: game.min } }),
      ...rows,
      node('div', { className: 'party-buttons', children: [more, mix] }),
      ...(teamed ? [node('p', { key: 'partyTeamsNote' })] : []),
      options.el,
      node('div', { className: 'party-buttons', children: [go] }),
    );
    apply(root);
  }

  function press(b) {
    if (Date.now() < lockedUntil) return;
    if (b.type === 'again') return begin();
    if (b.type === 'change') return setup();
    if (b.type === 'hit' || b.type === 'yes') sfx('good');
    if (b.type === 'foul') sfx('bad');
    show(act(state, b.type, b.arg, context()));
  }

  const drawButton = (b) => {
    const el = node('button', { key: b.key, params: b.params, className: b.kind });
    el.type = 'button';
    el.onclick = () => press(b);
    return el;
  };

  function drawScreen() {
    const { lines, buttons, rows = [], more, canvas, scores } = screen;
    const [first, ...rest] = lines.map((l) => node('p', { key: l.key, params: l.params, className: `party-${l.kind}` }));
    if (first) first.tabIndex = -1;
    clock = screen.clock ? node('div', { className: 'party-clock' }) : null;
    clock?.setAttribute('role', 'timer');
    const table = scores && state.scores.length > 0;
    root.replaceChildren(
      ...(clock ? [clock] : []),
      ...(first ? [first, ...rest] : []),
      ...(canvas ? createCanvas() : []),
      ...rows.map((r) => node('div', { className: 'party-row', children: [node('span', { key: r.key, params: r.params }), ...r.buttons.map(drawButton)] })),
      node('div', { className: 'party-buttons', children: buttons.map(drawButton) }),
      ...(more ? [node('details', { className: 'party-more', children: [node('summary', { key: more.key }), ...more.items.map((item) => node('div', { key: item }))] })] : []),
      ...(table ? [node('ul', { className: 'party-scores', children: standings(state).map(({ name, score }) => node('li', { key: 'partyScore', params: { name, n: isolate(score) } })) })] : []),
    );
    apply(root);
    return first;
  }

  function show(next) {
    if (next === state) return;
    const samePhase = state?.phase === next.phase;
    const buttons = () => [...root.querySelectorAll('button')];
    const focused = buttons().indexOf(document.activeElement);
    state = next;
    screen = view(state);
    shownSeconds = null;
    // Rows are counters tapped quickly on purpose, so only they stay open to fast taps.
    if (!samePhase || !screen.rows) lockedUntil = Date.now() + TAP_GUARD_MS;
    const first = drawScreen();
    (samePhase ? buttons()[focused] : first)?.focus();
    write('sessionStorage', SAVED, state);
    if (game.cards) write('localStorage', `deck-${key}`, state.deck);
    if (state.phase === 'over') sfx('cheer');
    tick();
  }

  function tick() {
    if (!screen?.clock) return;
    const { until, hidden } = screen.clock;
    const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
    if (seconds !== shownSeconds) {
      shownSeconds = seconds;
      clock.textContent = hidden ? '💣' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      clock.classList.toggle('bomb', !!hidden);
      clock.classList.toggle('low', !hidden && seconds <= LOW_SECONDS);
      if (seconds > 0 && (hidden || seconds <= LOW_SECONDS)) sfx('tick');
    }
    if (Date.now() < until) return;
    sfx(hidden ? 'boom' : 'bad');
    show(act(state, 'time', undefined, context()));
  }

  setInterval(tick, TICK_MS);
  const saved = resume ? read('sessionStorage', SAVED) : null;
  try {
    if (saved?.key === key) show(saved); else setup();
  } catch (e) {
    console.warn('the saved group game could not be opened', e);
    setup();
  }
}
