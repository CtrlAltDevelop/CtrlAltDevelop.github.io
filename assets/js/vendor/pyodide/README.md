# What the exchange desk runs on

Made by `scripts/build-exchange.sh`; do not edit by hand. Everything is served from this site, nothing from a CDN.

| File | What | Licence |
| --- | --- | --- |
| `pyodide.mjs`, `pyodide.asm.*`, `python_stdlib.zip`, `pyodide-lock.json` | Pyodide 314.0.8 (Python 3.14 in WebAssembly), from its npm package, unchanged. Source: https://github.com/pyodide/pyodide | MPL-2.0; Python itself: PSF |
| `msgspec-0.20.0-*.whl` | msgspec, built by Pyodide | BSD-3-Clause |
| `sortedcontainers-2.4.0-*.whl` | sortedcontainers | Apache-2.0 |
| `matching_engine-0.5.2.zip` | my matching-engine from PyPI without `gateway/` (the HTTP server); the other files are unchanged. Source: https://github.com/CtrlAltDevelop/matching-engine | BSD-3-Clause |
| `sizes.json` | bytes per download, for the progress line | |

matching-engine asks for msgspec 0.23 or newer, and Pyodide 314.0.8 has 0.20.0. The tests of matching-engine 0.5.2 (463 of them, on CPython 3.14)
pass with msgspec 0.20.0 too. Run them again before changing a version here.

The licence texts are in `licences/`.
