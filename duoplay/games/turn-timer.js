// Thirty seconds a turn: when they run out, the host plays a random legal move.
export const TURN_SECONDS = 30;

export function createTurnTimer(expire, seconds = TURN_SECONDS) {
  let id = null;
  let turn = null;
  let until = 0;
  return {
    // Returns the seconds left in this turn; a new turn starts the count again.
    arm(next, length = seconds) {
      if (next !== turn) { turn = next; until = Date.now() + length * 1000; }
      clearTimeout(id);
      id = setTimeout(expire, Math.max(0, until - Date.now()));
      return Math.ceil(Math.max(0, until - Date.now()) / 1000);
    },
    stop() { clearTimeout(id); turn = null; },
  };
}

// A chess clock: each player has their own time, and it runs only on their turn. Times are in ms.
export function createChessClock(flag) {
  let left = [0, 0];
  let running = null;
  let since = 0;
  let id = null;
  const bank = () => {
    if (running === null) return;
    left = left.with(running, Math.max(0, left[running] - (Date.now() - since)));
    since = Date.now();
  };
  const stop = () => { bank(); running = null; clearTimeout(id); };
  return {
    reset(seconds) { stop(); left = [seconds * 1000, seconds * 1000]; },
    run(player) {
      stop();
      running = player;
      since = Date.now();
      id = setTimeout(() => flag(player), left[player]);
      return left;
    },
    stop,
    left: () => { bank(); return left; },
    load(saved) { stop(); left = [...saved]; },
  };
}
