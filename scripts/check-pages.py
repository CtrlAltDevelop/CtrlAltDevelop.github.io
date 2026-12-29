#!/usr/bin/env python3
"""Fail if a page points at a local file that is not there or at a private repository, or has broken structured data."""
import json, re, sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ("storefront-demo|duoplay|summa|taskforge|ledger-service|secure-letter-signing|oauth-dpop-server|"
           "oauth2-identity-platform|phonedock|uptime-monitor|yalda-invitation|power_cut|app_bugsink|ai-platform-api|cheshmak|btcb|business-os")
# Served by the GitHub Pages of the public package repositories, not from here.
PACKAGES = set("""anchored_popover capsule_nav_bar diamond_percent_slider indicator_tab_bar ohlcv_chart queued_toast toast_overlay
ruler_scrubber sliding_segmented_control dpop_client offline_mutations safe_json_cast socket_hub sse_connect verdict verdict_bloc
figma_tokens_gen openapi_enum_patch django-ninja-starter django-reliable-outbox matching-engine mdp-outbox""".split())
bad = []
for page in ROOT.rglob("*.html"):
    text = page.read_text(encoding="utf-8", errors="ignore")
    name = page.relative_to(ROOT).as_posix()
    bad += [f"{name}: links to private repository {m}" for m in re.findall(rf"github\.com/CtrlAltDevelop/(?:{PRIVATE})\b", text)]
    if "<base " in text or name.startswith("storefront-demo/"):
        continue
    for ref in re.findall(r'<(?:a|link|script|img|source)\b[^>]*?\s(?:href|src)="([^"]+)"', text):
        url = urlsplit(ref)
        if url.scheme or url.netloc or not url.path or "${" in ref or url.path.strip("/").split("/")[0] in PACKAGES:
            continue
        path = unquote(url.path)
        target = ROOT / path.lstrip("/") if path.startswith("/") else page.parent / path
        if target.is_dir():
            target /= "index.html"
        if not target.exists():
            bad.append(f"{name}: missing {ref}")
for page in ROOT.rglob("*.html"):
    text, name = page.read_text(encoding="utf-8", errors="ignore"), page.relative_to(ROOT).as_posix()
    bad += [f"{name}: missing preview image {src}" for src in re.findall(r'<meta property="og:image" content="([^"]+)"', text)
            if not src.startswith("https://ctrlaltdev.me/") or not (ROOT / urlsplit(src).path.lstrip("/")).is_file()]
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S):
        try:
            json.loads(block)
        except ValueError as error:
            bad.append(f"{name}: structured data is not valid JSON: {error}")
home = (ROOT / "index.html").read_text(encoding="utf-8")
answers = re.findall(r'class="who" href="#([\w-]+)"', home)
bad += [f"index.html: the answer #{a} has no view" for a in answers if f'id="{a}" data-view="{a}"' not in home]
bad += [f"index.html: no answer leads to #{v}" for v in re.findall(r'class="view view--screen" id="([\w-]+)"', home) if v not in answers]
print("\n".join(bad) or "all pages ok")
sys.exit(1 if bad else 0)
