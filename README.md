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
index.html                  all page content
assets/css/style.css        design tokens + every style rule
assets/js/gallery-scene.js  background WebGL gallery, one exhibit per section
assets/js/name-scene.js     hero name as particles: scatters on pointer move, re-forms
assets/js/live-meta.js      live versions, topics and counts from pub.dev, PyPI, GitHub
assets/js/main.js           nav, scroll spy, reveals, counters, card tilt,
                            magnetic buttons, role rotator
```

The hero `<h1>` stays real text. `name-scene.js` samples the glyphs where the browser
laid them out (so wrapping on mobile matches), draws them as particles only while they
move, and fades back to the text at rest. With no WebGL or under reduced motion it
does nothing and the plain text shows.

## Running locally

No tooling required — serve the folder over HTTP (ES modules won't load from `file://`):

```bash
python3 -m http.server 4321
```

Then open <http://localhost:4321>.

## Notes

- All three WebGL scenes pause when scrolled off screen or when the tab is hidden,
  and render a single static frame under `prefers-reduced-motion: reduce`.
- The hero point cloud switches to a portrait-shaped box below 760px — a landscape
  box viewed in portrait leaves most of the cloud outside the frustum.
- Card tilt and magnetic buttons are gated on `(hover: hover) and (pointer: fine)`,
  so they never fire on touch.
- Scroll reveals are scoped to a `.js` class on `<html>`, so the page still renders
  fully if the scripts fail to load.
- Canvases size themselves with a `ResizeObserver` rather than window resize events.

## Updating the résumé

The résumé is edited on FlowCV and exported to `assets/Mohammad-Zarif-Resume.pdf`, linked from the nav
and hero. Edit it there, re-export the PDF over that file, then update the matching content in
`index.html` (experience timeline, work cards, open-source packages, education).
Experience is framed as nine years writing software (since 2017), eight professionally (since 2018). Keep that consistent everywhere it appears: the hero fact, the
meta and Open Graph descriptions, the JSON-LD `Person`, and `assets/img/og-cover.png`.

## Page structure

Sections run About, Work, Experience, Open source, Approach, Stack, Education,
Contact. Work and experience come first on purpose, because that is what a hiring
manager reads in the first thirty seconds. Section numbers (`.section__num`) are
hardcoded 01–08, so inserting a section means renumbering everything after it.

Count-up numbers carry their real value in the HTML (`<span class="count"
data-to="8">8</span>`) and are only animated by `main.js`, so reader mode, print, ATS
parsers and link previews never see a zero.

## Project pages

Each project with a private repository has its public page in a folder here: `storefront-demo/`, `duoplay/`, `summa/`, `taskforge/`, `ledger-service/`, `secure-letter-signing/`, `oauth-dpop-server/`, `oauth2-identity-platform/`, `phonedock/`, `uptime-monitor/`, `yalda-invitation/`, `btcb/`, `business-os/`. Merging into `main` publishes them.

- Static pages are edited here.
- `storefront-demo/` and `summa/` are build output of the Flutter app and the Vite site in their own repositories; rebuild there and copy the result here.
- `uptime-monitor/demo/` is rewritten by `make demo-site` in that repository.
- This repository is public: put only what a visitor may see in it.

## Open source

The `#open-source` section lists twenty-one packages — seventeen Dart/Flutter packages on
pub.dev and four Python packages on PyPI (`django-ninja-starter`, `matching-engine`,
`mdp-outbox`, `django-reliable-outbox`) — plus the projects, each mirrored at
`github.com/CtrlAltDevelop/<name>`. The flagship entries (`django-ninja-starter`,
`ohlcv_chart`) use `.pkg--flagship`, two to a row with feature bullets. Below them a
**Projects** group (`taskforge`, `summa`, `secure-letter-signing`, `uptime-monitor`,
`oauth2-identity-platform`) is always visible as `.pkg--mini` cards. Two backend services
(`oauth-dpop-server`, `ledger-service`) and the Python packages sit in a closed
`<details class="more">`, and the remaining sixteen Dart packages in another, so they stay
in the HTML for search engines without lengthening the page. The package tallies are
counted from registry links, so a card with only a GitHub link is not counted as a package.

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
