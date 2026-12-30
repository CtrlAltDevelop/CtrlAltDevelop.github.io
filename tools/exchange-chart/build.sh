#!/bin/sh
# Builds the chart into /exchange-chart/ of this repository and removes what no visitor downloads.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
out="$here/../../exchange-chart"
cd "$here"

flutter pub get --enforce-lockfile
flutter test
flutter build web --release --wasm --base-href /exchange-chart/ --no-web-resources-cdn

cd build/web
# index.html starts Flutter itself and there is no service worker
rm -f flutter.js flutter.js.map flutter_bootstrap.js flutter_service_worker.js version.json .last_build_id
# two renderers stay: skwasm for Chrome and Edge, the full CanvasKit for every other browser
rm -rf canvaskit/chromium canvaskit/webparagraph
rm -f canvaskit/*.symbols canvaskit/skwasm_heavy.* canvaskit/wimp.*
# the licences (assets/NOTICES and the font's) are never downloaded by the app, but they have to travel with the build
cp "$here/fonts/OFL.txt" assets/fonts/OFL.txt
mkdir -p "$out"
rsync -a --delete ./ "$out/"

cd "$out"
if grep -q 'www.gstatic.com/flutter-canvaskit' index.html && ! grep -q '"useLocalCanvasKit":true' index.html; then
  echo 'The build would fetch its renderer from gstatic.com' >&2; exit 1
fi
size() { cat "$@" | wc -c; }
packed() { total=0; for f in "$@"; do total=$((total + $(gzip -9 -c "$f" | wc -c))); done; echo $total; }
report() { name=$1; shift; echo "$name: $(size "$@") bytes, $(packed "$@") gzipped"; }
fonts='assets/AssetManifest.bin.json assets/FontManifest.json assets/fonts/MaterialIcons-Regular.otf assets/fonts/vazirmatn-subset.woff2'
report 'Chrome and Edge download' index.html main.dart.wasm main.dart.mjs canvaskit/skwasm.js canvaskit/skwasm.wasm $fonts
report 'Other browsers download ' index.html main.dart.js canvaskit/canvaskit.js canvaskit/canvaskit.wasm $fonts
echo "In the repository: $(find . -type f -exec cat {} + | wc -c) bytes"
