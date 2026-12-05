"""Monitor official Clash Royale balance announcements without inventing card stats."""
import datetime as dt
import html
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import urllib.parse
import urllib.request

ROOT = "https://supercell.com"
ARCHIVE = ROOT + "/en/games/clashroyale/blog/"
OUT = Path("data/balance-latest.json")
ARCHIVE_PAGES = 6


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "TRO-balance-monitor/1.0"})
    with urllib.request.urlopen(req, timeout=25) as response:
        return response.read().decode("utf-8", "replace")


class ArticleLinks(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            for key, value in attrs:
                if key == "href" and value:
                    self.links.append(value)


def verified_article_links(page):
    parser = ArticleLinks()
    parser.feed(page)
    for link in parser.links:
        url = urllib.parse.urljoin(ARCHIVE, link)
        parts = urllib.parse.urlsplit(url)
        path = parts.path.lower()
        if (
            parts.scheme == "https"
            and parts.netloc == "supercell.com"
            and path.startswith((
    "/en/games/clashroyale/blog/release-notes/",
    "/en/games/clashroyale/blog/news/",
))
            and "balance" in path
            and "merge-tactics" not in path
        ):
            yield urllib.parse.urlunsplit((parts.scheme, parts.netloc, parts.path, "", ""))


def discover_latest_balance_article():
    errors = []
    for page_number in range(1, ARCHIVE_PAGES + 1):
        url = ARCHIVE if page_number == 1 else f"{ARCHIVE}page/{page_number}/"
        try:
            page = fetch(url)
        except Exception as exc:
            errors.append(f"Page {page_number}: {type(exc).__name__}")
            continue
        for article_url in verified_article_links(page):
            try:
                article = fetch(article_url)
                match = re.search(r"<title[^>]*>(.*?)</title>", article, re.I | re.S)
                if not match:
                    raise ValueError("Missing official article title")
                title = html.unescape(re.sub(r"<[^>]+>", "", match.group(1))).strip()
                if "balance" not in title.lower():
                    raise ValueError("Article title does not identify balance changes")
                return article_url, title
            except Exception as exc:
                errors.append(f"Article verification: {type(exc).__name__}")
    detail = "; ".join(errors[:6])
    raise RuntimeError(
        "Could not verify any official balance article; leaving existing data intact"
        + (f" ({detail})" if detail else "")
    )


def main():
    url, title = discover_latest_balance_article()
    previous = json.loads(OUT.read_text()) if OUT.exists() else {}
    payload = {
        "url": url,
        "title": title,
        "checkedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "status": "official-source-verified",
        "note": "Detailed buffs, nerfs and numerical changes require verification before publication.",
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2) + "\n")
    if previous.get("url") and previous["url"] != url and os.environ.get("GH_TOKEN"):
        body = (
            "A new official Clash Royale balance article was detected: " + url
            + "\n\nVerify and enter the exact buffs, nerfs, and reworks before updating the detailed stat cards."
        )
        subprocess.run(
            ["gh", "issue", "create", "--title", "Review new Clash Royale balance changes", "--body", body],
            check=True,
        )


if __name__ == "__main__":
    main()
