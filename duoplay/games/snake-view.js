import { setText, apply } from '../i18n.js';
import { SIZE, newSnake, turn, step, boost, canBoost, isGolden, tickMs } from './snake.js';
import { MAPS } from './snake-maps.js';
import { createOptions } from './options.js';
import { showMeters } from './meters.js';

const OPTIONS = [
  { key: 'items', label: 'snakeItems', choices: [[false, 'snakeOff'], [true, 'snakeOn']] },
  { key: 'boost', label: 'snakeBoostOption', choices: [[false, 'snakeOff'], [true, 'snakeOn']] },
  { key: 'edges', label: 'snakeEdges', choices: [['wall', 'snakeEdgeWall'], ['wrap', 'snakeEdgeWrap']] },
  { key: 'map', label: 'snakeMap', choices: [['none', 'snakeMapNone'], ['blocks', 'snakeMapBlocks'], ['bars', 'snakeMapBars'], ['gates', 'snakeMapGates']] },
  { key: 'goal', label: 'snakeGoal', choices: [['last', 'snakeGoalLast'], ['time', 'snakeGoalTime']] },
];
const COLORS = ['#ff5d8f', '#3ee6c4'];
const GATES = ['#b388ff', '#ff9f43'];
const ICONS = { speed: '⚡', slow: '🐢', shield: '🛡️' };
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const ARROWS = [['up', '▲', 'up'], ['left', '◀', 'leftArrow'], ['down', '▼', 'down'], ['right', '▶', 'rightArrow']];

export function createSnake({ root, host, send, say, score }) {
  const me = host ? 0 : 1;
  const wins = [0, 0];
  let state = newSnake();
  let timer = null;
  let counted = false;

  root.innerHTML = `<p class="info snake-info"></p><canvas width="400" height="400" class="arena field" data-label="snakeBoard"></canvas><div class="meters" dir="ltr"></div><div class="pad" dir="ltr"></div>
    <button class="again" type="button" hidden data-i18n="again"></button>`;
  const ctx = root.querySelector('canvas').getContext('2d');
  const again = root.querySelector('.again');
  const info = root.querySelector('.snake-info');
  const options = createOptions('snake', OPTIONS, { host, onChange: () => send({ opts: options.shared() }), onNew: () => run() });
  root.append(options.el);
  const cell = 400 / SIZE;

  const steer = (dir) => { if (host) state = turn(state, 0, dir); else send({ dir }); };
  const pad = root.querySelector('.pad');
  const button = (className, icon, name, onclick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.textContent = icon;
    b.dataset.label = name;
    b.onclick = onclick;
    pad.append(b);
    return b;
  };
  for (const [dir, icon, name] of ARROWS) button(dir, icon, name, () => steer(dir));
  const push = () => {
    if (!host) return send({ boost: true });
    const next = boost(state, 0);
    if (next !== state) update(next);
  };
  const booster = button('boost', '⚡', 'snakeBoost', push);
  booster.hidden = true;
  apply(root);
  // Swiping on the board steers too.
  const board = root.querySelector('canvas');
  let from = null;
  board.onpointerdown = (e) => { from = [e.clientX, e.clientY]; };
  board.onpointerup = (e) => {
    if (!from) return;
    const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
    from = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  };
  const onKey = (e) => {
    // Arrows and space still belong to a focused field or list.
    if (e.target?.closest?.('input,select,textarea')) return;
    const space = e.key === ' ' && state.opts.boost && !e.target?.closest?.('button,summary');
    if (!KEYS[e.key] && !space) return;
    e.preventDefault();
    if (space) push(); else steer(KEYS[e.key]);
  };

  const square = ([x, y], inset = 0) => ctx.fillRect(x * cell + inset, y * cell + inset, cell - 2 * inset, cell - 2 * inset);
  const middle = (at) => at.map((v) => (v + 0.5) * cell);
  const circle = (at, radius) => { ctx.beginPath(); ctx.arc(...middle(at), radius, 0, 7); };
  const write = (text, [x, y], size) => {
    ctx.font = `bold ${size}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  };

  function paint() {
    const map = MAPS[state.opts.map];
    ctx.clearRect(0, 0, 400, 400);
    state.snakes.forEach((s, i) => s.forEach((at, n) => {
      ctx.fillStyle = COLORS[i];
      // A snake that is waiting is see-through.
      ctx.globalAlpha = (n ? 0.65 : 1) * (state.fx[i].wait ? 0.5 : 1);
      square(at, 1);
    }));
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    state.snakes.forEach(([head], i) => {
      if (!state.fx[i].shield) return;
      ctx.strokeStyle = '#fff';
      circle(head, cell * 0.75);
      ctx.stroke();
    });
    if (state.food) {
      ctx.fillStyle = '#ffc75f';
      circle(state.food, cell / 2.5);
      ctx.fill();
      if (isGolden(state)) {
        ctx.strokeStyle = '#fff3c4';
        circle(state.food, cell * 0.8);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#8b8fa8';
    for (const at of state.walls) square(at);
    ctx.fillStyle = '#5c6080';
    for (const at of map.walls) square(at);
    map.portals.forEach((ends, n) => ends.forEach((at) => {
      ctx.strokeStyle = ctx.fillStyle = GATES[n];
      circle(at, cell / 2 - 1);
      ctx.stroke();
      write(String(n + 1), middle(at), 12);
    }));
    if (state.item) {
      ctx.fillStyle = '#fff';
      write(ICONS[state.item.type], middle(state.item.at), 18);
    }
    if (state.ready) {
      ctx.fillStyle = '#ffc75f';
      write(String(state.ready), [200, 200], 120);
    }
  }

  // Time left and the effects on your own snake.
  function status() {
    const fx = state.fx[me];
    const notes = [
      state.opts.goal === 'time' && ['snakeTimeLeft', { s: Math.ceil(state.time / 1000) }],
      fx.speed > 0 && ['snakeFast'],
      fx.slow > 0 && ['snakeSlow'],
      fx.shield && ['snakeShield'],
    ].filter(Boolean);
    const text = JSON.stringify(notes);
    if (info.dataset.notes === text) return;
    info.dataset.notes = text;
    info.replaceChildren(...notes.map(([key, params]) => {
      const span = document.createElement('span');
      setText(span, key, params);
      return span;
    }));
  }

  function render() {
    paint();
    status();
    booster.hidden = !state.opts.boost;
    booster.disabled = !canBoost(state, me);
    showMeters(root.querySelector('.meters'), [{ key: 'meterLength', mine: state.snakes[me].length, theirs: state.snakes[1 - me].length, max: 30 }]);
    const over = state.winner !== null;
    if (over && !counted && typeof state.winner === 'number') wins[state.winner] += 1;
    counted = over;
    again.hidden = !host || !over;
    score(wins[me], wins[1 - me]);
    if (!over) say('yourSnake', { color: [me ? 'green' : 'pink'] });
    else if (state.winner === 'draw') say('bothLost');
    else if (state.winner === 'tie') say('tie');
    else say(state.winner === me ? 'won' : 'lost');
  }

  const update = (next) => { state = next; send({ state }); render(); };

  function run() {
    clearTimeout(timer);
    send({ opts: options.shared() });
    update({ ...newSnake(Math.random, options.values()), ready: 3 });
    const frame = () => {
      update(step(state));
      if (state.winner === null) timer = setTimeout(frame, tickMs(state));
    };
    // A countdown gives time to find your snake.
    const count = () => {
      update({ ...state, ready: state.ready - 1 });
      timer = setTimeout(state.ready ? count : frame, state.ready ? 1000 : tickMs(state));
    };
    timer = setTimeout(count, 1000);
  }
  again.onclick = run;

  return {
    start() { addEventListener('keydown', onKey); if (host) run(); else render(); },
    save: () => ({ wins }),
    load(saved) { saved.wins.forEach((n, i) => { wins[i] = n; }); },
    data(msg) {
      if (!host) {
        if (msg.opts) options.show(msg.opts);
        if (msg.state) { state = msg.state; render(); }
        return;
      }
      if (typeof msg?.dir === 'string') state = turn(state, 1, msg.dir);
      else if (msg?.boost === true) {
        const next = boost(state, 1);
        if (next !== state) update(next);
      }
    },
    stop() { clearTimeout(timer); removeEventListener('keydown', onKey); again.hidden = true; },
  };
}
