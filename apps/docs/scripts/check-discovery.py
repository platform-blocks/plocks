"""Check the fully assembled GitHub Pages export, public READMEs, and agent references."""
import json
import os
import re
import sys
from collections import deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

DOCS = Path(__file__).resolve().parents[1]
ROOT = DOCS.parents[1]
DIST = DOCS / "dist"
SITE = "https://plocks.dev"


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.links = []
        self.canonicals = []
        self.assets = []
        self.redirect = None
        self.noindex = False
        self.feed(file.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "link" and attrs.get("type") == "text/markdown":
            self.assets.append(attrs["href"])
        if tag == "meta" and attrs.get("property") == "og:image":
            self.assets.append(attrs["content"])
        if tag == "meta" and attrs.get("http-equiv", "").lower() == "refresh":
            self.redirect = attrs["content"]
        if tag == "meta" and attrs.get("name") == "robots":
            self.noindex |= "noindex" in attrs.get("content", "").lower()


def exported_file(route):
    """Match the served URL exactly, including the slash on directory indexes."""
    path = DIST / unquote(route).lstrip("/")
    if route.endswith("/"):
        return path / "index.html"
    if path.is_dir():
        return path  # Pages redirects directories without a trailing slash.
    return path if path.is_file() else Path(str(path) + ".html")


def audit():
    errors = set()
    locations = [el.text for el in ElementTree.parse(DIST / "sitemap.xml").iterfind(".//{*}loc")]
    routes = {urlsplit(loc).path for loc in locations}
    if len(routes) != len(locations) or any(loc != SITE + urlsplit(loc).path for loc in locations):
        errors.add("Sitemap contains duplicate paths or noncanonical origins")

    pending = deque(["/"])
    visited = set()
    while pending:
        route = pending.popleft()
        if route in visited:
            continue
        visited.add(route)
        file = exported_file(route)
        if not file.is_file():
            errors.add(f"Missing export for {route}")
            continue
        page = Page(file)
        if page.canonicals != [SITE + route] or page.noindex or page.redirect:
            errors.add(f"Expected an indexable, self-canonical page at {route}")
        if route.startswith("/demos/") and not any(asset.startswith(SITE + "/images/demos/") for asset in page.assets):
            errors.add(f"Missing share preview on {route}")
        for href in set(page.links + page.assets):
            url = urlsplit(urljoin(SITE + route, href))
            if url.netloc != "plocks.dev":
                continue
            target = url.path or "/"
            if not exported_file(target).is_file():
                errors.add(f"{route} links to missing or redirecting {target}")
            elif target in routes:
                if href in page.links:
                    pending.append(target)
            elif exported_file(target).suffix == ".html" and target.startswith("/components/"):
                errors.add(f"{route} points to a legacy component URL {target}")

    for route in routes - visited:
        errors.add(f"No HTML link path from the homepage to {route}")

    components = json.loads((DOCS / "data/generated/components-meta.json").read_text())
    for name, meta in components.items():
        route = "/" + meta["packageName"].split("/")[1] + "/" + name
        old = DIST / "components" / (name + ".html")
        if not old.is_file():
            errors.add(f"Missing legacy redirect for {name}")
            continue
        alias = Page(old)
        if alias.redirect != "0;url=" + route or alias.canonicals != [SITE + route] or route not in routes:
            errors.add(f"Invalid legacy redirect for {name}")

    skills = Path(os.environ.get("PLOCKS_SKILLS_DIR", ROOT.parent / "skills"))
    examples = ROOT.parent / "examples"
    documents = [ROOT / "README.md", *ROOT.glob("packages/*/README.md"), examples / "README.md",
                 *examples.glob("apps/*/README.md")]
    if skills.is_dir() or "PLOCKS_SKILLS_DIR" in os.environ:
        documents.extend([skills / "README.md", *(skills / "skills").rglob("*.md")])
    # Check literal public docs URLs in links and prose. Angle/braced names in
    # inline code are documented URL patterns, rather than concrete destinations.
    for doc in documents:
        for match in re.finditer(r"https://plocks\.dev(?:/[^\s)`\]\"']*)?", doc.read_text()):
            href = match.group().rstrip(".,;:")
            if any(char in href for char in "<>{}"):
                continue
            route = urlsplit(href).path or "/"
            dest = exported_file(route)
            if not dest.is_file() or (dest.suffix == ".html" and route not in routes):
                errors.add(f"{doc}: update {href}")

    if errors:
        sys.exit("\n".join(sorted(errors)))
    print(f"Verified {len(routes)} reachable canonical pages, {len(components)} legacy redirects, "
          f"and public docs links in {len(documents)} files.")


if __name__ == "__main__":
    audit()
