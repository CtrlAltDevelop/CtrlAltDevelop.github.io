#!/usr/bin/env python3
"""Build the public case study pages (/case-studies/<slug>/) from case-studies/content/<lang>/<slug>.md.

Run after editing a study:  python scripts/build-case-studies.py
A translation is the same file under another language folder, plus its line in LANGS; it is served at /case-studies/<lang>/<slug>/.
Only packages live here. The full studies of private projects are in docs/case-studies/ and are never published by this script.
"""
import html, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://ctrlaltdev.me"
CONTENT = ROOT / "case-studies" / "content"
LANGS = {
    "en": dict(dir="ltr", locale="en_US", home="Home", all="Case studies", lead="How each of my open-source packages came to be shaped the way it is: the problem, the approach, one decision and the limits.",
               dart="Flutter and Dart", python="Python", demo="Live page", repo="Source on GitHub", back="Back to the portfolio", packages="Packages", by="Case study by Mohammad Zarif"),
}


def esc(s):
    return html.escape(s, quote=True)


def inline(s):
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", esc(s))


def read(path):
    head, _, body = path.read_text(encoding="utf-8").partition("\n\n")
    meta = dict(line.split(": ", 1) for line in head.splitlines())
    parts = re.split(r"^## (.+)$", body, flags=re.M)[1:]
    return {**meta, "slug": path.stem, "sections": [(parts[i], parts[i + 1].strip().split("\n\n")) for i in range(0, len(parts), 2)]}


def shell(lang, title, desc, url, alternates, main):
    t = LANGS[lang]
    alt = "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{u}">\n' for l, u in alternates.items()) if len(alternates) > 1 else ""
    css = re.search(r"assets/css/style\.css\?v=\w+", (ROOT / "packages" / "index.html").read_text(encoding="utf-8")).group(0)
    return f"""<!DOCTYPE html>
<html lang="{lang}" dir="{t['dir']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="author" content="Mohammad Zarif">
<meta name="theme-color" content="#14122A">
<meta name="color-scheme" content="dark">
<link rel="canonical" href="{SITE}{url}">
{alt}<meta property="og:type" content="article">
<meta property="og:site_name" content="Mohammad Zarif">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}{url}">
<meta property="og:image" content="{SITE}/assets/img/og-cover.png?v=5">
<meta property="og:locale" content="{t['locale']}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/assets/img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/icon-180.png">
<link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/{css}">
<script>try{{if(localStorage.getItem('theme')==='light'){{document.documentElement.setAttribute('data-theme','light');document.querySelector('meta[name="theme-color"]').content='#C6C2DC'}}}}catch(e){{}}</script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="bar">
  <a class="bar__name" href="/">Mohammad Zarif</a>
  <nav class="bar__nav" aria-label="Primary">
    <a class="key" href="/#work">Work</a>
    <a class="key" href="/#experience">Experience</a>
    <a class="key" href="/#about">About</a>
    <a class="key" href="/#contact">Contact</a>
  </nav>
</header>
<main id="main" class="notes">
{main}
</main>
</body></html>
"""


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


def base(lang):
    return "/case-studies/" if lang == "en" else f"/case-studies/{lang}/"


def main():
    langs = [l for l in LANGS if (CONTENT / l).is_dir()]
    studies = {l: {p.stem: read(p) for p in sorted((CONTENT / l).glob("*.md"))} for l in langs}
    pages = []
    for lang in langs:
        t = LANGS[lang]
        for slug, s in studies[lang].items():
            url = f"{base(lang)}{slug}/"
            body = "\n".join(f"<h2>{inline(h)}</h2>\n" + "\n".join(f"<p>{inline(' '.join(p.split()))}</p>" for p in ps) for h, ps in s["sections"])
            main_html = f"""<p class="crumbs"><a href="/">{t['home']}</a> / <a href="{base(lang)}">{t['all']}</a> / {slug}</p>
<h1>{esc(s['title'])}</h1>
<p>{inline(s['summary'])}</p>
<img class="study__cover" src="/assets/img/covers/{slug}.webp" width="960" height="600" alt="">
{body}
<p class="actions"><a class="key key--go" href="/{slug}/">{t['demo']}</a> <a class="key" href="https://github.com/CtrlAltDevelop/{slug}">{t['repo']}</a></p>
<p class="more"><a href="{base(lang)}">{t['all']}</a> · <a href="/packages/">{t['packages']}</a> · <a href="/">{t['back']}</a></p>"""
            alternates = {l: f"{base(l)}{slug}/" for l in langs if slug in studies[l]}
            write(ROOT / url.strip("/") / "index.html", shell(lang, f"{s['title']}: {t['by']}", s["summary"], url, alternates, main_html))
            pages.append(url)
        groups = "\n".join(f"<h2>{t[k]}</h2>\n<ul>" + "".join(f'<li><a href="{base(lang)}{x["slug"]}/">{esc(x["title"])}</a>: {inline(x["summary"])}</li>' for x in studies[lang].values() if x["kind"] == k) + "</ul>" for k in ("dart", "python"))
        write(ROOT / base(lang).strip("/") / "index.html", shell(lang, f"{t['all']} — Mohammad Zarif", t["lead"], base(lang), {l: base(l) for l in langs},
              f'<p class="crumbs"><a href="/">{t["home"]}</a> / {t["all"]}</p>\n<h1>{t["all"]}</h1>\n<p>{t["lead"]}</p>\n{groups}\n<p class="more"><a href="/packages/">{t["packages"]}</a> · <a href="/">{t["back"]}</a></p>'))
        pages.append(base(lang))
    sitemap = ROOT / "sitemap.xml"
    xml = re.sub(r"  <url>\s*<loc>[^<]*/case-studies/[^<]*</loc>.*?</url>\n", "", sitemap.read_text(encoding="utf-8"), flags=re.S)
    entries = "".join(f"  <url>\n    <loc>{SITE}{u}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>\n" for u in sorted(pages))
    write(sitemap, xml.replace("</urlset>", entries + "</urlset>"))
    print(f"{len(pages)} pages")


if __name__ == "__main__":
    main()
