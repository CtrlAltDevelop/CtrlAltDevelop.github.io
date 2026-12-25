import { setText, apply, t } from '../i18n.js';
import { createTurnTimer } from './turn-timer.js';
import { createOptions } from './options.js';
import { countdown } from '../hud.js';
import { sfx } from '../effects.js';
import { OPTIONS, newGame, play, shut, result, winLine, fading, canPlace, openCells, turnSeconds } from './xo.js';

const MARKS = {
  '': '',
  X: '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="sx" d="M14 14l36 36M50 14L14 50"/></svg>',
  O: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="so" cx="32" cy="32" r="20"/></svg>',
};
const LOCK = '<span class="shut" aria-hidden="true">🔒</span>';
const RULES = { 3: 'xoRule', 4: 'xoRule4', big: 'xoRuleBig' };

// Labels only: setText would replace the element's children. The key is kept for a language switch.
function describe(el, key, params) {
  Object.assign(el.dataset, { label: key, args: JSON.stringify(params) });
  el.setAttribute('aria-label', t(key, params));
}

export function createXo({ root, host, send, say, score }) {
  const me = host ? 'X' : 'O';
  const foe = host ? 'O' : 'X';
  const wins = { X: 0, O: 0 };
  let counted = false;
  let armed = false; // the next tap places the lock
  let cells = [];
  let subs = [];
  let locked = null; // locks seen last, for the sound

  root.innerHTML = '<p class="xo-rule"></p><div id="board"></div><button class="xo-lock" type="button" aria-pressed="false" hidden data-i18n="xoLockUse"></button><button class="again" type="button" hidden data-i18n="again"></button>';
  apply(root);
  const [rule, grid, lockButton, again] = ['.xo-rule', '#board', '.xo-lock', '.again'].map((s) => root.querySelector(s));
  const options = createOptions('xo', OPTIONS, { host, onNew: () => restart() });
  root.append(options.el);
  let state = newGame(Math.random, options.values());

  function tap(i) {
    const lock = armed;
    armed = false;
    if (host) move(i, me, lock); else send({ move: i, lock });
  }
  const cell = (i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.onclick = () => tap(i);
    return b;
  };
  function build() {
    grid.dataset.size = state.size;
    cells = state.board.map((_, i) => cell(i));
    subs = [];
    if (state.size !== 'big') return grid.replaceChildren(...cells);
    subs = Array.from({ length: 9 }, (_, n) => {
      const sub = document.createElement('div');
      sub.className = 'sub';
      sub.setAttribute('role', 'group');
      sub.append(...cells.slice(n * 9, n * 9 + 9));
      return sub;
    });
    grid.replaceChildren(...subs);
  }

  function drawCell(i, over, line, old) {
    const b = cells[i];
    const mark = state.board[i] === 'X' || state.board[i] === 'O' ? state.board[i] : '';
    const shutMe = state.locks[foe] === i;
    const shutFoe = state.locks[me] === i;
    const face = mark || (shutMe || shutFoe ? 'lock' : '');
    // Redraw only on change, so old marks do not replay their animation.
    if (b.dataset.face !== face) {
      b.dataset.face = face;
      b.innerHTML = face === 'lock' ? LOCK : MARKS[mark];
    }
    const plain = state.size === 'big'
      ? ['xoBigCell', { b: Math.floor(i / 9) + 1, n: (i % 9) + 1, v: mark }]
      : ['cell', { n: i + 1, v: mark }];
    const [key, params] = face === 'lock' ? [shutMe ? 'xoShutMe' : 'xoShutFoe', { cell: plain }] : plain;
    describe(b, key, params);
    b.classList.toggle('fading', i === old);
    b.classList.toggle('gold', i === state.gold);
    b.classList.toggle('win', !!line?.includes(i));
    b.disabled = !!over || state.turn !== me || !canPlace(state, i, me);
  }

  function drawBoards(over, line) {
    subs.forEach((sub, n) => {
      const owner = state.boards[n];
      sub.dataset.owner = owner;
      sub.classList.toggle('target', !over && (state.target === null ? owner === '' : state.target === n));
      sub.classList.toggle('win', !!line?.includes(n));
      const key = owner === '' ? 'xoBoard' : owner === 'draw' ? 'xoBoardDrawn' : 'xoBoardWon';
      describe(sub, key, { b: n + 1, v: owner });
    });
  }

  function render(left) {
    if (cells.length !== state.board.length) build();
    const over = result(state);
    const line = winLine(state.boards ?? state.board);
    const old = over ? null : fading(state, state.turn);
    if (over || state.turn !== me) armed = false;
    cells.forEach((_, i) => drawCell(i, over, state.boards ? null : line, old));
    drawBoards(over, line);
    const misere = state.reverse && state.size !== 'big';
    setText(rule, misere ? 'xoRuleMisere' : RULES[state.size], { goal: state.reverse ? ['xoRuleReverse'] : '' });
    lockButton.hidden = !state.lock;
    lockButton.disabled = !!over || state.turn !== me || state.locks[me] !== null;
    lockButton.setAttribute('aria-pressed', String(armed));
    const locks = `${state.locks.X},${state.locks.O}`;
    if (locked !== null && locks !== locked && locks !== 'null,null') sfx('drop');
    locked = locks;
    again.hidden = !host || !over;
    if ((over === 'X' || over === 'O') && !counted) wins[over] += 1;
    counted = !!over;
    score(wins[me], wins[foe]);
    if (over === 'draw') say('tie');
    else if (over) say(over === me ? 'won' : 'lost');
    else say(state.turn === me ? 'yourTurnAs' : 'foeTurnAs', { mark: me });
    countdown(over ? 0 : left);
  }

  // The host owns the state; the guest only asks for moves.
  const timer = createTurnTimer(() => {
    const free = openCells(state, state.turn);
    move(free[Math.floor(Math.random() * free.length)], state.turn, false);
  });
  function update(next) {
    state = next;
    const over = !!result(state);
    if (over) timer.stop();
    const left = over ? 0 : timer.arm(state.turn, turnSeconds(state));
    send({ state, left, opts: options.shared() });
    render(left);
  }
  const move = (i, mark, lock) => update((lock ? shut : play)(state, i, mark));
  function restart() {
    timer.stop();
    update(newGame(Math.random, options.values()));
  }
  again.onclick = restart;
  lockButton.onclick = () => {
    armed = !armed;
    lockButton.setAttribute('aria-pressed', String(armed));
  };

  return {
    start: () => (host ? update(state) : render()),
    save: () => ({ state, wins, counted }),
    load(saved) {
      state = { ...newGame(), ...saved.state };
      ({ counted } = saved);
      Object.assign(wins, saved.wins);
    },
    data(msg) {
      if (!host) { state = msg.state; options.show(msg.opts); render(msg.left); }
      else if (Number.isInteger(msg?.move)) move(msg.move, 'O', msg.lock === true);
    },
    stop() {
      timer.stop();
      countdown(0);
      [...cells, lockButton].forEach((b) => { b.disabled = true; });
    },
  };
}
