import { setText, apply } from '../i18n.js';
import { createOptions } from './options.js';
import { OPTIONS, newMatch, pick, spy, claim, view } from './rps.js';

const HISTORY = 6;
const NAMES = { rock: 'rock', paper: 'paper', scissors: 'scissors', lizard: 'rpsLizard', spock: 'rpsSpock' };
const RESULTS = ['lost', 'tie', 'won'];
const STATUS = ['handLost', 'handTie', 'handWon'];

const line = (key, params) => {
  const el = document.createElement('span');
  setText(el, key, params);
  return el;
};

export function createRps({ root, host, send, say, score }) {
  root.innerHTML = '<p class="rps-info"></p><p class="rps-intel" role="status"></p><div class="row hands"></div><button class="rps-spy" type="button" hidden data-i18n="rpsSpyUse"></button><div class="rps-claim" hidden><span data-i18n="rpsClaimAsk"></span><div></div></div><div class="versus" aria-hidden="true" dir="ltr" hidden><span></span><b>VS</b><span></span></div><p class="reveal" role="status"></p><p class="rps-verdict" role="status"></p><div class="history" aria-hidden="true" dir="ltr"></div><button class="again" type="button" hidden data-i18n="again"></button>';
  apply(root);
  const [info, intel, row, spyButton, claimBox, versus, reveal, verdict, history, again] = [
    '.rps-info', '.rps-intel', '.hands', '.rps-spy', '.rps-claim', '.versus', '.reveal', '.rps-verdict', '.history', '.again',
  ].map((s) => root.querySelector(s));
  const claimRow = claimBox.querySelector('div');
  const options = createOptions('rps', OPTIONS, { host, onNew: () => restart() });
  root.append(options.el);
  let state = newMatch(options.values()); // host only
  let shown = view(state, host ? 0 : 1); // what this player sees
  let buttons = [];
  let claims = [];
  let revealed = 0; // the round last shown

  const button = (hand, onclick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.disabled = true;
    b.onclick = onclick;
    setText(b, NAMES[hand]);
    return b;
  };
  function build(hands) {
    buttons = hands.map((hand) => {
      const b = button(hand, () => choose(hand));
      b.dataset.hand = hand;
      return b;
    });
    claims = hands.map((hand) => {
      const b = button(hand, () => (host ? update(claim(state, 0, hand)) : send({ claim: hand })));
      Object.assign(b.dataset, { label: 'rpsSay' });
      setText(b, NAMES[hand], { hand: [NAMES[hand]] });
      return b;
    });
    row.replaceChildren(...buttons);
    claimRow.replaceChildren(...claims);
  }

  function choose(hand) {
    // A late spy or announcement would otherwise be spent on the next round.
    [...buttons, ...claims, spyButton].forEach((b) => { b.disabled = true; });
    say('chosen');
    if (host) update(pick(state, 0, hand)); else send({ pick: hand });
  }

  function showRound(last) {
    if (!last) {
      revealed = 0;
      versus.hidden = true;
      setText(reveal, '');
      verdict.replaceChildren();
      history.replaceChildren();
      return;
    }
    if (last.n === revealed) return;
    revealed = last.n;
    versus.hidden = false;
    versus.firstElementChild.dataset.hand = last.mine;
    versus.lastElementChild.dataset.hand = last.theirs;
    setText(reveal, 'reveal', { mine: [NAMES[last.mine]], theirs: [NAMES[last.theirs]] });
    const truth = last.claim === last.theirs ? 'rpsTruth' : 'rpsLie';
    verdict.replaceChildren(...[
      last.claim && line(truth, { hand: [NAMES[last.claim]] }),
      last.points > 1 && last.result !== 0 && line('rpsDouble'),
    ].filter(Boolean));
    const pair = document.createElement('span');
    pair.append(...[last.mine, last.theirs].map((hand) => {
      const icon = document.createElement('i');
      icon.dataset.hand = hand;
      return icon;
    }));
    pair.className = RESULTS[last.result + 1];
    history.prepend(pair);
    while (history.childElementCount > HISTORY) history.lastElementChild.remove();
  }

  function render(next) {
    shown = next;
    const { hands, mine, blocked, over, last } = shown;
    if (buttons.length !== hands.length) build(hands);
    buttons.forEach((b) => {
      b.disabled = over !== null || !!mine || b.dataset.hand === blocked;
      b.setAttribute('aria-pressed', String(b.dataset.hand === mine));
    });
    row.classList.toggle('gold', shown.gold);
    if (shown.gold) setText(info, 'rpsGoldRound');
    else setText(info, shown.target ? 'rpsFirstTo' : '', { n: shown.target });

    spyButton.hidden = !shown.spy || over !== null;
    spyButton.disabled = !shown.spy?.can;
    claimBox.hidden = !shown.claim || over !== null;
    claims.forEach((b) => { b.disabled = !shown.claim?.can; });
    const notes = [
      shown.spy?.watching && (shown.spy.seen ? line('rpsSeen', { hand: [NAMES[shown.spy.seen]] }) : line('rpsSpyWait')),
      shown.spy?.watched && line('rpsWatched'),
      shown.claim?.theirs && line('rpsFoeSays', { hand: [NAMES[shown.claim.theirs]] }),
      shown.claim?.mine && line('rpsYouSaid', { hand: [NAMES[shown.claim.mine]] }),
    ].filter(Boolean);
    intel.replaceChildren(...notes);

    showRound(last);
    // The match is over: the winning hand takes a bow.
    versus.classList.toggle('final', over !== null);
    versus.firstElementChild.classList.toggle('champ', over === true);
    versus.lastElementChild.classList.toggle('champ', over === false);
    again.hidden = !host || over === null;
    score(...shown.score);
    if (over !== null) say(over ? 'won' : 'lost');
    else say(mine ? 'chosen' : last ? STATUS[last.result + 1] : 'choose');
  }

  // Each side is sent only its own view, so a choice stays hidden until the round ends.
  function publish() {
    send({ view: view(state, 1), opts: options.shared() });
    render(view(state, 0));
  }
  function update(next) {
    state = next;
    publish();
  }
  const restart = () => update(newMatch(options.values()));
  again.onclick = restart;
  spyButton.onclick = () => (host ? update(spy(state, 0)) : send({ spy: true }));

  return {
    start: () => (host ? publish() : render(shown)),
    save: () => ({ state }),
    load(saved) {
      // Older saves kept the score only.
      state = saved.state ?? { ...newMatch(options.values()), wins: saved.wins };
    },
    data(msg) {
      if (!host) { options.show(msg.opts); render(msg.view); }
      else if (typeof msg?.pick === 'string') update(pick(state, 1, msg.pick));
      else if (typeof msg?.claim === 'string') update(claim(state, 1, msg.claim));
      else if (msg?.spy === true) update(spy(state, 1));
    },
    stop() { [...buttons, ...claims, spyButton].forEach((b) => { b.disabled = true; }); },
  };
}
