# -*- coding: utf-8 -*-
"""SEO additions that can be re-applied safely: structured data and "more journeys" links.

    python seo_tools.py

Run after adding, removing or renaming a package. build_state_pages.py runs it too.
Everything written here is taken from what the pages already say.
"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent
PACKAGES = ROOT / "destinations" / "All_packages"
BASE = "https://viharasetu.co.in/"
ORG_ID = BASE + "#organization"
EXPLORE = BASE + "destinations/All_packages/Explore_Destination.html"


def read(p):
    return p.read_bytes().decode("utf-8", "surrogateescape")


def write(p, text):
    data = text.encode("utf-8", "surrogateescape")
    if p.read_bytes() != data:
        p.write_bytes(data)
        return 1
    return 0


def plain(fragment):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<br\s*/?>|<[^>]+>", " ", fragment))).strip()


def find(pattern, text):
    m = re.search(pattern, text, re.S)
    return html.unescape(m.group(1)) if m else None


def set_json_ld(text, graph):
    nl = "\r\n" if "\r\n" in text else "\n"
    body = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False,
                      separators=(",", ":")).replace("</", "<\\/")
    block = '<script type="application/ld+json" id="ld-seo">' + body + "</script>"
    old = re.search(r'<script type="application/ld\+json" id="ld-seo">.*?</script>', text, re.S)
    if old:
        return text[:old.start()] + block + text[old.end():]
    anchor = re.search(r'<link rel="canonical"[^>]*>', text)
    return text[:anchor.end()] + nl + block + text[anchor.end():]


def breadcrumbs(*steps):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": name, "item": url} for i, (name, url) in enumerate(steps, 1)]}


def organisation():
    return {"@type": "TravelAgency", "@id": ORG_ID, "name": "Viharasetu", "url": BASE,
            "logo": BASE + "images/new_Logo.jpg", "image": BASE + "images/share/home.jpg",
            "slogan": "From Aastha to Eternal Anubhav", "telephone": "+919885180515",
            "email": "info@viharasetu.co.in",
            "sameAs": ["https://www.instagram.com/viharasetu/", "https://www.linkedin.com/company/viharasetu/"]}


def faq(text):
    pairs = re.findall(r"<details[^>]*>\s*<summary>(.*?)</summary>\s*<p>(.*?)</p>\s*</details>", text, re.S)
    if not pairs:
        return None
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}}
        for q, a in pairs]}


RELATED_CSS = ('<style id="related-style">'
               '.related-links{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px;padding:0;list-style:none}'
               '.related-links a{display:inline-block;padding:11px 18px;border:1px solid #1DB954;border-radius:12px;'
               'background:#fff;color:#0D2818;font-size:.92rem;text-decoration:none}'
               '.related-links a:hover{background:#D1FADF}</style>')


def set_related(text, state, links):
    nl = "\r\n" if "\r\n" in text else "\n"
    text = re.sub(r'<section class="section" id="more-journeys".*?</section>\r?\n\r?\n?', "", text, flags=re.S)
    if not links:
        return text
    items = "".join('<li><a href="%s">%s</a></li>' % (href, html.escape(name)) for href, name in links)
    block = nl.join([
        '<section class="section" id="more-journeys">', RELATED_CSS,
        '<div class="container">',
        "<h2>More journeys in %s</h2>" % html.escape(state),
        '<ul class="related-links">%s<li><a href="index.html">All %s packages</a></li></ul>' % (items, html.escape(state)),
        "</div>", "</section>", "", ""])
    i = text.index('<section class="section cta" id="contact">')
    return text[:i] + block + text[i:]


def state_description(state, names):
    """Meta description for a state listing page, at most 160 characters."""
    count = "%d Viharasetu journey%s in %s" % (len(names), "" if len(names) == 1 else "s", state)
    tail = " Day-by-day itineraries, photos, map and inclusions."
    for examples in (names[:2], names[:1], []):
        text = count + (", including " + " and ".join(examples) if examples else "") + "." + tail
        if len(text) <= 160:
            return text
    return count + "." + tail


def state_pages():
    changed = 0
    for index in sorted(PACKAGES.glob("*/index.html")):
        folder = index.parent
        text = read(index)
        state = plain(re.search(r"<h1[^>]*>(.*?)</h1>", text, re.S).group(1))
        cards = [(href, plain(name)) for href, name in re.findall(
            r'<a class="dest-card"[^>]*?href="([^"/]+\.html)".*?<h3[^>]*>(.*?)</h3>', text, re.S)]
        state_url = find(r'<link rel="canonical" href="([^"]+)"', text)
        crumbs = [("Home", BASE), ("All Destinations", EXPLORE), (state, state_url)]
        listing = {"@type": "ItemList", "name": state + " travel packages", "itemListElement": [
            {"@type": "ListItem", "position": i, "name": name, "url": state_url + href}
            for i, (href, name) in enumerate(cards, 1)]}
        changed += write(index, set_json_ld(text, [breadcrumbs(*crumbs), listing]))

        names = [href for href, _ in cards]
        for page in sorted(folder.glob("*.html")):
            if page.name == "index.html":
                continue
            body = read(page)
            url = find(r'<link rel="canonical" href="([^"]+)"', body)
            name = plain(re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S).group(1))
            trip = {"@type": "TouristTrip", "name": name, "url": url,
                    "description": find(r'<meta name="description" content="([^"]*)"', body),
                    "image": find(r'<meta property="og:image" content="([^"]*)"', body),
                    "provider": {"@type": "TravelAgency", "@id": ORG_ID, "name": "Viharasetu", "url": BASE}}
            # the next four packages in the state, wrapping round, so every page gets links
            at = names.index(page.name) if page.name in names else -1
            ring = cards[at + 1:] + cards[:max(at, 0)]
            body = set_related(body, state, ring[:4])
            body = set_json_ld(body, [trip, breadcrumbs(*crumbs, (name, url))])
            changed += write(page, body)
    return changed


def main_pages():
    changed = 0
    for rel, graph in [
        ("index.html", lambda t: [organisation()]),
        ("international.html", lambda t: [breadcrumbs(("Home", BASE), ("International", BASE + "international.html")), faq(t)]),
        ("dubai.html", lambda t: [breadcrumbs(("Home", BASE), ("International", BASE + "international.html"),
                                              ("Dubai", BASE + "dubai.html")), faq(t)]),
        ("destinations/All_packages/Explore_Destination.html",
         lambda t: [breadcrumbs(("Home", BASE), ("All Destinations", EXPLORE))]),
        ("about.html", lambda t: [breadcrumbs(("Home", BASE), ("About", BASE + "about.html"))]),
        ("feedback.html", lambda t: [breadcrumbs(("Home", BASE), ("Traveller feedback", BASE + "feedback.html"))]),
        ("destinations/web-checkin.html", lambda t: [breadcrumbs(("Home", BASE), ("Web check-in", BASE + "destinations/web-checkin.html"))]),
        ("destinations/All_packages/kartika-masam.html", lambda t: [breadcrumbs(("Home", BASE), ("Kartika Masam yatras", BASE + "destinations/All_packages/kartika-masam.html"))]),
    ]:
        page = ROOT / rel
        text = read(page)
        changed += write(page, set_json_ld(text, [g for g in graph(text) if g]))
    return changed


if __name__ == "__main__":
    print("pages updated:", state_pages() + main_pages())
