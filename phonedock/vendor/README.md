# vendor

`three.min.js` is a tree-shaken, minified bundle of the three.js classes that
`../scene.js` imports (three 0.187.0, MIT, see `three.LICENSE`).

Rebuild after changing the imports in `scene.js`:

```bash
mkdir /tmp/b && cd /tmp/b && npm i three@0.187.0 esbuild
# entry.js: export { ...the classes scene.js imports } from 'three';
npx esbuild entry.js --bundle --minify --format=esm --outfile=<repo>/site/vendor/three.min.js
```
