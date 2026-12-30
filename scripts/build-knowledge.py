#!/usr/bin/env python3
"""Rebuild assets/knowledge.txt, the text the chat assistant answers from, out of index.html, the notes and the product landing pages.

Run after editing the page:  python3 scripts/build-knowledge.py
Needs the network and a signed-in GitHub CLI. If anything does not answer it stops, and the old file stays as it was.
The Cloudflare Worker fetches the published file, so no redeploy is needed.
"""
import json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://ctrlaltdev.me"
BLOCK = {"p", "li", "h1", "h2", "h3", "h4", "div", "section", "article", "header", "dt", "dd", "ol", "ul", "br", "time"}
SKIP = {"script", "style", "canvas", "svg", "noscript", "button"}
SKIP_CLASS = {"hud", "tabs", "contact__label", "home__hint", "road", "pkgstat", "intro", "sr-only", "dots", "scroll-progress", "skip-link", "term", "to-top", "spots", "deck", "folders", "whos", "view--screen"}
VOID = {"img", "br", "hr", "input", "source", "wbr"}  # these never close


class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.skip, self.stack, self.href = [], 0, [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = set((a.get("class") or "").split())
        skip = tag in SKIP or bool(classes & SKIP_CLASS)
        if tag not in VOID:
            self.stack.append(skip)
            self.skip += skip
        if tag in BLOCK:
            self.out.append("\n")
        if tag == "a" and not self.skip:
            h = a.get("href") or ""
            h = SITE + h if h.startswith("/") and not h.startswith("//") else h
            self.href.append(h if h.startswith("http") else "")
        elif tag == "a":
            self.href.append("")

    def handle_endtag(self, tag):
        if tag == "a" and self.href:
            h = self.href.pop()
            if h and not self.skip:
                self.out.append(f" ({h})")
        if self.stack:
            if self.stack.pop():
                self.skip -= 1
        if tag in BLOCK:
            self.out.append("\n")

    def handle_data(self, data):
        if not self.skip:
            self.out.append(data)


def get_json(url):
    """Public JSON: GitHub through gh, because its limit without an account is soon used up; the rest via curl
    (uses the system certificates). A missing answer ends the build: a file without it would look complete."""
    github = url.startswith("https://api.github.com/")
    try:
        out = subprocess.run(["gh", "api", url] if github else
                             ["curl", "-fsSL", "-m", "20", "-H", "Accept: application/json",
                              "-A", "portfolio-knowledge-build", url],
                             capture_output=True, encoding="utf-8", check=True, timeout=30).stdout
        return json.loads(out)
    except (OSError, subprocess.SubprocessError, ValueError) as e:
        sys.exit(f"{url}: {e}\n{getattr(e, 'stderr', None) or ''}\nassets/knowledge.txt was not changed.")


def day(iso):
    return (iso or "")[:10]


def github_section():
    repos = get_json("https://api.github.com/users/CtrlAltDevelop/repos?per_page=100&type=owner")
    out = ["", "ALL PUBLIC GITHUB REPOSITORIES (github.com/CtrlAltDevelop), from the GitHub API:"]
    for r in sorted(repos, key=lambda r: r["name"].lower()):
        if r.get("private") or r["name"] in (".github", "CtrlAltDevelop") or r["name"].endswith(".github.io"):
            continue
        flags = [f for f, on in (("archived", r.get("archived")), ("fork", r.get("fork"))) if on]
        lic = (r.get("license") or {}).get("spdx_id")
        bits = [r.get("language"), lic if lic and lic != "NOASSERTION" else None, ", ".join(flags) or None,
                "topics: " + ", ".join(r["topics"]) if r.get("topics") else None, "last push " + day(r.get("pushed_at"))]
        out.append(f"- {r['name']} ({'; '.join(b for b in bits if b)}): {r.get('description') or 'no description'} https://github.com/CtrlAltDevelop/{r['name']}")
    out.append("Repositories marked archived are older, retired projects kept for reference.")
    return "\n".join(out)


def registry_section(page):
    # only my own packages: the open-source section, not the collaborations after it
    page = page[page.index('id="open-source"'):page.index('id="collaborations"')]
    dart = sorted(set(re.findall(r"pub\.dev/packages/([\w]+)", page)))
    py = sorted(set(re.findall(r"pypi\.org/project/([\w.\-]+)", page)))
    out = ["", "LIVE PACKAGE DATA from pub.dev and PyPI (at build time):"]
    with ThreadPoolExecutor(3) as pool:
        infos = list(pool.map(get_json, [f"https://pub.dev/api/packages/{n}" for n in dart]))
        scores = list(pool.map(get_json, [f"https://pub.dev/api/packages/{n}/score" for n in dart]))
        pypi = list(pool.map(get_json, [f"https://pypi.org/pypi/{n}/json" for n in py]))
    for n, info, score in zip(dart, infos, scores):
        latest = info.get("latest", {})
        pub = latest.get("pubspec", {})
        sdk = [t.split(":")[1] for t in score.get("tags", []) if t.startswith("sdk:")]
        plat = [t.split(":")[1] for t in score.get("tags", []) if t.startswith("platform:")]
        if score.get("maxPoints"):
            stats = (f"{score.get('downloadCount30Days') or 0} downloads in 30 days, {score.get('likeCount') or 0} likes, "
                     f"{score.get('grantedPoints')}/{score.get('maxPoints')} pub points; ")
        else:  # a package pub.dev has not finished analysing yet reports no points and no downloads
            stats = "pub.dev analysis pending; "
        out.append(f"- {n} (Dart/Flutter, pub.dev): version {latest.get('version')}, published {day(latest.get('published'))}; "
                   f"{stats}SDK: {', '.join(sdk) or 'dart'}; "
                   f"platforms: {', '.join(plat) or 'n/a'}. {pub.get('description', '')} https://pub.dev/packages/{n}")
    for n, d in zip(py, pypi):
        i = d["info"]
        files = d["releases"].get(i["version"]) or []
        out.append(f"- {n} (Python, PyPI): version {i['version']}, published {day(files[0]['upload_time_iso_8601']) if files else 'n/a'}; "
                   f"requires Python {i.get('requires_python') or 'n/a'}. {i.get('summary') or ''} https://pypi.org/project/{n}/")
    return "\n".join(out) if len(out) > 2 else ""


def notes_section():
    out = []
    for f in sorted((ROOT / "notes").glob("*/index.html")):
        html = f.read_text(encoding="utf-8")
        m = re.search(r'<main[^>]*>(.*?)</main>', html, re.S)
        if not m:
            continue
        t = Text()
        t.feed(m.group(1))
        lines = [re.sub(r"\s+", " ", x).strip() for x in "".join(t.out).splitlines()]
        title = re.search(r"<title>(.*?)</title>", html, re.S).group(1)
        out.append(f"\nNOTE (blog post) '{title}' at {SITE}/notes/{f.parent.name}/:\n" + "\n".join(x for x in lines if x and not x.startswith("Home /") and "Back to the portfolio" not in x))
    return "\n".join(out)


# Products have their own landing pages, which index.html only links to.
PRODUCTS = ("btcb", "business-os", "cheshmak")


def products_section():
    out = []
    for name in PRODUCTS:
        f = ROOT / name / "index.html"
        if not f.exists():
            continue
        html = f.read_text(encoding="utf-8")
        m = re.search(r"<main[^>]*>(.*)</main>", html, re.S) or re.search(r"<body[^>]*>(.*)</body>", html, re.S)
        if not m:
            continue
        t = Text()
        t.feed(m.group(1))
        lines = [re.sub(r"\s+", " ", x).strip() for x in "".join(t.out).splitlines()]
        title = re.search(r"<title>(.*?)</title>", html, re.S).group(1)
        out.append(f"\nPRODUCT (landing page) '{title}' at {SITE}/{name}/:\n" + "\n".join(x for x in lines if x))
    return "\n".join(out)


def main():
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    main_html = re.search(r"<main[^>]*>(.*)</main>", page, re.S).group(1)
    footer = re.search(r"<footer.*?</footer>", page, re.S)
    t = Text()
    t.feed(main_html)
    text = "".join(t.out)
    lines, last = [], ""
    for raw in text.splitlines():
        line = re.sub(r"\s+", " ", raw).strip()
        if line and line != last:
            lines.append(line)
        last = line or last
    head = f"""PORTFOLIO KNOWLEDGE for Mohammad Zarif (senior software engineer, Flutter and Python, FinTech).
Website: {SITE}/  GitHub: https://github.com/CtrlAltDevelop  LinkedIn: https://www.linkedin.com/in/mohammad-zarif-dev/
Email: contact@ctrlaltdev.me. Notes: {SITE}/notes/
Each package or project may also have a page at {SITE}/<repository-name>/ (live demo or landing page), and source at https://github.com/CtrlAltDevelop/<repository-name>.
The content below is copied from the portfolio page.
"""
    out = ROOT / "assets" / "knowledge.txt"
    extras = [github_section(), registry_section(page), notes_section(), products_section()]
    body = head + "\n" + "\n".join(lines) + "\n" + "\n".join(e for e in extras if e) + "\n"
    out.write_text(body, encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)}: {len(body):,} chars, {len(lines)} lines")


if __name__ == "__main__":
    sys.exit(main())
