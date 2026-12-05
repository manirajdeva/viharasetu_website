# -*- coding: utf-8 -*-
"""Checks the public pages for common SEO problems. Read-only unless --sitemap is given.

    python seo_audit.py              report problems
    python seo_audit.py --sitemap    also rewrite sitemap.xml from the pages
"""
import collections, html, pathlib, re, subprocess, sys
from urllib.parse import quote, unquote

ROOT = pathlib.Path(__file__).resolve().parent
BASE = "https://viharasetu.co.in/"
PHONE = "9885180515"
EMAIL = "info@viharasetu.co.in"


def pages():
    out = subprocess.check_output(["git", "ls-files", "--cached", "--others", "--exclude-standard", "*.html"],
                                  cwd=ROOT, text=True)
    return [f for f in out.split("\n") if f and not f.startswith(("admin", "viharasetu-admin", "images/", "marketing/", ".claude/"))
            and (ROOT / f).is_file()]


def first(pattern, text):
    m = re.search(pattern, text, re.S)
    return html.unescape(m.group(1)).strip() if m else None


def url_of(rel):
    if rel.endswith("index.html"):
        rel = rel[:-len("index.html")]
    return BASE + quote(rel)


def main():
    problems = collections.defaultdict(list)
    titles = collections.defaultdict(list)
    listed = []
    for rel in pages():
        text = (ROOT / rel).read_text(encoding="utf-8", errors="ignore")
        head = text[:text.find("</title>") + 3000]
        if re.search(r'name="robots"[^>]*noindex', head) or re.search(r'http-equiv="refresh"', head):
            continue
        canonical = first(r'<link rel="canonical" href="([^"]+)"', text)
        listed.append(canonical or url_of(rel))
        title = first(r"<title>(.*?)</title>", text)
        desc = first(r'<meta name="description" content="([^"]*)"', text)
        if not title:
            problems["no title"].append(rel)
        else:
            titles[title].append(rel)
            if len(title) > 65:
                problems["title over 65 characters"].append(rel)
        if not desc:
            problems["no description"].append(rel)
        elif not 50 <= len(desc) <= 160:
            problems["description outside 50-160 characters"].append(rel)
        for name, pattern in [("no canonical link", r'rel="canonical"'), ("no share image", r'property="og:image"'),
                              ("no Analytics", r"G-1V5MTG26VP"), ("no structured data", r"application/ld\+json")]:
            if not re.search(pattern, text):
                problems[name].append(rel)
        markup = re.sub(r"<script\b.*?</script>|<!--.*?-->", "", text, flags=re.S)
        if len(re.findall(r"<h1[\s>]", markup)) != 1:
            problems["not exactly one main heading"].append(rel)
        if any("alt=" not in tag for tag in re.findall(r"<img\b[^>]*>", markup)):
            problems["image without alt text"].append(rel)
        for ref in re.findall(r'(?:href|src)="([^"#?]+)(?:[#?][^"]*)?"', markup):
            if re.match(r"[a-z]+:|//", ref, re.I) or "{" in ref or "'" in ref:
                continue
            target = (ROOT / unquote(ref).lstrip("/")) if ref.startswith("/") else (ROOT / rel).parent / unquote(ref)
            if not target.exists():
                problems["broken link or file"].append("%s -> %s" % (rel, ref))
        for number in re.findall(r"(?:tel:|wa\.me/)\+?(\d{10,13})", text):
            if not number.endswith(PHONE):
                problems["unexpected phone number"].append("%s -> %s" % (rel, number))
        for mail in re.findall(r"mailto:([\w.+-]+@[\w.-]+)", text):
            if mail.lower() != EMAIL:
                problems["unexpected email address"].append("%s -> %s" % (rel, mail))
    for title, where in titles.items():
        if len(where) > 1:
            problems["duplicate title"].append("%s: %s" % (title, ", ".join(where)))

    listed = sorted(set(listed))
    sitemap = ROOT / "sitemap.xml"
    current = re.findall(r"<loc>(.*?)</loc>", sitemap.read_text(encoding="utf-8")) if sitemap.exists() else []
    current = {html.unescape(u) for u in current}
    if "--sitemap" in sys.argv:
        sitemap.write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
                           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                           + "".join("  <url><loc>%s</loc></url>\n" % html.escape(u) for u in listed)
                           + "</urlset>\n", encoding="utf-8", newline="\n")
        print("sitemap.xml written:", len(listed), "pages")
    else:
        for url in sorted(set(listed) - current):
            problems["missing from sitemap"].append(url)
        for url in sorted(current - set(listed)):
            problems["in sitemap but not a public page"].append(url)

    print("public pages checked:", len(listed))
    if not problems:
        print("no problems found")
    for name, where in sorted(problems.items()):
        print("\n%s: %d" % (name, len(where)))
        for item in where[:8]:
            print("   ", item)


if __name__ == "__main__":
    main()
