# ctrlaltdev.me

<p align="center">
  <a href="https://ctrlaltdev.me">
    <img src="https://img.shields.io/badge/%F0%9F%8C%90_WEBSITE-Visit_ctrlaltdev.me-0175C2?style=for-the-badge&logo=html5&logoColor=white&labelColor=0F172A" alt="Website: visit ctrlaltdev.me" height="44">
  </a>
</p>

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg?style=flat)](https://github.com/CtrlAltDevelop/CtrlAltDevelop.github.io/blob/main/LICENSE)
[![Live site](https://img.shields.io/badge/site-live-brightgreen?style=flat)](https://ctrlaltdev.me)
![HTML](https://img.shields.io/badge/HTML-CSS%20%7C%20ES%20modules-E34F26?style=flat&logo=html5&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-black?style=flat&logo=threedotjs&logoColor=white)
![Build](https://img.shields.io/badge/build-none-lightgrey?style=flat)
[![Last commit](https://img.shields.io/github/last-commit/CtrlAltDevelop/CtrlAltDevelop.github.io/main?style=flat)](https://github.com/CtrlAltDevelop/CtrlAltDevelop.github.io/commits/main)

Personal résumé site for **Mohammad Zarif** — senior mobile & backend developer.

## Stack

Plain HTML, CSS and ES modules — no build step, no framework, no dependencies to install.
[Three.js](https://threejs.org) is loaded from a CDN via an import map.

```
index.html                  all page content; the only source for the 3D scene's text
assets/css/home.css         home page styles
assets/css/style.css        styles of the other pages (notes, packages, landing pages)
assets/js/app.js            state, routing, album controls, search, live preview, keyboard
assets/js/world.js          the WebGL scene: five stations, camera, picking
assets/js/parts.js          springs, rounded boxes, keycaps, canvas labels
assets/js/live-meta.js      live versions, topics and counts from pub.dev, PyPI, GitHub
assets/js/pkg-stats.js      pub.dev download totals
assets/js/chat.js           AI chat
assets/img/covers/          one 960x600 WebP of each project's own site
```

The home page is a keyboard on a desk. **Ctrl** opens how I work, **Alt** opens experience and
**Develop** opens the album: every project is a sleeve in a record crate with a screenshot of its
own site on the cover. Opening one pulls it out, shows its case study, and can run the real site
in a frame. The album also has a wall and a plain list layout.

The page is not one long scroll. `app.js` turns the sections into views, and the wheel, swipes and
arrow keys flick through whatever the current view holds. Every project has a link
(`/#work/ohlcv_chart`), and the older anchors (`#open-source`, `#stack`, ...) still work.
<kbd>Ctrl</kbd>+<kbd>K</kbd> searches, <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>D</kbd> opens the album.

Without JavaScript the page is an ordinary document. Without WebGL, or if the CDN is
unreachable, the album uses the list layout.

## Running locally

No tooling required — serve the folder over HTTP (ES modules won't load from `file://`):

```bash
python3 -m http.server 4321
```

Then open <http://localhost:4321>.

## Notes

- Frames are rendered only while something moves; an idle scene costs nothing.
- `prefers-reduced-motion` and the "Reduce effects" button replace every flight with a cut.
- All geometry and labels are generated in code. The only 3D dependency is the Three.js core.
- Bump the `?v=` query in `index.html` and `app.js` when a script or stylesheet changes.

## Adding a project

Add an `<article class="pkg pkg--mini" id="p-<slug>" data-kind="..." data-slug="<slug>">` to
`#catalog` in `index.html` and a cover at `assets/img/covers/<slug>.webp`. The crate, wall, list,
search and counters read the card. A public repository with a release and no card appears on its
own with a plain cover.

## Updating the résumé

The résumé is edited on FlowCV and exported to `assets/Mohammad-Zarif-Resume.pdf`, linked from the nav
and hero. Edit it there, re-export the PDF over that file, then update the matching content in
`index.html` (experience timeline, work cards, open-source packages, education).
Experience is framed as nine years writing software (since 2017), eight professionally (since 2018). Keep that consistent everywhere it appears: the hero fact, the
meta and Open Graph descriptions, the JSON-LD `Person`, and `assets/img/og-cover.png`.

## Page structure

Views run Home, Work, Experience, About, Contact. About holds five tabs: About, How I work, Stack,
Education and Open source. The Stack chips are also the legends of the 3D keyboard, and the role
buttons in Experience are its commit graph, so editing the HTML updates the scene.

## Project pages

Each project with a private repository has its public page in a folder here: `storefront-demo/`, `duoplay/`, `summa/`, `taskforge/`, `ledger-service/`, `secure-letter-signing/`, `oauth-dpop-server/`, `oauth2-identity-platform/`, `phonedock/`, `uptime-monitor/`, `yalda-invitation/`, `btcb/`, `business-os/`. Merging into `main` publishes them.

- Static pages are edited here.
- `storefront-demo/` and `summa/` are build output of the Flutter app and the Vite site in their own repositories; rebuild there and copy the result here.
- `uptime-monitor/demo/` is rewritten by `make demo-site` in that repository.
- This repository is public: put only what a visitor may see in it.

### Landing pages and live demos

Each repository publishes its own GitHub Pages site under this domain, so the routes are
`/<repo>/`. Projects link to their landing page (`/taskforge/`, `/summa/`,
`/secure-letter-signing/`, `/uptime-monitor/`, plus `/uptime-monitor/demo/`). The nine
widget packages with an example app (`ohlcv_chart`, `capsule_nav_bar`, `toast_overlay`,
`queued_toast`, `sliding_segmented_control`, `ruler_scrubber`, `indicator_tab_bar`,
`diamond_percent_slider`, `anchored_popover`) and `offline_mutations` (a Flutter demo app) link it as **Live demo** at `/<package>/`. The
seven other Dart packages (`verdict`, `verdict_bloc`, `dpop_client`, `socket_hub`,
`safe_json_cast`, `openapi_enum_patch`, `figma_tokens_gen`) link a **Landing page** at the
same route, so every Dart and Flutter package has one or the other.

Demo and landing links are plain links. A route 404s until its repository's Pages workflow
has run on `main` (the widget demos deploy when `develop` is merged), then starts working with
no edit here. `oauth2-identity-platform` is public and its landing page is live.

## AI chat

An "Ask AI" button answers visitors' questions about experience, projects and packages using
Gemini, from the text in `assets/knowledge.txt`. The API key lives in a free Cloudflare Worker
(`worker/`), never in the page. Setup and costs are in [`worker/README.md`](worker/README.md);
rebuild the knowledge after editing the page, a note or a product landing page (`btcb`, `business-os`,
`cheshmak`) with `python3 scripts/build-knowledge.py`. The
button stays hidden until `<meta name="chat-endpoint">` in `index.html` is filled in.

## License

Source code is MIT licensed; the resume content (text, images, knowledge base) is proprietary, all rights reserved. See [LICENSE](LICENSE).
