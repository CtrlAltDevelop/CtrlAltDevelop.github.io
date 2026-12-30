# Exchange chart

The candle chart of the exchange in the city (`#city/exchange`): a small Flutter web app around
[`ohlcv_chart`](https://pub.dev/packages/ohlcv_chart). It only draws. The page that frames it sends the candles, the
colours, the language and the open orders. The source is here, the build is in `/exchange-chart/` and is committed.

## Build

```bash
tools/exchange-chart/build.sh
```

Needs Flutter 3.44 or later. It runs the tests, builds, removes the files no visitor downloads, copies the rest to
`/exchange-chart/` and prints the sizes. Nothing is fetched from another site at run time: the renderer and the one font
are part of the build, and there is no service worker.

Two builds are inside. Chrome and Edge load the WebAssembly one (about 2.4 MB gzipped), every other browser the
JavaScript one with CanvasKit (about 3.8 MB gzipped). Load the frame only when the exchange is opened.

## Messages

Plain objects through `window.postMessage`, same origin only, in both directions. The chart listens to `window.parent` and
to nobody else. Listen for `ready` before setting the frame's `src`, and send nothing before it: the chart keeps nothing
from an earlier load.

| From the page | Fields |
| --- | --- |
| `candles` | `seconds`: length of one candle, 1 to 604800. `list`: up to 5000 of `{ t, o, h, l, c, v }`, in any order. `reset`: `true` replaces everything, `false` updates by time |
| `theme` | `dark`: true or false. `up`, `down`, `bg`, `ink`, `line`: colours as `#RRGGBB` |
| `lang` | `code`: `en`, `de` or `fa`; anything else is English |
| `orders` | `list`: up to 100 of `{ price, side }`, `side` is `buy` or `sell`. Always the whole list |

`t` is when the candle opened, in seconds or milliseconds since 1970. Prices and volumes are numbers or decimal strings.
A candle that repeats a time replaces the one before it. The newest 1000 are kept, and a different `seconds` starts over.

| To the page | When |
| --- | --- |
| `ready` | the chart is up and listening |
| `failed` | it cannot start in this browser; show something else |

A message with a wrong shape is dropped whole, with a warning in the console.

```js
const send = (m) => frame.contentWindow.postMessage(m, location.origin);
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== frame.contentWindow || e.data?.type !== 'ready') return;
  send({ type: 'theme', dark: true, up: '#3FC79A', down: '#FF6E7F', bg: '#1C1A34', ink: '#ECEAF7', line: '#35315C' });
  send({ type: 'lang', code: document.documentElement.lang });
  send({ type: 'candles', seconds: 5, list, reset: true });
});
frame.src = '/exchange-chart/';
```

Give the frame a `title`, and at least 320 x 220 pixels. The volume bars appear when it is about 330 pixels high.

## Using it

Drag or swipe sideways to go back in time, pinch to zoom, point or press long for the crosshair. The wheel and a swipe up or down
scroll the page around the frame. With the keyboard: Tab to the chart, then the arrow keys, Home and End.

## Notes

- Use `ohlcv_chart` 3.6.1 or newer: from 3.3.0 to 3.6.0 a release build prints one price on every axis label.
- The package writes the volume and the MA and BOLL values itself, always with Latin digits.
- `fonts/vazirmatn-subset.woff2` is Vazirmatn Medium (OFL, see `fonts/OFL.txt`) with only the Latin and Persian letters
  and digits used here. A word in `lib/words.dart` with a new letter needs a new subset.
