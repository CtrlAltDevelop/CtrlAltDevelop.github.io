# ctrlaltdev.me

<p align="center">
  <a href="https://ctrlaltdev.me">
    <img src="https://img.shields.io/badge/%F0%9F%8C%90_WEBSITE-Visit_ctrlaltdev.me-0175C2?style=for-the-badge&logo=html5&logoColor=white&labelColor=0F172A" alt="Website: visit ctrlaltdev.me" height="44">
  </a>
</p>

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg?style=flat)](https://github.com/CtrlAltDevelop/CtrlAltDevelop.github.io/blob/main/LICENSE)
[![Live site](https://img.shields.io/badge/site-live-brightgreen?style=flat)](https://ctrlaltdev.me)
![HTML](https://img.shields.io/badge/HTML-CSS%20%7C%20ES%20modules-E34F26?style=flat&logo=html5&logoColor=white)
![Build](https://img.shields.io/badge/build-none-lightgrey?style=flat)
[![Last commit](https://img.shields.io/github/last-commit/CtrlAltDevelop/CtrlAltDevelop.github.io/main?style=flat)](https://github.com/CtrlAltDevelop/CtrlAltDevelop.github.io/commits/main)

Personal résumé site for **Mohammad Zarif** — senior mobile & backend developer.

## Stack

Plain HTML, CSS and ES modules — no build step, no framework, no dependencies to install.

```
index.html                  all page content; the only source for the scene's text
assets/css/home.css         home page styles
assets/css/style.css        styles of the other pages (notes, packages, landing pages)
assets/css/<feature>.css    styles of city, exchange, time, tour, guide and live, loaded together with their script
assets/js/app.js            state, routing, album controls, search, live preview, keyboard
assets/js/i18n.js           t() around every visible text of the newer files, num() and the fonts of the canvases; English only
assets/js/say.js            the subtitle line that the owner, the tour, the guide and the exchange share
assets/js/favourites.js     what changes often: jazz link, guitars and songs, games, posters, books
assets/js/routes.js         3D room: where the camera looks and where the owner stands, one line per address
assets/js/room.js           3D room: the furniture, the camera and pressing things
assets/js/room-door.js      3D room: the wall with the door, and the small things on the desk
assets/js/me.js             3D room: the owner, a small skeleton with his poses and walk
assets/js/room-desk.js      3D room: the three monitors and the MacBook they hang on
assets/js/room-papers.js    3D room: the wall of the papers, a head wired to one instrument for each paper
assets/js/room-season.js    3D room: what a season leaves on the window sill, on the door and on the bench
assets/js/room-time.js      3D room: how it was at a stop of the time machine
assets/js/time.js           the time machine: the line of years and its keys
assets/js/timeline.js       its stops, and SINCE, the day each project stands at
assets/js/tour.js           the one-minute tour: its stops and words, the strip with the keys, the last card
assets/js/screens.js        3D room: what the desk's monitor takes turns with
assets/js/season.js         the four seasons: picked by the date or the visitor, their colours, weather and words
assets/js/outside.js        the city: the question at the door, the card, the map, the lift's buttons, loading it on the first visit
assets/js/towers.js         the city: which project cards belong to which building
assets/js/floor.js          the city: the wall of one project, filled from its card and case study
assets/js/city.js           the city: the camera, walking and riding, pressing, drawing
assets/js/city-build.js     the city: the street and its buildings
assets/js/city-season.js    the city: the trees, the ground, the roofs and the carts of each season
assets/js/inside.js         the city: the lift and the wall of a floor, one look per building
assets/js/cabins.js         the city: the cabins of the four lifts, and the phone box
assets/js/city-weather.js   the city: rain, snow, leaves, petals, fireflies, wet street, light
assets/js/city-exchange.js  the city: the front, the hall and the ticker of the exchange
assets/js/city-power.js     the city: the power cut, building by building
assets/js/city-people.js    the city: the other visitors, their names and bubbles
assets/js/city-lot.js       the city: the fenced lot with a crane, where nothing was built yet
assets/js/live.js           the city: who else is here, gestures and a game together; its server is worker/city
assets/js/exchange.js       the hall of the exchange: opening, trading, the red button and the way back
assets/js/exchange/         its desk: desk.js (the page's side), desk-worker.js and desk.py (matching-engine in a worker),
                            ledger.js (the account book), ui-*.js (the panels)
assets/js/vendor/pyodide/   Python in WebAssembly and matching-engine; made by scripts/build-exchange.sh, do not edit
exchange-chart/             the candle chart, built from tools/exchange-chart/, do not edit
assets/js/rain.js           the city: the sound of rain, wind or crickets, synthesised in the browser
assets/js/scene.js          the flat room, used without 3D or on a slow device: the owner's poses and walking, camera, album, picking
assets/js/things.js         the drawings (wall, desk, shelf, guitars, posters, the owner), flat SVG
assets/js/room-play.js      the guitars on the wall, the game screen and its shelf
assets/js/sound.js          four riffs of our own and eight old, copyright-free tunes, synthesised in the browser
assets/js/live-meta.js      live versions, topics and counts from pub.dev, PyPI, GitHub
assets/js/pkg-stats.js      pub.dev download totals
assets/js/chat.js           AI chat
assets/js/guide.js          AI chat: walks to the place an answer is about, and compares a job ad with the site
assets/img/covers/          one 960x600 WebP of each project's own site
assets/img/studies/         screenshots for the case studies, one folder per project
scripts/, tests/, tools/    see "Checks and build scripts"
worker/, worker/city/       the two Cloudflare Workers: the chat, and the other visitors
```

The home page is one flat wall with a desk seen from behind, and the owner sitting at it. Whatever is
opened, he goes and does it: he takes a folder off the shelf and holds it open as an album of projects,
works at the desk while a project is on the wide monitor, picks up a guitar and plays it, nods along
to the gramophone, plays on the console, reads, waves in About and holds the phone in Contact. The album
turns pages; opening a project shows its case study and can run the real site in a frame.

It is a single SVG with no library. The owner is a few springs and two-joint arms and legs; a new pose
is one line in `plan()` in `scene.js`. Colours are the `--s-*` variables in `home.css`.

Dark is night, with the moon and the lamp on. Light is daytime with the curtain drawn. Clicking the
desk lamp switches it too.

The first view asks who is visiting. Each answer has its own page on the main monitor: `#hiring` (the
résumé on one page), `#manager`, `#developer`, `#client` and `#academic`. "Just looking around" opens the
room (`#home`). Back always returns to the visitor's page, and from there to the question.
To add a visitor, add a `.who` link in `#welcome` and a `<section class="view view--screen">` with the same
id; `app.js` picks it up. On phones the monitor shows the title and the page is a sheet below it.

The room has four walls: `#home/left` (story), `#home`, `#home/right` (free time) and `#home/door`. Things to press are
`toy(id, group, name, seconds, step)` calls; those by the door and on the desk are in `room-door.js`.

"Go outside" leads to `#city`. He goes to the door first and a question asks whether he takes the thing of the season (flowers, ice cream, umbrella, hot tea); the answer is what he
carries in the street. The street has four buildings (`towers.js`), one for each kind of work, with one floor for each project card, so
a new card is a new floor. The map at the bottom, the number keys, the arrow keys, a drag or a tap move him; anything far away he does on
his scooter. Going in opens the lift (`#city/<building>`), and a floor (`#city/<slug>`) is one wall with everything about the project:
pictures, install command, links and the notes of its case study. Back goes floor, lift, street, room. The monitor on the desk is only
for projects opened from inside the room (`#work/<slug>`).

The city is loaded on the first visit and needs 3D; without it `#city` opens Work. By day the sun shines through the rain and the owner
wears sunglasses, in the room too. With reduced motion nothing rides or slides: he is simply there.

The phone box at the end of the street is `#city/phone`: he makes a call there, beside the words of the contact page, which are copied
from `#contact` so that they are written once.

Between the first two buildings stands the exchange, `#city/exchange`: no lift, one hall, filled by `exchange.js`.

A larger feature is one file with a `create(api)` and one stylesheet, listed with its version in `FEATURES` in `app.js` and loaded the
first time it is needed.

The season follows the date (`season.js`), and the flower, parasol, leaf or snowflake key in the top bar picks another. It changes the
weather, trees, roofs, people and sounds of the city, the view from the window, the string lights and small things in the room.

While nothing is open, the monitor on the desk takes turns: code, the projects in numbers, the current job, a few projects and the
street. Pressing it opens what it shows. The list is `SCREENS` and `FEATURED` in `app.js`. It stands still while the pointer is on it,
and with "Reduce effects".

The page is not one long scroll. `app.js` turns the sections into views, and the wheel, swipes and
arrow keys flick through whatever the current view holds. Every project has a link
(`/#work/ohlcv_chart`), and the older anchors (`#open-source`, `#stack`, ...) still work.
<kbd>Ctrl</kbd>+<kbd>K</kbd> searches, <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>D</kbd> opens the shelf.

Without JavaScript the page is an ordinary document. If the scene fails to load, the work view
uses the list layout.

## The exchange

`#city/exchange` runs the published `matching-engine` package in a web worker, on Pyodide. Nothing heavy is loaded before "Open the
market" is pressed. The market, its four bots and the money are invented. An order is confirmed only after the log is written and
flushed to a file of the browser (OPFS). "Break it" ends the worker in the middle of a write; "Start it again" recovers from the log
and compares the market with what was confirmed before.

To raise the version of Pyodide or of the engine, change it with its checksum in `scripts/build-exchange.sh` and run the script. After a
change in `tools/exchange-chart/`, run `tools/exchange-chart/build.sh`. Both write several MB into git, so do it rarely.

## The time machine

`#time` and `#time/<stop>` show the room as it was, and from there the street of that day. The stops are in `timeline.js`, and each of them
is something `index.html` already says. **When you add a project card, add its first release to `SINCE` there**, or, when its
code is private, the last update of its repository to `UPDATED`. The test fails without it.

## The tour

`#tour` shows the site in one minute. With reduced motion the visitor steps through it himself. `/?tour=record#tour` hides the keys and
the cursor for a recording; `scripts/record-tour.mjs` makes the video by itself. Videos do not belong in this repository.

## Running locally

No tooling required — serve the folder over HTTP (ES modules won't load from `file://`):

```bash
python3 -m http.server 5280 --bind 127.0.0.1
```

Then open <http://localhost:5280>. The two workers accept this port, and the page finds a local `worker/city` by itself.

## Notes

- The scene updates only while something moves, and stops after 40 seconds without input.
- `prefers-reduced-motion` and the "Reduce effects" button replace every movement with a cut.
- Everything in the scene is drawn in code; there are no image or model files for it.
- Bump the `?v=` query wherever a changed script or stylesheet is loaded: `index.html`, the imports, and `FEATURES` in `app.js`.

## Changing the songs, games, posters and books

Edit `assets/js/favourites.js`; the scene, the panels and the drawings all read it. Songs go in each
guitar's `songs` list (its `riffs` are the tunes the site plays itself, with their notes in `sound.js`), and an optional `youtube` link makes a song playable. Posters and games take
an optional `image`; without one they are drawn from the title. The gramophone plays `jazz.audio`, a file
in `assets/audio/`, on the small monitor, and links to `jazz.source`. Use only music that is free to share:
the current track is "Bi Man Maro" by Fa-Noose Virtual Band, CC0, from archive.org. A guitar song plays in the guitar's own card, in
YouTube's own player. Nothing is loaded before a click.

The papers on the shelf, on the wall (`#papers`) and alone (`#papers/<id>`) all come from the list under Education in `index.html`; edit them
there. A new paper also needs its `data-id` in `PAPERS` (`room-papers.js`) and a line in `routes.js`.

## Checks and build scripts

```bash
python3 scripts/check-pages.py                       # local links, preview images, structured data
for t in timeline tour guide exchange-ledger exchange-ui live city; do node "tests/$t.mjs"; done
node worker/test.mjs && node worker/city/test.mjs
```

`tests/exchange-crash.mjs` is optional and needs playwright-core and the local server: it crashes the exchange many times in a real
browser and checks that nothing confirmed is lost. How to run it is at the top of the file.

```
scripts/build-case-studies.py   the case study pages, the sitemap and the structured data
scripts/build-knowledge.py      what the AI chat knows; needs the network and a signed-in GitHub CLI
scripts/build-exchange.sh       Pyodide and matching-engine for the exchange
scripts/record-tour.mjs         the tour as a video
tools/exchange-chart/           the Flutter source of the candle chart, with its build.sh
```

## Adding a project

Add an `<article class="pkg pkg--mini" id="p-<slug>" data-kind="..." data-slug="<slug>">` to
`#catalog` in `index.html` and a cover at `assets/img/covers/<slug>.webp`. The shelf, list,
search and counters read the card. Its date goes into `SINCE` in `assets/js/timeline.js`. A public repository with a release and no card appears on its
own with a plain cover. `data-kind` picks the folder; `data-folder="personal"` moves a card to Personal.

## Updating the résumé

The résumé is edited on FlowCV and exported to `assets/Mohammad-Zarif-Resume.pdf`, linked from the nav
and hero. Edit it there, re-export the PDF over that file, then update the matching content in
`index.html` (the `#hiring` summary, experience timeline, work cards, open-source packages, education).
Experience is framed as nine years writing software (since 2017), eight professionally (since 2018). Keep that consistent everywhere it appears: the hero fact, the
meta and Open Graph descriptions, the JSON-LD `Person`, and `assets/img/og-cover.png`.

## Page structure

Views run Welcome, the five visitor pages, Home (the room), Work, Experience, About, Contact, Papers, City and Time, plus the personal
corners `#music`, `#guitars`, `#games`, `#films` and `#books`. About holds five tabs: About, How I work, Stack, Education and Open source.
The role buttons in Experience are the log on the vertical monitor.

## Project pages

Each project with a private repository has its public page in a folder here: `storefront-demo/`, `duoplay/`, `summa/`, `taskforge/`, `ledger-service/`, `secure-letter-signing/`, `oauth-dpop-server/`, `oauth2-identity-platform/`, `phonedock/`, `uptime-monitor/`, `btcb/`, `business-os/`. They go live with the rest of the site when a GitHub release is made from `main`; a merge alone publishes nothing.

- Static pages are edited here.
- `storefront-demo/` and `summa/` are build output of the Flutter app and the Vite site in their own repositories; rebuild there and copy the result here.
- `uptime-monitor/demo/` is rewritten by `make demo-site` in that repository.
- This repository is public: put only what a visitor may see in it.

### Case studies

Every project has a page at `/case-studies/<slug>/`, built from `case-studies/content/en/<slug>.md`. Edit the
Markdown, then run `python3 scripts/build-case-studies.py`; it also rewrites the index and the sitemap.

- `kind` is `dart` or `python` for a public package, and `product`, `service` or `tool` for a project. A project gets a source link only with a `source: public` line.
- Pictures are `![caption](name.webp)` lines in `assets/img/studies/<slug>/`; lines without a blank line between them share
  a row. Save them with `cwebp -noalpha`, and use sample data only.
- The picture shown when a page is shared is `assets/img/og/<slug>.jpg`, a JPEG copy of the cover:
  `sips -s format jpeg -s formatOptions 82 assets/img/covers/<slug>.webp --out assets/img/og/<slug>.jpg`.
- The script also writes each page's structured data and the sitemap dates of every page in this repository, taken from
  the last commit that touched it. Run it before committing any page.

`python3 scripts/check-pages.py` checks local links, preview images and that structured data parses.

### Landing pages and live demos

Each repository publishes its own GitHub Pages site under this domain, so the routes are
`/<repo>/`. Projects link to their landing page (`/taskforge/`, `/summa/`,
`/secure-letter-signing/`, `/uptime-monitor/`, plus `/uptime-monitor/demo/`). The nine
widget packages with an example app (`ohlcv_chart`, `capsule_nav_bar`, `toast_overlay`,
`queued_toast`, `sliding_segmented_control`, `ruler_scrubber`, `indicator_tab_bar`,
`diamond_percent_slider`, `anchored_popover`) and `offline_mutations` (a Flutter demo app) link it as **Live demo** at `/<package>/`. The
eight other Dart packages (`verdict`, `verdict_bloc`, `dpop_client`, `socket_hub`, `sse_connect`,
`safe_json_cast`, `openapi_enum_patch`, `figma_tokens_gen`) link a **Landing page** at the
same route, so every Dart and Flutter package has one or the other.

Demo and landing links are plain links. A route 404s until its repository's Pages workflow
has run on `main` (a GitHub release starts it), then starts working with
no edit here.

## AI chat

An "Ask AI" button answers visitors' questions about experience, projects and packages using
Gemini, from the text in `assets/knowledge.txt`. The API key lives in a free Cloudflare Worker
(`worker/`), never in the page. Setup and costs are in [`worker/README.md`](worker/README.md);
rebuild the knowledge after editing the page, a note or a product landing page (`btcb`, `business-os`,
`cheshmak`) with `python3 scripts/build-knowledge.py`. The
button stays hidden until `<meta name="chat-endpoint">` in `index.html` is filled in.

`guide.js` goes to the place an answer is about, if the visitor chose "Show me". "Paste a job ad" compares an ad with the site and shows
the gaps as clearly as the matches; it appears only when the deployed worker can do it, so deploy `worker/` again after changing it.

## Other visitors in the street

`live.js` shows who else is in `#city`. The server is a second free Cloudflare Worker with a Durable Object; its setup, limits and
privacy are in [`worker/city/README.md`](worker/city/README.md). While `<meta name="city-endpoint">` in `index.html` is empty, the live
site shows nothing of it.

## License

Source code is MIT licensed; the resume content (text, images, knowledge base) is proprietary, all rights reserved. See [LICENSE](LICENSE).
