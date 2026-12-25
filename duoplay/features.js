// Features shared by every game: looks, bets, medals, the win/loss record and the best-of-five series.
// createFeatures({ menu }) once per page; room(api) once per room. See the room() call in app.js for `api`.
import { setText } from './i18n.js';
import { onResult } from './hud.js';
import {
  AVATARS, COLORS, BETS, MEDALS, ROBOT, pickIndex, sanitizeLook, sanitizeStats, sanitizeSeries,
  award, addResult, newSeries, nextGame, recordSeries,
} from './games/features-data.js';

const FACES = { me: '😎', foe: '🤠' };
const TEAM_GAMES = ['draw']; // nobody wins these, so a series skips them
const $ = (id) => document.getElementById(id);

// `store` is a function, so that a browser that forbids storage is caught here too.
function read(key, store = () => localStorage) {
  try { return JSON.parse(store().getItem(key)); } catch { return null; }
}
function write(key, value, store = () => localStorage) {
  try { store().setItem(key, JSON.stringify(value)); } catch { /* lasts for this page only */ }
}

function node(tag, key, params) {
  const el = document.createElement(tag);
  if (key) setText(el, key, params);
  return el;
}

function button(key, onclick) {
  const b = Object.assign(node('button', key), { type: 'button' });
  b.onclick = onclick;
  return b;
}

// `choices` are [text, stringKey]: one of the two is used.
function picker(label, choices, value, onPick) {
  const select = node('select');
  select.replaceChildren(...choices.map(([text, key], i) => Object.assign(node('option', key), { value: String(i) }, !key && { textContent: text })));
  select.value = String(value);
  select.onchange = () => onPick(Number(select.value));
  const box = node('label');
  box.append(node('span', label), select);
  return { box, select };
}

function wear(side, { avatar, color }) {
  $(`${side}-avatar`).textContent = AVATARS[avatar] || FACES[side];
  document.documentElement.style.setProperty(`--${side}-color`, COLORS[color][0]); // '' removes it
}

export function createFeatures({ menu }) {
  let look = sanitizeLook(read('duo-look'));
  let stats = sanitizeStats(read('duo-stats'));
  let finished = () => {}; // the open room's handler for a finished match
  const boards = []; // one list of medals and records per panel

  function drawBoards() {
    for (const box of boards) {
      const medals = MEDALS.map((m) => node('li', stats.medals.includes(m) ? 'medalWon' : 'medalLocked', { name: [m] }));
      const friends = stats.friends.map((f) => node('li', 'recordLine', { ...f, name: f.name === ROBOT ? ['robotName'] : f.name || ['friendName'] }));
      const list = (className, items) => {
        const ul = Object.assign(node('ul'), { className });
        ul.replaceChildren(...items);
        return ul;
      };
      box.replaceChildren(node('h3', 'medalTitle'), list('medals', medals), node('h3', 'recordTitle'), friends.length ? list('record', friends) : node('p', 'recordEmpty'));
    }
  }

  function save(next) {
    stats = next;
    write('duo-stats', stats);
    drawBoards();
  }

  // Avatar, colour, medals and record, folded away; shown on the menu and in the room.
  function panel(onLook) {
    const pick = (part) => (i) => {
      look = { ...look, [part]: i };
      write('duo-look', look);
      wear('me', look);
      onLook();
    };
    const avatars = AVATARS.map((face, i) => (i ? [face] : ['', 'lookDefault']));
    const box = node('div');
    boards.push(box);
    const details = Object.assign(node('details'), { className: 'features-more' });
    details.append(
      node('summary', 'featureTitle'),
      picker('lookAvatar', avatars, look.avatar, pick('avatar')).box,
      picker('lookColor', COLORS.map(([, key]) => ['', key]), look.color, pick('color')).box,
      box,
    );
    return details;
  }

  function room({ root, host, send, game, games, change, names, resumed, solo }) {
    const me = host ? 0 : 1;
    const pool = games.filter((g) => !TEAM_GAMES.includes(g));
    let bet = host && resumed && !solo ? pickIndex(BETS, read('duo-bet', () => sessionStorage)) : 0;
    let series = host && resumed ? sanitizeSeries(read('duo-series', () => sessionStorage), pool) : null;
    let last = null; // { result, medals } of the match just finished

    const betLine = node('p');
    const seriesLine = Object.assign(node('p'), { className: 'series-line' });
    seriesLine.setAttribute('role', 'status');
    const betBox = picker('betTitle', BETS.map((key) => ['', key]), bet, (i) => { bet = i; write('duo-bet', bet, () => sessionStorage); sync(); });
    const next = button('seriesStart', () => go());
    const stop = button('seriesStop', () => setSeries(null));
    next.hidden = stop.hidden = !host;
    betBox.box.hidden = !host || solo; // a robot sings no songs
    root.replaceChildren(seriesLine, next, stop, betBox.box, betLine, panel(() => send({ look })));
    root.hidden = true;

    const seriesText = () => {
      const [mine, theirs] = [series.score[me], series.score[1 - me]];
      const key = series.winner === null ? 'seriesScore' : series.winner === me ? 'seriesWon' : 'seriesLost';
      return [key, { mine, theirs, n: series.played + (series.counted ? 0 : 1), game: [series.game] }];
    };

    // What the result window says on top of the score.
    function notes() {
      if (!last) return [];
      const lines = last.medals.map((m) => node('span', 'medalNew', { name: [m] }));
      if (bet && (last.result === 'win' || last.result === 'loss')) {
        lines.push(node('span', last.result === 'win' ? 'betCollect' : 'betPay', { what: [BETS[bet]] }));
      }
      if (series) lines.push(node('span', ...seriesText()));
      if (host && series?.counted && series.winner === null) lines.push(button('seriesNext', () => { $('result').hidden = true; go(); }));
      return lines;
    }

    function draw() {
      if (series) setText(seriesLine, ...seriesText()); else setText(seriesLine, '');
      setText(betLine, bet ? 'betLine' : '', { what: [BETS[bet]] });
      betBox.select.value = String(bet);
      const label = !series || series.winner !== null ? 'seriesStart' : series.counted ? 'seriesNext' : game() !== series.game ? 'seriesResume' : '';
      next.hidden = !host || !label;
      if (label) setText(next, label);
      stop.hidden = !host || !series;
      $('result-notes').replaceChildren(...notes());
    }

    function sync() {
      if (host) send({ bet, series });
      draw();
    }

    function setSeries(value) {
      if (value && value.winner === me && series?.winner !== me) {
        const before = stats.medals;
        save(award(stats, 'medalChampion'));
        if (last && !before.includes('medalChampion')) last = { ...last, medals: [...last.medals, 'medalChampion'] };
      }
      series = value;
      if (host) write('duo-series', series, () => sessionStorage);
      sync();
    }

    // Host: start a series, move to its next game, or go back to the one still to be played.
    function go() {
      last = null;
      if (!series || series.winner !== null) setSeries(newSeries(pool, game()));
      else if (series.counted) setSeries(nextGame(series, pool, game()));
      change(series.game);
      draw();
    }

    finished = ({ result, ms }) => {
      if (result === 'team') return;
      const before = stats.medals;
      save(addResult(stats, { result, game: game(), foe: names().foe, ms }));
      last = { result, medals: stats.medals.filter((m) => !before.includes(m)) };
      if (host && series && game() === series.game) {
        setSeries(recordSeries(series, result === 'draw' ? 'draw' : result === 'win' ? me : 1 - me));
      } else draw();
    };

    return {
      connected() {
        root.hidden = false;
        send({ look });
        sync();
      },
      data(msg) {
        if (msg.look) wear('foe', sanitizeLook(msg.look));
        // Only the host decides the bet and the series.
        if (host || msg.bet === undefined) return;
        bet = pickIndex(BETS, msg.bet);
        setSeries(sanitizeSeries(msg.series, pool));
      },
      changed() {
        last = null;
        draw();
      },
      disconnected() {
        root.hidden = true;
        last = null;
        wear('foe', sanitizeLook());
        draw();
      },
    };
  }

  wear('me', look);
  wear('foe', sanitizeLook());
  menu.replaceChildren(panel(() => {}));
  drawBoards();
  onResult((r) => finished(r));
  return { room };
}
