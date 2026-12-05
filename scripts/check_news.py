"""Discover official news links without copying article bodies."""
import datetime as dt
import json
from pathlib import Path
import re
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

ROOT = "https://supercell.com"
ARCHIVE = ROOT + "/en/games/clashroyale/blog/"
OUT = Path("data/clash-royale-news.json")

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.urls.extend(v for k, v in attrs if k == "href" and v)

def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "TRO-news-monitor/1.0"})
    with urllib.request.urlopen(request, timeout=25) as response:
        if urllib.parse.urlsplit(response.geturl()).netloc != "supercell.com":
            raise ValueError("Unexpected source domain")
        return response.read().decode("utf-8", "replace")

def discover(page):
    parser = Links()
    parser.feed(page)
    for link in parser.urls:
        parts = urllib.parse.urlsplit(urllib.parse.urljoin(ARCHIVE, link))
        if parts.scheme != "https" or parts.netloc != "supercell.com":
            continue
        if re.fullmatch(r"/en/games/clashroyale/blog/(news|release-notes|community|esports)/[^/]+/?", parts.path):
            yield urllib.parse.urlunsplit(("https", "supercell.com", parts.path.rstrip("/") + "/", "", ""))

def classify_balance(title, url):
    label = title.lower().split("×")[0].strip()
    if "merge tactics" in label or "balance" not in label:
        return "unclassified"
    if re.search(r"\b(final|finalized|confirmed)\b", label):
        return "unclassified"
    if re.search(r"\b(work[ -]in[ -]progress|wip|proposed|draft)\b", label):
        return "provisional"
    return "unclassified"

def main():
    urls = list(dict.fromkeys(discover(fetch(ARCHIVE))))
    if urls:
        for page in range(2, 7):
            try:
                older = list(discover(fetch(f"{ARCHIVE}page/{page}/")))
            except urllib.error.HTTPError as error:
                if error.code == 404:
                    break
                raise
            fresh = [url for url in dict.fromkeys(older) if url not in urls]
            if not fresh:
                break
            urls.extend(fresh)
    if not urls:
        raise RuntimeError("No official news links discovered; preserving existing data")
    articles = []
    for url in urls[:36]:
        parser = Title()
        parser.feed(fetch(url))
        title = " ".join(parser.value.split())
        if not title:
            raise RuntimeError("Missing article title; preserving existing data")
        articles.append({"url": url, "title": title, "source": "Supercell",
                         "balanceStatus": classify_balance(title, url)})
    payload = {"checkedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
               "articles": articles,
               "provisionalBalanceAnnouncements": [
                   dict(article, notice="Provisional announcement; changes are subject to change. Check the official source for current status.")
                   for article in articles if article["balanceStatus"] == "provisional"
               ]}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    temporary = OUT.with_suffix(".tmp")
    temporary.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    temporary.replace(OUT)

class Title(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.value = ""
    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.active = True
    def handle_endtag(self, tag):
        if tag == "title":
            self.active = False
    def handle_data(self, data):
        if self.active:
            self.value += data

if __name__ == "__main__":
    main()
