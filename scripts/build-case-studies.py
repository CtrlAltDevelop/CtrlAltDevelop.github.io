#!/usr/bin/env python3
"""Build the public case study pages (/case-studies/<slug>/) from case-studies/content/<lang>/<slug>.md.

Run after editing a study:  python scripts/build-case-studies.py
A translation is the same file under another language folder, plus its line in LANGS; it is served at /case-studies/<lang>/<slug>/.
`kind` is dart or python for a public package, product, service or tool for a project; it gets a source link only with a `source: public` line.
Pictures are lines of ![caption](name.webp) in a paragraph of their own, from assets/img/studies/<slug>/; several lines make one row.
The preview image is assets/img/og/<slug>.jpg, a JPEG copy of the cover; without one the page uses the site's own.
This repository is public: write only what a visitor may read.
"""
import datetime, html, json, re, struct, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://ctrlaltdev.me"
CONTENT = ROOT / "case-studies" / "content"
PICTURE = re.compile(r"!\[([^\]]+)\]\(([\w-]+\.webp)\)")
KINDS = ("product", "service", "tool", "dart", "python")
PUBLIC = ("dart", "python")
AUTHOR = {"@type": "Person", "@id": f"{SITE}/#person", "name": "Mohammad Zarif", "url": f"{SITE}/"}
LANGS = {
    "en": dict(dir="ltr", locale="en_US", home="Home", all="Case studies", lead="How my projects and open-source packages came to be shaped the way they are: the problem, the approach, one decision and the limits.",
               product="Products", service="Services and security", tool="Tools", dart="Flutter and Dart packages", python="Python packages", demo="Live page", repo="Source on GitHub", back="Back to the portfolio", packages="Packages", by="Case study by Mohammad Zarif", more="More case studies", preview="{} preview"),
}


def esc(s):
    return html.escape(s, quote=True)


def inline(s):
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", esc(s))


def webp_size(path):
    """Width and height of a plain lossy WebP, which is what cwebp -noalpha writes."""
    head = path.read_bytes()[:30]
    if head[12:16] == b"VP8X":
        return tuple(int.from_bytes(head[i:i + 3], "little") + 1 for i in (24, 27))
    if head[12:16] != b"VP8 ":
        raise ValueError(f"{path}: save it with cwebp -noalpha")
    return tuple(n & 0x3FFF for n in struct.unpack("<HH", head[26:30]))


def block(slug, paragraph):
    pictures = PICTURE.findall(paragraph)
    if not pictures:
        return f"<p>{inline(' '.join(paragraph.split()))}</p>"
    figures = ""
    for caption, name in pictures:
        src = f"assets/img/studies/{slug}/{name}"
        w, h = webp_size(ROOT / src)
        figures += (f'<figure style="--r:{w / h:.3f}"><a href="/{src}"><img src="/{src}" width="{w}" height="{h}" loading="lazy" decoding="async" alt="{esc(caption)}"></a>'
                    f"<figcaption>{inline(caption)}</figcaption></figure>")
    return f'<div class="study__shots">{figures}</div>'


def has_page(s):
    return s["kind"] in PUBLIC or (ROOT / s["slug"] / "index.html").exists()


def actions(t, s):
    slug, links = s["slug"], []
    if has_page(s):
        links.append(f'<a class="key key--go" href="/{slug}/">{t["demo"]}</a>')
    if s["kind"] in PUBLIC or s.get("source") == "public":
        links.append(f'<a class="key" href="https://github.com/CtrlAltDevelop/{slug}">{t["repo"]}</a>')
    return f'<p class="actions">{" ".join(links)}</p>\n' if links else ""


def read(path):
    head, _, body = path.read_text(encoding="utf-8").partition("\n\n")
    meta = dict(line.split(": ", 1) for line in head.splitlines())
    parts = re.split(r"^## (.+)$", body, flags=re.M)[1:]
    return {**meta, "slug": path.stem, "sections": [(parts[i], parts[i + 1].strip().split("\n\n")) for i in range(0, len(parts), 2)]}


def jpeg_size(path):
    """Width and height from the first start-of-frame marker of a JPEG."""
    data, i = path.read_bytes(), 2
    while data[i + 1] not in (0xC0, 0xC1, 0xC2):
        i += 2 + int.from_bytes(data[i + 2:i + 4], "big")
    return struct.unpack(">HH", data[i + 5:i + 9])[::-1]


def preview(t, s=None):
    """URL, width, height and alt text of the picture shown when the page is shared."""
    image = s and ROOT / "assets/img/og" / f"{s['slug']}.jpg"
    if image and image.exists():
        return (f"{SITE}/{image.relative_to(ROOT).as_posix()}", *jpeg_size(image), t["preview"].format(s["title"]))
    return f"{SITE}/assets/img/og-cover.png?v=7", 1200, 630, "Mohammad Zarif, senior Flutter, Dart and Python developer."


def crumbs(t, lang, study=None, url=None):
    trail = [(t["home"], "/"), (t["all"], base(lang))] + ([(study, url)] if study else [])
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": name, "item": SITE + u} for i, (name, u) in enumerate(trail, 1)]}


def article(t, lang, s, url):
    slug, project = s["slug"], {"@type": "CreativeWork", "name": s["title"], "description": s["summary"]}
    if s["kind"] in PUBLIC or s.get("source") == "public":
        project |= {"@type": "SoftwareSourceCode", "codeRepository": f"https://github.com/CtrlAltDevelop/{slug}"}
    if has_page(s):
        project["url"] = f"{SITE}/{slug}/"
    return {"@type": "TechArticle", "@id": f"{SITE}{url}#article", "headline": f"{s['title']}: {t['by']}", "description": s["summary"],
            "url": SITE + url, "mainEntityOfPage": SITE + url, "image": preview(t, s)[0], "inLanguage": lang, "author": AUTHOR,
            "isPartOf": {"@id": f"{SITE}/#website"}, "about": project}


def collection(t, lang, studies):
    items = [{"@type": "ListItem", "position": i, "name": s["title"], "url": f"{SITE}{base(lang)}{slug}/"} for i, (slug, s) in enumerate(studies.items(), 1)]
    return {"@type": "CollectionPage", "@id": f"{SITE}{base(lang)}#page", "url": SITE + base(lang), "name": t["all"], "description": t["lead"],
            "inLanguage": lang, "author": AUTHOR, "isPartOf": {"@id": f"{SITE}/#website"},
            "mainEntity": {"@type": "ItemList", "itemListElement": items}}


def lastmod(path):
    """Date of the last commit that touched the file, or today while it has changes."""
    git = lambda *a: subprocess.run(["git", "-C", str(ROOT), *a, "--", str(path)], capture_output=True, text=True, check=True).stdout.strip()
    return git("log", "-1", "--format=%cs") if not git("status", "--porcelain") else datetime.date.today().isoformat()


def refresh_dates(xml):
    """Rewrite <lastmod> of the pages that live in this repository; package sites have their own."""
    def entry(m):
        page = ROOT / m[1] / "index.html"
        body = re.sub(r"\s*<lastmod>[^<]*</lastmod>", "", m[2]) if page.exists() else m[2]
        return f"<loc>{SITE}/{m[1]}</loc>" + (f"\n    <lastmod>{lastmod(page)}</lastmod>" if page.exists() else "") + body
    return re.sub(rf"<loc>{SITE}/([^<]*)</loc>(.*?)(?=\n  </url>)", entry, xml, flags=re.S)


def shell(lang, title, desc, url, alternates, main, image, graph):
    t = LANGS[lang]
    alt = "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{u}">\n' for l, u in alternates.items()) if len(alternates) > 1 else ""
    css = re.search(r"assets/css/style\.css\?v=\w+", (ROOT / "packages" / "index.html").read_text(encoding="utf-8")).group(0)
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("<", "\\u003c")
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
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
<link rel="canonical" href="{SITE}{url}">
{alt}<meta property="og:type" content="{'article' if graph[0]['@type'] == 'TechArticle' else 'website'}">
<meta property="og:site_name" content="Mohammad Zarif">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}{url}">
<meta property="og:image" content="{image[0]}">
<meta property="og:image:width" content="{image[1]}">
<meta property="og:image:height" content="{image[2]}">
<meta property="og:image:alt" content="{esc(image[3])}">
<meta property="og:locale" content="{t['locale']}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/assets/img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/icon-180.png">
<link rel="preload" href="/assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/{css}">
<script>try{{if(localStorage.getItem('theme')==='light'){{document.documentElement.setAttribute('data-theme','light');document.querySelector('meta[name="theme-color"]').content='#C6C2DC'}}}}catch(e){{}}</script>
<script type="application/ld+json">{ld}</script>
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


def neighbours(lang, studies, slug, count=3):
    """Links to the next few studies of the same kind, wrapping round, so every study is linked from others."""
    same = [k for k, s in studies.items() if s["kind"] == studies[slug]["kind"]]
    at = same.index(slug)
    return ", ".join(f'<a href="{base(lang)}{k}/">{esc(studies[k]["title"])}</a>' for k in (same[at + 1:] + same[:at])[:count])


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
            body = "\n".join(f"<h2>{inline(h)}</h2>\n" + "\n".join(block(slug, p) for p in ps) for h, ps in s["sections"])
            main_html = f"""<p class="crumbs"><a href="/">{t['home']}</a> / <a href="{base(lang)}">{t['all']}</a> / {slug}</p>
<h1>{esc(s['title'])}</h1>
<p>{inline(s['summary'])}</p>
<img class="study__cover" src="/assets/img/covers/{slug}.webp" width="960" height="600" fetchpriority="high" alt="{esc(t['preview'].format(s['title']))}">
{body}
{actions(t, s)}<p>{t['more']}: {neighbours(lang, studies[lang], slug)}</p>
<p class="more"><a href="{base(lang)}">{t['all']}</a> · <a href="/packages/">{t['packages']}</a> · <a href="/">{t['back']}</a></p>"""
            alternates = {l: f"{base(l)}{slug}/" for l in langs if slug in studies[l]}
            write(ROOT / url.strip("/") / "index.html", shell(lang, f"{s['title']}: {t['by']}", s["summary"], url, alternates, main_html,
                  preview(t, s), [article(t, lang, s, url), crumbs(t, lang, s["title"], url)]))
            pages.append(url)
        groups = "\n".join(f"<h2>{t[k]}</h2>\n<ul>" + "".join(f'<li><a href="{base(lang)}{x["slug"]}/">{esc(x["title"])}</a>: {inline(x["summary"])}</li>' for x in studies[lang].values() if x["kind"] == k) + "</ul>" for k in KINDS)
        write(ROOT / base(lang).strip("/") / "index.html", shell(lang, f"{t['all']} — Mohammad Zarif", t["lead"], base(lang), {l: base(l) for l in langs},
              f'<p class="crumbs"><a href="/">{t["home"]}</a> / {t["all"]}</p>\n<h1>{t["all"]}</h1>\n<p>{t["lead"]}</p>\n{groups}\n<p class="more"><a href="/packages/">{t["packages"]}</a> · <a href="/">{t["back"]}</a></p>',
              preview(t), [collection(t, lang, studies[lang]), crumbs(t, lang)]))
        pages.append(base(lang))
    sitemap = ROOT / "sitemap.xml"
    xml = re.sub(r"  <url>\s*<loc>[^<]*/case-studies/[^<]*</loc>.*?</url>\n", "", sitemap.read_text(encoding="utf-8"), flags=re.S)
    entries = "".join(f"  <url>\n    <loc>{SITE}{u}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>\n" for u in sorted(pages))
    write(sitemap, refresh_dates(xml.replace("</urlset>", entries + "</urlset>")))
    print(f"{len(pages)} pages")


if __name__ == "__main__":
    main()
