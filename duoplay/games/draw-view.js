import { setText, apply } from '../i18n.js';
import { createOptions } from './options.js';
import { createGallery } from './draw-gallery.js';
import { WORDS, LEVEL, isCorrect, isClose, isLine, joins, nextWord, offer, ownWord, points, ROUND_SECONDS as SECONDS, INK, COLORS, WORD_MAX, hint } from './draw.js';

const OPTIONS = [
  { key: 'pick', label: 'drawPick', choices: [[false, 'drawPickOff'], [true, 'drawPickThree']] },
  { key: 'category', label: 'drawCategory', choices: [['all', 'drawCatAll'], ['animal', 'drawCatAnimal'], ['food', 'drawCatFood'], ['object', 'drawCatObject'], ['own', 'drawCatOwn']] },
  { key: 'oneLine', label: 'drawStroke', choices: [[false, 'drawStrokeFree'], [true, 'drawStrokeOne']] },
];

// A word is an index in WORDS (each player reads it in their own language) or a player's own text.
const shown = (word) => (typeof word === 'number' ? [`word${word}`] : word);
const pairOf = (word) => (typeof word === 'number' ? WORDS[word] : [word, word]);

export function createDraw({ root, host, send, say, score }) {
  root.innerHTML = `<p class="word"></p><p class="letters" dir="auto"></p><div class="choices" hidden></div><form class="own" hidden><input name="own" maxlength="${WORD_MAX}" autocomplete="off" data-label="drawOwnHint" data-hint="drawOwnHint" dir="auto"><button data-i18n="drawOwnStart"></button></form>
    <canvas width="400" height="400" class="paper" data-label="drawBoard"></canvas>
    <div class="tools" hidden><div class="swatches"></div><button class="eraser" type="button" aria-pressed="false" data-label="eraser">🧽</button><button class="wipe" type="button" data-label="wipe">🗑️</button><span class="ink" data-label="ink"></span></div>
    <form class="guesses" hidden><input name="guess" maxlength="30" autocomplete="off" data-label="guess" data-hint="guessHint" dir="auto"><button data-i18n="guess"></button></form>
    <p class="log" role="log"></p><button class="again" type="button" hidden data-i18n="nextRound"></button>`;
  apply(root);
  const [wordEl, canvas, choicesEl, ownForm, form, log, again] = ['.word', 'canvas', '.choices', '.own', '.guesses', '.log', '.again'].map((s) => root.querySelector(s));
  const options = createOptions('draw', OPTIONS, { host, onChange: () => send({ opts: options.shared() }) });
  const gallery = createGallery();
  root.append(gallery.el, options.el);
  const ctx = canvas.getContext('2d');
  let drawing = false;
  let last = null;
  let pointer = null;
  let oneLine = false; // this round: the finger may not be lifted
  let drew = false;
  let lifted = false;
  let guestLine = null; // host: the guest's last stroke, to check it is one line
  let timer = null;
  let word = 0;
  let rules = options.values(); // host: fixed for the round being played
  let pending = null; // host: the drawer still has to choose a word
  let drawer = 'guest';
  let wins = 0; // shared: both players score together

  let ink = INK;
  let color = 0;
  let erasing = false;
  let used = []; // words already drawn
  let left = 0;
  let hints = null; // the guesser's blanks, one per language
  const letters = () => { root.querySelector('.letters').textContent = hints?.[document.documentElement.lang === 'en' ? 1 : 0] ?? ''; };
  const hintsFor = (reveal) => pairOf(word).map((w) => hint(w, reveal));
  const [tools, swatches, eraser, wipe, meter] = ['.tools', '.swatches', '.eraser', '.wipe', '.ink'].map((s) => root.querySelector(s));

  const line = ([a, b, c, d], paint = 0, erase = false) => {
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = COLORS[paint] ?? COLORS[0];
    ctx.lineWidth = erase ? 28 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a * 400, b * 400);
    ctx.lineTo(c * 400, d * 400);
    ctx.stroke();
  };
  const select = () => {
    [...swatches.children].forEach((b, i) => b.setAttribute('aria-pressed', String(!erasing && i === color)));
    eraser.setAttribute('aria-pressed', String(erasing));
  };
  const showInk = () => meter.style.setProperty('--ink-left', Math.max(0, ink / INK));
  swatches.replaceChildren(...COLORS.map((paint, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = paint;
    b.setAttribute('aria-label', `${i + 1}`);
    b.onclick = () => { color = i; erasing = false; select(); };
    return b;
  }));
  eraser.onclick = () => { erasing = !erasing; select(); };
  wipe.onclick = () => { if (!drawing) return; ctx.clearRect(0, 0, 400, 400); send({ clear: true }); };
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top].map((v, i) => Math.min(1, Math.max(0, v / (i ? r.height : r.width))));
  };
  canvas.onpointerdown = (e) => {
    if (!drawing || lifted || last) return; // a second finger would break the line
    canvas.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    last = point(e);
  };
  canvas.onpointermove = (e) => {
    if (!drawing || !last || e.pointerId !== pointer) return;
    const next = point(e);
    const l = [...last, ...next];
    // Erasing is free; drawing spends ink, and a dry pen draws nothing.
    if (!erasing) {
      if (ink <= 0) return;
      ink -= Math.hypot(l[2] - l[0], l[3] - l[1]);
      showInk();
    }
    last = next;
    drew = true;
    line(l, color, erasing);
    send({ line: l, color, erase: erasing });
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (e.pointerId !== pointer) return;
    last = null;
    lifted = oneLine && drew;
  };

  function clear() {
    ctx.clearRect(0, 0, 400, 400);
    drawing = false;
    last = null;
    drew = false;
    lifted = false;
    tools.hidden = true;
    form.hidden = true;
    choicesEl.hidden = true;
    ownForm.hidden = true;
    again.hidden = true;
    hints = null;
    letters();
    setText(log, '');
  }

  // Before a round: the drawer picks or types a word (`ask`), the other player waits (null).
  function choose(ask) {
    clear();
    say('drawChoosing');
    if (!ask) return setText(wordEl, 'drawWaiting');
    if (!ask.choices) {
      setText(wordEl, 'drawOwnAsk');
      ownForm.own.value = '';
      ownForm.hidden = false;
      return;
    }
    setText(wordEl, 'drawChoose');
    choicesEl.replaceChildren(...ask.choices.map((i) => {
      const b = document.createElement('button');
      b.type = 'button';
      setText(b, 'drawChoice', { word: shown(i), n: LEVEL[i] });
      b.onclick = () => (host ? chosen({ pick: i }) : send({ pick: i }));
      return b;
    }));
    choicesEl.hidden = false;
  }
  ownForm.onsubmit = (e) => {
    e.preventDefault();
    const own = ownWord(ownForm.own.value);
    if (!own) return;
    if (host) chosen({ own }); else send({ own });
  };

  function round(r) {
    clear();
    drawing = r.draw;
    oneLine = r.oneLine === true;
    ink = INK;
    color = 0;
    erasing = false;
    select();
    showInk();
    tools.hidden = !r.draw;
    eraser.hidden = wipe.hidden = oneLine;
    if (r.draw) setText(wordEl, 'drawThis', { word: shown(r.word) });
    else setText(wordEl, 'guessThis');
    form.hidden = r.draw;
    form.guess.value = '';
    if (r.draw && oneLine) setText(log, 'drawStrokeNote');
    hints = r.hints ?? null;
    letters();
  }
  function end([key, params]) {
    drawing = false;
    tools.hidden = true;
    form.hidden = true;
    say(key, params);
    gallery.add(canvas, params.word);
    again.hidden = !host;
  }
  const finish = (won) => {
    clearInterval(timer);
    timer = null;
    const level = rules.pick && typeof word === 'number' ? LEVEL[word] : 1;
    wins += won ? points(left) * level : 0;
    const text = [won ? 'correct' : 'timeUp', { word: shown(word) }];
    send({ end: text, wins });
    score(wins, wins);
    end(text);
  };

  function begin(picked) {
    pending = null;
    word = picked;
    guestLine = null;
    const { oneLine: one } = rules;
    send({ round: { draw: drawer === 'guest', word: drawer === 'guest' ? word : '', hints: drawer === 'host' ? hintsFor(false) : null, oneLine: one } });
    round({ draw: drawer === 'host', word, hints: drawer === 'guest' ? hintsFor(false) : null, oneLine: one });
    left = SECONDS;
    const tick = () => {
      if (left === 0) return finish(0);
      say('clock', { s: left });
      send({ left });
      if (left === SECONDS / 2) {
        const clue = hintsFor(true);
        if (drawer === 'host') send({ hints: clue }); else { hints = clue; letters(); }
      }
      left -= 1;
    };
    tick();
    timer = setInterval(tick, 1000);
  }

  // Only the word that was offered, or a usable one of the drawer's own, starts the round.
  function chosen(msg) {
    if (!pending) return;
    const picked = pending.choices ? pending.choices.find((i) => i === msg.pick) ?? null : ownWord(msg.own);
    if (picked === null) return;
    if (typeof picked === 'number') used = [...used, picked];
    begin(picked);
  }

  function ask(choices) {
    pending = { choices };
    send({ choose: drawer === 'guest' ? { choices } : null });
    choose(drawer === 'host' ? { choices } : null);
  }

  function next() {
    clearInterval(timer);
    timer = null;
    drawer = drawer === 'host' ? 'guest' : 'host';
    rules = options.values();
    send({ opts: options.shared() });
    if (rules.category === 'own') return ask(null);
    if (rules.pick) {
      const [choices, kept] = offer(used, Math.random, rules.category);
      used = kept;
      return ask(choices);
    }
    const [picked, kept] = nextWord(used, Math.random, rules.category);
    used = kept;
    begin(picked);
  }

  function guess(text) {
    if (!timer) return;
    if (isCorrect(text, pairOf(word))) return finish(1);
    const close = isClose(text, pairOf(word));
    setText(log, close ? 'drawClose' : 'missed', { text });
    send({ miss: text, close });
  }

  form.onsubmit = (e) => {
    e.preventDefault();
    const text = form.guess.value.trim();
    form.guess.value = '';
    if (!text || drawing) return;
    if (host) guess(text); else send({ guess: text });
  };
  again.onclick = next;

  // Host: the guest's strokes count only while the guest is drawing a running round.
  function guestDraws(msg) {
    if (drawer !== 'guest' || !timer) return;
    if (msg.clear === true) { if (!rules.oneLine) ctx.clearRect(0, 0, 400, 400); return; }
    const erase = msg.erase === true;
    if (rules.oneLine && (erase || !joins(guestLine, msg.line))) return;
    guestLine = msg.line;
    line(msg.line, msg.color, erase);
  }

  return {
    start() { if (host) next(); },
    save: () => ({ wins, drawer, used }),
    load(saved) { ({ wins, drawer, used = [] } = saved); score(wins, wins); },
    data(msg) {
      if (isLine(msg?.line) || msg?.clear === true) {
        if (host) return guestDraws(msg);
        if (msg.clear === true) ctx.clearRect(0, 0, 400, 400); else line(msg.line, msg.color, msg.erase === true);
        return;
      }
      if (host) {
        if (typeof msg?.guess === 'string' && drawer === 'host') guess(msg.guess.slice(0, 30));
        else if (drawer === 'guest' && (msg?.pick !== undefined || msg?.own !== undefined)) chosen(msg);
        return;
      }
      if (msg.opts) options.show(msg.opts);
      else if (msg.round) round(msg.round);
      else if ('choose' in msg) choose(msg.choose);
      else if (msg.hints) { hints = msg.hints; letters(); }
      else if ('left' in msg) say('clock', { s: msg.left });
      else if ('miss' in msg) setText(log, msg.close ? 'drawClose' : 'missed', { text: msg.miss });
      else if (msg.end) { score(msg.wins, msg.wins); end(msg.end); }
    },
    stop() {
      clearInterval(timer);
      timer = null;
      pending = null;
      drawing = false;
      for (const el of [tools, form, choicesEl, ownForm, again]) el.hidden = true;
    },
  };
}
