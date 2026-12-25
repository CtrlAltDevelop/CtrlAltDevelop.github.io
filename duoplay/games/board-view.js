import { setText, apply } from '../i18n.js';
import { newMatch, act, canAct, defaults, other, DISC } from './board.js';
import { showMeters } from './meters.js';
import { createTurnTimer, createChessClock, TURN_SECONDS } from './turn-timer.js';
import { createOptions } from './options.js';
import { drawCells, drawArrows, drawActions, drawPanels, drawOffers, ART } from './board-grid.js';
import { countdown, clockText } from '../hud.js';
import { sfx, reducedMotion } from '../effects.js';

const tap = (a) => a !== null && a !== undefined;
const AUTO_LIMIT = 40; // most moves a timeout plays before giving up

const LAYOUT = `<div class="clocks" hidden><span></span><span></span></div><div class="extra"></div><p class="info"></p>
  <div class="board-wrap"><div class="grid" dir="ltr"></div><svg class="arrows" aria-hidden="true"></svg></div>
  <div class="actions"></div><div class="below"></div>
  <p class="own-title" hidden></p><div class="grid own" dir="ltr" hidden></div>
  <div class="panels"></div><div class="meters" dir="ltr"></div><div class="offers"></div>
  <button class="again" type="button" hidden data-i18n="again"></button>`;

export const createBoard = (rules, name) => ({ root, host, send, say, score }) => {
  const me = host ? 0 : 1;
  const ui = rules.ui ?? {};
  // Host only.
  let wins = [0, 0];
  let state = null;
  let round = 0;
  let ended = null; // a result the rules did not give: resigned, agreed draw, out of time
  let history = []; // the state at the start of each past turn, for take-backs
  let turnStart = null;
  let undos = [0, 0];
  let offer = null; // { kind, by } waiting for the other player
  let seq = 0; // goes up with every change of the board, so sounds play once
  let later = null;
  // Each player.
  let shown = []; // cell faces from the last draw, so only changed cells animate
  let latest = []; // cells the last move changed, outlined until the next one
  let phase; // a new phase shows a different board, so old marks mean nothing
  let match = 0; // the match on screen, so a new one starts with no last-move marks
  let message = null; // the last thing shown, to redraw when a personal preference changes
  let previous = null;
  let ticking = null;

  root.innerHTML = LAYOUT;
  apply(root);
  const [clocksBox, extra, info, grid, arrows, actions, below, ownTitle, own, panels, meters, offers, again] = [
    '.clocks', '.extra', '.info', '.grid', '.arrows', '.actions', '.below', '.own-title', '.own', '.panels', '.meters', '.offers', '.again',
  ].map((s) => root.querySelector(s));

  const options = createOptions(name, rules.options, {
    host,
    onChange: () => { if (host && state) publish(); else if (message) show(message); },
    onNew: () => restart(),
  });
  root.append(options.el);

  const choose = (a) => (host ? move(0, a) : send({ a }));
  const propose = (kind) => (host ? proposed(0, kind) : send({ offer: kind }));
  const answer = (yes) => (host ? answered(0, yes) : send({ answer: yes }));

  function showClocks(clocks, turn, over) {
    clearInterval(ticking);
    clocksBox.hidden = !clocks;
    if (!clocks) return;
    const since = Date.now();
    const paint = () => [me, other(me)].forEach((p, i) => {
      const el = clocksBox.children?.[i];
      if (!el) return;
      const running = !over && p === turn;
      const ms = Math.max(0, clocks[p] - (running ? Date.now() - since : 0));
      setText(el, i ? 'clockFoe' : 'clockMine', { time: clockText(Math.ceil(ms / 1000)) });
      el.classList.toggle('run', running);
    });
    paint();
    if (!over) ticking = setInterval(paint, 250);
  }

  function show(msg) {
    const { view, turn, result, total, left, round: now, can = turn === me } = msg;
    const fresh = msg.seq !== message?.seq;
    message = msg;
    if (!host) options.show(msg.opts);
    if (now !== match || view.phase !== phase) { match = now; phase = view.phase; shown = []; latest = []; previous = null; }
    grid.style.setProperty('--cols', view.cols);
    grid.dataset.game = name;
    setText(info, ...(view.info || ['']));
    // Classes such as a selection are not moves.
    const faces = view.cells.map((c) => JSON.stringify(ui.face ? ui.face(c) : c.t));
    const before = shown.length === faces.length ? shown : faces;
    shown = faces;
    const changed = faces.flatMap((face, i) => (face !== before[i] ? [i] : []));
    // Most of the board changing means a new match, not a move.
    if (changed.length) latest = changed.length > faces.length / 2 ? [] : changed;
    const over = result !== null;
    drawCells(grid, view, { ui, changed, latest, locked: over || !can, choose });
    drawArrows(arrows, view);
    drawActions(actions, view.actions, { over, choose });
    drawPanels(panels, view.panels);
    drawOffers(offers, { kinds: rules.offers, offer: msg.offer, me, over, mayUndo: msg.mayUndo?.[me], propose, answer });
    // A second, read-only board, such as your own fleet.
    own.hidden = ownTitle.hidden = !view.own;
    if (view.own) setText(ownTitle, view.ownTitle ?? 'shipsMine');
    own.style.setProperty('--cols', view.cols);
    own.dataset.game = name;
    own.replaceChildren(...(view.own ?? []).map((c, i) => {
      const cell = document.createElement('span');
      const art = { ...ART, ...ui.art }[c.t];
      cell.className = [art && `art ${art}`, c.k].filter(Boolean).join(' ');
      cell.textContent = c.t;
      cell.setAttribute('role', 'img');
      Object.assign(cell.dataset, { label: 'cell', args: JSON.stringify({ n: i + 1, v: c.t }) });
      return cell;
    }));
    apply(own);
    showMeters(meters, view.meters);
    showClocks(msg.clocks, turn, over);
    again.hidden = !host || !over;
    score(total[me], total[1 - me]);
    if (over) say(result === 'draw' ? 'tie' : result === me ? 'won' : 'lost');
    else if (view.status) say(...view.status);
    else if (rules.colored) say(can ? 'yourTurnAs' : 'foeTurnAs', { mark: rules.mark?.(me) ?? DISC[me] });
    else say(can ? 'yourTurn' : 'foeTurn');
    countdown(over ? 0 : left);
    if (fresh && view.sound) sfx(view.sound);
    ui.render?.({
      root, grid, extra, below, view, previous, changed, fresh, me, turn, can, result, choose,
      prefs: options.values(), motion: !reducedMotion(), sfx,
    });
    previous = view;
  }

  const resultOf = () => ended ?? rules.result(state);
  const turnKey = (s) => rules.turnKey?.(s) ?? s.turn;
  const seconds = () => (typeof rules.seconds === 'function' ? rules.seconds(state) : rules.seconds ?? TURN_SECONDS);
  const clockSeconds = () => rules.clock?.(state.opts) ?? 0; // 0: no chess clock, a turn timer instead
  const mayUndo = (p) => undos[p] < (rules.undoLimit ?? Infinity) && history.some((s) => s.turn === p);

  // A timeout plays for whoever still has to act.
  const timer = createTurnTimer(() => {
    const key = turnKey(state);
    for (const p of [0, 1].filter((q) => canAct(rules, state, q))) {
      for (let i = 0; i < AUTO_LIMIT && turnKey(state) === key && resultOf() === null && canAct(rules, state, p); i += 1) {
        // A move may only pick a piece, so keep going until the turn really passes.
        const moves = rules.view(state, p).cells.filter((c) => tap(c.a) && !c.noAuto);
        const a = rules.auto ? rules.auto(state, p, Math.random) : moves[Math.floor(Math.random() * moves.length)]?.a;
        if (!tap(a)) break;
        move(p, a);
      }
    }
  });
  const clock = createChessClock((p) => finish(rules.flag?.(state, p) ?? other(p)));

  function publish() {
    const result = resultOf();
    clearTimeout(later);
    let left = 0;
    let clocks = null;
    if (result !== null) { timer.stop(); clock.stop(); }
    if (clockSeconds()) clocks = result === null ? clock.run(state.turn) : clock.left();
    else if (result === null && seconds()) left = timer.arm(turnKey(state), seconds());
    else timer.stop();
    // A change that happens by itself, such as the end of a peek.
    const next = result === null && rules.later?.(state);
    if (next) later = setTimeout(() => commit({ ...next.next(state), opts: state.opts }), next.ms);
    const shared = { turn: state.turn, result, total: wins, left, round, clocks, seq, offer, mayUndo: [mayUndo(0), mayUndo(1)], opts: options.shared() };
    const forPlayer = (p) => ({ ...shared, can: canAct(rules, state, p), view: rules.view(state, p) });
    send(forPlayer(1));
    show(forPlayer(0));
  }

  function tally() {
    const result = resultOf();
    if (result === 0 || result === 1) wins = wins.with(result, wins[result] + 1);
  }

  function commit(next) {
    if (turnKey(next) !== turnKey(state)) {
      if (rules.offers?.includes('undo')) history = [...history, turnStart];
      turnStart = next;
      offer = null; // a move answers a pending offer with "no"
    }
    state = next;
    seq += 1;
    tally();
    publish();
  }

  function move(player, a) {
    if (!state || resultOf() !== null) return;
    const next = act(rules, state, player, a);
    if (next !== state) commit(next);
  }

  function finish(result) {
    ended = result;
    offer = null;
    seq += 1;
    tally();
    publish();
  }

  function proposed(by, kind) {
    if (!state || resultOf() !== null || !rules.offers?.includes(kind)) return;
    if (kind === 'resign') return finish(other(by));
    if (offer || (kind === 'undo' && !mayUndo(by))) return;
    offer = { kind, by };
    publish();
  }

  function answered(by, yes) {
    if (!offer || offer.by === by || resultOf() !== null) return;
    const { kind, by: from } = offer;
    offer = null;
    if (!yes) return publish();
    if (kind === 'draw') return finish('draw');
    // Back to the start of the asker's last turn.
    const at = history.findLastIndex((s) => s.turn === from);
    if (at < 0) return publish();
    state = turnStart = history[at];
    history = history.slice(0, at);
    undos = undos.with(from, undos[from] + 1);
    timer.stop();
    seq += 1;
    publish();
  }

  function restart() {
    // Players take turns starting, unless the rules fix it.
    state = newMatch(rules, rules.first ?? round % 2, Math.random, { ...defaults(rules.options), ...options.shared() });
    round += 1;
    [ended, offer, history, turnStart, undos] = [null, null, [], state, [0, 0]];
    seq += 1;
    timer.stop();
    clock.reset(clockSeconds());
    publish();
  }
  again.onclick = restart;

  return {
    start() { if (host) { if (state) publish(); else restart(); } }, // again after a reconnect: keep the match
    save: () => ({ state, wins, round, ended, history, turnStart, undos, clocks: clock.left() }),
    load(saved) {
      ({ state, wins, round, ended = null, history = [], turnStart = saved.state, undos = [0, 0] } = saved);
      if (state) state = { opts: defaults(rules.options), ...state };
      if (saved.clocks) clock.load(saved.clocks);
    },
    data(msg) {
      if (!host) show(msg);
      else if (Number.isInteger(msg?.a)) move(1, msg.a);
      else if (typeof msg?.offer === 'string') proposed(1, msg.offer);
      else if (typeof msg?.answer === 'boolean') answered(1, msg.answer);
    },
    stop() {
      timer.stop();
      clock.stop();
      clearTimeout(later);
      clearInterval(ticking);
      countdown(0);
      for (const box of [grid, actions, offers]) box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      again.hidden = true;
    },
  };
};
