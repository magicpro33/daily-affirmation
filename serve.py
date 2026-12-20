"""Serve Lumen and refresh the bright file once a day."""

import datetime
import html
import json
import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(ROOT, "news.json")
SCRIPT = os.path.join(ROOT, "news.js")
FEED = "https://www.goodnewsnetwork.org/feed/"
UA = {"User-Agent": "Mozilla/5.0 (compatible; Lumen/1.0)"}


def today():
    return datetime.date.today().isoformat()


def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as response:
        return response.read()


def clean(text):
    text = html.unescape(re.sub(r"<[^>]+>", " ", text or ""))
    return re.sub(r"\s+", " ", text).strip()


def shorten(text, limit=240):
    if len(text) <= limit:
        return text
    cut = text[:limit]
    period = max(cut.rfind(". "), cut.rfind("? "), cut.rfind("! "))
    if period >= 80:
        return cut[:period + 1]
    cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip(".,;:") + "."


def article_image(url):
    try:
        page = fetch(url).decode("utf-8", "replace")
    except Exception:
        return ""
    match = re.search(r'property=["\']og:image["\']\s+content=["\']([^"\']+)["\']', page)
    if not match:
        match = re.search(r'content=["\']([^"\']+)["\']\s+property=["\']og:image["\']', page)
    return html.unescape(match.group(1)) if match else ""


def tag_for(categories, title=""):
    blob = (" ".join(categories) + " " + title).lower()
    if any(word in blob for word in ("animal", "environment", "wildlife", "planet", "nature", "habitat", "species", "jaguar", "crocodile")):
        return "Planet"
    if any(word in blob for word in ("health", "science", "medical")):
        return "Health"
    if any(word in blob for word in ("energy", "climate", "solar")):
        return "Energy"
    return "People"


def pretty_date(pub):
    try:
        parsed = datetime.datetime.strptime(pub[:16], "%a, %d %b %Y")
        return parsed.strftime("%b ") + str(parsed.day) + parsed.strftime(", %Y")
    except Exception:
        return pub


def build_news():
    root = ET.fromstring(fetch(FEED))
    facts = []
    for item in root.findall("./channel/item"):
        title = clean(item.findtext("title"))
        link = (item.findtext("link") or "").strip()
        if not title or not link:
            continue
        lowered = title.lower()
        if "horoscope" in lowered or lowered.startswith("good news in history"):
            continue
        categories = [clean(node.text) for node in item.findall("category")]
        body = shorten(clean(item.findtext("description")))
        if not body:
            continue
        image = article_image(link)
        facts.append({
            "tag": tag_for(categories, title),
            "date": pretty_date(item.findtext("pubDate") or ""),
            "title": title,
            "body": body,
            "source": "Good News Network",
            "sourceUrl": link,
            "image": image,
            "alt": title,
            "imageKind": "Photo",
        })
        if len(facts) == 8:
            break
    if len(facts) < 4:
        raise RuntimeError("The news feed did not return enough stories.")
    return {"date": today(), "facts": facts}


def write_news(payload):
    with open(CACHE, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
    with open(SCRIPT, "w", encoding="utf-8") as handle:
        handle.write("window.LUMEN_NEWS = ")
        json.dump(payload, handle, ensure_ascii=False)
        handle.write(";\n")


def ensure_news():
    if os.path.exists(CACHE):
        with open(CACHE, encoding="utf-8") as handle:
            cached = json.load(handle)
        if cached.get("date") == today() and cached.get("facts") and os.path.exists(SCRIPT):
            return cached
    payload = build_news()
    write_news(payload)
    return payload


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path in ("/news.json", "/news.js", "/", "/index.html"):
            try:
                ensure_news()
            except Exception as error:
                print("News refresh skipped:", error)
        return super().do_GET()

    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))


if __name__ == "__main__":
    os.chdir(ROOT)
    try:
        payload = ensure_news()
        print("Bright file ready for", payload["date"], "with", len(payload["facts"]), "stories.")
    except Exception as error:
        print("News refresh skipped:", error)
    print("Serving Lumen at http://127.0.0.1:8734/")
    ThreadingHTTPServer(("127.0.0.1", 8734), Handler).serve_forever()
