#!/usr/bin/env bash
# Fetch what the exchange desk runs on into assets/js/vendor/pyodide/: Python in WebAssembly, two wheels and my matching-engine.
#   scripts/build-exchange.sh          (needs curl, tar, unzip, shasum and python3; about 6 MB to download)
# Every download is pinned by its sha256, so the same script always makes the same files. Nothing is fetched from elsewhere at run time.
set -euo pipefail

PYODIDE=314.0.8
ENGINE=0.5.2
OUT="$(cd "$(dirname "$0")/.." && pwd)/assets/js/vendor/pyodide"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
CDN="https://cdn.jsdelivr.net/pyodide/v$PYODIDE/full"
RAW="https://raw.githubusercontent.com"

get() {   # get <sha256> <url> <file>
  curl -fsSL --proto '=https' "$2" -o "$3"
  echo "$1  $3" | shasum -a 256 -c - >/dev/null || { echo "wrong checksum: $2" >&2; exit 1; }
}

mkdir -p "$OUT/licences"
get 9a52704e0ae5b07aaacb8e4fed9f1658e8024694a078695ea45ac79dee4cefcb "https://registry.npmjs.org/pyodide/-/pyodide-$PYODIDE.tgz" "$TMP/pyodide.tgz"
mkdir "$TMP/npm" && tar -xzf "$TMP/pyodide.tgz" -C "$TMP/npm"
for f in pyodide.mjs pyodide.asm.mjs pyodide.asm.wasm python_stdlib.zip pyodide-lock.json; do install -m 644 "$TMP/npm/package/$f" "$OUT/$f"; done

# the wheels: their names and checksums are the ones in Pyodide's own lock file
python3 -I - "$OUT/pyodide-lock.json" > "$TMP/wheels" <<'PY'
import json, sys
packages = json.load(open(sys.argv[1]))["packages"]
for name in ("msgspec", "sortedcontainers"):
    print(packages[name]["sha256"], packages[name]["file_name"])
PY
while read -r sha file; do get "$sha" "$CDN/$file" "$OUT/$file"; done < "$TMP/wheels"

# matching-engine as published on PyPI, without the HTTP gateway, which a browser has no use for. No file in it is changed.
get 20c28089adc0784841e5b14fbc889cc4f189747117092b4af59b499e7a0b2ccf \
  "https://files.pythonhosted.org/packages/ee/14/30f23dbb04e02ed2df32fef22e23f9e7f947ff11a926cc8b731ca67c04b5/matching_engine-$ENGINE-py3-none-any.whl" "$TMP/engine.whl"
python3 -I - "$TMP/engine.whl" "$OUT/matching_engine-$ENGINE.zip" <<'PY'
import sys, zipfile
source, target = zipfile.ZipFile(sys.argv[1]), zipfile.ZipFile(sys.argv[2], "w", zipfile.ZIP_DEFLATED, compresslevel=9)
for name in sorted(source.namelist()):
    if not name.startswith("matching_engine/gateway/"):
        target.writestr(zipfile.ZipInfo(name), source.read(name), zipfile.ZIP_DEFLATED)   # ZipInfo's fixed date keeps the zip the same every time
target.close()
PY

get 1f256ecad192880510e84ad60474eab7589218784b9a50bc7ceee34c2b91f1d5 "$RAW/pyodide/pyodide/$PYODIDE/LICENSE" "$OUT/licences/pyodide.txt"
get b0e25a78cffb43f4d92de8b61ccfa1f1f98ecbc22330b54b5251e7b6ba010231 "$RAW/python/cpython/v3.14.2/LICENSE" "$OUT/licences/python.txt"
get cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30 "https://www.apache.org/licenses/LICENSE-2.0.txt" "$OUT/licences/sortedcontainers.txt"
unzip -p "$OUT"/msgspec-*.whl '*/licenses/LICENSE' > "$OUT/licences/msgspec.txt"
{ echo; echo; unzip -p "$OUT"/sortedcontainers-*.whl '*/LICENSE'; } >> "$OUT/licences/sortedcontainers.txt"
unzip -p "$TMP/engine.whl" '*/licenses/LICENSE' > "$OUT/licences/matching-engine.txt"

# what the page downloads through fetch, so that it can show progress
python3 -I - "$OUT" <<'PY'
import json, sys
from pathlib import Path
out = Path(sys.argv[1])
files = [p for p in sorted(out.iterdir()) if p.suffix in (".wasm", ".zip", ".whl") or p.name == "pyodide-lock.json"]
(out / "sizes.json").write_text(json.dumps({p.name: p.stat().st_size for p in files}, indent=1) + "\n")
PY
du -sh "$OUT"
