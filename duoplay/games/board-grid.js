// Draws the parts of a board view: cells, arrows, action buttons, side panels and offers.
import { setText, apply } from '../i18n.js';
import { DISC } from './board.js';

// Faces that are drawn by CSS; the text stays for screen readers through the cell's label.
export const ART = {
  [DISC[0]]: 'disc d0', [DISC[1]]: 'disc d1', '🌊': 'sea', '•': 'peg', '❔': 'card', '✳️': 'goal', '✖': 'hole',
  '🥢': 'stick', '🍫': 'choc', '·': 'hint',
  '🟥': 'tile c0', '🟧': 'tile c1', '🟨': 'tile c2', '🟩': 'tile c3', '🟦': 'tile c4', '🟪': 'tile c5',
};

const tap = (a) => a !== null && a !== undefined;
// Text given as a string, or as [key, params] to be translated.
const write = (el, t) => { if (Array.isArray(t)) setText(el, ...t); else el.textContent = t; };
const make = (tag, className = '') => Object.assign(document.createElement(tag), { className });
const button = (t, onclick) => {
  const b = Object.assign(make('button'), { type: 'button', onclick });
  write(b, t);
  return b;
};

export function drawCells(grid, view, { ui = {}, changed, latest, locked, choose }) {
  const art = { ...ART, ...ui.art };
  let armed = null; // the cell a touch tapped once, waiting for the second tap
  const light = (list) => [...grid.children].forEach((el, i) => el.classList.toggle('preview', list.includes(i)));
  const cells = view.cells.map((c, i) => {
    let touch = false;
    const b = button(c.t, () => {
      if (c.confirm && touch && armed !== i) { armed = i; light(c.preview ?? [i]); return; }
      choose(c.a);
    });
    b.className = c.k ?? '';
    if (art[c.t] && !ui.plain) b.classList.add('art', ...art[c.t].split(' '));
    if (changed.includes(i)) b.classList.add('pop');
    if (latest.includes(i) && !ui.plain) b.classList.add('last');
    const [label, params] = c.label ?? ['cell', { n: i + 1, v: c.t }];
    // Text and label share `args`, so a translated face keeps its own values.
    Object.assign(b.dataset, { label, args: JSON.stringify({ ...params, ...(Array.isArray(c.t) && c.t[1]) }) });
    b.disabled = locked || !tap(c.a);
    b.onpointerdown = (e) => { touch = e.pointerType === 'touch'; };
    if (c.preview) {
      b.onpointerenter = b.onfocus = () => light(c.preview);
      b.onpointerleave = b.onblur = () => { if (armed === null) light([]); };
    }
    return b;
  });
  grid.replaceChildren(...cells);
  apply(grid);
  // Added after the text is written, which would otherwise wipe it.
  view.cells.forEach((c, i) => {
    if (c.badge === undefined) return;
    const badge = make('i', 'badge');
    badge.textContent = c.badge;
    cells[i].append(badge);
  });
}

// view.arrows: [[from, to], ...], as indexes into view.cells of a square-celled grid.
export function drawArrows(svg, view) {
  const rows = Math.ceil(view.cells.length / view.cols);
  const mid = (i) => [(i % view.cols) + 0.5, Math.floor(i / view.cols) + 0.5];
  svg.setAttribute('viewBox', `0 0 ${view.cols} ${rows}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  const lines = (view.arrows ?? []).map(([from, to]) => {
    const [a, b] = [mid(from), mid(to)];
    return `<line x1="${Number(a[0])}" y1="${Number(a[1])}" x2="${Number(b[0])}" y2="${Number(b[1])}" marker-end="url(#tip)"/>`;
  }).join('');
  svg.innerHTML = lines && `<defs><marker id="tip" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L6 3L0 6z"/></marker></defs>${lines}`;
}

// view.actions: [{ a, t, disabled?, pressed? }], power-ups and the like, one list per player.
export function drawActions(box, actions = [], { over, choose }) {
  box.replaceChildren(...actions.map(({ a, t, disabled, pressed }) => {
    const b = button(t, () => choose(a));
    b.disabled = over || !!disabled;
    if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
    return b;
  }));
}

// view.panels: [{ t, items: [text], k? }], read-only lists such as captured pieces.
export function drawPanels(box, panels = []) {
  box.replaceChildren(...panels.map(({ t, items = [], k = '' }) => {
    const panel = make('section', `panel ${k}`);
    const title = make('p');
    write(title, t);
    const list = make('div');
    list.replaceChildren(...items.map((item) => {
      const span = make('span');
      write(span, item);
      return span;
    }));
    panel.append(title, list);
    return panel;
  }));
}

const OFFERS = { undo: 'offerUndo', draw: 'offerDraw', resign: 'resign' };

export function drawOffers(box, { kinds = [], offer, me, over, mayUndo, propose, answer }) {
  if (over || !kinds.length) return box.replaceChildren();
  if (offer) {
    const text = make('span');
    text.setAttribute('role', 'status');
    const mine = offer.by === me;
    setText(text, mine ? 'offerSent' : offer.kind === 'undo' ? 'offeredUndo' : 'offeredDraw');
    return box.replaceChildren(text, ...(mine ? [] : [button(['accept'], () => answer(true)), button(['decline'], () => answer(false))]));
  }
  return box.replaceChildren(...kinds.map((kind) => {
    let sure = false;
    const b = button([OFFERS[kind]], () => {
      // Resigning needs no consent, so it takes a second tap.
      if (kind === 'resign' && !sure) { sure = true; setText(b, 'resignSure'); return; }
      propose(kind);
    });
    b.disabled = kind === 'undo' && !mayUndo;
    return b;
  }));
}
