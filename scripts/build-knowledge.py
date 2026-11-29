#!/usr/bin/env python3
"""Rebuild assets/knowledge.txt, the text the chat assistant answers from, out of index.html.

Run after editing the page:  python3 scripts/build-knowledge.py
The Cloudflare Worker fetches the published file, so no redeploy is needed.
"""
import re, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://ctrlaltdevelop.github.io"
BLOCK = {"p", "li", "h1", "h2", "h3", "h4", "div", "section", "article", "header", "dt", "dd", "ol", "ul", "br", "time"}
SKIP = {"script", "style", "canvas", "svg", "noscript", "button"}
SKIP_CLASS = {"road", "pkgstat", "intro", "sr-only", "dots", "scroll-progress", "skip-link", "term", "to-top"}


class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.skip, self.stack, self.href = [], 0, [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = set((a.get("class") or "").split())
        skip = tag in SKIP or bool(classes & SKIP_CLASS)
        self.stack.append(skip)
        if skip:
            self.skip += 1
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
Email: me.ctrlaltdev@proton.me. Notes: {SITE}/notes/
Each package or project may also have a page at {SITE}/<repository-name>/ (live demo or landing page), and source at https://github.com/CtrlAltDevelop/<repository-name>.
The content below is copied from the portfolio page.
"""
    out = ROOT / "assets" / "knowledge.txt"
    body = head + "\n" + "\n".join(lines) + "\n"
    out.write_text(body, encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)}: {len(body):,} chars, {len(lines)} lines")


if __name__ == "__main__":
    sys.exit(main())
