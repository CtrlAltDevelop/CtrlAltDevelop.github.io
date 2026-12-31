// Network first, so an update shows at once; the copy is only for when the network fails.
const CACHE = 'duoplay';
// Every published file, so one visit is enough to play the robot offline. A new file goes here too.
const FILES = `
./ index.html app.js bot.js effects.js features.css features.js features.strings.js hud.js i18n.js
mic-popup.js reactions.js room.js voice.js manifest.webmanifest icon.svg icon-180.png icon-192.png
icon-512.png
games/board-grid.js games/board-view.js games/board.js games/bot-search.js games/breakthrough-bot.js
games/breakthrough.css games/breakthrough.js games/breakthrough.strings.js games/chess-bot.js games/chess.css
games/chess.js games/chess.strings.js games/chomp-bot.js games/chomp-view.js games/chomp.css games/chomp.js
games/chomp.strings.js games/clobber-bot.js games/clobber-view.js games/clobber.css games/clobber.js
games/clobber.strings.js games/default-bot.js games/dice-bot.js games/dice-view.js games/dice.css
games/dice.js games/dice.strings.js games/domineering-bot.js games/domineering.css games/domineering.js
games/domineering.strings.js games/dots-bot.js games/dots-view.js games/dots.css games/dots.js
games/dots.strings.js games/draw-bot.js games/draw-gallery.js games/draw-view.js games/draw.css games/draw.js
games/draw.strings.js games/features-data.js games/five-bot.js games/five-view.js games/five.css games/five.js
games/five.strings.js games/flick-aim.js games/flick-draw.js games/flick-physics.js games/flick-pool.js
games/flick-view.js games/flick.js games/flip-bot.js games/flip-view.js games/flip.css games/flip.js
games/flip.strings.js games/flood-bot.js games/flood-view.js games/flood.css games/flood.js
games/flood.strings.js games/four-bot.js games/four-view.js games/four.css games/four.js games/four.strings.js
games/isolation-bot.js games/isolation-view.js games/isolation.css games/isolation.js
games/isolation.strings.js games/mancala-bot.js games/mancala-view.js games/mancala.css games/mancala.js
games/mancala.strings.js games/math-bot.js games/math.css games/math.js games/math.strings.js
games/memory-bot.js games/memory.css games/memory.js games/memory.strings.js games/meters.js
games/mines-bot.js games/mines.css games/mines.js games/mines.strings.js games/nim-bot.js games/nim-coach.js
games/nim.css games/nim.js games/nim.strings.js games/number-bot.js games/number-view.js games/number.css
games/number.js games/number.strings.js games/obstruct-bot.js games/obstruct-view.js games/obstruct.css
games/obstruct.js games/obstruct.strings.js games/options.js games/party-canvas.js games/party-cards.js games/party-kit.js games/party-mafia.js
games/party-roles.js games/party-rounds.js games/party-teams.js games/party-view.js games/party.css
games/party.js games/party.strings.js games/pool-bot.js games/pool.css
games/pool.strings.js games/rps-bot.js games/rps-view.js games/rps.css games/rps.js games/rps.strings.js
games/ships-bot.js games/ships-view.js games/ships.css games/ships.js games/ships.strings.js
games/snake-bot.js games/snake-maps.js games/snake-view.js games/snake.css games/snake.js
games/snake.strings.js games/soccer-bot.js games/soccer.css games/soccer.strings.js games/sticks-bot.js
games/sticks-view.js games/sticks.css games/sticks.js games/sticks.strings.js games/turn-timer.js
games/xo-bot.js games/xo-view.js games/xo.css games/xo.js games/xo.strings.js
`.trim().split(/\s+/);

self.addEventListener('install', (e) => {
  // 'reload' goes past the browser's own cache, so a new release never stores an old file.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy)));
    }
    return response;
  }).catch(async () => (await caches.match(request, { ignoreSearch: true })) ?? Response.error()));
});
