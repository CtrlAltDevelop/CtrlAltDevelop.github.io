// The football and billiards screen. The host runs the table and sends every frame to the guest.
import { apply, setText } from '../i18n.js';
import { newTable, shoot, tick, canFlick, call, place, needsCall, lowest, OPTIONS, TEAM_COUNT, WIDTH, HEIGHT, GOALS_TO_WIN, POCKETS } from './flick.js';
import { kits, drawTable, drawAim } from './flick-draw.js';
import { createOptions } from './options.js';
import { createTurnTimer } from './turn-timer.js';
import { countdown } from '../hud.js';
import { flash, reducedMotion } from '../effects.js';
import { showMeters } from './meters.js';

const FRAME_MS = 32;
const PULL_PX = 150; // table units of drag for full power
const REPLAY_MS = 80; // per frame, so the replay runs slower than the shot did
const REPLAY_FRAMES = 45;
// Spin buttons: [string key, axis of [side, roll], value].
const SPINS = [['poolSpinTop', 1, 1], ['poolSpinBack', 1, -1], ['poolSpinLeft', 0, -1], ['poolSpinRight', 0, 1]];

function button(box, key, onclick) {
  const b = document.createElement('button');
  b.type = 'button';
  setText(b, key);
  b.onclick = onclick;
  box.append(b);
  return b;
}

export const createFlick = (sport) => ({ root, host, send, say, score }) => {
  const me = host ? 0 : 1;
  let state = newTable(sport);
  let teams = [-1, -1];
  let left = 0;
  let round = 0;
  let loop = null;
  let aim = null; // { id } while this player is dragging
  let seen = null; // the last table drawn, to notice goals and potted balls
  let frames = []; // the discs of each frame of the current shot
  let replay = null; // { list, at } while a goal is shown again
  let replayTimer = null;
  let armed = false; // the next flick is the fire shot
  let spin = [0, 0];

  root.innerHTML = `<p class="info flick-hint" role="status"></p><p class="info flick-replay" data-i18n="soccerReplay" hidden></p>
    <canvas width="${WIDTH}" height="${HEIGHT}" class="arena pitch" data-label="${sport}"></canvas>
    <div class="actions flick-tools"></div><div class="actions flick-pockets" dir="ltr" hidden></div>
    <div class="meters" dir="ltr"></div><button class="again" type="button" hidden data-i18n="again"></button>`;
  apply(root);
  const canvas = root.querySelector('canvas');
  const again = root.querySelector('.again');
  const hint = root.querySelector('.flick-hint');
  const note = root.querySelector('.flick-replay');
  const tools = root.querySelector('.flick-tools');
  const pocketBox = root.querySelector('.flick-pockets');
  const ctx = canvas.getContext('2d');
  const options = createOptions(sport, OPTIONS[sport], { host, onChange: () => changedOption(), onNew: () => restart() });
  root.append(options.el);
  const myTeam = () => options.values().team ?? -1;

  const fireButton = sport === 'soccer' ? button(tools, 'soccerFire', () => { armed = !armed; renderTools(); }) : null;
  const spinButtons = sport === 'pool' ? SPINS.map(([key, axis, value]) => [button(tools, key, () => {
    spin = spin.with(axis, spin[axis] === value ? 0 : value);
    renderTools();
  }), axis, value]) : [];
  // The guest sees the table turned around, so both play from the bottom and pockets swap ends.
  const seat = (i) => (me ? POCKETS.length - 1 - i : i);
  const pocketButtons = sport === 'pool' ? POCKETS.map((_, i) => button(pocketBox, `poolPocket${i}`, () => act({ call: seat(i) }))) : [];

  const flip = (x, y) => (me ? [WIDTH - x, HEIGHT - y] : [x, y]);
  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    return flip(((e.clientX - box.left) / box.width) * WIDTH, ((e.clientY - box.top) / box.height) * HEIGHT);
  };
  const pull = (e) => {
    const from = state.discs.find((d) => d.id === aim.id);
    const [x, y] = point(e);
    const [dx, dy] = [(from.x - x) / PULL_PX, (from.y - y) / PULL_PX];
    const size = Math.max(1, Math.hypot(dx, dy));
    return [from, dx / size, dy / size];
  };
  const myMove = () => !state.moving && state.winner === null && state.turn === me;

  function draw(pointer) {
    const discs = replay ? replay.list[replay.at] : state.discs;
    drawTable(ctx, { sport, discs, flip, kit: kits(teams), called: state.called, active: (d) => !replay && canFlick(state, d, me) });
    if (!pointer || !aim) return;
    const [from, dx, dy] = pull(pointer);
    drawAim(ctx, { discs, from, dx, dy, flip });
  }

  function renderTools() {
    const mine = myMove();
    if (fireButton) {
      fireButton.disabled = !mine || !state.fire[me];
      fireButton.setAttribute('aria-pressed', String(armed && state.fire[me]));
    }
    for (const [b, axis, value] of spinButtons) {
      b.disabled = !mine;
      b.setAttribute('aria-pressed', String(spin[axis] === value));
    }
    const naming = mine && needsCall(state);
    pocketBox.hidden = !naming;
    pocketButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(state.called === seat(i))));
    if (mine && state.hand) setText(hint, 'poolHintPlace');
    else if (naming && state.called === null) setText(hint, 'poolHintCall');
    // While balls roll the nine may already be down, so keep the number the shot started with.
    else if (state.opts.mode === 'nine' && state.winner === null) setText(hint, 'poolHintNine', { n: state.moving ? state.target : lowest(state.discs) });
    else setText(hint, '');
  }

  // Scores, controls and status. A winning goal is announced after its replay.
  function show() {
    const { winner, turn, goals, opts } = state;
    const nine = opts.mode === 'nine';
    score(goals[me], goals[1 - me]);
    showMeters(root.querySelector('.meters'), [sport === 'soccer'
      ? { key: 'meterGoals', mine: goals[me], theirs: goals[1 - me], max: GOALS_TO_WIN }
      : { key: 'meterPotted', mine: goals[me], theirs: goals[1 - me], max: nine ? 9 : 7 }]);
    renderTools();
    const held = replay && winner !== null;
    again.hidden = !host || winner === null || !!held;
    if (held) return;
    if (winner !== null) say(winner === me ? 'won' : 'lost');
    else if (nine) say(turn === me ? 'yourTurn' : 'foeTurn');
    else say(turn === me ? 'yourTurnAs' : 'foeTurnAs', { mark: kits(teams)[me].mark });
  }

  function endReplay() {
    clearTimeout(replayTimer);
    replay = null;
    note.hidden = true;
  }

  function playReplay() {
    replayTimer = setTimeout(() => {
      if (replay.at + 1 < replay.list.length) {
        replay = { ...replay, at: replay.at + 1 };
        draw();
        return playReplay();
      }
      endReplay();
      draw();
      show();
    }, REPLAY_MS);
  }

  // What changed since the last table: record the shot, and announce goals, pots and fouls.
  function observe() {
    const before = seen;
    seen = state;
    if (state.moving) frames = before?.moving ? [...frames, state.discs].slice(-REPLAY_FRAMES) : [state.discs];
    // Goals and pots only happen while a shot runs; anything else is a new match or a rejoin.
    if (!before?.moving) return;
    if (sport === 'soccer') {
      const scorer = [0, 1].find((who) => state.goals[who] > before.goals[who]);
      if (scorer === undefined) return;
      if (state.winner === null) flash(scorer === me ? 'goal' : 'foeGoal', scorer === me);
      if (reducedMotion() || !frames.length || !state.scored) return;
      endReplay();
      replay = { list: [...frames, state.scored], at: 0 };
      note.hidden = false;
      playReplay();
      return;
    }
    if (state.winner !== null) return; // the result screen says it
    if (state.foul && !state.moving) return flash(state.foul === 'scratch' ? 'scratch' : 'poolWrongBall', before.turn !== me);
    const down = before.discs.filter((d) => d.kind !== 'cue' && !state.discs.some((o) => o.id === d.id));
    if (!down.length) return;
    const mine = state.opts.mode === 'nine' ? before.turn === me : down.some((d) => d.owner === me);
    flash(mine ? 'potted' : 'foePotted', mine);
  }

  function render() {
    if (replay && !state.scored) endReplay(); // the next shot or a new match began
    observe();
    if (!myMove()) [aim, armed, spin] = [null, false, [0, 0]]; // the table moved on: drop the drag and the picks
    draw();
    show();
    // Only here: ending a replay must not start the turn bar over.
    countdown(state.winner === null && !state.moving ? left : 0);
  }

  const timer = createTurnTimer(() => {
    if (needsCall(state) && state.called === null) state = call(state, state.turn, Math.floor(Math.random() * POCKETS.length));
    const own = state.discs.find((d) => canFlick(state, d, state.turn));
    const angle = Math.random() * 7;
    if (own) launch(state.turn, own.id, Math.cos(angle) * 0.6, Math.sin(angle) * 0.6);
  });

  function publish() {
    left = 0;
    if (state.winner !== null) timer.stop();
    else if (!state.moving) left = timer.arm(`${round}:${state.shots ?? 0}`);
    send({ state, left, teams, opts: options.shared() });
    render();
  }

  function run() {
    clearTimeout(loop);
    loop = setTimeout(() => {
      state = tick(state);
      if (!state.moving) state = { ...state, shots: (state.shots ?? 0) + 1 };
      publish();
      if (state.moving) run();
    }, FRAME_MS);
  }

  function launch(player, id, dx, dy, extra) {
    const next = shoot(state, player, id, dx, dy, extra);
    if (next === state) return;
    state = { ...next, shots: state.shots ?? 0 };
    timer.stop();
    publish();
    run();
  }

  function change(next) {
    if (next === state) return;
    state = next;
    publish();
  }

  function setTeam(player, team) {
    if (sport !== 'soccer' || !Number.isInteger(team) || team < -1 || team >= TEAM_COUNT || teams[player] === team) return;
    teams = teams.with(player, team);
    publish();
  }

  // Host: one message from either player. The rules refuse anything not allowed.
  function handle(player, msg) {
    if (Array.isArray(msg?.shot)) launch(player, ...msg.shot.slice(0, 3), { fire: msg.fire, spin: msg.spin });
    else if (Array.isArray(msg?.place)) change(place(state, player, msg.place[0], msg.place[1]));
    else if (msg?.call !== undefined) change(call(state, player, msg.call));
    else if (msg?.team !== undefined) setTeam(player, msg.team);
  }
  const act = (msg) => (host ? handle(0, msg) : send(msg));

  function changedOption() {
    if (host) {
      if (myTeam() !== teams[0]) setTeam(0, myTeam());
      else publish();
    } else if (sport === 'soccer') send({ team: myTeam() });
  }

  canvas.onpointerdown = (e) => {
    if (replay) { // a tap skips it
      endReplay();
      draw();
      return show();
    }
    const [x, y] = point(e);
    const unnamed = needsCall(state) && state.called === null;
    const hit = state.discs.find((d) => canFlick(state, d, me) && Math.hypot(d.x - x, d.y - y) < d.r + 22);
    if (hit && !unnamed) {
      aim = { id: hit.id };
      canvas.setPointerCapture?.(e.pointerId);
      return;
    }
    if (!myMove()) return;
    const pocket = needsCall(state) ? POCKETS.findIndex(([px, py]) => Math.hypot(px - x, py - y) < 36) : -1;
    if (pocket >= 0) act({ call: pocket });
    else if (state.hand) act({ place: [x, y] });
  };
  canvas.onpointermove = (e) => { if (aim) draw(e); };
  canvas.onpointercancel = () => { aim = null; draw(); };
  canvas.onpointerup = (e) => {
    if (!aim) return;
    const [from, dx, dy] = pull(e);
    aim = null;
    if (Math.hypot(dx, dy) > 0.05) {
      const msg = { shot: [from.id, dx, dy], ...(armed && state.fire[me] && { fire: true }), ...(spin.some(Boolean) && { spin }) };
      armed = false;
      spin = [0, 0];
      act(msg);
    }
    draw();
  };

  function restart() {
    round += 1;
    state = newTable(sport, (round - 1) % 2, options.shared());
    teams = teams.with(0, myTeam());
    clearTimeout(loop);
    endReplay();
    timer.stop();
    publish();
  }
  again.onclick = restart;

  return {
    start() {
      if (!host) return render();
      if (!round) return restart();
      publish();
      if (state.moving) run(); // carry on after a reconnect
    },
    save: () => ({ state, round, teams }),
    load(saved) {
      ({ round } = saved);
      state = { ...newTable(sport, 0, saved.state.opts), ...saved.state };
      teams = saved.teams ?? teams;
    },
    data(msg) {
      if (host) return handle(1, msg);
      if (!msg?.state) return;
      ({ state, left, teams } = msg);
      options.show(msg.opts);
      render();
      if (sport === 'soccer' && !state.moving && teams[1] !== myTeam()) send({ team: myTeam() });
    },
    stop() {
      clearTimeout(loop);
      endReplay();
      timer.stop();
      countdown(0);
      aim = null;
      armed = false;
      again.hidden = true;
    },
  };
};
